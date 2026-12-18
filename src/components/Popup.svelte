<script module lang="ts">
  /** zuletzt gedrückt (Maus, Finger, Stift): daraus wächst ein Fenster, das dadurch aufging */
  let press: { el: Element; t: number } | null = null
  if (typeof window !== 'undefined')
    window.addEventListener('pointerdown', (e) => (press = { el: e.target as Element, t: performance.now() }), true)

  /** der Knopf, der das Fenster eben geöffnet hat (nicht älter als einen Augenblick, nicht in einem anderen Fenster) */
  function opener(): HTMLElement | null {
    if (!press || performance.now() - press.t > 800 || !press.el.isConnected) return null
    if (press.el.closest('[role="dialog"], [data-backdrop]')) return null
    return press.el.closest<HTMLElement>('button, a, [role="button"]') ?? (press.el as HTMLElement)
  }
</script>

<script lang="ts">
  // Schwebendes Fenster mit Rand ringsum (auch auf dem Handy) statt einer neuen Seite. Schließt mit Esc, Tippen
  // daneben oder der Schließen-Taste. Kleine Fenster (sheet, etwa die Lektion im Pfad) sind schmaler, haben eine
  // ruhige Kopfzeile und sitzen auf dem Handy unten direkt über der Tab-Leiste, die bedienbar bleibt (sie liegt dann über
  // dem abgedunkelten Grund, siehe TabBar.svelte). Dort tragen sie oben einen Griff. Jedes Fenster lässt sich in jede
  // Richtung wegwischen (lib/sheet-swipe.ts): an der Kopfzeile immer, im Inhalt, solange er dabei nicht scrollen müsste.
  // Mit dem Finger über Touch-Ereignisse (nicht passiv, damit das Ziehen das Scrollen anhalten kann; iOS), mit der Maus
  // an der Kopfzeile über Pointer-Ereignisse. Ein Fuß (`footer`, etwa ein Knopf) bleibt unter dem Inhalt stehen, während
  // der Inhalt scrollt. `wide`: im Querformat (iPad quer, PC) breiter, für ein Raster aus Kacheln (etwa „Alle Rollen“)
  // oder Sätze nebeneinander (Gegenüberstellung).
  import type { Snippet } from 'svelte'
  import { MediaQuery } from 'svelte/reactivity'
  import Icon from './Icon.svelte'
  import { backdropFade, dragCloses, dragScale, dragStarts, endVelocity } from '../lib/sheet-swipe'
  import type { TransitionConfig } from 'svelte/transition'
  import { CALM, EXIT_MORPH, enter, leave, still, veil } from '../lib/motion'
  import { BUTTON_DIM, cornerRadius, morphAt, morphStart } from '../lib/morph'
  import { stylusTap } from '../lib/stylus'

  let {
    title,
    onclose,
    children,
    footer,
    sheet = false,
    wide = false,
  }: { title: string; onclose: () => void; children: Snippet; footer?: Snippet; sheet?: boolean; wide?: boolean } = $props()

  /** gezogen (px) und laufender Zug */
  let dx = $state(0)
  let dy = $state(0)
  const dist = $derived(Math.hypot(dx, dy))
  let drag: { id: number; x: number; y: number } | null = $state(null)
  /** letzte Punkte des Zugs, für die Geschwindigkeit beim Loslassen */
  let samples: { x: number; y: number; t: number }[] = []
  function follow(x: number, y: number, t: number) {
    if (!drag) return
    dx = x - drag.x
    dy = y - drag.y
    samples.push({ x, y, t })
    if (samples.length > 12) samples.shift()
  }

  /**
   * Am Handy sitzt jedes Fenster unten über der Tab-Leiste und lässt sich wegwischen (eine Art für alle, auch für
   * Nachfragen); auf Tablet und PC steht es in der Mitte und lässt sich mit dem Finger ebenso nach unten wegziehen.
   * Überall morpht es aus seinem Knopf und läuft beim Schließen, auch aus der gezogenen Lage, in ihn zurück.
   */
  const PHONE = '(max-width: 699px) and (orientation: portrait), (max-width: 559px), (max-width: 699px) and (min-height: 501px)'
  const phone = new MediaQuery(PHONE)
  const swipeable = () => matchMedia(PHONE).matches
  const low = $derived(sheet || phone.current)

  /**
   * Kommen und Gehen (lib/motion.ts): Jedes Fenster morpht aus dem Knopf, der es geöffnet hat (lib/morph.ts): Es
   * beginnt in dessen Form, Farbe und Ecken, wächst zum Fenster, und der Inhalt blendet beim Wachsen ein; der Knopf bleibt
   * stehen und tritt gedämpft zurück. Beim Schließen läuft es zurück in den Knopf. Ohne Knopf (Tastatur,
   * von selbst geöffnet) fährt es am Handy von unten herein, sonst wächst es leicht von etwas unterhalb.
   *
   * Der Morph läuft als Web Animations mit vorberechneten Keyframes entlang der Feder, getrennt nach dem, was die
   * Grafikkarte allein bewegt (transform, opacity: Fenster, innere Ebene, Haut), und den Ecken, die neu gezeichnet
   * werden. So bleibt er flüssig, auch wenn der Browser gerade den Inhalt des Fensters aufbaut.
   */
  let origin: HTMLElement | null = null
  let running: Animation[] = []
  let settled: ReturnType<typeof setTimeout> | undefined

  function morph(node: HTMLElement, from: HTMLElement, out: boolean): TransitionConfig {
    for (const a of running) a.cancel()
    clearTimeout(settled)
    node.querySelector(':scope > .morph-skin')?.remove()
    const inner = node.querySelector<HTMLElement>(':scope > .inner')
    const own = getComputedStyle(node)
    const base = own.transform === 'none' ? '' : own.transform
    // ein gezogenes Fenster ist etwas kleiner (dragScale); Verschiebungen nach base wirken mit dieser Größe
    const k = base ? new DOMMatrixReadOnly(base).a || 1 : 1
    const b = from.getBoundingClientRect()
    const look = getComputedStyle(from)
    const start = morphStart(b, node.getBoundingClientRect(), cornerRadius(look.borderTopLeftRadius, b.width, b.height), parseFloat(own.borderTopLeftRadius) || 0)
    // Haut in der Farbe des Knopfs: deckt am Anfang das Fenster, verblasst, während es wächst
    const skin = document.createElement('span')
    skin.className = 'morph-skin'
    if (!/rgba\(.*,\s*0\)|transparent/.test(look.backgroundColor)) skin.style.background = look.backgroundColor
    node.append(skin)
    node.classList.add('morphing')
    // der Knopf bleibt stehen und tritt gedämpft zurück, bis das Fenster in ihn zurückläuft
    from.style.opacity = out ? '' : String(BUTTON_DIM)

    const spring = out ? EXIT_MORPH : CALM
    const steps = Math.max(12, Math.round(spring.ms / 16))
    const frames = Array.from({ length: steps + 1 }, (_, i) => {
      const e = spring.ease(i / steps)
      return morphAt(out ? 1 - e : e, start)
    })
    const timing: KeyframeAnimationOptions = { duration: spring.ms, easing: 'linear', fill: out ? 'forwards' : 'backwards' }
    running = [
      node.animate(
        frames.map((f) => ({ transform: `${base} translate(${f.x / k}px, ${f.y / k}px) scale(${f.sx}, ${f.sy})`, opacity: f.shell })),
        timing,
      ),
      node.animate(
        frames.map((f) => ({ borderRadius: `${f.rx}px / ${f.ry}px` })),
        timing,
      ),
      skin.animate(
        frames.map((f) => ({ opacity: f.skin })),
        timing,
      ),
    ]
    const fade = from.animate(
      frames.map((f) => ({ opacity: f.button })),
      { ...timing, fill: 'both' },
    )
    running.push(fade)
    if (inner)
      running.push(
        inner.animate(
          frames.map((f) => ({ transform: `scale(${f.cx}, ${f.cy})`, opacity: f.content })),
          timing,
        ),
      )
    settled = setTimeout(() => {
      skin.remove()
      node.classList.remove('morphing')
      fade.cancel()
    }, spring.ms)
    return { duration: spring.ms }
  }
  /** der Knopf kommt zurück, falls das Fenster ohne Schließen-Bewegung verschwindet (etwa mit seiner Seite) */
  function restore() {
    return () => {
      if (origin) origin.style.opacity = ''
    }
  }
  /**
   * Kleine Fenster aus einem Knopf der Kopfzeile (Stufe, Serie, XP) hängen auf Tablet und PC direkt unter ihm, wie ein
   * Popover, statt in der Mitte zu stehen: dort wachsen sie aus ihm heraus. Am Handy sitzen sie wie alle unten.
   */
  let anchor = $state<{ x: number; y: number } | null>(null)
  function place(node: HTMLElement, from: HTMLElement) {
    if (swipeable() || wide || !from.closest('.header')) return
    const b = from.getBoundingClientRect()
    const w = node.offsetWidth
    const x = Math.min(Math.max(b.left + b.width / 2, 16 + w / 2), innerWidth - 16 - w / 2)
    anchor = { x: Math.round(x), y: Math.round(b.bottom + 10) }
    // sofort, damit der Morph schon die neue Lage misst (Svelte setzt Klasse und Lage gleich danach selbst)
    // ohne Übergang: sonst gleitet transform erst von der mittigen Lage herüber, und der Morph misst die alte
    node.style.transition = 'none'
    node.classList.add('anchored')
    node.style.setProperty('--ax', `${anchor.x}px`)
    node.style.setProperty('--ay', `${anchor.y}px`)
    void getComputedStyle(node).transform
    node.style.transition = ''
  }
  function come(node: HTMLElement) {
    origin = opener()
    if (origin) place(node, origin)
    if (origin && !still()) return morph(node, origin, false)
    if (swipeable()) return enter(node, { y: 'calc(100% + 120px)', opacity: 1 })
    return enter(node, { y: 16, scale: 0.92 })
  }
  function go(node: HTMLElement) {
    if (origin?.isConnected && !still()) {
      const r = origin.getBoundingClientRect()
      if (r.width && r.bottom > 0 && r.top < innerHeight) return morph(node, origin, true)
      origin.style.opacity = ''
    }
    if (swipeable()) return leave(node, { y: 'calc(100% + 120px)', opacity: 1 })
    return leave(node, { y: 8, scale: 0.95 })
  }

  /** Zug loslassen: weit genug oder zuletzt schnell weg schließt, sonst gleitet das Fenster zurück */
  function release(cancelled: boolean) {
    if (!drag) return
    const vx = endVelocity(samples.map((p) => ({ y: p.x, t: p.t })))
    const vy = endVelocity(samples)
    const closes = !cancelled && dragCloses(dx, dy, vx, vy)
    drag = null
    samples = []
    if (closes) onclose()
    else dx = dy = 0
  }

  // Maus (und Stift): am Handy an der Kopfzeile ziehen
  function down(e: PointerEvent) {
    if (e.pointerType === 'touch' || !swipeable()) return
    if (e.button !== 0 || (e.target as HTMLElement).closest('button')) return
    drag = { id: e.pointerId, x: e.clientX, y: e.clientY }
    samples = [{ x: e.clientX, y: e.clientY, t: e.timeStamp }]
    ;(e.currentTarget as HTMLElement).setPointerCapture(e.pointerId)
  }
  function move(e: PointerEvent) {
    if (drag?.id === e.pointerId) follow(e.clientX, e.clientY, e.timeStamp)
  }
  function up(e: PointerEvent) {
    if (drag?.id === e.pointerId) release(e.type !== 'pointerup')
  }

  /** liegt der Finger in einem Bereich, der selbst seitlich scrollt (etwa eine breite Tabelle)? */
  function scrollsSideways(target: HTMLElement, popup: HTMLElement) {
    for (let el: HTMLElement | null = target; el && el !== popup; el = el.parentElement)
      if (el.scrollWidth > el.clientWidth + 1 && /auto|scroll/.test(getComputedStyle(el).overflowX)) return true
    return false
  }

  /** Finger: in jede Richtung ziehen, im Inhalt nur, wo er dabei nicht selbst scrollen müsste (lib/sheet-swipe.ts) */
  function fingerSwipe(popup: HTMLElement) {
    let start: { x: number; y: number; t: number; at: Parameters<typeof dragStarts>[2] } | null = null
    let decided = false
    const begin = (e: TouchEvent) => {
      if (e.touches.length !== 1) return (start = null)
      const target = e.target as HTMLElement
      const content = popup.querySelector('.content')
      const inContent = !!content?.contains(target)
      const t = e.touches[0]
      start = {
        x: t.clientX,
        y: t.clientY,
        t: e.timeStamp,
        at: {
          head: !!target.closest('.head'),
          top: !inContent || content!.scrollTop <= 0,
          bottom: !inContent || content!.scrollTop >= content!.scrollHeight - content!.clientHeight - 1,
          scrollsSideways: scrollsSideways(target, popup),
        },
      }
      decided = false
    }
    const moved = (e: TouchEvent) => {
      if (!start || e.touches.length !== 1) return
      const t = e.touches[0]
      if (!decided) {
        // der Stift wandert beim Antippen ein wenig: das ist noch kein Ziehen (lib/stylus.ts)
        if (stylusTap(t, start)) return
        decided = true
        if (!dragStarts(t.clientX - start.x, t.clientY - start.y, start.at)) return (start = null)
        drag = { id: -1, x: start.x, y: start.y }
        samples = [{ x: start.x, y: start.y, t: start.t }]
      }
      if (!drag) return
      // das Fenster zieht, nichts scrollt mit
      if (e.cancelable) e.preventDefault()
      follow(t.clientX, t.clientY, e.timeStamp)
    }
    const end = (e: TouchEvent) => {
      if (start && drag) release(e.type === 'touchcancel')
      start = null
    }
    popup.addEventListener('touchstart', begin, { passive: true })
    popup.addEventListener('touchmove', moved, { passive: false })
    popup.addEventListener('touchend', end)
    popup.addEventListener('touchcancel', end)
    return () => {
      popup.removeEventListener('touchstart', begin)
      popup.removeEventListener('touchmove', moved)
      popup.removeEventListener('touchend', end)
      popup.removeEventListener('touchcancel', end)
    }
  }

  /**
   * Die Seite dahinter scrollt nicht mit: Mausrad und Finger auf dem abgedunkelten Grund oder an Kopf und Fuß des
   * Fensters tun nichts; im Inhalt scrollt nur er (overscroll-behavior: contain, auch am Ende).
   */
  function holdPage(el: HTMLElement) {
    let start: { x: number; y: number } | null = null
    const begin = (e: TouchEvent) => {
      const t = e.touches[0]
      start = t ? { x: t.clientX, y: t.clientY } : null
    }
    const stop = (e: Event) => {
      // Stift beim Antippen (Schließen, Knöpfe unten) nicht anhalten, sonst kommt der Klick nicht an (lib/stylus.ts)
      const t = 'touches' in e ? (e as TouchEvent).touches[0] : undefined
      if (t && stylusTap(t, start)) return
      if (!(e.target as HTMLElement).closest?.('.content') && e.cancelable) e.preventDefault()
    }
    el.addEventListener('touchstart', begin, { passive: true })
    el.addEventListener('wheel', stop, { passive: false })
    el.addEventListener('touchmove', stop, { passive: false })
    return () => {
      el.removeEventListener('touchstart', begin)
      el.removeEventListener('wheel', stop)
      el.removeEventListener('touchmove', stop)
    }
  }

  function onkeydown(e: KeyboardEvent) {
    if (e.key === 'Escape') {
      e.stopPropagation()
      onclose()
    }
  }
</script>

<svelte:window {onkeydown} />

<div class="backdrop" class:sheet={low} data-backdrop role="presentation" onclick={onclose} in:veil|global out:veil|global={{ out: true }} style:opacity={dist ? backdropFade(dist) : undefined} {@attach holdPage}></div>
<div
  class="popup"
  class:sheet={low}
  class:wide
  class:anchored={!!anchor}
  class:dragging={!!drag}
  role="dialog"
  aria-modal="true"
  aria-label={title}
  style:--drag-x={dist ? `${dx}px` : undefined}
  style:--drag-y={dist ? `${dy}px` : undefined}
  style:--drag-s={dist ? dragScale(dist) : undefined}
  style:--ax={anchor ? `${anchor.x}px` : undefined}
  style:--ay={anchor ? `${anchor.y}px` : undefined}
  in:come|global
  out:go|global
  {@attach fingerSwipe}
  {@attach holdPage}
  {@attach restore}
>
  <!-- Griff und Kopfzeile: mit der Maus zum Wegwischen (nur am Handy-Format, siehe down); der Finger zieht überall -->
  <div class="inner">
  <div class="head" role="presentation" onpointerdown={down} onpointermove={move} onpointerup={up} onpointercancel={up}>
    {#if low}<span class="grip" aria-hidden="true"></span>{/if}
    <h2>{title}</h2>
    <button class="icon-btn" aria-label="Schließen" onclick={onclose}><Icon name="close" /></button>
  </div>
  <div class="content">{@render children()}</div>
  {#if footer}<div class="foot">{@render footer()}</div>{/if}
  </div>
</div>

<style>
  .backdrop {
    position: fixed;
    inset: 0;
    z-index: 40;
    background: rgb(20 16 12 / 0.38);
  }
  .popup {
    position: fixed;
    z-index: 41;
    left: 50%;
    top: 50%;
    transform: translate(calc(-50% + var(--drag-x, 0px)), calc(-50% + var(--drag-y, 0px))) scale(var(--drag-s, 1));
    transition: transform var(--dur-calm) var(--spring-calm);
    width: min(520px, calc(100vw - 32px));
    max-height: calc(100dvh - 32px - var(--safe-top) - var(--safe-bottom));
    display: flex;
    flex-direction: column;
    background: var(--surface);
    border: 1px solid var(--line);
    border-radius: 22px;
    box-shadow: var(--shadow-sheet);
    /* steht das Fenster in einer zentrierten Übung, erbt es sonst deren Ausrichtung */
    text-align: left;
  }
  /* Inhalt des Fensters: eigene Ebene, damit er beim Morphen die Verzerrung der Form aufheben kann (lib/morph.ts) */
  .inner {
    display: flex;
    flex-direction: column;
    flex: 1 1 auto;
    min-height: 0;
    border-radius: inherit;
  }
  /* beim Morphen: die Form schneidet den gleichmäßig wachsenden Inhalt; die Haut in der Farbe des Knopfs liegt darüber */
  .popup:global(.morphing) {
    overflow: hidden;
  }
  .popup > :global(.morph-skin) {
    position: absolute;
    inset: 0;
    z-index: 1;
    border-radius: inherit;
    pointer-events: none;
  }
  .head {
    display: flex;
    align-items: center;
    gap: 8px;
    padding: 10px 8px 4px 20px;
  }
  /* Titel brechen um statt abzuschneiden, auch bei großer Schrift (Optionen) am schmalen Handy */
  .head h2 {
    flex: 1;
    min-width: 0;
    font-size: 1.1rem;
    line-height: 1.25;
    overflow-wrap: anywhere;
  }
  .grip {
    display: none;
  }
  .content {
    overflow-y: auto;
    padding: 4px 20px 20px;
    overscroll-behavior: contain;
  }
  .foot {
    padding: 12px 20px 16px;
    border-top: var(--hair) solid var(--line);
  }
  .popup.sheet {
    width: min(420px, calc(100vw - 32px));
  }
  /* unter seinem Knopf in der Kopfzeile (place): oben an --ay, mittig unter dem Knopf */
  .popup.anchored {
    left: var(--ax);
    top: var(--ay);
    transform: translate(calc(-50% + var(--drag-x, 0px)), var(--drag-y, 0px)) scale(var(--drag-s, 1));
    max-height: calc(100dvh - var(--ay) - 16px - var(--safe-bottom));
  }
  /* mit dem Finger gezogen (--drag-x, --drag-y, --drag-s) folgt das Fenster ohne Verzögerung; losgelassen gleitet es zurück */
  .popup.dragging {
    transition: none;
  }
  @media (min-width: 900px) and (min-height: 500px) and (orientation: landscape) {
    .popup.sheet.wide {
      width: min(880px, calc(100vw - var(--nav-w) - 48px));
    }
    .popup.wide:not(.sheet) {
      width: min(760px, calc(100vw - var(--nav-w) - 48px));
    }
  }
  /* ruhige Kopfzeile, oft zweizeilig (etwa „Lektion 8 · Wiederholung: Begrüßen und vorstellen“) */
  .popup.sheet .head h2 {
    font-size: 0.95rem;
    font-weight: 600;
    line-height: 1.3;
  }
  /* Handy: unten über der schwebenden Tab-Leiste (Breiten wie in TabBar.svelte) */
  @media (max-width: 699px) and (orientation: portrait), (max-width: 559px), (max-width: 699px) and (min-height: 501px) {
    .popup.sheet {
      top: auto;
      bottom: calc(var(--tabbar-space) + 8px);
      transform: translate(calc(-50% + var(--drag-x, 0px)), var(--drag-y, 0px)) scale(var(--drag-s, 1));
      transition: transform var(--dur-calm) var(--spring-calm);
      /* so breit wie die Tab-Leiste darunter */
      width: calc(100vw - 24px - var(--safe-left) - var(--safe-right));
      max-height: calc(100dvh - var(--tabbar-space) - var(--safe-top) - 24px);
    }
    .popup.sheet.dragging {
      transition: none;
    }
    /* ohne Tab-Leiste (Lektion, Test, Lesen) sitzt das Fenster am unteren Rand */
    :global(html:not(:has(.shell.nav))) .popup.sheet {
      bottom: calc(var(--safe-bottom) + 8px);
      max-height: calc(100dvh - var(--safe-bottom) - var(--safe-top) - 24px);
    }
    .popup.sheet .head {
      position: relative;
      padding-top: 18px;
      touch-action: none;
      cursor: grab;
    }
    .popup.sheet .grip {
      display: block;
      position: absolute;
      top: 7px;
      left: 50%;
      width: 36px;
      height: 5px;
      margin-left: -18px;
      border-radius: 3px;
      background: var(--line);
    }
  }
</style>

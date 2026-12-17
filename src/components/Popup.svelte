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
  // dem abgedunkelten Grund, siehe TabBar.svelte). Dort tragen sie oben einen Griff und lassen sich nach unten
  // wegwischen (lib/sheet-swipe.ts): am Griff, an der Kopfzeile und überall sonst, solange der Inhalt ganz oben steht.
  // Mit dem Finger über Touch-Ereignisse (nicht passiv, damit das Ziehen das Scrollen anhalten kann; iOS), mit der Maus
  // an der Kopfzeile über Pointer-Ereignisse. Ein Fuß (`footer`, etwa ein Knopf) bleibt unter dem Inhalt stehen, während
  // der Inhalt scrollt. `wide`: im Querformat (iPad quer, PC) breiter, für ein Raster aus Kacheln (etwa „Alle Rollen“)
  // oder Sätze nebeneinander (Gegenüberstellung).
  import type { Snippet } from 'svelte'
  import Icon from './Icon.svelte'
  import { backdropFade, dragStarts, endVelocity, sheetCloses, sheetOffset, type Sample } from '../lib/sheet-swipe'
  import type { TransitionConfig } from 'svelte/transition'
  import { CALM, EXIT_MORPH, enter, leave, still, veil } from '../lib/motion'
  import { clearShadow, cornerRadius, morphAt, morphStart } from '../lib/morph'

  let {
    title,
    onclose,
    children,
    footer,
    sheet = false,
    wide = false,
  }: { title: string; onclose: () => void; children: Snippet; footer?: Snippet; sheet?: boolean; wide?: boolean } = $props()

  /** gezogen (px) und laufender Zug */
  let dy = $state(0)
  let drag: { id: number; y: number; t: number } | null = $state(null)
  /** letzte Punkte des Zugs, für die Geschwindigkeit beim Loslassen */
  let samples: Sample[] = []
  function sample(y: number, t: number) {
    samples.push({ y, t })
    if (samples.length > 12) samples.shift()
  }

  /** am Handy: Fenster unten, das sich wegwischen lässt */
  const swipeable = () => sheet && matchMedia('(max-width: 699px) and (orientation: portrait), (max-width: 559px), (max-width: 699px) and (min-height: 501px)').matches

  /**
   * Kommen und Gehen (lib/motion.ts): Das Fenster unten am Handy fährt von unten herein und wieder hinaus (auch aus
   * der gezogenen Lage heraus). Das Fenster in der Mitte morpht aus dem Knopf, der es geöffnet hat (lib/morph.ts): Es
   * beginnt in dessen Form, Farbe und Ecken, wächst zum Fenster, und der Inhalt blendet beim Wachsen ein; der Knopf ist
   * so lange weg, als wäre er zum Fenster geworden. Beim Schließen läuft es zurück in den Knopf. Ohne Knopf (Tastatur)
   * kommt es leicht wachsend von etwas unterhalb.
   */
  let origin: HTMLElement | null = null
  function morph(node: HTMLElement, from: HTMLElement, out: boolean): TransitionConfig {
    const base = getComputedStyle(node).transform
    const to = node.getBoundingClientRect()
    const b = from.getBoundingClientRect()
    const look = getComputedStyle(from)
    const start = morphStart(b, to, cornerRadius(look.borderTopLeftRadius, b.width, b.height))
    const own = getComputedStyle(node)
    const radius = parseFloat(own.borderTopLeftRadius) || 0
    const shadow = own.boxShadow
    // Haut in der Farbe des Knopfs: deckt am Anfang das Fenster, verblasst, während es wächst
    const skin = document.createElement('span')
    skin.className = 'morph-skin'
    if (!/rgba\(.*,\s*0\)|transparent/.test(look.backgroundColor)) skin.style.background = look.backgroundColor
    node.append(skin)
    from.style.opacity = '0'
    const ms = out ? EXIT_MORPH.ms : CALM.ms
    setTimeout(() => {
      skin.remove()
      if (out) from.style.opacity = ''
    }, ms)
    // der Beschnitt verdeckt den Schatten; er wartet durchsichtig und blendet am Ende weich dazu
    if (!out && shadow !== 'none')
      node.animate([{ boxShadow: clearShadow(shadow) }, { boxShadow: shadow }], { duration: 260, delay: ms - 60, easing: 'ease-out', fill: 'backwards' })
    return {
      duration: ms,
      easing: out ? EXIT_MORPH.ease : CALM.ease,
      css: (p) => {
        const f = morphAt(p, start, radius)
        return (
          `transform: ${base === 'none' ? '' : base} translate(${f.x}px, ${f.y}px) scale(${f.scale}); ` +
          `clip-path: inset(${f.insetY}px ${f.insetX}px round ${f.radius}px); --morph: ${Math.round(p * 1000) / 1000}`
        )
      },
    }
  }
  /** der Knopf kommt zurück, falls das Fenster ohne Schließen-Bewegung verschwindet (etwa mit seiner Seite) */
  function restore() {
    return () => {
      if (origin) origin.style.opacity = ''
    }
  }
  function come(node: HTMLElement) {
    if (swipeable()) return enter(node, { y: 'calc(100% + 120px)', opacity: 1 })
    origin = opener()
    if (!origin || still()) return enter(node, { y: 16, scale: 0.92 })
    return morph(node, origin, false)
  }
  function go(node: HTMLElement) {
    if (swipeable()) return leave(node, { y: 'calc(100% + 120px)', opacity: 1 })
    if (origin?.isConnected && !still()) {
      const r = origin.getBoundingClientRect()
      if (r.width && r.bottom > 0 && r.top < innerHeight) return morph(node, origin, true)
      origin.style.opacity = ''
    }
    return leave(node, { y: 8, scale: 0.95 })
  }

  /** Zug loslassen: weit genug oder zuletzt schnell nach unten schließt, sonst gleitet das Fenster zurück */
  function release(cancelled: boolean) {
    if (!drag) return
    const closes = !cancelled && sheetCloses(dy, endVelocity(samples))
    drag = null
    samples = []
    if (closes) onclose()
    else dy = 0
  }

  // Maus (und Stift): an der Kopfzeile ziehen
  function down(e: PointerEvent) {
    if (e.pointerType === 'touch' || !swipeable()) return
    if (e.button !== 0 || (e.target as HTMLElement).closest('button')) return
    drag = { id: e.pointerId, y: e.clientY, t: e.timeStamp }
    samples = [{ y: e.clientY, t: e.timeStamp }]
    ;(e.currentTarget as HTMLElement).setPointerCapture(e.pointerId)
  }
  function move(e: PointerEvent) {
    if (drag?.id !== e.pointerId) return
    dy = sheetOffset(drag.y, e.clientY)
    sample(e.clientY, e.timeStamp)
  }
  function up(e: PointerEvent) {
    if (drag?.id === e.pointerId) release(e.type !== 'pointerup')
  }

  /** Finger: überall im Fenster ziehen, im Inhalt nur, wenn er ganz oben steht (lib/sheet-swipe.ts: dragStarts) */
  function fingerSwipe(popup: HTMLElement) {
    let start: { x: number; y: number; t: number; inHead: boolean; atTop: boolean } | null = null
    let decided = false
    const begin = (e: TouchEvent) => {
      if (e.touches.length !== 1 || !swipeable()) return (start = null)
      const target = e.target as HTMLElement
      const content = popup.querySelector('.content')
      const t = e.touches[0]
      start = {
        x: t.clientX,
        y: t.clientY,
        t: e.timeStamp,
        inHead: !!target.closest('.head'),
        atTop: !content?.contains(target) || content.scrollTop <= 0,
      }
      decided = false
    }
    const follow = (e: TouchEvent) => {
      if (!start || e.touches.length !== 1) return
      const t = e.touches[0]
      if (!decided) {
        decided = true
        if (!dragStarts(t.clientX - start.x, t.clientY - start.y, start.inHead, start.atTop)) return (start = null)
        drag = { id: -1, y: start.y, t: start.t }
        samples = [{ y: start.y, t: start.t }]
      }
      if (!drag) return
      // das Fenster zieht, nichts scrollt mit
      if (e.cancelable) e.preventDefault()
      dy = sheetOffset(drag.y, t.clientY)
      sample(t.clientY, e.timeStamp)
    }
    const end = (e: TouchEvent) => {
      if (start && drag) release(e.type === 'touchcancel')
      start = null
    }
    popup.addEventListener('touchstart', begin, { passive: true })
    popup.addEventListener('touchmove', follow, { passive: false })
    popup.addEventListener('touchend', end)
    popup.addEventListener('touchcancel', end)
    return () => {
      popup.removeEventListener('touchstart', begin)
      popup.removeEventListener('touchmove', follow)
      popup.removeEventListener('touchend', end)
      popup.removeEventListener('touchcancel', end)
    }
  }

  /**
   * Die Seite dahinter scrollt nicht mit: Mausrad und Finger auf dem abgedunkelten Grund oder an Kopf und Fuß des
   * Fensters tun nichts; im Inhalt scrollt nur er (overscroll-behavior: contain, auch am Ende).
   */
  function holdPage(el: HTMLElement) {
    const stop = (e: Event) => {
      if (!(e.target as HTMLElement).closest?.('.content') && e.cancelable) e.preventDefault()
    }
    el.addEventListener('wheel', stop, { passive: false })
    el.addEventListener('touchmove', stop, { passive: false })
    return () => {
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

<div class="backdrop" class:sheet data-backdrop role="presentation" onclick={onclose} in:veil out:veil={{ out: true }} style:opacity={dy ? backdropFade(dy) : undefined} {@attach holdPage}></div>
<div
  class="popup"
  class:sheet
  class:wide
  class:dragging={!!drag}
  role="dialog"
  aria-modal="true"
  aria-label={title}
  style:--drag={dy ? `${dy}px` : undefined}
  in:come
  out:go
  {@attach fingerSwipe}
  {@attach holdPage}
  {@attach restore}
>
  <!-- Griff und Kopfzeile: mit der Maus zum Wegwischen (nur am Handy-Format, siehe down); der Finger zieht überall -->
  <div class="head" role="presentation" onpointerdown={down} onpointermove={move} onpointerup={up} onpointercancel={up}>
    {#if sheet}<span class="grip" aria-hidden="true"></span>{/if}
    <h2>{title}</h2>
    <button class="icon-btn" aria-label="Schließen" onclick={onclose}><Icon name="close" /></button>
  </div>
  <div class="content">{@render children()}</div>
  {#if footer}<div class="foot">{@render footer()}</div>{/if}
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
    transform: translate(-50%, -50%);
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
  /* beim Morphen aus dem Knopf (--morph 0 → 1): Inhalt blendet in der zweiten Hälfte ein, die Haut in der Farbe
     des Knopfs verblasst in der ersten */
  .popup > :not(:global(.morph-skin)) {
    opacity: clamp(0, calc((var(--morph, 1) - 0.35) * 2.2), 1);
  }
  .popup > :global(.morph-skin) {
    position: absolute;
    inset: 0;
    z-index: 1;
    border-radius: inherit;
    pointer-events: none;
    opacity: clamp(0, calc(1 - var(--morph, 1) * 2.4), 1);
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
      transform: translate(-50%, var(--drag, 0px));
      transition: transform var(--dur-calm) var(--spring-calm);
      /* so breit wie die Tab-Leiste darunter */
      width: calc(100vw - 24px - var(--safe-left) - var(--safe-right));
      max-height: calc(100dvh - var(--tabbar-space) - var(--safe-top) - 24px);
    }
    /* beim Ziehen folgt das Fenster dem Finger ohne Verzögerung; losgelassen gleitet es zurück */
    .popup.sheet.dragging {
      transition: none;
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

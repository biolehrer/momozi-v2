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
  import { CALM, EXIT_MORPH, enter, leave, spring as springOf, still, veil, type Spring } from '../lib/motion'
  import { WAVE, edgesOf, heightFor, settle, simulate, type WaveFrame } from '../lib/jelly'
  import { BUTTON_DIM, cornerRadius, fitIndex, restIndex, HANDOFF_PX, follow as trail, funnelProfile, shapeClosed, funnelPath, funnelShapeFrom, insetShape, GLASS, FLASK, inertia, INERTIA_STILL, stretchShape, morphAt, morphBands, morphStart, type Box } from '../lib/morph'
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
   * Am Handy sitzt jedes Fenster unten über der Tab-Leiste und lässt sich wegwischen; nur Nachfragen aus einer
   * Listenzeile stehen mittig (float). Auf Tablet und PC steht es in der Mitte und lässt sich mit dem Finger ebenso
   * nach unten wegziehen.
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

  const ramp = (x: number, a: number, b: number) => Math.min(1, Math.max(0, (x - a) / (b - a)))
  const round = (x: number) => Math.round(x * 100) / 100
  const round4 = (x: number) => Math.round(x * 10000) / 10000
  /**
   * Fenster aus der Reihe (`data-fold`): Es läuft wie durch einen Trichter aus dem Knopf und wieder hinein
   * (funnelShape in lib/morph.ts). Während der Bewegung liegt darüber eine Ebene mit der Form als glatter Fläche und
   * einer Kopie des Inhalts, die ihr träge folgt; das Fenster selbst ist so lange unsichtbar.
   */
  function funnel(node: HTMLElement, from: HTMLElement, out: boolean, target?: Box): TransitionConfig {
    for (const a of running) a.cancel()
    clearTimeout(settled)
    cancelAnimationFrame(drawing)
    node.querySelector(':scope > .morph-skin')?.remove()
    node.parentElement?.querySelector(':scope > .genie')?.remove()
    const set = springsFor(node)
    const spring = out ? set.out : set.in
    const win = node.getBoundingClientRect()
    const own = getComputedStyle(node)
    const look = getComputedStyle(from)
    const winRadius = parseFloat(own.borderTopLeftRadius) || 0
    const { box: btn, radius: btnRadius } = lift(target ?? from.getBoundingClientRect(), look)
    const layer = document.createElement('div')
    layer.className = 'genie'
    layer.setAttribute('aria-hidden', 'true')
    layer.inert = true
    Object.assign(layer.style, { position: 'fixed', inset: '0', pointerEvents: 'none', zIndex: own.zIndex })
    const svgNs = 'http://www.w3.org/2000/svg'
    const svg = document.createElementNS(svgNs, 'svg')
    Object.assign(svg.style, { position: 'absolute', inset: '0', width: '100%', height: '100%', overflow: 'visible' })
    const path = document.createElementNS(svgNs, 'path')
    // die Fläche geht in Farbe und Rand vom Fenster in den Knopf über; am Ende ist sie der Knopf
    const paint = getComputedStyle(from.querySelector<HTMLElement>(':scope > .fold-skin') ?? from)
    // Zeilen einer Liste sind selbst durchsichtig: die Form nimmt dann die Fläche an, auf der sie liegen, ohne Rand,
    // sonst schiene der Knopf schon durch, bevor die Form in ihm angekommen ist
    const clear = isClear(paint.backgroundColor)
    const fill = clear ? surfaceOf(from) : paint.backgroundColor
    const edge = clear ? fill : paint.borderTopColor
    const mix = (a: string, b: string, t: number) => `color-mix(in srgb, ${a} ${round(100 - t * 100)}%, ${b})`
    path.setAttribute('stroke-width', own.borderTopWidth)
    // der Schatten des Fensters wandert mit der Form und vergeht, während sie zum Knopf wird
    // Der Schatten wird klein auf einer Leinwand gezeichnet und vergrößert: Als Filter an der SVG-Form rechnete der
    // Prozessor ihn in jedem Bild in voller Größe neu. Das war der größte Teil der Arbeit, große Fenster ruckelten
    const shade = document.createElement('canvas')
    shade.width = Math.ceil(innerWidth * SHADE_SCALE)
    shade.height = Math.ceil(innerHeight * SHADE_SCALE)
    Object.assign(shade.style, { position: 'absolute', left: '0', top: '0', width: `${innerWidth}px`, height: `${innerHeight}px` })
    const pen = shade.getContext('2d')
    const casts = shadowsOf(own.boxShadow)
    const cast = (d: string) => {
      if (!pen) return
      pen.setTransform(1, 0, 0, 1, 0, 0)
      pen.clearRect(0, 0, shade.width, shade.height)
      const form = new Path2D(d)
      // die Form selbst liegt weit links außerhalb, nur ihr Schatten fällt auf die Leinwand
      pen.setTransform(SHADE_SCALE, 0, 0, SHADE_SCALE, -FAR * SHADE_SCALE, 0)
      for (const c of casts) {
        pen.shadowColor = c.color
        pen.shadowBlur = c.blur * SHADE_SCALE
        pen.shadowOffsetX = (c.x + FAR) * SHADE_SCALE
        pen.shadowOffsetY = c.y * SHADE_SCALE
        pen.fill(form)
      }
    }
    svg.append(path)
    // der Inhalt: eine Kopie des Fensters ohne eigene Fläche
    const copy = node.cloneNode(true) as HTMLElement
    // Das echte Fenster liegt per transform an seinem Platz (etwa translate(-50%, -50%)), oft um Bruchteile eines
    // Pixels. Die Bänder mit der Kopie liegen genauso (Lage ohne transform, dann dieselbe Verschiebung), sonst rundet
    // der Browser ihre Zeilen anders, und sie rückten bei der Übergabe um einen Pixel
    const placed = new DOMMatrixReadOnly(own.transform === 'none' ? undefined : own.transform)
    const offset = placed.a === 1 && placed.d === 1 && !placed.b && !placed.c ? { x: placed.e, y: placed.f } : { x: 0, y: 0 }
    copy.removeAttribute('role')
    copy.removeAttribute('aria-modal')
    copy.classList.remove('morphing')
    Object.assign(copy.style, {
      position: 'absolute',
      inset: 'auto',
      left: '0',
      top: '0',
      width: `${win.width}px`,
      height: `${win.height}px`,
      maxHeight: 'none',
      margin: '0',
      transform: 'none',
      transformOrigin: '0 0',
      transition: 'none',
      opacity: '1',
      background: 'transparent',
      backgroundClip: 'padding-box',
      // Der Rand bleibt, nur unsichtbar: Ohne ihn lag der Inhalt (border-box) einen Pixel weiter oben links und war zwei
      // Pixel breiter als im echten Fenster und rückte bei der Übergabe sichtbar nach
      borderColor: 'transparent',
      boxShadow: 'none',
    })
    // die Beschriftung des Knopfs entsteht in der Fläche, wenn sie zum Knopf wird (und vergeht beim Öffnen darin)
    const label = from.cloneNode(true) as HTMLElement
    // Größe ohne Rundung auf ganze Pixel (offsetWidth): sonst stand die Beschriftung bis zu einen halben Pixel neben der
    // des echten Knopfs und rückte bei der Übergabe nach
    const lw = parseFloat(look.width) || from.offsetWidth
    const lh = parseFloat(look.height) || from.offsetHeight
    label.querySelector(':scope > .fold-skin')?.remove()
    label.removeAttribute('aria-haspopup')
    Object.assign(label.style, {
      position: 'absolute',
      left: `${btn.left + btn.width / 2 - lw / 2}px`,
      top: `${btn.top + btn.height / 2 - lh / 2}px`,
      width: `${lw}px`,
      height: `${lh}px`,
      margin: '0',
      background: 'transparent',
      borderColor: 'transparent',
      boxShadow: 'none',
      translate: 'none',
      scale: 'none',
      opacity: '1',
      display: '',
    })
    layer.append(shade, svg, label)
    node.parentElement?.append(layer)

    const bottomSpring = out ? set.outBottom : set.inBottom
    const total = Math.max(spring.ms, bottomSpring.ms)
    // fein vorausberechnet (alle 4 ms), damit auch Bildschirme mit 90 oder 120 Hz in jedem Bild einen eigenen Schritt
    // zeigen statt zwei gleiche
    const steps = Math.max(12, Math.round(total / 4))
    const at = (sp: Spring, i: number) => {
      const e = sp.ease(Math.min(1, (i * total) / steps / sp.ms))
      return out ? e : 1 - e
    }
    const closed = Array.from({ length: steps + 1 }, (_, i) => at(spring, i))
    // Beide Richtungen ohne Überschwingen: Beim Öffnen gleitet das Fenster weich in seine Größe, beim Schließen laufen
    // beide Kanten weich in den Knopf (kein harter Anschlag). Ein Zurückfedern am Ende wirkte billig
    const closedBottom = Array.from({ length: steps + 1 }, (_, i) => at(bottomSpring, i))
    // Beim Schließen eilt der Inhalt der Form träge voraus (er ist also immer etwas weiter im Knopf und bleibt in
    // ihr); das klingt aus, bis die Form angekommen ist, danach steht er still. Beim Öffnen wächst er genau mit der
    // Form aus dem Knopf: Hinkte er nach, käme er erst spät und zoomte am Ende noch auf
    const lag = trail(closed, total / steps)
    const landed = Math.max(1, landIndex(closed, out), landIndex(closedBottom, out))
    const inner = closed.map((c, i) => {
      // außerhalb einer Wackelreihe geht der Inhalt genau mit der Form: eilte er voraus, bliebe eine große leere Fläche
      // stehen, die hell aufblitzt
      const gap = out && slides ? Math.max(0, c - lag[i]) * (1 - smooth(ramp(i / landed, 0.5, 1))) : 0
      return Math.min(1, c + gap)
    })
    // wie weit die ganze Form zu ist, an ihrer Lage gemessen: die Kante, die noch am weitesten weg ist, zählt. Erst wenn auch die Unterkante am
    // Knopf ist, färbt sich die Fläche ganz und die Beschriftung erscheint (sonst hinge ein fertiger Knopf über einem Sack)
    // Knöpfe einer Reihe: Flasche (das Fenster hängt darunter); jede andere Zeile gleitet als Glasstück zum Fenster
    const flask = inRow ? FLASK : GLASS
    const shapeAt = (c: number, cb: number) => funnelShapeFrom(c, win, btn, winRadius, btnRadius, cb, flask)
    const plain = closed.map((c, i) => shapeAt(c, closedBottom[i]))
    const whole = plain.map((f) => shapeClosed(f, win, btn))
    // Listenzeilen: Die Form ist träge wie ein Tropfen (länger im Lauf) und kommt ohne Zurückfedern zur Ruhe. Am Knopf
    // ist sie wieder genau der Knopf, damit die Übergabe sitzt
    const drip = inRow
      ? plain.map(() => 0)
      : inertia(
          plain.map((f) => (f.top + f.bottom) / 2),
          total / steps,
          INERTIA_STILL,
        ).map((d, i) => d * (1 - ramp(whole[i], 0.8, 1)))
    const shapes = plain.map((f, i) => stretchShape(f, drip[i]))
    // der Rand der Form liegt innen wie beim echten Fenster
    const paths = shapes.map((f) => funnelPath(insetShape(f, (parseFloat(own.borderTopWidth) || 0) / 2)))
    const timing: KeyframeAnimationOptions = { duration: total, easing: 'linear', fill: 'both' }
    // Der Inhalt verformt sich mit der Form: in waagerechte Bänder geschnitten, jedes so breit wie die Form auf seiner
    // Höhe (oben schmal wie der Hals, unten breit). Ein starres Rechteck ragte oben seitlich aus der Form heraus
    // so weit bleibt der Inhalt seitlich vom Rand der Form weg (ihr Rand selbst)
    const inset = parseFloat(own.borderTopWidth) || 0
    const inside = inner.map((c, i) => stretchShape(shapeAt(c, Math.max(c, closedBottom[i])), drip[i]))
    // Alles in der Ebene (Form, Inhalt, Beschriftung) wird im selben Bild aus demselben Schritt gezeichnet. Liefe der
    // Inhalt als eigene Animation, eilte er der Form voraus, sobald das Zeichnen einmal ein Bild hinterherkommt, und
    // ragte über ihren Rand
    const base = `translate(${offset.x}px, ${offset.y}px)`
    // in so viele waagerechte Bänder wird der Inhalt geschnitten, wenn er sich mit der Form verformt (je nach Gerät)
    const nav = navigator as Navigator & { deviceMemory?: number }
    const BANDS = morphBands(win.height, nav.hardwareConcurrency || 8, nav.deviceMemory ?? 8)
    const bands = Array.from({ length: BANDS }, (_, b) => {
      // Jedes Band ist ein Streifen, der nur seinen Teil der Kopie zeigt. Er wird auf seine eigene Größe gerastert:
      // Als ganze, beschnittene Kopie rasterte jedes Band das ganze Fenster, bei großen Fenstern mit Bildern
      // (Rollen) kam das Zeichnen nicht mehr mit. Der Drehpunkt bleibt die obere linke Ecke des Fensters, so
      // rechnet jedes Band wie das ganze Fenster
      // Die Bänder überlappen um mindestens einen halben Pixel, damit keine Haarlinie zwischen ihnen durchscheint. Sie
      // beginnen ganze Pixel unter der Oberkante: So rundet der Browser jedes Band und seinen Teil der Kopie wie das
      // echte Fenster
      const y0 = Math.max(0, Math.floor((win.height * b) / BANDS - 0.5))
      const y1 = Math.min(win.height, (win.height * (b + 1)) / BANDS + 0.5)
      const band = document.createElement('div')
      Object.assign(band.style, {
        position: 'absolute',
        left: `${win.left - offset.x}px`,
        top: `${win.top - offset.y + y0}px`,
        width: `${win.width}px`,
        height: `${y1 - y0}px`,
        overflow: 'hidden',
        transformOrigin: `0 ${-y0}px`,
        willChange: 'transform, opacity',
      })
      const part = b ? (copy.cloneNode(true) as HTMLElement) : copy
      part.style.top = `${-y0}px`
      band.append(part)
      label.before(band)
      const frames = inside.map((fi, i) => {
        // nie über die sichtbare Form hinaus: oben, unten und an jeder Seite gilt die engere der beiden Formen
        const f = shapes[i]
        const top = Math.max(fi.top, f.top)
        const bottom = Math.max(top + 1, Math.min(fi.bottom, f.bottom))
        const sy = (bottom - top) / win.height
        const y = top + ((b + 0.5) / BANDS) * (bottom - top)
        const seen = funnelProfile(f, (y - f.top) / Math.max(1, f.bottom - f.top))
        const mine = funnelProfile(fi, (y - fi.top) / Math.max(1, fi.bottom - fi.top))
        // der Abstand zum Rand wächst erst mit der Verformung: als fertiges Fenster liegt der Inhalt genau wie im echten
        const half = Math.max(0, Math.min(seen.half, mine.half) - inset * smooth(ramp(whole[i], 0, 0.15)))
        // Außerhalb einer Reihe geht der Inhalt mit der Form, aber gedämpft: Wird sie schmaler, folgt er ganz; wird
        // sie breiter, als er hoch ist, zieht er sich nur ein Stück mit (ganz mitgezogen wirkte er aus einer breiten
        // Zeile zerrissen, gar nicht mitgezogen wie ein Bild, das nur kleiner wird). Er sitzt mittig in der Form
        const full = (2 * half) / win.width
        const sx = inRow ? full : Math.min(full, sy * Math.max(1, full / sy) ** STRETCH)
        const tx = inRow ? seen.x - half - win.left : seen.x - (sx * win.width) / 2 - win.left
        const ty = top - win.top
        // Liegt der Inhalt (fast) wie im echten Fenster, steht er genau so: Schon ein Hauch Skalierung ließ den Browser
        // die Schrift neu abtasten, sie wirkte weicher und wurde bei der Übergabe sichtbar schärfer
        const off = Math.max(Math.abs(tx), Math.abs(tx + (sx - 1) * win.width), Math.abs(ty), Math.abs(ty + (sy - 1) * win.height))
        if (off <= HANDOFF_PX) return base
        return `${base} translate(${round(tx)}px, ${round(ty)}px) scale(${round4(sx)}, ${round4(sy)})`
      })
      return { band, frames, part }
    })
    // beim Öffnen gleich zu sehen, noch klein im Knopf, statt später einzublenden
    // Ein einzelner Knopf liegt oft weit vom Fenster (am Handy unten) und ist so breit wie es: Dort vergeht der Inhalt
    // erst, wenn die ganze Form klein wird, sonst bliebe eine leere Fläche stehen
    const fades = inner.map((c, i) =>
      String(round(out ? (slides ? 1 - ramp(c, 0.4, 0.72) : 1 - ramp(whole[i], 0.55, 0.85)) : 1 - ramp(c, 0.82, 0.97))),
    )
    const labels = whole.map((c) => ({ transform: `scale(${round(0.6 + 0.4 * ramp(c, 0.6, 1))})`, opacity: String(round(ramp(c, 0.8, 0.98))) }))
    label.style.willChange = 'transform, opacity'
    let shadeOff = steps + 1
    let resting = false
    const frames0 = bands[0].frames
    const paintAt = (k: number) => {
      const t = ramp(whole[k], 0.5, 1)
      path.setAttribute('d', paths[k])
      if (shade.style.opacity !== '0') cast(paths[k])
      // sobald das echte Fenster darunter liegt, wirft es den Schatten selbst (sonst läge er kurz doppelt)
      shade.style.opacity = k >= shadeOff ? '0' : String(round(inRow ? 1 - ramp(whole[k], 0.4, 0.95) : 1 - smooth(ramp(whole[k], 0.15, 0.9))))
      // Rand und Schatten kommen außerhalb einer Reihe erst allmählich, wenn die Form schon Fenster ist: Eine helle
      // Randlinie hob sich sonst gleich am Knopf hart von einer farbigen Fläche ab
      if (!slides) path.style.strokeOpacity = String(round(1 - smooth(ramp(whole[k], 0.1, 0.65))))
      path.style.fill = mix(own.backgroundColor, fill, t)
      path.style.stroke = mix(own.borderTopColor, edge, t)
      for (const { band, frames } of bands) {
        band.style.transform = frames[k]
        band.style.opacity = fades[k]
      }
      // Steht der Inhalt unverformt, ist er keine eigene Ebene mehr: Dann zeichnet der Browser ihn wie das echte Fenster.
      // Als eigene Ebene stand die Schrift zeilenweise bis zu einem Pixel anders und rückte bei der Übergabe nach
      const still = frames0[k] === base
      if (still !== resting) {
        resting = still
        for (const { band, part } of bands) {
          band.style.willChange = still ? 'auto' : 'transform, opacity'
          // auf deckendem Grund zeichnet der Browser Schrift wie im echten Fenster, auf durchsichtigem kräftiger
          part.style.backgroundColor = still ? own.backgroundColor : 'transparent'
        }
      }
      label.style.transform = labels[k].transform
      label.style.opacity = labels[k].opacity
    }
    paintAt(0)
    // Übergabe ohne Überblenden: Beim Schließen ist die Fläche in dem Moment, in dem sie zum ersten Mal ganz im Knopf
    // ist, genau der Knopf; dort verschwindet die Ebene, und der echte Knopf steht an ihrer Stelle. Beim Öffnen
    // übernimmt das Fenster, sobald die Form steht. Ebene und Fenster wechseln im selben Bild (beide Animationen laufen
    // auf derselben Uhr; ein Zeitgeber kann ein Bild daneben liegen und ließ das Fenster aufblitzen)
    from.style.opacity = ''
    const handoff = Math.min(0.999, (out ? fitIndex(shapes, btn) : restIndex(shapes, win)) / steps)
    const swap = (a: number, b: number, at = handoff) => [
      { opacity: a, offset: 0 },
      { opacity: a, offset: at },
      { opacity: b, offset: Math.min(1, at + 0.001) },
      { opacity: b, offset: 1 },
    ]
    // Das echte Fenster (beim Schließen der Knopf) wird schon etwas früher sichtbar, noch verdeckt von der Ebene. So
    // ist es fertig gezeichnet, wenn die Ebene verschwindet: Am Handy fehlte es sonst ein Bild lang
    const early = Math.max(0, handoff - 100 / total)
    if (!out) shadeOff = Math.floor(early * steps) + 1
    // die Uhr der Ebene: nach ihr wird gezeichnet
    const clock = layer.animate(swap(1, 0), timing)
    const draw = () => {
      const t = Number(clock.currentTime ?? 0)
      paintAt(Math.min(steps, Math.max(0, Math.round((t / total) * steps))))
      if (t < total && clock.playState !== 'finished') drawing = requestAnimationFrame(draw)
    }
    drawing = requestAnimationFrame(draw)
    // Der Knopf ist das Fenster: Er ist fort, solange es offen ist, und steht wieder da, wenn die Fläche zu ihm wird
    const fade = from.animate(out ? swap(0, 1, early) : [{ opacity: 0 }, { opacity: 0 }], timing)
    running = [clock, node.animate(out ? [{ opacity: 0 }, { opacity: 0 }] : swap(0, 1, early), { ...timing, fill: out ? 'forwards' : 'none' }), fade]
    clock.finished.then(
      () => {
        cancelAnimationFrame(drawing)
        fade.cancel()
        // die unsichtbare Ebene erst etwas später abbauen, nicht im selben Bild, in dem die Animationen enden
        layer.style.display = 'none'
        setTimeout(() => layer.remove(), 300)
      },
      () => {},
    )
    return { duration: total }
  }
  let drawing = 0
  /** wie stark der Inhalt einer Listenzeile der Breite der Form folgt (0 gar nicht, 1 ganz) */
  const STRETCH = 0.6
  /**
   * Eckige Zeilen einer Liste: Die Form löst sich als abgerundetes Stück etwas innerhalb der Zeile (wie eine
   * markierte Zeile), statt als hartes Rechteck von Rand zu Rand; beim Schließen fließt sie dorthin zurück
   */
  function lift(b: DOMRect | Box, look: CSSStyleDeclaration) {
    const radius = cornerRadius(look.borderTopLeftRadius, b.width, b.height)
    if (inRow || radius >= 8) return { box: b, radius }
    const dx = Math.min(8, b.width * 0.03)
    const dy = Math.min(4, b.height * 0.08)
    const box = { left: b.left + dx, top: b.top + dy, width: b.width - 2 * dx, height: b.height - 2 * dy }
    return { box, radius: Math.min(box.height / 2, 16) }
  }
  const isClear = (color: string) => /rgba\(.*,\s*0\)|transparent/.test(color)
  /** die erste deckende Hintergrundfarbe vom Element aufwärts */
  function surfaceOf(el: HTMLElement) {
    for (let e: HTMLElement | null = el; e; e = e.parentElement) {
      const c = getComputedStyle(e).backgroundColor
      if (!isClear(c)) return c
    }
    return getComputedStyle(document.body).backgroundColor
  }
  /** das erste Bild, in dem eine Kante ganz angekommen ist (offen: 0, zu: 1) */
  function landIndex(values: number[], out: boolean) {
    const i = values.findIndex((c) => (out ? c >= 1 : c <= 0))
    return i < 0 ? values.length - 1 : i
  }
  const smooth = (x: number) => x * x * (3 - 2 * x)
  /** box-shadow (auch mehrere Lagen) als filter: drop-shadow, für Flächen ohne Kasten */
  /** Größe der Leinwand für den Schatten im Fenster-Morph, gemessen am Bildschirm (er ist ohnehin weich) */
  const SHADE_SCALE = 0.5
  /** so weit links außerhalb liegt die Form, deren Schatten auf die Leinwand fällt */
  const FAR = 20000
  /** die Schatten eines box-shadow einzeln: Versatz, Weichheit, Farbe */
  function shadowsOf(box: string) {
    if (!box || box === 'none') return []
    return box
      .split(/,(?![^(]*\))/)
      .filter((layer) => !/\binset\b/.test(layer))
      .map((layer) => {
        const color = layer.match(/(rgba?|hsla?|color|oklch|lab)\([^)]*\)|#[0-9a-f]+/i)?.[0] ?? 'rgb(0 0 0 / 0.2)'
        const [x = 0, y = 0, blur = 0] = layer.replace(color, '').trim().split(/\s+/).map((v) => parseFloat(v) || 0)
        return { x, y, blur, color }
      })
  }

  /** wann das Fenster beim Schließen ganz im Knopf ist: wenn beide Kanten zum ersten Mal angekommen sind */
  function foldArrival(set: { out: Spring; outBottom: Spring } = FOLD) {
    const a = arrival(set.out)
    const b = arrival(set.outBottom)
    return a.ms >= b.ms ? a : b
  }
  function morph(node: HTMLElement, from: HTMLElement, out: boolean, fold = false, target?: Box): TransitionConfig {
    if (fold) return funnel(node, from, out, target)
    for (const a of running) a.cancel()
    node.parentElement?.querySelector(':scope > .genie')?.remove()
    clearTimeout(settled)
    node.querySelector(':scope > .morph-skin')?.remove()
    const inner = node.querySelector<HTMLElement>(':scope > .inner')
    const own = getComputedStyle(node)
    const base = own.transform === 'none' ? '' : own.transform
    // ein gezogenes Fenster ist etwas kleiner (dragScale); Verschiebungen nach base wirken mit dieser Größe
    const k = base ? new DOMMatrixReadOnly(base).a || 1 : 1
    const b = target ?? from.getBoundingClientRect()
    const look = getComputedStyle(from)
    // während die Reihe schwingt, trägt eine eigene Haut die Farbe des Knopfs (slideRow)
    const paint = getComputedStyle(from.querySelector<HTMLElement>(':scope > .fold-skin') ?? from)
    const start = morphStart(b, node.getBoundingClientRect(), cornerRadius(look.borderTopLeftRadius, b.width, b.height), parseFloat(own.borderTopLeftRadius) || 0)
    // Haut in der Farbe des Knopfs: deckt am Anfang das Fenster, verblasst, während es wächst
    const skin = document.createElement('span')
    skin.className = 'morph-skin'
    if (!isClear(paint.backgroundColor)) skin.style.background = paint.backgroundColor
    node.append(skin)
    node.classList.add('morphing')
    // der Knopf bleibt stehen und tritt gedämpft zurück, bis das Fenster in ihn zurückläuft
    from.style.opacity = out ? '' : String(BUTTON_DIM)

    const spring = out ? EXIT_MORPH : CALM
    const steps = Math.max(12, Math.round(spring.ms / 16))
    const frames = Array.from({ length: steps + 1 }, (_, i) => {
      const e = spring.ease(i / steps)
      return morphAt(out ? 1 - e : e, start, BUTTON_DIM)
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
      if (origin) origin.style.opacity = origin.style.display = ''
      gap?.anim.cancel()
      gap = null
    }
  }
  /**
   * Kleine Fenster aus einem Knopf der Kopfzeile (Stufe, Serie, XP) hängen auf Tablet und PC direkt unter ihm, wie ein
   * Popover, statt in der Mitte zu stehen: dort wachsen sie aus ihm heraus. Am Handy sitzen sie wie alle unten.
   */
  let anchor = $state<{ x: number; y: number } | null>(null)
  function place(node: HTMLElement, from: HTMLElement) {
    if (wide || !from.closest('.header') || (swipeable() && !from.closest('[data-fold]'))) return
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
  /**
   * Am Handy steht eine Nachfrage aus einer Listenzeile mittig über dem Inhalt statt unten an der Tab-Leiste: So
   * sieht man die Liste darunter nachrücken, und der Weg aus der Zeile ist kurz. Wegwischen geht weiter.
   */
  function float(node: HTMLElement, from: HTMLElement) {
    if (!swipeable() || !from.closest('.list-item') || from.closest('.header, [data-fold]')) return
    node.style.transition = 'none'
    node.classList.add('floating')
    void getComputedStyle(node).transform
    node.style.transition = ''
  }
  /**
   * Knöpfe in einer Reihe mit `data-fold` (Stufe, Serie, XP im Lernpfad): Der gedrückte Knopf wird ganz zum Fenster und
   * verschwindet aus der Reihe, die anderen rutschen federnd in seine Lücke; beim Schließen öffnet sich die Lücke wieder
   * und das Fenster läuft hinein. Das Fenster hängt dann auch am Handy oben unter der Reihe.
   */
  /**
   * Feder ohne ihr langes Auslaufen: endet, sobald sie bis auf ein halbes Prozent am Ziel ist, und legt den Rest
   * unmerklich drauf. So landet das Fenster weich im Knopf, ohne am Ende noch sichtbar nachzukriechen
   */
  function trimmed(sp: Spring): Spring {
    const n = 400
    let p = 1
    for (let i = 1; i <= n; i++)
      if (sp.ease(i / n) >= 0.995) {
        p = i / n
        break
      }
    const end = sp.ease(p)
    return { ms: Math.round(sp.ms * p), ease: (x) => (x >= 1 ? 1 : Math.min(1, sp.ease(x * p) / end)) }
  }
  /** Federn als [Dauer, Nachschwingen]: herein, hinaus, Unterkante herein, Unterkante hinaus */
  type Raw = readonly (readonly [number, number])[]
  /**
   * Fenster der Kopfzeile: ohne Nachschwingen. Die Dauern sind so gewählt, dass das Fenster so früh da ist wie vorher
   * mit Überschwingen (95 % nach gut 0,25 s)
   */
  const FOLD_RAW: Raw = [[0.34, 0], [0.3, 0], [0.38, 0], [0.34, 0]]
  /** die Federn eines Satzes, um `k` gedehnt */
  function springSet([i, o, ib, ob]: Raw, k = 1) {
    return {
      in: springOf(i[0] * k, i[1]),
      out: trimmed(springOf(o[0] * k, o[1])),
      inBottom: springOf(ib[0] * k, ib[1]),
      outBottom: trimmed(springOf(ob[0] * k, ob[1])),
    }
  }
  /** die Unterkante des Fensters läuft etwas länger als die Oberkante; `slide` ist die Welle der Knopfreihe */
  const FOLD = { ...springSet(FOLD_RAW), slide: springOf(0.42, 0.35) }
  /**
   * Fenster aus Listenzeilen laufen weicher: etwas längere Federn, damit Form, Inhalt und das Nachrücken der Liste als
   * eine ruhige Bewegung wirken
   */
  const SOFT_RAW: Raw = [[0.38, 0], [0.36, 0], [0.42, 0], [0.4, 0]]
  const SOFT = springSet(SOFT_RAW)

  /**
   * Große Fenster laufen mit länger gedehnten Federn: Bei gleicher Dauer legten sie je Bild viel mehr Weg zurück als die
   * kleinen Fenster der Kopfzeile und wirkten ruckelig, als liefen sie mit weniger Bildern. So bleibt der Weg je Bild
   * ähnlich (wie bei Apple: Großes bewegt sich gemächlicher). Kopfzeile und kleine Fenster bleiben unverändert
   */
  const SIZE_REF = 640
  const SIZE_MAX = 1.4
  const sizedSets = new Map<string, typeof SOFT>()
  function sized(raw: Raw, k: number) {
    const key = `${raw === FOLD_RAW ? 'fold' : 'soft'}${k}`
    let set = sizedSets.get(key)
    if (!set) sizedSets.set(key, (set = springSet(raw, k)))
    return set
  }
  /** die Federn für das Fenster `node`: die Reihe der Kopfzeile wie immer, sonst nach Größe gedehnt */
  function springsFor(node: HTMLElement) {
    if (slides) return FOLD
    const k = Math.round(Math.min(SIZE_MAX, Math.max(1, Math.sqrt(Math.hypot(node.offsetWidth, node.offsetHeight) / SIZE_REF))) * 20) / 20
    return k === 1 ? (inRow ? FOLD : SOFT) : sized(inRow ? FOLD_RAW : SOFT_RAW, k)
  }
  let folding = false
  /** so viel der Verformung macht die Schrift mit; den Rest trägt nur die Form */
  const TEXT_GIVE = 0.3
  const give = (v: number) => 1 + TEXT_GIVE * (v - 1)
  const FPS = 60
  const frameMs = (ms: number) => Math.round((ms * FPS) / 1000) * (1000 / FPS)
  /** wann eine Feder zum ersten Mal am Ziel ist (ms) und wie schnell sie dort ist (Anteil des Wegs je s) */
  function arrival(sp: Spring) {
    const n = 400
    for (let i = 1; i <= n; i++) {
      const e = sp.ease(i / n)
      if (e >= 0.995) return { ms: (sp.ms * i) / n, rate: ((e - sp.ease((i - 1) / n)) * n * 1000) / sp.ms }
    }
    return { ms: sp.ms, rate: 0 }
  }
  /**
   * Sitzt der Knopf am Rand der Reihe, hinterlässt er keine Lücke. Dann zieht das Fenster den Nachbarn beim Ablösen
   * und beim Zurückfließen mit: ein kurzer weicher Zug (px/s², ms), so kräftig wie sonst eine Lücke, in eine etwas
   * weniger gedämpfte Kette, damit die Welle nachschwingt und zur anderen Seite hin abklingt.
   */
  const EDGE_PULL = { force: 24000, ms: 100 }
  /**
   * Zug beim Zurückfließen: folgt dem Tempo des Fensters (schnell am Anfang, ausklingend bis zur Landung) und gibt dem
   * Nachbarn insgesamt so viel Schwung (px/s) wie der Zug beim Ablösen.
   */
  function drawAlong(ms: number) {
    const sp = FOLD.outBottom
    const n = 60
    const end = Math.min(1, ms / sp.ms)
    const curve = Array.from({ length: n + 1 }, (_, i) => {
      const a = (i / n) * end
      return Math.max(0, sp.ease(Math.min(1, a + 0.002)) - sp.ease(Math.max(0, a - 0.002)))
    })
    const top = Math.max(...curve) || 1
    const shape = curve.map((v, i) => (i === n ? 0 : v / top))
    const mean = shape.reduce((a, b) => a + b, 0) / shape.length
    return { ms, curve: shape, force: 2000 / ((ms / 1000) * mean) }
  }
  const EDGE_WAVE = { ...WAVE, dHome: 12, dGap: 10, dBody: 7 }
  /** Aufschwung beim Öffnen, bis das Fenster sich vom Knopf gelöst hat (Anteil seines Wegs) */
  const LIFT = 0.25
  function liftMs(sp: Spring) {
    const n = 200
    for (let i = 1; i <= n; i++) if (sp.ease(i / n) >= LIFT) return (sp.ms * i) / n
    return 0
  }
  /**
   * Der Knopf bekommt eine eigene Haut (Hintergrund, Rand, Ecken), die sich verformen darf, während die Schrift
   * darin nur ein wenig nachgibt. Gibt das Aufräumen zurück.
   */
  function skin(e: HTMLElement) {
    e.querySelector(':scope > .fold-skin')?.remove()
    const cs = getComputedStyle(e)
    const s = document.createElement('span')
    s.className = 'fold-skin'
    const bw = cs.borderTopWidth
    Object.assign(s.style, {
      position: 'absolute',
      inset: `-${bw}`,
      zIndex: '-1',
      pointerEvents: 'none',
      borderRadius: cs.borderTopLeftRadius,
      background: cs.backgroundColor,
      border: `${bw} ${cs.borderTopStyle} ${cs.borderTopColor}`,
      boxShadow: cs.boxShadow,
    })
    // ohne Übergang: Knöpfe blenden Farben sonst über (app.css), und Haut und Knopf wären kurz doppelt oder halb da
    e.style.transition = 'none'
    if (cs.position === 'static') e.style.position = 'relative'
    e.style.isolation = 'isolate'
    e.style.background = 'transparent'
    e.style.borderColor = 'transparent'
    e.style.boxShadow = 'none'
    e.prepend(s)
    return s
  }
  function unskin(e: HTMLElement) {
    if (!e.querySelector(':scope > .fold-skin')) return
    e.querySelector(':scope > .fold-skin')?.remove()
    for (const k of ['position', 'isolation', 'background', 'borderColor', 'boxShadow'] as const) e.style[k] = ''
    void getComputedStyle(e).backgroundColor
    e.style.transition = ''
  }
  /** Bilder der Kette auf einen Knopf (Lage, ein wenig Schrift) und seine Haut (die eigentliche Verformung) legen */
  function play(e: HTMLElement, frames: WaveFrame[], i: number, delay: number) {
    for (const a of e.getAnimations()) if ((a as Animation & { fold?: boolean }).fold) a.cancel()
    const s = skin(e)
    const timing: KeyframeAnimationOptions = { duration: ((frames.length - 1) * 1000) / FPS, delay, easing: 'linear', fill: 'backwards' }
    const body = e.animate(
      frames.map((f) => ({ translate: `${f.x[i]}px 0`, scale: `${give(f.sx[i])} ${give(heightFor(f.sx[i]))}` })),
      timing,
    )
    const hide = s.animate(
      frames.map((f) => ({ scale: `${f.sx[i] / give(f.sx[i])} ${heightFor(f.sx[i]) / give(heightFor(f.sx[i]))}` })),
      timing,
    )
    ;(body as Animation & { fold?: boolean }).fold = true
    body.onfinish = () => unskin(e)
    body.oncancel = () => {
      hide.cancel()
      unskin(e)
    }
  }
  /**
   * Die Reihe (Knöpfe mit `data-fold`) als eine weiche Kette (lib/jelly.ts), durch die der Stoß vom Knopf `el` als
   * Welle läuft, am Ursprung stark, nach außen schwächer.
   * - Öffnen: `el` wird zum Fenster. Seine Lücke bleibt offen, bis das Fenster sich gelöst hat, dann zieht sie die
   *   Nachbarn hinein, den nächsten zuerst.
   * - Schließen (`back`): Die Nachbarn weichen auseinander, bis die Lücke so breit ist wie der Knopf. Genau wenn das
   *   Fenster dort ankommt, ist er fertig da und steht still; sein Aufprall läuft als Welle zu den Nachbarn hinaus.
   *   Gibt die Lage zurück, in die das Fenster laufen soll.
   */
  function slideRow(el: HTMLElement, change: () => void, back?: { landing: number; rate: number; width: number }) {
    const all = [...(el.parentElement?.children ?? [])].filter((c): c is HTMLElement => c instanceof HTMLElement)
    const shown = () => all.filter((e) => e.getClientRects().length)
    const span = (e: HTMLElement) => ({ left: e.offsetLeft, width: e.offsetWidth })
    for (const e of all) for (const a of e.getAnimations()) if ((a as Animation & { fold?: boolean }).fold) a.cancel()
    const was = new Map(shown().map((e) => [e, span(e)]))
    const before = shown()
    change()
    const items = shown()
    const layout = items.map(span)
    const ends = (l: HTMLElement[]) => {
      const r = l.map(span)
      return [r[0]?.left ?? 0, (r.at(-1)?.left ?? 0) + (r.at(-1)?.width ?? 0)]
    }
    const [l0, r0] = ends(before)
    const [l1, r1] = ends(items)
    const walls = { wallLeft: Math.abs(l1 - l0) < 0.5, wallRight: Math.abs(r1 - r0) < 0.5 }
    if (!back) {
      const start = edgesOf(items.map((e) => was.get(e)!))
      const vel = start.map(() => 0)
      // Die Nachbarn rutschen in die Lücke, sobald das Fenster sich gelöst hat. Hinterlässt der Knopf keine (am Rand,
      // an dem die Reihe hängt), zieht er seinen Nachbarn gleich mit dem Fenster so kräftig in seinen Platz, wie es
      // sonst die Lücke täte
      const from = before.indexOf(el)
      const stays = start.every((p, j) => Math.abs(p - edgesOf(layout)[j]) < 0.5)
      const edge = stays && items.length > 0 && (from === 0 || from === before.length - 1)
      const tug = from === 0 ? { edge: 0, force: -EDGE_PULL.force } : { edge: 2 * items.length - 1, force: EDGE_PULL.force }
      const pulls = edge ? [{ ...tug, ms: EDGE_PULL.ms }] : []
      const { frames } = simulate(layout, layout, { pos: start, vel }, { ...walls, pulls }, edge ? EDGE_WAVE : WAVE)
      settle(frames)
      items.forEach((e, i) => play(e, frames, i, edge ? 0 : frameMs(liftMs(FOLD.in))))
      return
    }
    // Die Nachbarn öffnen die Lücke, bis das Fenster ankommt; es landet als fertiger Knopf an seinem Platz. Der Knopf
    // selbst bewegt sich danach nicht mehr, nur sein Aufprall läuft als Welle zu den Nachbarn hinaus.
    const at = items.indexOf(el)
    const w = layout[at].width
    const sibs = items.filter((e) => e !== el)
    const sibLayout = sibs.map(span)
    const landing = frameMs(back.landing)
    // das Fenster landet weich, die Nachbarn bekommen trotzdem einen sanften Stoß, damit die Reihe als Ganzes nachgibt.
    // Am Rand gibt es keine Lücke, die sich öffnen könnte: Dort nimmt das zurückfließende Fenster den Nachbarn mit,
    // so kräftig wie beim Ablösen
    const gapless = sibs.every((e, j) => Math.abs(was.get(e)!.left - sibLayout[j].left) < 0.5)
    const edge = gapless && items.length > 1 && (at === 0 || at === items.length - 1)
    const along = drawAlong(landing)
    const tug = { ...along, edge: at === 0 ? 0 : 2 * sibs.length - 1, force: at === 0 ? -along.force : along.force }
    const one = simulate(
      sibLayout,
      sibLayout,
      { pos: edgesOf(sibs.map((e) => was.get(e)!)), vel: sibs.map(() => [0, 0]).flat() },
      { ...walls, ms: landing, pulls: edge ? [tug] : [] },
      edge ? EDGE_WAVE : WAVE,
    )
    const kick = edge ? 0 : Math.min(160, Math.max(80, (back.width - w) * back.rate * 0.08))
    const pos = [...one.end.pos.slice(0, 2 * at), layout[at].left, layout[at].left + w, ...one.end.pos.slice(2 * at)]
    const vel = [...one.end.vel.slice(0, 2 * at), 0, 0, ...one.end.vel.slice(2 * at)]
    if (at > 0) vel[2 * at - 1] -= kick
    if (at < items.length - 1) vel[2 * at + 2] += kick
    // läuft der Zug bei der Landung noch, geht er in der Reihe mit dem gelandeten Knopf weiter
    const rest = { ...tug, edge: at === 0 ? 2 : 2 * at - 1, delay: -landing }
    const pulls = edge ? [rest] : []
    const two = simulate(layout, layout, { pos, vel }, { ...walls, pinned: at, pulls }, edge ? EDGE_WAVE : WAVE)
    settle(two.frames)
    sibs.forEach((e) => {
      const i = items.indexOf(e)
      const j = sibs.indexOf(e)
      play(e, [...one.frames.map((f) => ({ x: [f.x[j]], sx: [f.sx[j]] })), ...two.frames.slice(1).map((f) => ({ x: [f.x[i]], sx: [f.sx[i]] }))], 0, 0)
    })
    const r = el.getBoundingClientRect()
    return { left: r.left, top: r.top, width: r.width, height: r.height }
  }
  /** Knopf in einer Reihe (`data-fold`): die Nachbarn rutschen als Feder-Kette in seine Lücke (slideRow) */
  let inRow = false
  let slides = false
  /**
   * Eine Zeile, die zum Fenster wird, gibt ihren Platz frei: Ihr Außenabstand wird weich negativ, so rückt alles danach
   * in einem Stück nach, auch der Rest der Seite. Das beginnt mit dem Lösen der Form und läuft etwas länger als sie,
   * mit einem Hauch Nachschwingen. Beim Schließen öffnet sich der Platz wieder, bis das Fenster ankommt.
   */
  const GAP = { close: springOf(0.56, 0.1), open: springOf(0.4, 0) }
  let gap: { el: HTMLElement; size: number; anim: Animation } | null = null
  function marginFrames(sp: Spring, from: number, to: number) {
    const n = Math.max(12, Math.round(sp.ms / 16))
    return Array.from({ length: n + 1 }, (_, i) => ({ marginBottom: `${round(from + (to - from) * sp.ease(i / n))}px` }))
  }
  function closeGap(o: HTMLElement) {
    // nur Zeilen einer Liste untereinander; andere Knöpfe (etwa im Kopf der Rolle) lassen ihren Platz stehen, sonst
    // verrutscht alles um sie herum
    const p = o.parentElement && getComputedStyle(o.parentElement)
    if (!o.classList.contains('list-item') || o.closest('.header') || (p && /flex/.test(p.display) && p.flexDirection.startsWith('row'))) return
    const size = o.offsetHeight + (parseFloat(getComputedStyle(o.parentElement ?? o).rowGap) || 0)
    const base = parseFloat(getComputedStyle(o).marginBottom) || 0
    const anim = o.animate(marginFrames(GAP.close, base, base - size), {
      duration: GAP.close.ms,
      delay: liftMs(SOFT.in) / 2,
      easing: 'linear',
      fill: 'forwards',
    })
    gap = { el: o, size, anim }
  }
  function openGap(ms: number) {
    if (!gap) return
    const { el, size, anim } = gap
    gap = null
    anim.cancel()
    const base = parseFloat(getComputedStyle(el).marginBottom) || 0
    const d = Math.max(120, ms)
    el.animate(marginFrames({ ...GAP.open, ms: d }, base - size, base), { duration: d, easing: 'linear' })
  }
  let shown: ReturnType<typeof setTimeout> | undefined
  function come(node: HTMLElement) {
    origin = opener()
    // jeder Knopf wird ganz zu seinem Fenster und fließt beim Schließen wieder hinein
    folding = !!origin && !still()
    // `data-flask`: fließt wie die Knöpfe einer Reihe aus dem Knopf, ohne dass die Nachbarn nachrücken
    inRow = !!origin?.closest('[data-fold], [data-flask]')
    slides = !!origin?.closest('[data-fold]')
    if (origin) {
      place(node, origin)
      float(node, origin)
    }
    if (origin && folding) {
      const t = morph(node, origin, false, true)
      const o = origin
      clearTimeout(shown)
      if (slides) slideRow(o, () => (o.style.display = 'none'))
      else if (inRow) o.style.opacity = '0'
      // Eine Zeile bleibt als leerer Platz in der Liste stehen (nichts rückt nach), bis das Fenster zurückfließt
      else {
        o.style.opacity = '0'
        closeGap(o)
      }
      return t
    }
    if (origin && !still()) return morph(node, origin, false)
    if (swipeable()) return enter(node, { y: 'calc(100% + 120px)', opacity: 1 })
    return enter(node, { y: 16, scale: 0.92 })
  }
  function go(node: HTMLElement) {
    if (folding && origin?.isConnected && slides) {
      const o = origin
      const land = foldArrival()
      const box = slideRow(o, () => (o.style.display = ''), { landing: land.ms, rate: land.rate, width: node.offsetWidth })
      if (box && box.width && box.top + box.height > 0 && box.top < innerHeight) return morph(node, o, true, true, box)
    }
    if (folding && origin?.isConnected) {
      // die Zeile kommt zurück, wenn die Fläche zu ihr geworden ist (funnel); ihr Platz öffnet sich bis dahin
      openGap(foldArrival(springsFor(node)).ms)
      const b = origin.getBoundingClientRect()
      if (b.width && b.bottom > 0 && b.top < innerHeight) return morph(node, origin, true, true)
    }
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
          // seitlich gehört der Finger Leisten mit Tropfen (lib/glide.ts) und Flächen, die selbst seitlich scrollen
          scrollsSideways: !!target.closest('[data-liquid]') || scrollsSideways(target, popup),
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
  /* mittig über dem Inhalt, nicht über dem ganzen Bildschirm: neben der Seitenleiste rückte es sonst zu ihr hin */
  .popup {
    position: fixed;
    z-index: 41;
    left: calc(50% + var(--nav-w) / 2);
    top: 50%;
    transform: translate(calc(-50% + var(--drag-x, 0px)), calc(-50% + var(--drag-y, 0px))) scale(var(--drag-s, 1));
    transition: transform var(--dur-calm) var(--spring-calm);
    width: min(520px, calc(100vw - var(--nav-w) - 32px));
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
    width: min(420px, calc(100vw - var(--nav-w) - 32px));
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
    /* aus einer Knopfreihe oben (data-fold): bleibt oben unter ihr */
    .popup.sheet.anchored {
      top: var(--ay);
      bottom: auto;
      max-height: calc(100dvh - var(--ay) - var(--tabbar-space) - 16px);
    }
    /* Nachfrage aus einer Listenzeile (float): mittig über dem Inhalt */
    .popup.sheet:global(.floating) {
      top: calc((100dvh - var(--tabbar-space) + var(--safe-top)) / 2);
      bottom: auto;
      transform: translate(calc(-50% + var(--drag-x, 0px)), calc(-50% + var(--drag-y, 0px))) scale(var(--drag-s, 1));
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

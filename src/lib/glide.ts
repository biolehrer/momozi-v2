// Auswahlfelder (Pinyin immer/automatisch/aus, Stimme, Farbschema, Tastatur …): Die Markierung der gewählten
// Möglichkeit gleitet zur neuen, statt zu springen. `{@attach glide}` an der Hülle (.segmented in den Optionen, .seg im
// Zahnrad-Menü). Die Hülle bekommt die Klasse `glides` und ein eigenes Markierungs-Element (.seg-glide in app.css); die
// gewählten Knöpfe selbst bleiben dann durchsichtig. Ohne JavaScript oder vor dem ersten Messen markiert sich der
// gewählte Knopf wie bisher selbst.

const CHOSEN = '[aria-pressed="true"], [aria-checked="true"]'

/** Auswahlfelder: markiert den gedrückten Knopf */
export function glide(box: HTMLElement) {
  return glideMark(box, CHOSEN)
}

/**
 * Gleitende Markierung für beliebige Gruppen: `chosen` findet das gewählte Element, `pick` das, worunter die
 * Markierung liegt (etwa die Pille hinter dem Symbol eines Reiters statt des ganzen Reiters).
 */
export function glideWith(chosen: string, pick: (el: HTMLElement) => HTMLElement | null = (el) => el) {
  return (box: HTMLElement) => glideMark(box, chosen, pick)
}

/**
 * Reiter oben in den Bereichen unter „Üben“ (components/AreaHeader.svelte): Die Markierung folgt beim Wischen dem Finger
 * (Ereignis `glide-follow`, lib/zeichen/tab-drag.ts) und gleitet nach dem Wechsel von dort weiter, obwohl die
 * Kopfzeile mit der Seite neu aufgebaut wird (sie übernimmt die letzte Lage der alten, `handoff`).
 */
export function glideTabs(box: HTMLElement) {
  return glideMark(box, '[aria-current="page"]', (el) => el, true)
}

/** Ereignis an die Reiter: `progress` Anteil des Wegs zum rechten (positiv) oder linken Nachbarn, null: zurück */
export const FOLLOW_EVENT = 'glide-follow'

/** Lage der Markierung einer eben abgebauten Reiterleiste, für die neue mit denselben Reitern */
let handoff: { key: string; x: number; w: number; t: number } | null = null
/** Reiterleisten, die gerade stehen, mit der Lage ihrer Markierung (die alte steht noch, wenn die neue kommt) */
const live = new Map<HTMLElement, { key: string; shown: () => { x: number; w: number } }>()
/** so lange (ms) gilt sie */
const HANDOFF_MS = 700

/** zwischen a und b, t von 0 bis 1 */
const mix = (a: number, b: number, t: number) => a + (b - a) * t

/** Lage von `el` in `box` (Summe der offsetLeft/offsetTop bis zur Hülle; Transforms zählen nicht mit) */
function offsetIn(el: HTMLElement, box: HTMLElement) {
  let x = 0
  let y = 0
  let n: HTMLElement | null = el
  while (n && n !== box) {
    x += n.offsetLeft
    y += n.offsetTop
    n = n.offsetParent as HTMLElement | null
  }
  return { x, y }
}

function glideMark(box: HTMLElement, chosen: string, pick: (el: HTMLElement) => HTMLElement | null = (el) => el, follow = false) {
  const mark = document.createElement('span')
  mark.className = 'seg-glide'
  mark.setAttribute('aria-hidden', 'true')
  box.prepend(mark)
  // ab jetzt ist die Hülle der Bezugsrahmen der Markierung (position: relative in app.css)
  box.classList.add('glides')
  let first = true

  const key = follow ? box.textContent ?? '' : ''
  /** zuletzt gesetzte Lage (für die Übergabe) */
  let shown = { x: 0, w: 0 }

  /** Lage der Markierung der alten Leiste mit denselben Reitern: die noch stehende oder die eben abgebaute */
  const previous = () => {
    for (const [b, o] of live) if (b !== box && o.key === key && o.shown().w) return o.shown()
    if (handoff && handoff.key === key && performance.now() - handoff.t < HANDOFF_MS) return handoff
    return null
  }

  const put = (x: number, y: number, w: number, h: number) => {
    mark.style.width = `${w}px`
    mark.style.height = `${h}px`
    mark.style.transform = `translate(${x}px, ${y}px)`
    shown = { x, w }
  }

  const place = () => {
    const sel = box.querySelector<HTMLElement>(chosen)
    const on = sel && pick(sel)
    if (!on || !on.offsetWidth) {
      mark.style.opacity = '0'
      return
    }
    // neue Reiterleiste nach einem Wechsel: von der Lage der alten aus weitergleiten
    const old = first && follow ? previous() : null
    if (old) {
      mark.style.transition = 'none'
      mark.style.opacity = '1'
      put(old.x, offsetIn(on, box).y, old.w, on.offsetHeight)
      mark.style.borderRadius = getComputedStyle(on).borderRadius
      handoff = null
      void mark.offsetWidth
      first = false
    }
    // erstes Mal und nach Größenänderung ohne Bewegung an die Stelle setzen
    mark.style.transition = first ? 'none' : ''
    mark.style.opacity = '1'
    const at = offsetIn(on, box)
    put(at.x, at.y, on.offsetWidth, on.offsetHeight)
    mark.style.borderRadius = getComputedStyle(on).borderRadius
    if (first) {
      void mark.offsetWidth
      first = false
    }
  }

  const mo = new MutationObserver(place)
  mo.observe(box, { subtree: true, attributes: true, attributeFilter: ['aria-pressed', 'aria-checked', 'aria-current'], childList: true })
  /** neu messen ohne Gleiten (Größe geändert) */
  const jump = () => {
    first = true
    place()
  }
  // der Beobachter meldet sich auch gleich zu Beginn; nur echte Größenänderungen zählen, sonst springt eine
  // übergebene Markierung (glideTabs) ans Ziel, statt zu gleiten
  let size = `${box.offsetWidth}x${box.offsetHeight}`
  const ro = new ResizeObserver(() => {
    const now = `${box.offsetWidth}x${box.offsetHeight}`
    if (now === size) return
    size = now
    jump()
  })
  ro.observe(box)
  // Bildschirm gedreht oder Fenster breiter: Leiste wechselt ihre Form (unten, Rail, Seitenleiste)
  window.addEventListener('resize', jump)

  /** beim Wischen: Markierung zwischen gewähltem Reiter und Nachbarn, ohne Gleiten; null: zurück an ihren Platz */
  const onFollow = (e: Event) => {
    const p = (e as CustomEvent<number | null>).detail
    if (p === null) {
      mark.style.transition = ''
      place()
      return
    }
    const tabs = [...box.querySelectorAll<HTMLElement>(':scope > :not(.seg-glide)')]
    const i = tabs.findIndex((t) => t.matches(chosen))
    const from = tabs[i]
    const to = tabs[i + Math.sign(p)]
    if (!from || !to) return
    const a = offsetIn(from, box)
    const b = offsetIn(to, box)
    const t = Math.min(1, Math.abs(p))
    mark.style.transition = 'none'
    put(mix(a.x, b.x, t), a.y, mix(from.offsetWidth, to.offsetWidth, t), from.offsetHeight)
  }
  if (follow) {
    box.addEventListener(FOLLOW_EVENT, onFollow)
    live.set(box, { key, shown: () => shown })
  }

  place()
  return () => {
    if (follow && shown.w) handoff = { key, ...shown, t: performance.now() }
    live.delete(box)
    box.removeEventListener(FOLLOW_EVENT, onFollow)
    mo.disconnect()
    ro.disconnect()
    window.removeEventListener('resize', jump)
    mark.remove()
    box.classList.remove('glides')
  }
}

/**
 * Am Rechner mit Maus: Ein heller Grund folgt dem Zeiger von Eintrag zu Eintrag (`item`) und gleitet hinüber, statt dass
 * jeder Eintrag für sich aufleuchtet; er wächst beim Hineinfahren aus dem Eintrag und vergeht beim Verlassen. Über dem
 * gewählten Eintrag (`chosen`) blendet er aus, der hat seine eigene Markierung. `{@attach hoverGlide('.tab')}`
 */
export function hoverGlide(item: string, chosen = '[aria-current="page"]') {
  return (box: HTMLElement) => {
    if (typeof matchMedia !== 'function' || !matchMedia('(hover: hover) and (pointer: fine)').matches) return
    const pill = document.createElement('span')
    pill.className = 'seg-hover'
    pill.setAttribute('aria-hidden', 'true')
    box.prepend(pill)
    box.classList.add('hover-glides')
    let on: HTMLElement | null = null

    const place = (el: HTMLElement, jump: boolean) => {
      const { x, y } = offsetIn(el, box)
      if (jump) pill.style.transition = 'none'
      pill.style.width = `${el.offsetWidth}px`
      pill.style.height = `${el.offsetHeight}px`
      pill.style.borderRadius = getComputedStyle(el).borderRadius
      pill.style.transform = `translate(${x}px, ${y}px)`
      if (jump) {
        void pill.offsetWidth
        pill.style.transition = ''
      }
    }
    const over = (e: PointerEvent) => {
      if (e.pointerType !== 'mouse') return
      const el = (e.target as Element).closest<HTMLElement>(item)
      if (!el || !box.contains(el) || el === on) return
      const fresh = !on
      on = el
      place(el, fresh)
      pill.classList.toggle('shown', !el.matches(chosen))
    }
    const leaveBox = () => {
      on = null
      pill.classList.remove('shown')
    }
    box.addEventListener('pointerover', over)
    box.addEventListener('pointerleave', leaveBox)
    return () => {
      box.removeEventListener('pointerover', over)
      box.removeEventListener('pointerleave', leaveBox)
      pill.remove()
      box.classList.remove('hover-glides')
    }
  }
}

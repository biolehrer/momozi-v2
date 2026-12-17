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

function glideMark(box: HTMLElement, chosen: string, pick: (el: HTMLElement) => HTMLElement | null = (el) => el) {
  const mark = document.createElement('span')
  mark.className = 'seg-glide'
  mark.setAttribute('aria-hidden', 'true')
  box.prepend(mark)
  // ab jetzt ist die Hülle der Bezugsrahmen der Markierung (position: relative in app.css)
  box.classList.add('glides')
  let first = true

  const place = () => {
    const sel = box.querySelector<HTMLElement>(chosen)
    const on = sel && pick(sel)
    if (!on || !on.offsetWidth) {
      mark.style.opacity = '0'
      return
    }
    // erstes Mal und nach Größenänderung ohne Bewegung an die Stelle setzen
    mark.style.transition = first ? 'none' : ''
    mark.style.opacity = '1'
    mark.style.width = `${on.offsetWidth}px`
    mark.style.height = `${on.offsetHeight}px`
    const at = offsetIn(on, box)
    mark.style.transform = `translate(${at.x}px, ${at.y}px)`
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
  const ro = new ResizeObserver(jump)
  ro.observe(box)
  // Bildschirm gedreht oder Fenster breiter: Leiste wechselt ihre Form (unten, Rail, Seitenleiste)
  window.addEventListener('resize', jump)
  place()
  return () => {
    mo.disconnect()
    ro.disconnect()
    window.removeEventListener('resize', jump)
    mark.remove()
    box.classList.remove('glides')
  }
}

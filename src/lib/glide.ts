// Auswahlfelder (Pinyin immer/automatisch/aus, Stimme, Farbschema, Tastatur …): Die Markierung der gewählten
// Möglichkeit gleitet zur neuen, statt zu springen. `{@attach glide}` an der Hülle (.segmented in den Optionen, .seg im
// Zahnrad-Menü). Die Hülle bekommt die Klasse `glides` und ein eigenes Markierungs-Element (.seg-glide in app.css); die
// gewählten Knöpfe selbst bleiben dann durchsichtig. Ohne JavaScript oder vor dem ersten Messen markiert sich der
// gewählte Knopf wie bisher selbst.

const CHOSEN = '[aria-pressed="true"], [aria-checked="true"]'

export function glide(box: HTMLElement) {
  const mark = document.createElement('span')
  mark.className = 'seg-glide'
  mark.setAttribute('aria-hidden', 'true')
  box.prepend(mark)
  let first = true

  const place = () => {
    const on = box.querySelector<HTMLElement>(CHOSEN)
    if (!on || !on.offsetWidth) {
      box.classList.remove('glides')
      mark.style.opacity = '0'
      return
    }
    // erstes Mal und nach Größenänderung ohne Bewegung an die Stelle setzen
    mark.style.transition = first ? 'none' : ''
    mark.style.opacity = '1'
    mark.style.width = `${on.offsetWidth}px`
    mark.style.height = `${on.offsetHeight}px`
    mark.style.transform = `translate(${on.offsetLeft}px, ${on.offsetTop}px)`
    mark.style.borderRadius = getComputedStyle(on).borderRadius
    box.classList.add('glides')
    if (first) {
      void mark.offsetWidth
      first = false
    }
  }

  const mo = new MutationObserver(place)
  mo.observe(box, { subtree: true, attributes: true, attributeFilter: ['aria-pressed', 'aria-checked'], childList: true })
  const ro = new ResizeObserver(() => {
    first = true
    place()
  })
  ro.observe(box)
  place()
  return () => {
    mo.disconnect()
    ro.disconnect()
    mark.remove()
    box.classList.remove('glides')
  }
}

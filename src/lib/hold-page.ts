// Feste Flächen über der Seite (Rückmeldung nach einer Antwort, Tastatur beim Zeichen-Tippen): Wischen und Mausrad
// darauf bewegen nicht die Seite dahinter. Ein Finger auf einem festen Element gibt die Bewegung sonst an das Dokument
// weiter, und das lässt sich in manchen Browsern um ein paar Pixel verschieben, obwohl die Übung auf den Bildschirm passt
// (Android-Browser mit ein- und ausfahrenden Leisten). Nur was in der Fläche selbst wirklich scrollt (lange Rückmeldung
// im Querformat, die Zeichenleiste quer), darf es weiter; dort verhindert overscroll-behavior: contain, dass es am Ende
// auf die Seite übergeht.
import { stylusTap } from './stylus'

/** Was über ein Element zählt, ob es entlang einer Richtung scrollen kann */
export interface ScrollBox {
  /** berechnetes overflow-x bzw. overflow-y */
  overflow: string
  /** scrollWidth bzw. scrollHeight */
  size: number
  /** clientWidth bzw. clientHeight */
  client: number
}

/** Kann dieses Element entlang der Richtung scrollen? Nur bei overflow auto/scroll und Inhalt, der wirklich übersteht */
export function scrollsAlong(box: ScrollBox): boolean {
  return /^(auto|scroll|overlay)$/.test(box.overflow) && box.size - box.client > 1
}

/** Richtung einer Bewegung: die längere Achse (bei Gleichstand senkrecht) */
export function axisOf(dx: number, dy: number): 'x' | 'y' {
  return Math.abs(dx) > Math.abs(dy) ? 'x' : 'y'
}

function boxOf(el: Element, axis: 'x' | 'y'): ScrollBox {
  const style = getComputedStyle(el)
  return axis === 'x'
    ? { overflow: style.overflowX, size: el.scrollWidth, client: el.clientWidth }
    : { overflow: style.overflowY, size: el.scrollHeight, client: el.clientHeight }
}

/** Scrollt zwischen `target` und `root` (beide eingeschlossen) etwas entlang der Richtung? */
function scrollerWithin(target: EventTarget | null, root: HTMLElement, axis: 'x' | 'y'): boolean {
  for (let el = target instanceof Element ? target : null; el; el = el.parentElement) {
    if (scrollsAlong(boxOf(el, axis))) return true
    if (el === root) break
  }
  return false
}

/**
 * Attachment (`{@attach holdPage}`): Wischen und Mausrad auf dem Element bewegen die Seite dahinter nicht. Antippen und
 * Knöpfe bleiben, wie sie sind (touchstart und click werden nicht angehalten, nur die Bewegung).
 */
export function holdPage(node: HTMLElement): () => void {
  let start: { x: number; y: number } | null = null
  const begin = (e: TouchEvent) => {
    const t = e.touches[0]
    start = t ? { x: t.clientX, y: t.clientY } : null
  }
  const move = (e: TouchEvent) => {
    const t = e.touches[0]
    if (!e.cancelable || !t) return
    // mit zwei Fingern (Zoomen) nichts anhalten
    if (e.touches.length > 1) return
    // Stift beim Antippen nicht anhalten, sonst kommt der Klick nicht an (lib/stylus.ts)
    if (stylusTap(t, start)) return
    const axis = start ? axisOf(t.clientX - start.x, t.clientY - start.y) : 'y'
    if (!scrollerWithin(e.target, node, axis)) e.preventDefault()
  }
  const wheel = (e: WheelEvent) => {
    if (e.ctrlKey || !e.cancelable) return
    if (!scrollerWithin(e.target, node, axisOf(e.deltaX, e.deltaY))) e.preventDefault()
  }
  node.addEventListener('touchstart', begin, { passive: true })
  node.addEventListener('touchmove', move, { passive: false })
  node.addEventListener('wheel', wheel, { passive: false })
  return () => {
    node.removeEventListener('touchstart', begin)
    node.removeEventListener('touchmove', move)
    node.removeEventListener('wheel', wheel)
  }
}

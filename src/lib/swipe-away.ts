// Hinweis oben wegwischen (Hinweis „Neue Version“, App.svelte): nach oben oder zur Seite ziehen, er folgt dem Finger;
// nach unten gibt er nur gedämpft nach. Beim Loslassen zählen Weg und End-Tempo wie bei den Fenstern
// (sheet-swipe.ts); sonst federt er zurück. Die Rechnung ist rein (swipe-away.test.ts), die Geste `swipeAway`.
import { endVelocity, type Sample } from './sheet-swipe'

/** so weit (px) nach oben gezogen, geht der Hinweis auch langsam weg … */
export const AWAY_UP = 36
/** … zur Seite */
export const AWAY_SIDE = 110
/** so schnell (px/ms) beim Loslassen genügt ein kurzer Weg */
export const AWAY_SPEED = 0.4
/** nach unten höchstens so weit (px) */
const DOWN_MAX = 16

/** Lage beim Ziehen: nach oben und zur Seite ganz, nach unten gedämpft */
export function awayOffset(dx: number, dy: number): { x: number; y: number } {
  const y = dy <= 0 ? dy : (DOWN_MAX * dy) / (dy + DOWN_MAX * 1.6)
  return { x: dx, y }
}

/** Geht der Hinweis beim Loslassen weg? `vx`, `vy`: End-Tempo (px/ms) */
export function awayGoes(dx: number, dy: number, vx: number, vy: number): boolean {
  if (dy <= -AWAY_UP || Math.abs(dx) >= AWAY_SIDE) return true
  if (dy < -8 && vy <= -AWAY_SPEED) return true
  return Math.abs(dx) > 16 && Math.abs(vx) >= AWAY_SPEED && Math.sign(vx) === Math.sign(dx)
}

/** `{@attach swipeAway(() => …)}`: zieht das Element mit dem Finger und ruft `gone`, wenn es weg soll */
export function swipeAway(gone: () => void) {
  return (el: HTMLElement) => {
    let start: { x: number; y: number; id: number } | null = null
    let xs: Sample[] = []
    let ys: Sample[] = []
    let moved = false

    const down = (e: PointerEvent) => {
      if (e.button !== 0 || (e.target as Element).closest('button')) return
      start = { x: e.clientX, y: e.clientY, id: e.pointerId }
      xs = [{ y: e.clientX, t: e.timeStamp }]
      ys = [{ y: e.clientY, t: e.timeStamp }]
      moved = false
      el.setPointerCapture(e.pointerId)
      el.style.transition = 'none'
    }
    const move = (e: PointerEvent) => {
      if (!start || e.pointerId !== start.id) return
      const o = awayOffset(e.clientX - start.x, e.clientY - start.y)
      moved ||= Math.hypot(o.x, o.y) > 4
      xs.push({ y: e.clientX, t: e.timeStamp })
      ys.push({ y: e.clientY, t: e.timeStamp })
      el.style.translate = `${o.x}px ${o.y}px`
      el.style.opacity = String(Math.max(0.3, 1 - Math.abs(o.x) / 300))
    }
    const up = (e: PointerEvent) => {
      if (!start || e.pointerId !== start.id) return
      const dx = e.clientX - start.x
      const dy = e.clientY - start.y
      start = null
      if (moved && awayGoes(dx, dy, endVelocity(xs), endVelocity(ys))) return gone()
      el.style.transition = 'translate var(--dur-snappy) var(--spring-snappy), opacity 0.2s'
      el.style.translate = ''
      el.style.opacity = ''
    }
    el.addEventListener('pointerdown', down)
    el.addEventListener('pointermove', move)
    el.addEventListener('pointerup', up)
    el.addEventListener('pointercancel', up)
    return () => {
      el.removeEventListener('pointerdown', down)
      el.removeEventListener('pointermove', move)
      el.removeEventListener('pointerup', up)
      el.removeEventListener('pointercancel', up)
    }
  }
}

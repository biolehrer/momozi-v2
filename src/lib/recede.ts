// Großes Fenster offen: die Seite dahinter tritt ein wenig zurück (kleiner, zur Mitte des Bildschirms hin), wie bei
// Fenstern in iOS. Kopfzeile, Seite und Knopfleiste schrumpfen jede für sich, aber alle um denselben Punkt, die Mitte des
// Bildschirms, und sehen so wie ein Ganzes aus. Ein gemeinsamer Rahmen ginge nicht: Er machte feste Elemente (Fenster,
// Knopfleisten) zu Teilen der Seite. Tab-Leiste, Momo und Hinweise bleiben stehen. `{@attach recede}` am Fenster
// (components/Popup.svelte).
import { CALM, cssEase, still } from './motion'

/** so klein wird die Seite dahinter */
export const RECEDE_SCALE = 0.95

/** bleiben stehen */
const KEEP = '.tabbar, .momo-layer, .update, [data-backdrop], [role="dialog"], script, style'

/** Ab welcher Größe tritt die Seite zurück? Fenster, die mindestens so viel vom Bildschirm bedecken */
export function isLarge(w: number, h: number, vw: number, vh: number): boolean {
  return h >= vh * 0.45 || (w >= vw * 0.6 && h >= vh * 0.3)
}

/** Ursprung (px, im Element) für eine Verkleinerung zur Mitte des Bildschirms hin */
export function originFor(left: number, top: number, vw: number, vh: number): string {
  return `${Math.round(vw / 2 - left)}px ${Math.round(vh / 2 - top)}px`
}

/** alles neben dem Weg vom Fenster hinauf zur Fläche der App */
function behind(popup: HTMLElement): HTMLElement[] {
  const shell = popup.closest('.shell')
  if (!shell) return []
  const out: HTMLElement[] = []
  for (let n: HTMLElement | null = popup; n && n !== shell; n = n.parentElement) {
    const parent: HTMLElement | null = n.parentElement
    if (!parent) break
    for (const s of Array.from(parent.children)) {
      if (s === n || !(s instanceof HTMLElement) || s.matches(KEEP)) continue
      if (getComputedStyle(s).display === 'none') continue
      out.push(s)
    }
  }
  return out
}

export function recede(popup: HTMLElement) {
  if (still() || typeof popup.animate !== 'function') return
  // Maße ohne Transform: das Fenster kann gerade erst klein aus seinem Knopf wachsen
  if (!isLarge(popup.offsetWidth, popup.offsetHeight, innerWidth, innerHeight)) return
  const els = behind(popup)
  const anims = els.map((el) => {
    const b = el.getBoundingClientRect()
    el.style.transformOrigin = originFor(b.left, b.top, innerWidth, innerHeight)
    return el.animate([{ scale: '1' }, { scale: String(RECEDE_SCALE) }], {
      duration: CALM.ms,
      easing: cssEase(CALM),
      fill: 'forwards',
    })
  })
  return () => {
    // zurück, sobald das Fenster geht
    anims.forEach((a, i) => {
      const el = els[i]
      const back = el.animate([{ scale: String(RECEDE_SCALE) }, { scale: '1' }], {
        duration: CALM.ms,
        easing: cssEase(CALM),
      })
      a.cancel()
      void back.finished.finally(() => (el.style.transformOrigin = '')).catch(() => {})
    })
  }
}

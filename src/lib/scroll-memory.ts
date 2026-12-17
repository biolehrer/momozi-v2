// Scrollposition je Seite: Wer zurückgeht (Zurück-Taste, Wischgeste, Browser) oder einen Reiter wieder antippt, findet
// die Seite so vor, wie er sie verlassen hat, statt wieder oben. Neu geöffnete Seiten beginnen oben. Ohne Svelte-Zustand
// (Tests: scroll-memory.test.ts); App.svelte merkt sich die Lage beim Verlassen und stellt sie beim Ankommen her.
import type { Nav } from './router.svelte'

/** höchstens so viele Seiten merken (die ältesten fallen heraus) */
export const KEEP = 60

export class ScrollMemory {
  private map = new Map<string, number>()

  /** Lage der Seite `key` beim Verlassen */
  leave(key: string, y: number) {
    this.map.delete(key)
    if (y > 0) this.map.set(key, Math.round(y))
    while (this.map.size > KEEP) this.map.delete(this.map.keys().next().value!)
  }

  /** wohin die Seite `key` beim Ankommen scrollt: alte Lage nur bei Zurück und Reiterwechsel, sonst oben */
  arrive(key: string, nav: Nav): number {
    const y = nav === 'pop' || nav === 'tab' ? (this.map.get(key) ?? 0) : 0
    if (nav === 'push' || nav === 'replace') this.map.delete(key)
    return y
  }
}

/**
 * Scrollt nach `y`, sobald die Seite so lang ist (Teile laden nach, etwa „Zeichen üben“); gibt nach `ms` auf und
 * scrollt dann so weit es geht. Bricht ab, wenn inzwischen selbst gescrollt wurde.
 */
export function restoreScroll(y: number, ms = 700) {
  const until = performance.now() + ms
  // steht die Seite schon, sofort (auch damit ein Seitenwechsel die Seite gleich an der richtigen Stelle zeigt)
  if (document.documentElement.scrollHeight - window.innerHeight >= y - 1) return window.scrollTo(0, y)
  const step = () => {
    const room = document.documentElement.scrollHeight - window.innerHeight
    if (room >= y - 1 || performance.now() > until) return window.scrollTo(0, Math.min(y, Math.max(0, room)))
    requestAnimationFrame(step)
  }
  requestAnimationFrame(step)
}

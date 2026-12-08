// Wechsel zwischen den Reitern Schreiben und Decks unter „Zeichen üben“ (ebenso Etappen und Tabelle unter „Pinyin
// üben“) wie ein Folienwechsel: Der alte Reiter schiebt sich zur Seite hinaus, der neue kommt von der anderen Seite
// herein und federt am Ende leicht nach. Kopfzeile und Tab-Leiste bleiben stehen. Läuft über die View Transitions des Browsers (Animation in app.css, „Folienwechsel“): Für
// die Dauer des Wechsels steht die Richtung in data-slide an <html>, nur dann tragen Seite, Knopfleiste, Kopfzeile und
// Tab-Leiste ihre Namen. Ohne View Transitions (ältere Browser) oder bei „Bewegung reduzieren“ wechselt der Reiter
// sofort; ZeichenArea.svelte lässt die neue Seite dann nur hereingleiten.
import { tick } from 'svelte'
import { go } from '../router.svelte'
import { tabGroup, tabIndex } from './swipe'

/** Läuft gerade ein Folienwechsel? Dann gleitet die neue Seite nicht noch einmal extra herein */
export function sliding(): boolean {
  return typeof document !== 'undefined' && !!document.documentElement.dataset.slide
}

/** Zum Reiter `to` wechseln (vom Reiter `from`); ist eins davon kein Reiter, ein gewöhnlicher Seitenwechsel */
export function switchTab(to: string, from: string) {
  if (to === from) return
  const a = tabIndex(from)
  const b = tabIndex(to)
  const root = document.documentElement
  const still = typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches
  if (a < 0 || b < 0 || tabGroup(from) !== tabGroup(to) || still || typeof document.startViewTransition !== 'function' || sliding()) {
    go(to, { replace: true })
    return
  }
  const dir = b > a ? 'next' : 'prev'
  root.dataset.slide = dir
  const t = document.startViewTransition(async () => {
    go(to, { replace: true })
    await tick()
  })
  void t.finished.finally(() => {
    if (root.dataset.slide === dir) delete root.dataset.slide
  })
}

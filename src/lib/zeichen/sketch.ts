// Frei zeichnen (aus Momozì, Zeichenmodus): gelernte Wörter schreiben, so oft man mag. Liest den Lernstand nur und
// verändert ihn nie, der Lernplan (FSRS) bleibt unberührt. Reine Rechenlogik (Tests: sketch.test.ts).
import { wordKey, type Word } from '../types.ts'

/** zuletzt gewählte Wörter und Umriss beim freien Zeichnen (localStorage, nur Bequemlichkeit, darf fehlen) */
export const SKETCH_PREFS = 'm2-zeichnen'

export interface SketchGroup {
  id: string
  name: string
  words: Word[]
}

/**
 * Gewicht eines Worts aus der Wahrscheinlichkeit, dass man sein Schreiben noch weiß (0–1, neu 0): Wörter, die man bald
 * vergessen würde, kommen öfter dran. 0,25 (sitzt sicher) bis 1,25 (wackelt oder ist neu), auch sichere Wörter kommen
 * also ab und zu.
 */
export function writeWeight(retrievability: number): number {
  return 0.25 + (1 - Math.min(1, Math.max(0, retrievability)))
}

/**
 * Nächstes Wort: zufällig nach Gewicht, aber keins der zuletzt gezeichneten (`recent`, neueste zuletzt; Abstand höchstens
 * 6 bzw. so viele, wie der Vorrat hergibt).
 */
export function pickNext(pool: readonly Word[], weights: ReadonlyMap<string, number>, recent: readonly string[], rand = Math.random): Word | null {
  if (!pool.length) return null
  const gap = Math.min(6, pool.length - 1)
  // slice(-0) wäre die ganze Liste, bei nur einem Wort also nichts sperren
  const block = new Set(gap > 0 ? recent.slice(-gap) : [])
  const options = pool.filter((w) => !block.has(wordKey(w)))
  const weight = (w: Word) => weights.get(wordKey(w)) ?? 1
  let r = rand() * options.reduce((sum, w) => sum + weight(w), 0)
  for (const w of options) {
    r -= weight(w)
    if (r <= 0) return w
  }
  return options[options.length - 1]
}

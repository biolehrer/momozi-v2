// Wischen zwischen den Reitern von „Zeichen üben“ (Zeichnen ↔ Decks), ohne Svelte-Zustand (Tests: swipe.test.ts).
// Ein Wisch zählt nur, wenn er deutlich waagerecht und zügig ist; senkrechtes Scrollen bleibt unberührt.

/** Reiter in ihrer Reihenfolge von links nach rechts (wie in ZeichenNav.svelte) */
export const SWIPE_TABS = ['/zeichen', '/zeichen/decks'] as const

/** so weit muss der Finger mindestens waagerecht wandern (px) */
export const SWIPE_MIN = 60
/** waagerecht mindestens so viel mal weiter als senkrecht */
const STEEPNESS = 1.5
/** längstens so lange (ms) */
const MAX_MS = 700
/** am Rand beginnende Wische gehören dem System (Zurück-Geste in Safari) */
export const EDGE = 24

/** Stelle des Reiters im Wischen, -1: kein Reiter */
export function tabIndex(path: string): number {
  return (SWIPE_TABS as readonly string[]).indexOf(path)
}

/**
 * Wohin ein Wisch führt: nach links (dx < 0) zum rechten Nachbarn, nach rechts zum linken. null: kein Wisch oder kein
 * Nachbar in diese Richtung.
 */
export function swipeTarget(path: string, dx: number, dy: number, ms: number): string | null {
  const i = tabIndex(path)
  if (i < 0) return null
  if (Math.abs(dx) < SWIPE_MIN || Math.abs(dx) < STEEPNESS * Math.abs(dy) || ms > MAX_MS) return null
  return SWIPE_TABS[dx < 0 ? i + 1 : i - 1] ?? null
}

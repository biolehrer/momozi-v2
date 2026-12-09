// Wischen zwischen den Reitern von „Zeichen üben“ (Schreiben ↔ Decks ↔ Bausteine, den letzten erst ab HSK 2), „Pinyin üben“ (Etappen ↔ Tabelle) und „Töne“
// (Etappen ↔ Übersicht), ohne Svelte-Zustand (Tests: swipe.test.ts). Ein Wisch zählt nur, wenn er deutlich waagerecht und zügig ist; senkrechtes
// Scrollen bleibt unberührt. Gewechselt wird nur innerhalb eines Bereichs.

/** Reiter in ihrer Reihenfolge von links nach rechts (wie in ZeichenNav.svelte) */
export const SWIPE_TABS = ['/zeichen', '/zeichen/decks', '/zeichen/bausteine'] as const
/** Reiter von „Pinyin üben“ (wie in views/pinyin/PinyinNav.svelte) */
export const PINYIN_TABS = ['/pinyin', '/pinyin/tabelle'] as const

/** Reiter von „Töne“ (views/tones/ToneArea.svelte) */
export const TONE_TABS = ['/toene', '/toene/uebersicht'] as const

const GROUPS: readonly (readonly string[])[] = [SWIPE_TABS, PINYIN_TABS, TONE_TABS]

/** Reiter des Bereichs, zu dem `path` gehört */
export function tabGroup(path: string): readonly string[] | undefined {
  return GROUPS.find((g) => g.includes(path))
}

/** so weit muss der Finger mindestens waagerecht wandern (px) */
export const SWIPE_MIN = 60
/** waagerecht mindestens so viel mal weiter als senkrecht */
const STEEPNESS = 1.5
/** längstens so lange (ms) */
const MAX_MS = 700
/** am Rand beginnende Wische gehören dem System (Zurück-Geste in Safari) */
export const EDGE = 24

/** Stelle des Reiters in seinem Bereich, -1: kein Reiter */
export function tabIndex(path: string): number {
  return tabGroup(path)?.indexOf(path) ?? -1
}

/**
 * Wohin ein Wisch führt: nach links (dx < 0) zum rechten Nachbarn, nach rechts zum linken. null: kein Wisch oder kein
 * Nachbar in diese Richtung. `shown`: gibt es den Reiter gerade (Bausteine erst ab HSK 2)?
 */
export function swipeTarget(path: string, dx: number, dy: number, ms: number, shown: (tab: string) => boolean = () => true): string | null {
  const group = tabGroup(path)
  if (!group) return null
  if (Math.abs(dx) < SWIPE_MIN || Math.abs(dx) < STEEPNESS * Math.abs(dy) || ms > MAX_MS) return null
  const i = group.indexOf(path)
  const to = group[dx < 0 ? i + 1 : i - 1]
  return to && shown(to) ? to : null
}

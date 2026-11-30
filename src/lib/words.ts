// Wörter anzeigen: das Abzeichen mit der HSK-Stufe (beim neuen Wort in der Lektion und in der Wortsuche unter „Zeichen
// üben“) und die Reihenfolge der geprüften Wörter, also der HSK-Listen und der Zusatzwörter aus
// content/extra-words.json. Die Suche selbst steht in lib/zeichen/search.ts. Reine Rechenlogik ohne Svelte-Zustand.
import { newWordsOf, type Lesson } from './content.ts'
import type { Word } from './types.ts'

/**
 * Abzeichen eines Worts: „HSK 2“. Kommt ein Wort aus einer höheren Stufe schon in einer Lektion vor (vorgezogen),
 * steht das dabei: „HSK 2 · vorgezogen“. Wörter ohne Stufe sind Zusatzwörter.
 */
export function levelBadge(level: number | undefined, lessonLevel?: number): string {
  if (level === undefined) return 'Zusatzwort'
  return lessonLevel !== undefined && level > lessonLevel ? `HSK ${level} · vorgezogen` : `HSK ${level}`
}

export interface WordHit {
  w: Word
  /** HSK-Stufe; fehlt bei Zusatzwörtern */
  level?: number
}

/**
 * Die geprüften Wörter in der Reihenfolge für die Suche: nach HSK-Stufe, ein Zusatzwort bei der Stufe der ersten
 * Lektion, die es einführt (陈 aus einer Lektion in HSK 1 steht also vor 沉 aus HSK 5). Zusatzwörter, die noch in
 * keiner Lektion vorkommen, stehen am Ende.
 */
export function reviewedWords(
  words: ReadonlyMap<string, Word>,
  wordLevel: ReadonlyMap<string, number>,
  path: readonly (Pick<Lesson, 'words' | 'extra'> & { level: number })[],
): WordHit[] {
  const firstUse = new Map<string, number>()
  for (const l of path) for (const k of newWordsOf(l)) if (!firstUse.has(k)) firstUse.set(k, l.level)
  const rank = (k: string) => wordLevel.get(k) ?? firstUse.get(k) ?? Number.MAX_SAFE_INTEGER
  return [...words]
    .map(([k, w]) => ({ k, h: { w, level: wordLevel.get(k) } }))
    .sort((a, b) => rank(a.k) - rank(b.k))
    .map((x) => x.h)
}

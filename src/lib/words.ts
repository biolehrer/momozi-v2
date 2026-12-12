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
 * Pinyin-Reihenfolge wie im Wörterbuch: erst die Buchstaben (ohne Töne, ü als v nach u), dann die Töne, dann die Zeichen.
 * Die Wortlisten aus Momozì sind an einigen Stellen nicht sortiert (没事 … 便宜 zwischen 边 und 病).
 */
export function pinyinOrder(a: Pick<Word, 's' | 'n'>, b: Pick<Word, 's' | 'n'>): number {
  const letters = (n: string) => n.toLowerCase().replace(/[^a-zü:]/g, '').replace(/u:|ü/g, 'v')
  const tones = (n: string) => n.replace(/[^0-9]/g, '')
  const cmp = (x: string, y: string) => (x < y ? -1 : x > y ? 1 : 0)
  return cmp(letters(a.n), letters(b.n)) || cmp(tones(a.n), tones(b.n)) || cmp(a.s, b.s)
}

/**
 * Die geprüften Wörter in der Reihenfolge für die Suche: nach HSK-Stufe, ein Zusatzwort bei der Stufe der ersten
 * Lektion, die es einführt (陈 aus einer Lektion in HSK 1 steht also vor 沉 aus HSK 5), innerhalb der Stufe nach
 * Pinyin (pinyinOrder). Zusatzwörter, die noch in keiner Lektion vorkommen, stehen am Ende.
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
    .sort((a, b) => rank(a.k) - rank(b.k) || pinyinOrder(a.h.w, b.h.w))
    .map((x) => x.h)
}

// Wörter anzeigen und nachschlagen: das Abzeichen mit der HSK-Stufe (beim neuen Wort in der Lektion und im Tab
// „Wörter“) und die Suche über die geprüften Wörter, also die HSK-Listen und die Zusatzwörter aus
// content/extra-words.json. Das ungeprüfte Wörterbuch (HanDeDict) sucht der Tab getrennt davon mit derselben Suche.
// Reine Rechenlogik ohne Svelte-Zustand.
import { newWordsOf, type Lesson } from './content.ts'
import { searchKey } from './pinyin.ts'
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
  /** HSK-Stufe; fehlt bei Zusatzwörtern und im Wörterbuch */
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

/** 0: passt genau, 1: enthält die Eingabe */
export type Match = 0 | 1

/** einzelne Bedeutungen, klein geschrieben: „USA; Amerika“ → usa, amerika */
function meanings(w: Word): string[] {
  return [w.m, w.x ?? '']
    .flatMap((m) => m.toLowerCase().split(/[;,/()]/))
    .map((m) => m.trim())
    .filter(Boolean)
}

/**
 * Passt ein Wort zur Eingabe? Genau (0): dieselben Zeichen, dasselbe Pinyin (Töne egal) oder eine ganze Bedeutung.
 * Teilweise (1): Die Zeichen oder eine Bedeutung enthalten die Eingabe; Bedeutungen erst ab zwei Buchstaben.
 */
export function matchWord(w: Word, raw: string, key = searchKey(raw)): Match | undefined {
  const q = raw.trim()
  if (!q) return undefined
  if (w.s === q || (key && searchKey(w.n) === key)) return 0
  const m = q.toLowerCase()
  const inMeaning = m.length > 1 && (w.m.toLowerCase().includes(m) || !!w.x?.toLowerCase().includes(m))
  if (inMeaning && meanings(w).includes(m)) return 0
  return inMeaning || w.s.includes(q) ? 1 : undefined
}

/** Treffer der Suche: genaue zuerst, sonst in der Reihenfolge von `hits` (siehe reviewedWords). Höchstens `limit`. */
export function searchWords(hits: Iterable<WordHit>, raw: string, limit = 100): WordHit[] {
  const key = searchKey(raw)
  const found: { h: WordHit; m: Match }[] = []
  for (const h of hits) {
    const m = matchWord(h.w, raw, key)
    if (m !== undefined) found.push({ h, m })
  }
  return found
    .sort((a, b) => a.m - b.m)
    .slice(0, limit)
    .map((f) => f.h)
}

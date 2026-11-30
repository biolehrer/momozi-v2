// Strichdaten für „Zeichen üben“ (Paket hanzi-writer-data, beim Bauen nach dist/strokes kopiert, siehe vite.config.ts):
// Jedes Zeichen, das eine Lektion schreiben lässt (`write` in content/hskN/lessons.json), braucht Strichdaten, sonst
// bleibt die Zeichenfläche leer. Für die übrigen Wörter (HSK-Listen, Zusatzwörter), die man in eigene Decks legen kann,
// gibt es nur einen Hinweis; Wörter aus dem Wörterbuch prüft niemand, dort zeigt die App „keine Strichdaten“.
import type { Problems } from './rules.ts'

const HAN = /\p{Script=Han}/u

/** Schriftzeichen eines Worts (Schlüssel „Zeichen|Pinyin“ oder nur die Zeichen), ohne Satzzeichen und Buchstaben */
function hanOf(word: string): string[] {
  return [...word.split('|')[0]].filter((c) => HAN.test(c))
}

export interface StrokeInput {
  /** Schreibwörter je Lektion: wo (für die Meldung) und welche Wortschlüssel */
  write: { where: string; keys: readonly string[] }[]
  /** alle übrigen Wörter, die sich unter „Zeichen üben“ üben lassen (nur Hinweis) */
  words: Iterable<string>
  /** gibt es Strichdaten für dieses Zeichen? */
  has: (ch: string) => boolean
}

export function checkStrokes({ write, words, has }: StrokeInput): { summary: string; problems: Problems; notes: string[] } {
  const problems: Problems = []
  const checked = new Set<string>()
  for (const { where, keys } of write)
    for (const k of keys)
      for (const c of new Set(hanOf(k))) {
        checked.add(c)
        if (!has(c)) problems.push(`${where}: keine Strichdaten für „${c}“ (write: „${k}“)`)
      }
  const missing = new Set<string>()
  for (const w of words) for (const c of hanOf(w)) if (!has(c)) missing.add(c)
  const notes = missing.size
    ? [`${missing.size} Zeichen der Wortlisten ohne Strichdaten (beim Üben ohne Zeichenfläche): ${[...missing].slice(0, 20).join(' ')}`]
    : []
  return { summary: `${checked.size} Zeichen zum Schreiben aus den Lektionen`, problems, notes }
}

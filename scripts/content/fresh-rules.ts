// Regeln für bunte Sätze (Liste `fresh` einer Lektion, Datenmodell in src/lib/content.ts) und für Abwandlungen
// (`variants`). Wie rules.ts ohne Dateizugriff, damit fresh-rules.test.ts zeigen kann, dass sie Fehler finden.
// Aufgerufen von checkCourse.
//
// Bunte Sätze sollen Abwechslung bringen: echte neue Sätze, nicht ein bekannter Satz mit einem getauschten Wort. Eine
// Abwandlung dagegen steht beim Wiederholen an Stelle ihres Satzes und zählt für ihn: Sie muss also sein Lernziel üben.
import type { Problems } from './rules.ts'

/** so viele Wörter hat ein bunter Satz mindestens: zwei Satzteile oder ein Satz mit Ergänzungen, kein Gruß */
export const FRESH_WORDS_MIN = 4
/** in so vielen Wörtern (tauschen, dazu, weg) unterscheidet sich ein bunter Satz mindestens von jedem anderen Satz */
export const FRESH_DIFFERENT_MIN = 3

/** Satz mit seinen Wörtern (Schlüssel wie in sentences.json) */
export interface WordsOf {
  id: string
  words: readonly string[]
}

/** Abstand zweier Sätze in Wörtern: wie viele Wörter man tauschen, einfügen oder streichen muss */
export function wordDistance(a: readonly string[], b: readonly string[]): number {
  let row = Array.from({ length: b.length + 1 }, (_, j) => j)
  for (let i = 1; i <= a.length; i++) {
    const next = [i]
    for (let j = 1; j <= b.length; j++) next[j] = Math.min(row[j] + 1, next[j - 1] + 1, row[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1))
    row = next
  }
  return row[b.length]
}

/**
 * Bunte Sätze, die einem anderen Satz des Kurses (auch einem anderen bunten) bis auf weniger als FRESH_DIFFERENT_MIN
 * Wörter gleichen, und bunte Sätze mit weniger als FRESH_WORDS_MIN Wörtern
 */
export function checkFresh(fresh: readonly WordsOf[], all: readonly WordsOf[]): Problems {
  const p: Problems = []
  const byWord = new Map<string, number[]>()
  all.forEach((s, i) => {
    for (const k of new Set(s.words)) byWord.set(k, [...(byWord.get(k) ?? []), i])
  })
  for (const f of fresh) {
    if (f.words.length < FRESH_WORDS_MIN) p.push(`${f.id}: bunter Satz mit ${f.words.length} Wörtern, nötig sind mindestens ${FRESH_WORDS_MIN}`)
    // nur Sätze mit genug gemeinsamen Wörtern können so nah sein: Abstand ≥ längerer Satz − gemeinsame Wörter
    const shared = new Map<number, number>()
    for (const k of new Set(f.words)) for (const i of byWord.get(k) ?? []) shared.set(i, (shared.get(i) ?? 0) + 1)
    for (const [i, n] of shared) {
      const o = all[i]
      if (o.id === f.id || Math.max(f.words.length, o.words.length) - n >= FRESH_DIFFERENT_MIN) continue
      const d = wordDistance(f.words, o.words)
      if (d < FRESH_DIFFERENT_MIN)
        p.push(`${f.id}: bunter Satz unterscheidet sich von ${o.id} nur in ${d} Wort${d === 1 ? '' : 'en'} – ein echter neuer Satz, mindestens ${FRESH_DIFFERENT_MIN} Wörter anders`)
    }
  }
  return p
}

/**
 * Abwandlung und ihr Satz: Hat der Satz Lernwörter (neue Wörter seiner Lektion), behält die Abwandlung mindestens eins
 * davon, sonst übt sie beim Wiederholen an seiner Stelle etwas anderes. Ein Satz, der nur Neues mischt, gehört unter
 * `fresh`.
 */
export function checkVariantKeepsWord(variant: WordsOf, base: WordsOf, learn: ReadonlySet<string>): Problems {
  const own = base.words.filter((k) => learn.has(k))
  if (!own.length || variant.words.some((k) => own.includes(k))) return []
  return [`${variant.id}: Abwandlung ohne ein Lernwort ihres Satzes ${base.id} (${[...new Set(own)].join(', ')}) – als bunten Satz unter fresh eintragen`]
}

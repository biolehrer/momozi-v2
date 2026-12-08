// Didaktische Regeln für die Übungsteile einer Lektion (Feld `parts`, Datenmodell in src/lib/content.ts). Wie
// rules.ts ohne Dateizugriff, damit part-rules.test.ts zeigen kann, dass sie Fehler finden. Aufgerufen von checkCourse.
//
// Ein Teil soll in 5 bis 7 Minuten zu schaffen sein und nur eine Handvoll Neues bringen. Die Zahlen und ihre Gründe
// stehen in docs/lerninhalte.md, Abschnitt „Übungsteile“.
import { BUILD_WORDS_MIN, type LessonPart } from '../../src/lib/content.ts'
import type { Problems } from './rules.ts'

/** höchstens so viele neue Wörter (HSK- und Zusatzwörter) je Teil: etwa so viel, wie man beim ersten Üben behält */
export const PART_WORDS_MAX = 4
/** höchstens so viele neue Regeln je Teil */
export const PART_GRAMMAR_MAX = 1
/** so viele eigene Sätze (Lern- und Übungssätze) braucht ein Teil mindestens, damit es genug zu üben gibt */
export const PART_SENTENCES_MIN = 4
/** höchstens so viele eigene Sätze je Teil, damit er nicht länger als etwa 7 Minuten dauert */
export const PART_SENTENCES_MAX = 9
/** höchstens so viele Teile je neuer Lektion (etwa 40 Minuten), damit man sie in absehbarer Zeit abschließt */
export const LESSON_PARTS_MAX = 6
/** ab dieser HSK-Stufe gilt LESSON_PARTS_MAX; HSK 1 stand schon vorher und behält drei Lektionen mit 8 Teilen */
export const LESSON_PARTS_FROM_LEVEL = 2

/** Wie viele Teile eine neue Lektion hat: ab HSK LESSON_PARTS_FROM_LEVEL höchstens LESSON_PARTS_MAX */
export function checkLessonSize(lesson: { kind: string }, parts: number, level: number): Problems {
  if (lesson.kind !== 'neu' || level < LESSON_PARTS_FROM_LEVEL || parts <= LESSON_PARTS_MAX) return []
  return [`${parts} Teile, erlaubt sind ab HSK ${LESSON_PARTS_FROM_LEVEL} höchstens ${LESSON_PARTS_MAX} – Lektion in zwei Lektionen teilen`]
}
/**
 * Prüft die Teile einer neuen Lektion:
 *   - je Teil höchstens PART_WORDS_MAX neue Wörter und PART_GRAMMAR_MAX neue Regeln
 *   - nach einem Teil mit neuer Regel kommt ein Teil ohne neue Regel, in dem sie sich setzt
 *   (Kultur-Karten zum Lesen stehen auch unter `grammar`, sind aber keine Regel: `isRule` sortiert sie aus)
 *   - je Teil PART_SENTENCES_MIN bis PART_SENTENCES_MAX eigene Sätze
 *   - Lernsätze haben mindestens BUILD_WORDS_MIN Wörter (src/lib/content.ts), sonst gäbe es beim Satzbau nichts zu bauen
 *   - die Beispiele einer Regel nutzen keine Wörter, die erst in einem späteren Teil kommen (die Regelkarte zeigt
 *     alle Beispiele)
 * Wiederholungen und Tests führen nichts Neues ein; für sie gilt nur die Regel zu Lernsätzen (sie haben keine).
 */
export function checkParts(
  lesson: { kind: string; sentences: readonly string[] },
  parts: readonly LessonPart[],
  wordsOf: (sentenceId: string) => readonly string[] | undefined,
  examplesOf: (grammarId: string) => readonly string[] | undefined,
  isRule: (grammarId: string) => boolean = () => true,
): Problems {
  const out: Problems = []
  for (const id of lesson.sentences) {
    const words = wordsOf(id)
    if (words && words.length < BUILD_WORDS_MIN)
      out.push(`Lernsatz „${id}“ hat weniger als ${BUILD_WORDS_MIN} Wörter – beim Satzbau gäbe es nichts zu bauen; als Übungssatz (practice) eintragen`)
  }
  if (lesson.kind !== 'neu') return out
  const newWords = parts.map((p) => [...(p.words ?? []), ...(p.extra ?? [])])
  parts.forEach((p, i) => {
    const at = `Teil ${i + 1}`
    const words = newWords[i]
    if (words.length > PART_WORDS_MAX) out.push(`${at}: ${words.length} neue Wörter, erlaubt sind ${PART_WORDS_MAX} – Lektion in mehr Teile gliedern`)
    const grammar = (p.grammar ?? []).filter(isRule)
    if (grammar.length > PART_GRAMMAR_MAX) out.push(`${at}: ${grammar.length} neue Regeln, erlaubt ist ${PART_GRAMMAR_MAX}`)
    const own = (p.sentences?.length ?? 0) + (p.practice?.length ?? 0)
    if (own < PART_SENTENCES_MIN) out.push(`${at}: ${own} eigene Sätze, nötig sind mindestens ${PART_SENTENCES_MIN}`)
    if (own > PART_SENTENCES_MAX) out.push(`${at}: ${own} eigene Sätze, erlaubt sind ${PART_SENTENCES_MAX} – Teil teilen`)
    if (!grammar.length) return
    const next = parts[i + 1]
    if (!next) out.push(`${at}: führt eine Regel ein, danach fehlt ein Teil zum Üben ohne neue Regel`)
    else if (next.grammar?.some(isRule)) out.push(`${at}: führt eine Regel ein, Teil ${i + 2} gleich die nächste – dazwischen einen Teil ohne neue Regel`)
    const later = new Set(newWords.slice(i + 1).flat())
    for (const g of grammar)
      for (const ex of examplesOf(g) ?? []) {
        const late = (wordsOf(ex) ?? []).filter((k) => later.has(k))
        if (late.length) out.push(`${at}: Beispiel „${ex}“ zu „${g}“ nutzt Wörter aus späteren Teilen: ${late.join(', ')}`)
      }
  })
  return out
}

// Übung „Wörter erschließen“ (ab HSK 3): Viele neue Wörter bestehen nur aus Zeichen, die man schon kennt (病 aus 生病
// und 人 ergibt 病人). Bevor die Karte „Neues Wort“ so ein Wort vorstellt, fragt die Lektion „Was heißt wohl 病人?“, mit
// vier Bedeutungen zur Wahl (components/lesson/InferWord.svelte). Das übt, was man ab HSK 3 ständig braucht: ein
// unbekanntes Wort aus seinen Zeichen erschließen. „Tipp“ zeigt, was die Zeichen in diesem Wort bedeuten
// (content/hskN/word-parts.json), die Rückmeldung danach dasselbe mit der Bedeutung des Worts.
// Geraten wird, bevor man das Wort lernt: Die Übung zählt nicht als Antwort (isIntro in exercises.ts), ein Fehler kommt
// nicht wieder und schadet der Lernkartei nicht. Sie zählt auch nicht zur Richtzeit des Teils (SECONDS in plan.ts), damit
// sie ihm keine Übungen wegnimmt.
// Welche Wörter sich erschließen lassen und welche Bedeutungen als falsche Antworten dastehen, ist eine sprachliche
// Entscheidung und steht in content/hskN/erschliessen.json (Regeln: scripts/content/infer-rules.ts). Reine Rechenlogik.
import { isReviewed, type InferEntry, type InferFile } from '../content.ts'
import { shuffle, type Rng } from '../rng.ts'
import type { Word } from '../types.ts'
import { shortMeaning } from './distractors.ts'
import type { Exercise } from './exercises.ts'

export type Infer = Extract<Exercise, { kind: 'infer' }>

/** Aufgaben aller Stufen nach Wortschlüssel, nur aus geprüften Dateien */
export function inferIndex(files: readonly (InferFile | undefined)[]): Map<string, InferEntry> {
  const out = new Map<string, InferEntry>()
  for (const f of files) if (f && isReviewed(f.reviewed)) for (const [k, e] of Object.entries(f.words)) out.set(k, e)
  return out
}

/** Die Aufgabe zu einem Wort: das Wort und seine falschen Antworten, gemischt */
export function inferTask(key: string, entry: InferEntry, rng: Rng): Infer {
  return { kind: 'infer', key, options: shuffle([key, ...entry.wrong], rng) }
}

/**
 * Was eine Antwort zeigt: beim gesuchten Wort die Bedeutung aus der Aufgabe (`de`) oder sonst, wie bei allen anderen,
 * die erste Bedeutung der Wortliste (wie bei „Was bedeutet das?“)
 */
export function inferOption(option: string, ex: Pick<Infer, 'key'>, word: Pick<Word, 'm'> | undefined, entry: InferEntry | undefined): string {
  if (option === ex.key && entry?.de) return entry.de
  return word ? shortMeaning(word.m) : ''
}

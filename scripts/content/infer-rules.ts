// Prüfregeln für „Wörter erschließen“ (content/hskN/erschliessen.json; Typen: InferFile in src/lib/content.ts, Übung:
// src/lib/lesson/infer.ts). Ein Wort taugt, wenn es ein neues Wort seiner Stufe aus mehreren Zeichen ist, jedes davon
// schon in einem früheren Wort vorkam und die Zerlegung (word-parts.json) es für „Tipp“ aufschlüsselt. Die drei falschen
// Antworten sind andere Wörter: keins mit gleicher Bedeutung, keins, das dieselbe Lektion erst danach vorstellt (sonst
// stünde seine Bedeutung schon als falsch da, bevor man es lernt), und mindestens eins mit einem Zeichen des Worts, damit
// man wirklich auf die Zeichen schauen muss. Ob sich ein Wort aus seinen Zeichen erschließen lässt und keine falsche
// Antwort ebenso gut passt, entscheidet der Mensch: Prüfvermerk. Steht die Antwort schon wörtlich in der Bedeutung eines
// Teils (房子 „Haus“, 房 „Haus“), löst „Tipp“ die Aufgabe, statt zu helfen: Dann taugt das Wort nicht.
import { partsOf, type PathLesson } from '../../src/lib/content.ts'
import { meaningTerms, sameMeaning, shortMeaning } from '../../src/lib/lesson/distractors.ts'
import type { Word } from '../../src/lib/types.ts'
import { checkGermanText, checkReviewed, type Problems } from './rules.ts'

const FIELDS = new Set(['level', 'reviewed', 'words'])
const ENTRY_FIELDS = new Set(['de', 'wrong'])
/** so viele falsche Antworten, mit dem Wort vier zur Wahl */
export const WRONG = 3

export interface InferContext {
  /** Wörter der HSK-Listen und Zusatzwörter */
  words: ReadonlyMap<string, Word>
  /** Zusatzwörter, die Namen sind: Ihre Zeichen stehen für den Laut, nicht für eine Bedeutung */
  names: ReadonlySet<string>
  /** Stufe jedes HSK-Worts */
  levelOf: (key: string) => number | undefined
  path: readonly PathLesson[]
  /** Zerlegung von Wörtern (word-parts.json aller Stufen): Teil und seine Bedeutung im Wort */
  parts: ReadonlyMap<string, readonly (readonly [string, string])[]>
  today: string
}

const isObject = (v: unknown): v is Record<string, unknown> => !!v && typeof v === 'object' && !Array.isArray(v)
const han = (s: string) => [...s].filter((ch) => /\p{Script=Han}/u.test(ch))

export function checkInfer(file: string, data: unknown, ctx: InferContext): { summary: string; problems: Problems } {
  const problems: Problems = []
  const p = (msg: string) => problems.push(`${file}: ${msg}`)
  if (!isObject(data)) return { summary: '', problems: [`${file}: Objekt erwartet`] }
  for (const k of Object.keys(data)) if (!FIELDS.has(k)) p(`unbekanntes Feld „${k}“`)
  const level = Number(file.match(/hsk(\d+)\//)?.[1])
  if (data.level !== level) p(`level muss ${level} sein (wie der Ordner)`)
  for (const m of checkReviewed(data.reviewed, ctx.today)) p(m)
  if (!isObject(data.words)) {
    p('words: Objekt erwartet (Wortschlüssel → Aufgabe)')
    return { summary: '', problems }
  }

  // Reihenfolge, in der der Pfad die Wörter vorstellt, und die Lektion dazu (wie planLesson: Teil für Teil)
  const order = new Map<string, { at: number; lesson: string }>()
  for (const l of ctx.path)
    for (const part of partsOf(l))
      for (const k of [...part.words, ...part.extra]) if (!order.has(k)) order.set(k, { at: order.size, lesson: l.id })

  let count = 0
  for (const [key, entry] of Object.entries(data.words)) {
    const label = `„${key}“`
    const w = ctx.words.get(key)
    if (!w) {
      p(`${label} ist kein Wort aus den HSK-Listen`)
      continue
    }
    if (ctx.levelOf(key) !== level) p(`${label} ist kein Wort aus HSK ${level}`)
    const own = order.get(key)
    if (!own) {
      p(`${label} kommt im Lernpfad nicht vor`)
      continue
    }
    const chars = han(w.s)
    if (chars.length < 2) p(`${label}: nur Wörter aus mehreren Zeichen lassen sich erschließen`)
    if (!ctx.parts.has(key)) p(`${label}: Zerlegung in word-parts.json fehlt (für „Tipp“ und die Rückmeldung)`)
    // jedes Zeichen aus einem früheren Wort, das kein Name ist
    const known = new Set<string>()
    for (const [k, o] of order) if (o.at < own.at && !ctx.names.has(k)) for (const ch of han(ctx.words.get(k)?.s ?? '')) known.add(ch)
    const unknown = chars.filter((ch) => !known.has(ch))
    if (unknown.length) p(`${label}: ${unknown.join(' ')} kam vorher in keinem Wort vor`)

    if (!isObject(entry)) {
      p(`${label}: Objekt mit wrong (und de) erwartet`)
      continue
    }
    count++
    for (const k of Object.keys(entry)) if (!ENTRY_FIELDS.has(k)) p(`${label}: unbekanntes Feld „${k}“`)
    // die Bedeutung als Antwort: aus der Wortliste, nur eine andere als die erste
    if (entry.de !== undefined) {
      const errors = checkGermanText(`${label} (de)`, entry.de)
      errors.forEach(p)
      if (!errors.length && typeof entry.de === 'string') {
        const terms = meaningTerms(w.m)
        const missing = [...meaningTerms(entry.de)].filter((t) => !terms.has(t))
        if (missing.length) p(`${label}: de „${entry.de}“ nimmt nur Bedeutungen aus der Wortliste („${w.m}“), nicht ${missing.join(', ')}`)
        if (entry.de === shortMeaning(w.m)) p(`${label}: de ist schon die erste Bedeutung, kann weg`)
      }
    }
    const answer = typeof entry.de === 'string' ? entry.de : shortMeaning(w.m)
    const answerTerms = meaningTerms(answer)
    for (const [zh, de] of ctx.parts.get(key) ?? [])
      if ([...meaningTerms(de)].some((t) => answerTerms.has(t))) p(`${label}: „Tipp“ verrät die Antwort „${answer}“ (${zh} „${de}“)`)

    const wrong = entry.wrong
    if (!Array.isArray(wrong) || wrong.length !== WRONG || !wrong.every((x) => typeof x === 'string')) {
      p(`${label}: wrong braucht genau ${WRONG} Wortschlüssel`)
      continue
    }
    if (new Set(wrong).size !== wrong.length) p(`${label}: falsche Antworten doppelt`)
    const shown = new Map<string, string>([[answer, key]])
    let sharesChar = false
    for (const k of wrong as string[]) {
      const d = ctx.words.get(k)
      if (!d || ctx.names.has(k)) {
        p(`${label}: „${k}“ ist kein Wort aus den HSK-Listen oder Zusatzwörtern (ohne Namen)`)
        continue
      }
      if (k === key) p(`${label}: das Wort selbst steht bei den falschen Antworten`)
      if (sameMeaning(w, d)) p(`${label}: „${k}“ („${d.m}“) teilt eine Bedeutung mit dem Wort`)
      const text = shortMeaning(d.m)
      const other = shown.get(text)
      if (other) p(`${label}: „${k}“ zeigt dieselbe Antwort „${text}“ wie „${other}“`)
      shown.set(text, k)
      const o = order.get(k)
      if (o && o.lesson === own.lesson && o.at > own.at) p(`${label}: „${k}“ stellt dieselbe Lektion erst danach vor`)
      if (han(d.s).some((ch) => chars.includes(ch))) sharesChar = true
    }
    if (!sharesChar) p(`${label}: mindestens eine falsche Antwort braucht ein Zeichen des Worts`)
  }
  return { summary: `${count} Wörter`, problems }
}

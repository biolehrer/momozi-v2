// Prüfregeln für geschärfte Bedeutungen (content/hskN/word-meanings.json; Typen und Anwendung: src/lib/word-meanings.ts).
//
// - Form und Prüfvermerk; jeder Schlüssel ist ein Wort der HSK-Liste dieser Stufe.
// - `was` ist die Bedeutung, die die Liste gerade hat. Weicht sie ab, hat ein neuer Import aus Momozì sie geändert:
//   Die Schärfung wirkt dann nicht mehr und muss neu angesehen werden.
// - Die Schärfung behält einen Begriff der alten Bedeutung (sameMeaning), damit gleichbedeutende Wörter weiter nie
//   Ablenker füreinander werden; sie unterscheidet sich in der ersten Bedeutung, die Antworten und Paare zeigen.
import { sameMeaning, shortMeaning } from '../../src/lib/lesson/distractors.ts'
import type { Word } from '../../src/lib/types.ts'
import { checkGermanText, checkReviewed, type Problems } from './rules.ts'

const FIELDS = new Set(['level', 'reviewed', 'meanings'])
const FIX_FIELDS = new Set(['m', 'was'])

const isObject = (v: unknown): v is Record<string, unknown> => !!v && typeof v === 'object' && !Array.isArray(v)

/** `list`: Wörter der HSK-Liste dieser Stufe, nach Zeichen|Pinyin wie in der Liste, mit der Bedeutung aus Momozì */
export function checkWordMeanings(file: string, data: unknown, list: ReadonlyMap<string, Word>, today: string): { summary: string; problems: Problems } {
  const problems: Problems = []
  const p = (msg: string) => problems.push(`${file}: ${msg}`)
  if (!isObject(data)) return { summary: '', problems: [`${file}: Objekt erwartet`] }
  for (const k of Object.keys(data)) if (!FIELDS.has(k)) p(`unbekanntes Feld „${k}“`)
  const level = Number(file.match(/hsk(\d+)\//)?.[1])
  if (data.level !== level) p(`level muss ${level} sein (wie der Ordner)`)
  for (const m of checkReviewed(data.reviewed, today)) p(m)
  if (!isObject(data.meanings)) {
    p('meanings: Objekt erwartet (Wortschlüssel → { m, was })')
    return { summary: '', problems }
  }
  let n = 0
  for (const [key, fix] of Object.entries(data.meanings)) {
    const w = list.get(key)
    if (!w) {
      p(`„${key}“ ist kein Wort der HSK-${level}-Liste (Schlüssel Zeichen|Pinyin wie in der Liste)`)
      continue
    }
    if (!isObject(fix)) {
      p(`${w.s}: Objekt { m, was } erwartet`)
      continue
    }
    for (const k of Object.keys(fix)) if (!FIX_FIELDS.has(k)) p(`${w.s}: unbekanntes Feld „${k}“`)
    const errors = [...checkGermanText(`${w.s}: m`, fix.m), ...checkGermanText(`${w.s}: was`, fix.was)]
    errors.forEach(p)
    if (errors.length) continue
    const m = fix.m as string
    if (fix.was !== w.m) {
      p(`${w.s}: Die Liste sagt jetzt „${w.m}“ statt „${String(fix.was)}“ (neuer Import aus Momozì): Schärfung neu ansehen`)
      continue
    }
    if (m === w.m) p(`${w.s}: m gleicht der Bedeutung der Liste (überflüssig)`)
    else if (!sameMeaning({ ...w, m }, w)) p(`${w.s}: „${m}“ behält keinen Begriff von „${w.m}“; gleichbedeutende Wörter würden sonst Ablenker füreinander`)
    else if (shortMeaning(m) === shortMeaning(w.m)) p(`${w.s}: Die erste Bedeutung bleibt „${shortMeaning(m)}“; geschärft werden soll gerade sie`)
    n++
  }
  return { summary: `${n} geschärfte Bedeutungen`, problems }
}

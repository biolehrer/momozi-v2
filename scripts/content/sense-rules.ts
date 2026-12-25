// Prüfregeln für die Bedeutungen eines Wortes mit Beispielsätzen (`senses` in content/hskN/word-usage.json; Auswahl
// und Anzeige: src/lib/word-examples.ts, components/WordExamples.svelte).
//
// - Ein Wort aus den HSK-Listen steht in der Datei seiner Stufe (die App legt alle Stufen zusammen, so gibt es jedes
//   Wort nur einmal) und hat mindestens zwei Bedeutungen; eine allein zeigt die App ohne Überschrift.
// - Jede Bedeutung hat eine kurze deutsche Überschrift (Chinesisch darin mit eindeutigem Pinyin, gelesen auf der Stufe
//   des Wortes oder der Regel) und eine Grammatikregel oder eigene Sätze.
// - Die Sätze, die die App zeigt (eigene Sätze, sonst Beispiele und Übungssätze der Regel), gibt es, und das Wort steht
//   in ihrer Wortzerlegung; sonst bliebe die Bedeutung leer oder das Wort wäre nicht markiert.
// - Keine Überschrift und keine Regel ohne eigene Sätze doppelt.
import type { Word } from '../../src/lib/types.ts'
import { zhTextParts, type ZhReader } from '../../src/lib/zh-text.ts'
import { checkGermanText, type Problems } from './rules.ts'

/** Überschrift einer Bedeutung: eine Zeile im kleinen Fenster */
export const MAX_SENSE = 40
const SENSE_FIELDS = new Set(['de', 'grammar', 'sentences'])

export interface SenseContext {
  words: ReadonlyMap<string, Word>
  /** erste HSK-Stufe des Wortes in den Listen */
  levelOf: (k: string) => number | undefined
  sentences: ReadonlyMap<string, { readonly words: readonly string[] }>
  /** Beispiele und Übungssätze je Grammatikregel */
  rules: ReadonlyMap<string, readonly string[]>
  readerFor: (level: number) => ZhReader
}

const isObject = (v: unknown): v is Record<string, unknown> => !!v && typeof v === 'object' && !Array.isArray(v)
const ruleLevel = (id: string) => Number(id.match(/^h(\d+)-/)?.[1] ?? 0)

export function checkWordSenses(file: string, data: unknown, ctx: SenseContext): Problems {
  const problems: Problems = []
  const p = (msg: string) => problems.push(`${file}: ${msg}`)
  if (!isObject(data) || data.senses === undefined) return problems
  if (!isObject(data.senses)) return [`${file}: senses: Objekt erwartet (Wortschlüssel → Bedeutungen)`]
  const level = Number(file.match(/hsk(\d+)\//)?.[1])

  for (const [k, list] of Object.entries(data.senses)) {
    const where = `senses ${k}`
    const word = ctx.words.get(k)
    if (!word) {
      p(`${where}: kein Wort aus den HSK-Listen oder Zusatzwörtern`)
      continue
    }
    const at = ctx.levelOf(k)
    if (at !== level) p(`${where}: gehört in die Datei von HSK ${at ?? '?'} (Stufe des Wortes)`)
    if (!Array.isArray(list) || list.length < 2) {
      p(`${where}: Liste mit mindestens zwei Bedeutungen erwartet`)
      continue
    }
    const heads = new Set<string>()
    const bare = new Set<string>()
    for (const [i, e] of list.entries()) {
      const at = `${where} ${i + 1}`
      if (!isObject(e)) {
        p(`${at}: Objekt erwartet`)
        continue
      }
      for (const f of Object.keys(e)) if (!SENSE_FIELDS.has(f)) p(`${at}: unbekanntes Feld „${f}“`)
      const grammar = e.grammar
      if (grammar !== undefined && (typeof grammar !== 'string' || !ctx.rules.has(grammar))) p(`${at}: Grammatikregel „${String(grammar)}“ gibt es nicht`)
      const rule = typeof grammar === 'string' && ctx.rules.has(grammar) ? grammar : undefined

      const errors = checkGermanText(`${at}: de`, e.de)
      errors.forEach(p)
      if (!errors.length && typeof e.de === 'string') {
        if (e.de.length > MAX_SENSE) p(`${at}: de: ${e.de.length} Zeichen, höchstens ${MAX_SENSE}`)
        if (heads.has(e.de)) p(`${at}: Überschrift „${e.de}“ doppelt`)
        heads.add(e.de)
        const reader = ctx.readerFor(Math.max(level, rule ? ruleLevel(rule) : 0))
        for (const part of zhTextParts(e.de, reader))
          if (part.kind === 'zh' && part.problem) p(`${at}: kein eindeutiges Pinyin für „${part.text}“ (${part.problem}); Abhilfe: Pinyin in Klammern dahinter`)
      }

      let shown: readonly string[] = []
      if (e.sentences !== undefined) {
        if (!Array.isArray(e.sentences) || !e.sentences.length) p(`${at}: sentences: Liste mit Satz-IDs erwartet`)
        else {
          const ids = e.sentences as unknown[]
          if (new Set(ids).size !== ids.length) p(`${at}: Satz doppelt`)
          for (const id of ids) {
            const s = typeof id === 'string' ? ctx.sentences.get(id) : undefined
            if (!s) p(`${at}: Satz „${String(id)}“ gibt es nicht`)
            else if (!s.words.includes(k)) p(`${at}: ${word.s} steht nicht in der Wortzerlegung von ${id}`)
          }
          shown = ids.filter((id): id is string => typeof id === 'string')
        }
      } else if (rule) {
        if (bare.has(rule)) p(`${at}: Regel ${rule} ohne eigene Sätze doppelt (gleiche Sätze)`)
        bare.add(rule)
        shown = ctx.rules.get(rule)!
        if (!shown.some((id) => ctx.sentences.get(id)?.words.includes(k))) p(`${at}: kein Satz der Regel ${rule} enthält ${word.s}`)
      } else if (grammar === undefined) p(`${at}: braucht eine Grammatikregel (grammar) oder Sätze (sentences)`)
    }
  }
  return problems
}

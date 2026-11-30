// Prüfregeln für die Zerlegung von Wörtern (content/hskN/word-parts.json; Typen: WordPartsFile in src/lib/content.ts,
// Anzeige: components/lesson/StrokeOrder.svelte auf der Karte „Neues Wort“). Jedes Wort steht in den HSK-Listen oder
// Zusatzwörtern und hat mehrere Zeichen; seine Teile ergeben zusammen genau diese Zeichen, ein Teil ist ein Zeichen
// oder ein Teilwort. Jede Bedeutung ist kurz und deutsch (passt unter ein Kästchen), ohne chinesische Zeichen; reine
// Funktion steht ganz in Klammern („(Mehrzahl)“). Ob die Bedeutung stimmt, prüft der Mensch: Prüfvermerk.
import type { Word } from '../../src/lib/types.ts'
import { checkGermanText, checkReviewed, type Problems } from './rules.ts'

const FIELDS = new Set(['level', 'reviewed', 'words'])
/** höchstens so lang, damit die Bedeutung unter einem Kästchen in höchstens zwei Zeilen steht */
export const MAX_PART = 18

export interface PartsContext {
  /** Wörter der HSK-Listen und Zusatzwörter */
  words: ReadonlyMap<string, Word>
  today: string
}

const isObject = (v: unknown): v is Record<string, unknown> => !!v && typeof v === 'object' && !Array.isArray(v)
const han = (s: string) => [...s].filter((ch) => /\p{Script=Han}/u.test(ch))

export function checkWordParts(file: string, data: unknown, ctx: PartsContext): { summary: string; problems: Problems } {
  const problems: Problems = []
  const p = (msg: string) => problems.push(`${file}: ${msg}`)
  if (!isObject(data)) return { summary: '', problems: [`${file}: Objekt erwartet`] }
  for (const k of Object.keys(data)) if (!FIELDS.has(k)) p(`unbekanntes Feld „${k}“`)
  const level = file.match(/hsk(\d+)\//)?.[1]
  if (data.level !== Number(level)) p(`level muss ${level} sein (wie der Ordner)`)
  for (const m of checkReviewed(data.reviewed, ctx.today)) p(m)
  if (!isObject(data.words)) {
    p('words: Objekt erwartet (Wortschlüssel → Teile)')
    return { summary: '', problems }
  }

  let count = 0
  for (const [key, parts] of Object.entries(data.words)) {
    const w = ctx.words.get(key)
    if (!w) {
      p(`„${key}“ ist kein Wort aus den HSK-Listen oder Zusatzwörtern`)
      continue
    }
    const chars = han(w.s)
    if (chars.length < 2) p(`„${key}“: nur Wörter aus mehreren Zeichen werden zerlegt`)
    if (!Array.isArray(parts) || parts.length < 2) {
      p(`„${key}“: mindestens zwei Teile als [Zeichen, Bedeutung]`)
      continue
    }
    count++
    const pieces: string[] = []
    parts.forEach((part, i) => {
      const label = `„${key}“ Teil ${i + 1}`
      if (!Array.isArray(part) || part.length !== 2 || typeof part[0] !== 'string') return p(`${label}: [Zeichen, Bedeutung] erwartet`)
      const [zh, de] = part as [string, unknown]
      pieces.push(zh)
      if (!zh || han(zh).length !== [...zh].length) p(`${label}: „${zh}“ muss aus Zeichen bestehen`)
      const errors = checkGermanText(`${label} (Bedeutung)`, de)
      errors.forEach(p)
      if (errors.length || typeof de !== 'string') return
      if (de.length > MAX_PART) p(`${label}: „${de}“ hat ${de.length} Zeichen, höchstens ${MAX_PART}`)
      if (/\p{Script=Han}/u.test(de)) p(`${label}: keine chinesischen Zeichen in der Bedeutung`)
    })
    if (pieces.join('') !== chars.join('')) p(`„${key}“: Teile „${pieces.join(' + ')}“ ergeben nicht das Wort ${w.s}`)
  }
  return { summary: `${count} Wörter`, problems }
}

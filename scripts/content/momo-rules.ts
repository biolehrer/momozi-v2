// Prüfregeln für Momos Hinweise (content/momo.json; Auslöser, Platzhalter und Typen: src/lib/momo/hints.ts).
// Jeder Hinweis der App steht genau einmal da, mit Ort (where), Haltung und einer oder zwei Seiten; die erste Seite hat
// eine Überschrift. Die Texte sind kurz genug für Momos Sprechblase. Platzhalter lassen sich auflösen: {lektion:<ID>}
// nur mit einem Grammatikpunkt, den eine Lektion einführt, {stufe} nur beim Abschlusstest. Chinesisch in den Texten
// sind Wörter aus den HSK-Listen oder Zusatzwörtern, und Pinyin dahinter passt zu ihnen.
import { MOMO_POSES } from '../../src/lib/momo/figure.ts'
import { MOMO_HINTS, PLACEHOLDER, PLACEHOLDERS } from '../../src/lib/momo/hints.ts'
import { displayPinyin, markedSyllables } from '../../src/lib/pinyin/pinyin.ts'
import type { Word } from '../../src/lib/types.ts'
import { checkGermanText, checkReviewed, type Problems } from './rules.ts'

const FIELDS = new Set(['reviewed', 'hints'])
const HINT_FIELDS = new Set(['id', 'where', 'pose', 'wave', 'word', 'pages'])
const PAGE_FIELDS = new Set(['title', 'text', 'pose'])
/** höchstens so lang, damit die Sprechblase auf dem Handy nicht den Bildschirm füllt */
export const MAX_TITLE = 40
export const MAX_TEXT = 420
/** Platzhalter, die nur die Seite eines bestimmten Hinweises füllen kann */
const ONLY_FOR: Readonly<Record<string, readonly string[]>> = { stufe: ['pruefung', 'zwischentest'] }
/** ein Wort mit Tonzeichen: Pinyin */
const TONE_MARK = /[āáǎàēéěèīíǐìōóǒòūúǔùǖǘǚǜ]/i

export interface MomoContext {
  /** Wörter der HSK-Listen und Zusatzwörter */
  words: ReadonlyMap<string, Word>
  /** Grammatikpunkte, die eine Lektion einführt */
  lessonGrammar: ReadonlySet<string>
  today: string
}

const isObject = (v: unknown): v is Record<string, unknown> => !!v && typeof v === 'object' && !Array.isArray(v)

/** Chinesisch in einem Text: bekannte Wörter, und steht Pinyin mit Tonzeichen dahinter, passt es */
export function checkChinese(label: string, text: string, words: ReadonlyMap<string, Word>): Problems {
  const problems: Problems = []
  const readings = new Map<string, string[]>()
  /** Silbe für Silbe, Erhua angehängt: „yī diǎnr“ */
  const spacedOf = new Map<string, string>()
  for (const w of words.values()) {
    const py = displayPinyin(w.n)
    readings.set(w.s, [...(readings.get(w.s) ?? []), py])
    spacedOf.set(py, markedSyllables(w.n).join(' ').replace(/ r$/, 'r'))
  }
  for (const m of text.matchAll(/\p{Script=Han}+/gu)) {
    const run = m[0]
    const known = readings.get(run)
    if (!known) {
      problems.push(`${label}: „${run}“ ist kein Wort aus den HSK-Listen oder Zusatzwörtern`)
      continue
    }
    const after = text.slice((m.index ?? 0) + run.length).replace(/^\s+/, '')
    const next = after.match(/^[\p{L}\p{M}]+/u)?.[0] ?? ''
    if (!TONE_MARK.test(next)) continue
    // zusammengeschrieben wie in der App (Lìnà) oder Silbe für Silbe (Lì nà)
    const fits = known.some((py) =>
      [py, py.replace(/’/g, ''), spacedOf.get(py) ?? py].some((form) => {
        const head = after.slice(0, form.length)
        return head.toLowerCase() === form.toLowerCase() && !/^[\p{L}\p{M}]/u.test(after.slice(form.length))
      }),
    )
    if (!fits) problems.push(`${label}: Pinyin hinter „${run}“ passt nicht, erwartet ${known.map((k) => `„${k}“`).join(' oder ')}`)
  }
  return problems
}

/** Platzhalter eines Textes (hints.ts): bekannt, mit passendem Argument, nur wo die Seite sie füllen kann */
export function checkPlaceholders(label: string, text: string, hint: string, lessonGrammar: ReadonlySet<string>): Problems {
  const problems: Problems = []
  for (const m of text.matchAll(PLACEHOLDER)) {
    const [whole, name, arg] = m
    if (!(PLACEHOLDERS as readonly string[]).includes(name)) problems.push(`${label}: unbekannter Platzhalter ${whole}`)
    else if (name === 'lektion') {
      if (!arg || !lessonGrammar.has(arg)) problems.push(`${label}: ${whole} nennt keinen Grammatikpunkt einer Lektion`)
    } else if (arg !== undefined) problems.push(`${label}: ${whole} braucht keine Angabe nach dem Doppelpunkt`)
    else if (ONLY_FOR[name] && !ONLY_FOR[name].includes(hint))
      problems.push(`${label}: ${whole} gibt es nur in den Hinweisen ${ONLY_FOR[name].map((h) => `„${h}“`).join(' und ')}`)
  }
  if (/[{}]/.test(text.replace(PLACEHOLDER, ''))) problems.push(`${label}: geschweifte Klammer ohne gültigen Platzhalter`)
  return problems
}

export function checkMomo(file: string, data: unknown, ctx: MomoContext): { summary: string; problems: Problems } {
  const problems: Problems = []
  const p = (msg: string) => problems.push(`${file}: ${msg}`)
  if (!isObject(data)) return { summary: '', problems: [`${file}: Objekt erwartet`] }
  for (const k of Object.keys(data)) if (!FIELDS.has(k)) p(`unbekanntes Feld „${k}“`)
  for (const m of checkReviewed(data.reviewed, ctx.today)) p(m)
  if (!Array.isArray(data.hints)) {
    p('hints: Liste erwartet')
    return { summary: '', problems }
  }

  const seen = new Set<string>()
  let pages = 0
  data.hints.forEach((h, i) => {
    if (!isObject(h)) return p(`hints[${i}]: Objekt erwartet`)
    const id = typeof h.id === 'string' ? h.id : ''
    const label = `hints[${i}]${id ? ` (${id})` : ''}`
    for (const k of Object.keys(h)) if (!HINT_FIELDS.has(k)) p(`${label}: unbekanntes Feld „${k}“`)
    if (!(MOMO_HINTS as readonly string[]).includes(id)) p(`${label}: id muss einer der Hinweise der App sein (${MOMO_HINTS.join(', ')})`)
    else if (seen.has(id)) p(`${label}: kommt doppelt vor`)
    seen.add(id)
    checkGermanText(`${label}.where`, h.where).forEach(p)
    if (!(MOMO_POSES as readonly unknown[]).includes(h.pose)) p(`${label}: pose muss ${MOMO_POSES.join(', ')} sein`)
    if (h.wave !== undefined && typeof h.wave !== 'boolean') p(`${label}: wave muss true oder false sein`)
    if (id === 'lena' && (typeof h.word !== 'string' || !ctx.words.has(h.word)))
      p(`${label}: word muss das Wort sein, bei dessen Vorstellung Momo kommt (aus den HSK-Listen oder Zusatzwörtern)`)
    if (id !== 'lena' && h.word !== undefined) p(`${label}: word gibt es nur beim Hinweis „lena“`)

    if (!Array.isArray(h.pages) || h.pages.length < 1 || h.pages.length > 2) return p(`${label}: pages muss eine oder zwei Seiten haben`)
    h.pages.forEach((pg, j) => {
      const pl = `${label}.pages[${j}]`
      if (!isObject(pg)) return p(`${pl}: Objekt erwartet`)
      pages++
      for (const k of Object.keys(pg)) if (!PAGE_FIELDS.has(k)) p(`${pl}: unbekanntes Feld „${k}“`)
      if (j === 0 && pg.title === undefined) p(`${pl}: Die erste Seite braucht eine Überschrift (title)`)
      for (const [field, max] of [
        ['title', MAX_TITLE],
        ['text', MAX_TEXT],
      ] as const) {
        const v = pg[field]
        if (field === 'title' && v === undefined) continue
        const errors = checkGermanText(`${pl}.${field}`, v)
        errors.forEach(p)
        if (errors.length || typeof v !== 'string') continue
        if (v.length > max) p(`${pl}.${field}: ${v.length} Zeichen, höchstens ${max}`)
        checkPlaceholders(`${pl}.${field}`, v, id, ctx.lessonGrammar).forEach(p)
        checkChinese(`${pl}.${field}`, v, ctx.words).forEach(p)
        // Der Zwischentest prüft nur Band 1; „Abschlusstest“ oder „für HSK …“ stimmen dort nicht
        if (id === 'zwischentest' && /Abschlusstest/.test(v)) p(`${pl}.${field}: Der Zwischentest ist kein Abschlusstest`)
      }
      if (pg.pose !== undefined && !(MOMO_POSES as readonly unknown[]).includes(pg.pose)) p(`${pl}: pose muss ${MOMO_POSES.join(', ')} sein`)
    })
  })
  for (const id of MOMO_HINTS) if (!seen.has(id)) p(`Hinweis „${id}“ fehlt`)
  return { summary: `${data.hints.length} Hinweise, ${pages} Seiten`, problems }
}

// Prüfregeln für die Bausteine der Zeichen (content/hskN/bausteine.json, Typen Baustein und BausteinFile in
// src/lib/content.ts). Ohne Dateizugriff; checkCourse (course-rules.ts) ruft sie mit den Einheiten des Lernpfads und den
// Zerlegungsdaten auf (zerlegung.ts).
//
// Geprüft wird:
//   - Aufbau: { level, bausteine, reviewed }; je Baustein part (ein Zeichen), de (kurze Bedeutung), unit (eine Einheit
//     der Stufe), chars (mindestens ein Zeichen), optional known; Prüfvermerk
//   - jeder Baustein nur einmal je Stufe, höchstens BAUSTEINE_PER_UNIT je Einheit
//   - der Baustein steckt laut Zerlegungsdaten in jedem Zeichen aus chars und known
//   - chars lässt die Einheit schreiben (write ihrer Lektionen), known wurde vor der Einheit geschrieben
//
// Dazu die Angaben für den Reiter „Bausteine“ (content/bausteine.json, Typ BausteinInfoFile), checkBausteinInfo:
//   - jeder Baustein der Stufen hat genau einen Eintrag, keiner steht dort ohne Stufe
//   - Grundform (full) ist ein anderes Zeichen als der Baustein, mit passendem Pinyin (fullPinyin)
//   - Stelle aus BAUSTEIN_PLACES; Merksatz kurz, jede chinesische Stelle mit eindeutigem und passendem Pinyin
//   - für jeden Baustein gibt es Strichdaten, denn die App zeichnet ihn (auch ⻊, siehe lib/zeichen/derived-strokes.ts)
import { BAUSTEIN_PLACES } from '../../src/lib/content.ts'
import { zhTextParts, type ZhReader } from '../../src/lib/zh-text.ts'
import { checkGermanText, checkPinyin, checkReviewed, type Problems, type Readings } from './rules.ts'
import type { Zerlegung } from './zerlegung.ts'

type Obj = Record<string, unknown>
const isObj = (v: unknown): v is Obj => !!v && typeof v === 'object' && !Array.isArray(v)
const oneChar = (v: unknown): v is string => typeof v === 'string' && [...v].length === 1
const isHan = (ch: string) => /\p{Script=Han}/u.test(ch)

/** höchstens so viele Bausteine führt eine Einheit ein (Entwurf HSK 2: drei je Rolle) */
export const BAUSTEINE_PER_UNIT = 3
/** längste Bedeutung eines Bausteins (sie steht klein beim Zeichen) */
export const BAUSTEIN_DE_MAX = 24

export interface BausteinContext {
  /** Einheiten der Stufe: Zeichen, die sie schreiben lässt, und die vor ihr geschrieben wurden */
  units: ReadonlyMap<string, { written: ReadonlySet<string>; before: ReadonlySet<string> }>
  zerlegung: Zerlegung
  today: string
}

export function checkBausteine(file: string, data: unknown, level: number, ctx: BausteinContext): { problems: Problems; count: number } {
  const problems: Problems = []
  const add = (where: string, list: Problems) => problems.push(...list.map((p) => `${where}: ${p}`))
  if (!isObj(data) || !Array.isArray(data.bausteine)) return { problems: [`${file}: erwartet { level, bausteine: [...], reviewed }`], count: 0 }
  for (const k of Object.keys(data)) if (!['level', 'bausteine', 'reviewed'].includes(k)) problems.push(`${file}: unbekanntes Feld „${k}“`)
  if (data.level !== level) problems.push(`${file}: level ${String(data.level)} passt nicht zum Ordner (HSK ${level})`)
  add(file, checkReviewed(data.reviewed, ctx.today))
  const parts = new Set<string>()
  const perUnit = new Map<string, number>()
  data.bausteine.forEach((b: unknown, i: number) => {
    const where = `${file} ${isObj(b) && typeof b.part === 'string' ? b.part : `#${i + 1}`}`
    if (!isObj(b)) return problems.push(`${where}: kein Baustein`)
    for (const k of Object.keys(b)) if (!['part', 'de', 'unit', 'chars', 'known'].includes(k)) problems.push(`${where}: unbekanntes Feld „${k}“`)
    if (!oneChar(b.part)) return problems.push(`${where}: part ist genau ein Zeichen`)
    if (parts.has(b.part)) problems.push(`${where}: Baustein steht zweimal in der Datei`)
    parts.add(b.part)
    add(where, checkGermanText('de', b.de))
    if (typeof b.de === 'string' && [...b.de].length > BAUSTEIN_DE_MAX) problems.push(`${where}: de hat mehr als ${BAUSTEIN_DE_MAX} Zeichen`)
    const unit = typeof b.unit === 'string' ? ctx.units.get(b.unit) : undefined
    if (!unit) problems.push(`${where}: unit „${String(b.unit)}“ ist keine Einheit von HSK ${level}`)
    else {
      const n = (perUnit.get(b.unit as string) ?? 0) + 1
      perUnit.set(b.unit as string, n)
      if (n === BAUSTEINE_PER_UNIT + 1) problems.push(`${where}: ${b.unit} führt mehr als ${BAUSTEINE_PER_UNIT} Bausteine ein`)
    }
    const list = (key: 'chars' | 'known', required: boolean): string[] => {
      const v = b[key]
      if (v === undefined && !required) return []
      if (!Array.isArray(v) || (required && !v.length)) {
        problems.push(`${where}: ${key} ist eine Liste von Zeichen${required ? ' (mindestens eins)' : ''}`)
        return []
      }
      const ok = v.filter((c): c is string => oneChar(c) && isHan(c))
      if (ok.length !== v.length) problems.push(`${where}: ${key} enthält etwas anderes als einzelne Zeichen`)
      if (new Set(ok).size !== ok.length) problems.push(`${where}: ${key} nennt ein Zeichen zweimal`)
      return ok
    }
    const chars = list('chars', true)
    const known = list('known', false)
    for (const c of known) if (chars.includes(c)) problems.push(`${where}: „${c}“ steht in chars und known`)
    for (const c of [...chars, ...known]) {
      if (!ctx.zerlegung.has(c) && c !== b.part) problems.push(`${where}: zu „${c}“ gibt es keine Zerlegung (scripts/content/data/zerlegung.json)`)
      else if (!ctx.zerlegung.contains(c, b.part)) problems.push(`${where}: „${c}“ enthält den Baustein ${b.part} laut Zerlegung nicht`)
    }
    if (unit) {
      for (const c of chars) if (!unit.written.has(c)) problems.push(`${where}: „${c}“ lässt ${b.unit} nicht schreiben (write ihrer Lektionen)`)
      for (const c of known) if (!unit.before.has(c)) problems.push(`${where}: „${c}“ wurde vor ${b.unit} nicht geschrieben`)
    }
  })
  return { problems, count: parts.size }
}

/** längster Merksatz (drei Zeilen am schmalen Handy) */
export const BAUSTEIN_NOTE_MAX = 160

export interface BausteinInfoContext {
  /** Bausteine der Stufendateien und die Stufe, die sie zuerst einführt (für das Pinyin im Merksatz) */
  parts: ReadonlyMap<string, number>
  readings: Readings
  exceptions?: ReadonlySet<string>
  /** liest Chinesisches in deutschem Text bis zu dieser Stufe (lib/zh-text.ts) */
  readerFor: (level: number) => ZhReader
  /** gibt es Strichdaten für dieses Zeichen? */
  hasStrokes: (ch: string) => boolean
  today: string
}

export function checkBausteinInfo(file: string, data: unknown, ctx: BausteinInfoContext): { problems: Problems; count: number } {
  const problems: Problems = []
  const add = (where: string, list: Problems) => problems.push(...list.map((p) => `${where}: ${p}`))
  if (!isObj(data) || !Array.isArray(data.bausteine)) return { problems: [`${file}: erwartet { bausteine: [...], reviewed }`], count: 0 }
  for (const k of Object.keys(data)) if (!['bausteine', 'reviewed'].includes(k)) problems.push(`${file}: unbekanntes Feld „${k}“`)
  add(file, checkReviewed(data.reviewed, ctx.today))
  const seen = new Set<string>()
  data.bausteine.forEach((b: unknown, i: number) => {
    const where = `${file} ${isObj(b) && typeof b.part === 'string' ? b.part : `#${i + 1}`}`
    if (!isObj(b)) return problems.push(`${where}: kein Eintrag`)
    for (const k of Object.keys(b)) if (!['part', 'full', 'fullPinyin', 'place', 'note'].includes(k)) problems.push(`${where}: unbekanntes Feld „${k}“`)
    if (!oneChar(b.part)) return problems.push(`${where}: part ist genau ein Zeichen`)
    if (seen.has(b.part)) problems.push(`${where}: steht zweimal in der Datei`)
    seen.add(b.part)
    const level = ctx.parts.get(b.part)
    if (level === undefined) problems.push(`${where}: kein Baustein einer Stufe (content/hskN/bausteine.json)`)
    if (!ctx.hasStrokes(b.part)) problems.push(`${where}: keine Strichdaten, die App kann ihn nicht zeichnen`)
    if ((b.full === undefined) !== (b.fullPinyin === undefined)) problems.push(`${where}: full und fullPinyin nur zusammen`)
    else if (b.full !== undefined) {
      if (!oneChar(b.full) || !isHan(b.full)) problems.push(`${where}: full ist genau ein Zeichen`)
      else if (b.full === b.part) problems.push(`${where}: full ist der Baustein selbst`)
      else if (typeof b.fullPinyin !== 'string') problems.push(`${where}: fullPinyin ist kein Text`)
      else add(`${where} full`, checkPinyin(b.full, b.fullPinyin, ctx.readings, ctx.exceptions))
    }
    if (b.place !== undefined && !(BAUSTEIN_PLACES as readonly unknown[]).includes(b.place))
      problems.push(`${where}: place ist eins von ${BAUSTEIN_PLACES.join(', ')}`)
    if (b.note !== undefined) {
      add(where, checkGermanText('note', b.note))
      if (typeof b.note === 'string') {
        if ([...b.note].length > BAUSTEIN_NOTE_MAX) problems.push(`${where}: note hat mehr als ${BAUSTEIN_NOTE_MAX} Zeichen`)
        for (const part of zhTextParts(b.note, ctx.readerFor(level ?? 1))) {
          if (part.kind !== 'zh') continue
          if (part.problem || !part.words) {
            problems.push(`${where}: kein eindeutiges Pinyin für „${part.text}“ (${part.problem ?? '?'}); Abhilfe: Pinyin in Klammern dahinter`)
            continue
          }
          const chars = part.words.flat().filter((c) => isHan(c.ch))
          add(`${where} „${part.text}“`, checkPinyin(chars.map((c) => c.ch).join(''), chars.map((c) => c.base ?? c.syl).join(' '), ctx.readings, ctx.exceptions))
        }
      }
    }
  })
  for (const part of ctx.parts.keys()) if (!seen.has(part)) problems.push(`${file}: Eintrag für den Baustein ${part} fehlt`)
  return { problems, count: seen.size }
}

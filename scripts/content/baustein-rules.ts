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
import { checkGermanText, checkReviewed, type Problems } from './rules.ts'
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

// Prüfregeln für „Zeichen ergänzen“ (content/hskN/ergaenzen.json, Typen CompleteFile in src/lib/content.ts, Logik
// src/lib/zeichen/complete.ts). Die Aufgaben entstehen aus Make Me a Hanzi (Zerlegung und welcher Strich zu welchem
// Teil gehört) und sind gegen CHISE (cjkvi-ids) gegengeprüft; hier wird nachgerechnet, was sich ohne zweite Quelle
// prüfen lässt:
//   - Prüfvermerk, level passt zum Ordner, keine unbekannten Felder, keine Aufgabe doppelt
//   - char steht in einem Wort der Stufe oder einer früheren, part ist ein Baustein dieser oder einer früheren Stufe
//   - die Zerlegung (scripts/content/zerlegung.ts) teilt das Zeichen links/rechts (⿰) oder oben/unten (⿱), und part
//     ist genau der Teil an der Stelle `place`
//   - hide: aufsteigende, gültige Strichnummern des Zeichens, so viele wie der Baustein Striche hat
//   - noMeaning steht, wo content/bausteine.json das Zeichen unter noMeaning des Bausteins nennt
//   - forms: jeder Baustein dort ergäbe an derselben Stelle mit demselben Rest genau das genannte Zeichen, und das steht
//     als Einzelwort in den HSK-Listen (die Rückmeldung zeigt es mit Pinyin und Bedeutung). Ein unbekannter Rest („？“ in
//     den Zerlegungsdaten) ist nie derselbe: 节 ⿱艹？ und 足 ⿱口？ haben unten verschiedene Teile
import { COMPLETE_PLACES } from '../../src/lib/content.ts'
import { checkReviewed, type Problems } from './rules.ts'
import { VARIANTS, type Zerlegung } from './zerlegung.ts'

type Obj = Record<string, unknown>
const isObj = (v: unknown): v is Obj => !!v && typeof v === 'object' && !Array.isArray(v)
const oneChar = (v: unknown): v is string => typeof v === 'string' && [...v].length === 1
const norm = (p: string) => VARIANTS[p] ?? p

export interface CompleteContext {
  /** Zeichen aus Wörtern der Stufe und der Stufen davor */
  chars: ReadonlySet<string>
  /** Zeichen, die als Einzelwort in den HSK-Listen stehen */
  singles: ReadonlySet<string>
  /** Baustein → Stufe, die ihn einführt */
  parts: ReadonlyMap<string, number>
  /** Baustein → Zeichen, in denen er nichts zur Bedeutung beiträgt (content/bausteine.json) */
  noMeaning: ReadonlyMap<string, ReadonlySet<string>>
  /** Zahl der Striche eines Zeichens oder Bausteins in den Strichdaten; undefined ohne Daten */
  strokes: (ch: string) => number | undefined
  zerlegung: Zerlegung
  today: string
}

const OP: Record<string, { op: string; at: number }> = {
  left: { op: '⿰', at: 0 },
  right: { op: '⿰', at: 1 },
  top: { op: '⿱', at: 0 },
  bottom: { op: '⿱', at: 1 },
}

export function checkComplete(file: string, data: unknown, level: number, ctx: CompleteContext): { problems: Problems; count: number } {
  const problems: Problems = []
  if (!isObj(data) || !Array.isArray(data.items)) return { problems: [`${file}: erwartet { level, items: [...], reviewed }`], count: 0 }
  for (const k of Object.keys(data)) if (!['level', 'items', 'reviewed'].includes(k)) problems.push(`${file}: unbekanntes Feld „${k}“`)
  if (data.level !== level) problems.push(`${file}: level ${String(data.level)} passt nicht zum Ordner (HSK ${level})`)
  problems.push(...checkReviewed(data.reviewed, ctx.today).map((p) => `${file}: ${p}`))
  const seen = new Set<string>()
  data.items.forEach((it: unknown, i: number) => {
    const where = `${file} ${isObj(it) && typeof it.char === 'string' ? `${it.char}${typeof it.part === 'string' ? ` − ${it.part}` : ''}` : `#${i + 1}`}`
    if (!isObj(it)) return problems.push(`${where}: keine Aufgabe`)
    for (const k of Object.keys(it)) if (!['char', 'part', 'place', 'hide', 'noMeaning', 'forms'].includes(k)) problems.push(`${where}: unbekanntes Feld „${k}“`)
    if (!oneChar(it.char) || !oneChar(it.part)) return problems.push(`${where}: char und part sind je genau ein Zeichen`)
    const { char, part } = it
    if (seen.has(`${char}|${part}`)) problems.push(`${where}: steht zweimal in der Datei`)
    seen.add(`${char}|${part}`)
    if (!ctx.chars.has(char)) problems.push(`${where}: „${char}“ steht in keinem Wort bis HSK ${level}`)
    const partLevel = ctx.parts.get(part)
    if (partLevel === undefined) problems.push(`${where}: ${part} ist kein Baustein (content/hskN/bausteine.json)`)
    else if (partLevel > level) problems.push(`${where}: ${part} kommt erst in HSK ${partLevel}`)
    const place = OP[String(it.place)]
    if (!place || !(COMPLETE_PLACES as readonly string[]).includes(String(it.place))) {
      problems.push(`${where}: place ist eines von ${COMPLETE_PLACES.join(', ')}`)
      return
    }
    const split = ctx.zerlegung.split(char)
    if (!split || split.op !== place.op || split.parts.length !== 2) {
      problems.push(`${where}: Zerlegung ${split ? split.op + split.parts.join('') : 'fehlt'} passt nicht zu „${String(it.place)}“`)
      return
    }
    if (norm(split.parts[place.at]) !== norm(part)) problems.push(`${where}: an dieser Stelle steht laut Zerlegung ${split.parts[place.at]}, nicht ${part}`)
    const rest = split.parts[1 - place.at]
    // Striche
    const total = ctx.strokes(char)
    const own = ctx.strokes(part)
    if (!Array.isArray(it.hide) || !it.hide.every((n) => Number.isInteger(n))) problems.push(`${where}: hide ist eine Liste von Strichnummern`)
    else if (total === undefined || own === undefined) problems.push(`${where}: keine Strichdaten für ${total === undefined ? char : part}`)
    else {
      const hide = it.hide as number[]
      if (hide.some((n, k) => n < 0 || n >= total || (k > 0 && n <= hide[k - 1]))) problems.push(`${where}: hide nicht aufsteigend oder außerhalb von 0–${total - 1}`)
      if (hide.length !== own) problems.push(`${where}: hide nennt ${hide.length} Striche, ${part} hat ${own}`)
      if (hide.length >= total) problems.push(`${where}: vom Zeichen bliebe nichts übrig`)
    }
    // Bedeutung
    if (it.noMeaning !== undefined && it.noMeaning !== true) problems.push(`${where}: noMeaning ist true oder fehlt`)
    if (ctx.noMeaning.get(part)?.has(char) && it.noMeaning !== true)
      problems.push(`${where}: content/bausteine.json sagt, ${part} trägt in ${char} nichts zur Bedeutung bei: noMeaning fehlt`)
    // was andere Bausteine ergäben
    if (it.forms !== undefined) {
      if (!isObj(it.forms)) problems.push(`${where}: forms ordnet Bausteinen Zeichen zu`)
      else
        for (const [other, x] of Object.entries(it.forms)) {
          if (!ctx.parts.has(other)) problems.push(`${where}: forms: ${other} ist kein Baustein`)
          if (other === part) problems.push(`${where}: forms nennt den gesuchten Baustein`)
          if (!oneChar(x)) {
            problems.push(`${where}: forms: ${other} → genau ein Zeichen`)
            continue
          }
          if (!ctx.singles.has(x)) problems.push(`${where}: forms: ${x} steht nicht als Einzelwort in den HSK-Listen`)
          const sx = ctx.zerlegung.split(x)
          const fits =
            rest !== '？' && !!sx && sx.op === place.op && sx.parts.length === 2 && norm(sx.parts[place.at]) === norm(other) && sx.parts[1 - place.at] === rest
          if (!fits) problems.push(`${where}: forms: ${other} an Stelle von ${part} ergibt laut Zerlegung nicht ${x}`)
        }
    }
  })
  return { problems, count: data.items.length }
}

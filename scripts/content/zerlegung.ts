// Zerlegung der Zeichen in Bausteine (Daten: scripts/content/data/zerlegung.json aus Make Me a Hanzi, LGPL, siehe
// zerlegung.LICENSE.md; neu laden mit `npm run import-zerlegung`). Für die Prüfregeln der Bausteine (baustein-rules.ts)
// und von Schreiben 1 im Abschlusstest (exam-rules.ts). Ohne Dateizugriff: die Daten kommen als Objekt herein.
//
// Eine Zerlegung ist eine Ideographic Description Sequence: ein Operator wie ⿰ (links, rechts) oder ⿱ (oben, unten) und
// danach seine Teile, die selbst wieder zerlegt sein können („？“: unbekannter Teil). Bausteine, die als Teil eines Zeichens
// anders aussehen als allein, stehen in den Daten mal in der einen, mal in der anderen Form; VARIANTS führt sie zusammen.

/** Formen desselben Bausteins: Form im Zeichen → Form in den Zerlegungsdaten */
export const VARIANTS: Readonly<Record<string, string>> = { '⻊': '足', '𧾷': '足' }

/**
 * Berichtigte Zerlegungen, wo Make Me a Hanzi irrt (Prüfung an den Strichdaten): 舞 hat oben vier kurze senkrechte
 * Striche, nicht die vier Punkte 灬 von 無; die Daten setzen dort aber 無 ein. Die rechte Hälfte von 场 ist 𠃓 (drei
 * Striche, wie in 汤 und 杨), nicht 勿 (vier Striche).
 */
export const CORRECTIONS: Readonly<Record<string, string>> = { 舞: '⿱？舛', 场: '⿰土𠃓' }

/** Operatoren mit zwei Teilen (⿰ … ⿻); ⿲ und ⿳ haben drei */
const BINARY = new Set([...'⿰⿱⿴⿵⿶⿷⿸⿹⿺⿻'])
const TERNARY = new Set([...'⿲⿳'])

export interface Split {
  op: string
  /** die Teile der obersten Ebene als Text (ein Teil kann selbst eine Folge wie „⿱人木“ sein) */
  parts: string[]
}

const norm = (part: string) => VARIANTS[part] ?? part

/** Teile einer Folge auf oberster Ebene; undefined, wenn sie sich nicht lesen lässt */
function parse(ids: string): Split | undefined {
  const chars = [...ids]
  let i = 0
  const one = (): string | undefined => {
    const start = i
    const c = chars[i++]
    if (c === undefined) return undefined
    const n = BINARY.has(c) ? 2 : TERNARY.has(c) ? 3 : 0
    for (let k = 0; k < n; k++) if (one() === undefined) return undefined
    return chars.slice(start, i).join('')
  }
  const op = chars[0]
  const n = BINARY.has(op) ? 2 : TERNARY.has(op) ? 3 : 0
  if (!n) return undefined
  i = 1
  const parts: string[] = []
  for (let k = 0; k < n; k++) {
    const p = one()
    if (p === undefined) return undefined
    parts.push(p)
  }
  return i === chars.length ? { op, parts } : undefined
}

export class Zerlegung {
  readonly #ids: ReadonlyMap<string, string>
  constructor(chars: Record<string, string>) {
    this.#ids = new Map(Object.entries({ ...chars, ...CORRECTIONS }))
  }

  /** gibt es eine Zerlegung für dieses Zeichen? */
  has(ch: string): boolean {
    return this.#ids.has(ch)
  }

  /** oberste Ebene der Zerlegung; undefined ohne Daten oder wenn das Zeichen nicht weiter zerlegt ist */
  split(ch: string): Split | undefined {
    const ids = this.#ids.get(ch)
    return ids ? parse(ids) : undefined
  }

  /** steckt der Baustein `part` im Zeichen, auf irgendeiner Ebene (oder ist er das Zeichen selbst)? */
  contains(ch: string, part: string, seen = new Set<string>()): boolean {
    const want = norm(part)
    if (norm(ch) === want) return true
    if (seen.has(ch)) return false
    seen.add(ch)
    const ids = this.#ids.get(ch)
    if (!ids) return false
    for (const c of ids) if (c !== ch && !BINARY.has(c) && !TERNARY.has(c) && c !== '？' && this.contains(c, part, seen)) return true
    return false
  }
}

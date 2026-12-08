// Wortformen, die nicht als eigene Einträge in den Wortlisten stehen, aber in Sätzen vorkommen: Verdopplungen und
// Stücke getrennt gebrauchter Wörter. Die Wortlisten führen nur die Grundform (看, 休息, 高兴, 跑步, 帮忙); ohne diese
// Formen hielte die Inhaltsprüfung 看看 oder 帮个忙 für unbekannte Wörter.
//
//   Verdopplung: die ganze Form ist ein Schlüssel, etwa "看看|kan4 kan5". Muster AA, A一A, A了A, A了一A (Grundwort A),
//     ABAB, AABB (Grundwort AB) und AAB (Grundwort AB, meist ein trennbares Wort wie 跑步 → 跑跑步).
//   Getrennt gebrauchtes Wort: jedes Stück ist ein eigener Schlüssel mit dem Grundwort als drittem Teil, etwa 帮个忙 =
//     "帮|bang1|帮忙", "个|ge4", "忙|mang2|帮忙". Ein Stück ist Anfang oder Ende des Grundworts.
//
// Jede Silbe einer Form hat den Laut des Grundworts an dieser Stelle und dessen Ton oder den neutralen Ton (5); 一 in
// A一A darf yi1 oder yi5 sein, 了 ist le5. Eine Form gilt als bekannt, sobald ihr Grundwort gelernt ist, und wird nie
// selbst eingeführt. In der App steht sie mit Lesung und Bedeutung des Grundworts in der Wortkarte (`WordsWithForms`).
import { splitNumeric } from './pinyin/pinyin.ts'
import { wordKey, type Word } from './types.ts'

export type FormKind = 'AA' | 'A一A' | 'A了A' | 'A了一A' | 'ABAB' | 'AABB' | 'AAB' | 'Stück'

export interface WordForm {
  kind: FormKind
  /** Schlüssel des Grundworts */
  base: string
  /** das Wort, wie es im Satz steht: Zeichen und Lesung der Form, Bedeutung des Grundworts */
  word: Word
}

/** Ergebnis für einen Schlüssel, der wie eine Form aussieht, aber nicht passt */
export interface FormProblem {
  problem: string
}

/** Verdopplungsmuster: Stellen des Grundworts je Zeichen der Form (null: festes Zeichen wie 一 oder 了) */
interface Pattern {
  kind: FormKind
  /** Silben des Grundworts */
  size: 1 | 2
  /** je Zeichen der Form: Stelle im Grundwort oder das feste Zeichen */
  map: (number | '一' | '了')[]
}

const PATTERNS: readonly Pattern[] = [
  { kind: 'AA', size: 1, map: [0, 0] },
  { kind: 'A一A', size: 1, map: [0, '一', 0] },
  { kind: 'A了A', size: 1, map: [0, '了', 0] },
  { kind: 'A了一A', size: 1, map: [0, '了', '一', 0] },
  { kind: 'ABAB', size: 2, map: [0, 1, 0, 1] },
  { kind: 'AABB', size: 2, map: [0, 0, 1, 1] },
  { kind: 'AAB', size: 2, map: [0, 0, 1] },
]

/** erlaubte Lesungen der festen Zeichen in Verdopplungen */
const FIXED: Record<'一' | '了', readonly string[]> = { 一: ['yi1', 'yi5'], 了: ['le5'] }

const soundOf = (syl: string) => syl.toLowerCase().replace(/[0-5]$/, '')
const toneOf = (syl: string) => Number(syl.match(/[0-5]$/)?.[0] ?? 5) || 5

/** Silbe der Form passt zur Silbe des Grundworts: gleicher Laut, gleicher Ton oder neutral */
function sameSyllable(said: string, base: string): boolean {
  return soundOf(said) === soundOf(base) && (toneOf(said) === toneOf(base) || toneOf(said) === 5)
}

/**
 * Form zum Schlüssel `key`, wenn er wie eine Verdopplung oder ein Stück aussieht. `byHanzi` liefert die Wörter der
 * Listen mit genau diesen Zeichen. undefined: kein Formschlüssel (dann ist es einfach ein unbekanntes Wort).
 */
export function wordForm(key: string, byHanzi: (s: string) => readonly Word[]): WordForm | FormProblem | undefined {
  const [hanzi = '', pinyin = '', baseHanzi, ...more] = key.split('|')
  const chars = [...hanzi]
  const syls = splitNumeric(pinyin)
  if (more.length) return { problem: `„${key}“: höchstens drei Teile (Zeichen|Pinyin|Grundwort)` }
  if (baseHanzi !== undefined) return pieceOf(key, chars, syls, baseHanzi, byHanzi)
  if (chars.length !== syls.length) return undefined
  let problem: string | undefined
  for (const p of PATTERNS) {
    if (p.map.length !== chars.length) continue
    // Zeichen des Grundworts nach dem Muster ablesen; feste Zeichen müssen stimmen, gleiche Stellen gleiche Zeichen
    const base: string[] = []
    const ok = p.map.every((m, i) => {
      if (typeof m === 'string') return chars[i] === m
      if (base[m] === undefined) base[m] = chars[i]
      return base[m] === chars[i]
    })
    if (!ok || base.length !== p.size || base.some((c) => c === undefined)) continue
    // AA aus zwei gleichen Zeichen ist auch ABAB/AABB nicht; 哈哈 als AA, nicht als Wort mit A = B
    if (p.size === 2 && base[0] === base[1]) continue
    const wrongFixed = p.map.findIndex((m, i) => typeof m === 'string' && !FIXED[m].includes(syls[i].toLowerCase()))
    if (wrongFixed >= 0) {
      const m = p.map[wrongFixed] as '一' | '了'
      problem = `„${key}“: ${m} in einer Verdopplung nur als ${FIXED[m].join(' oder ')}`
      continue
    }
    const fits = byHanzi(base.join('')).filter((w) => {
      const b = splitNumeric(w.n)
      return b.length === p.size && p.map.every((m, i) => typeof m === 'string' || sameSyllable(syls[i], b[m]))
    })
    if (!fits.length) {
      problem ??= `„${key}“: als ${p.kind} von „${base.join('')}“ gelesen, aber kein Wort „${base.join('')}“ mit passender Lesung in den Listen`
      continue
    }
    if (fits.length > 1) return { problem: `„${key}“: Grundwort nicht eindeutig (${fits.map(wordKey).join(', ')})` }
    const b = fits[0]
    return { kind: p.kind, base: wordKey(b), word: { s: hanzi, n: syls.join(' '), m: b.m, ...(b.x ? { x: b.x } : {}) } }
  }
  return problem ? { problem } : undefined
}

function pieceOf(
  key: string,
  chars: string[],
  syls: string[],
  baseHanzi: string,
  byHanzi: (s: string) => readonly Word[],
): WordForm | FormProblem {
  const whole = [...baseHanzi]
  if (!chars.length || chars.length !== syls.length) return { problem: `„${key}“: so viele Silben wie Zeichen angeben` }
  if (chars.length >= whole.length) return { problem: `„${key}“: ein Stück ist kürzer als sein Grundwort „${baseHanzi}“` }
  const head = whole.slice(0, chars.length).join('') === chars.join('')
  const tail = whole.slice(-chars.length).join('') === chars.join('')
  if (!head && !tail) return { problem: `„${key}“: „${chars.join('')}“ ist weder Anfang noch Ende von „${baseHanzi}“` }
  const at = head ? 0 : whole.length - chars.length
  const fits = byHanzi(baseHanzi).filter((w) => {
    const b = splitNumeric(w.n)
    return b.length === whole.length && syls.every((s, i) => sameSyllable(s, b[at + i]))
  })
  if (!fits.length) return { problem: `„${key}“: kein Wort „${baseHanzi}“ in den Listen, zu dem die Lesung passt` }
  if (fits.length > 1) return { problem: `„${key}“: Grundwort nicht eindeutig (${fits.map(wordKey).join(', ')})` }
  const b = fits[0]
  return { kind: 'Stück', base: wordKey(b), word: { s: chars.join(''), n: syls.join(' '), m: b.m, ...(b.x ? { x: b.x } : {}) } }
}

export const isFormProblem = (f: WordForm | FormProblem | undefined): f is FormProblem => !!f && 'problem' in f

/**
 * Wörter der Listen und dazu die Formen: `get` und `has` kennen auch Verdopplungen und Stücke, die in keiner Liste
 * stehen (aus dem Grundwort abgeleitet, einmal gerechnet). Durchlaufen werden nur die Wörter der Listen.
 */
export class WordsWithForms extends Map<string, Word> {
  #forms = new Map<string, WordForm | FormProblem | null>()
  #byHanzi: Map<string, Word[]> | null = null
  #indexed = -1

  override get(key: string): Word | undefined {
    return super.get(key) ?? this.form(key)?.word
  }

  override has(key: string): boolean {
    return super.has(key) || !!this.form(key)
  }

  /** Form zum Schlüssel, wenn er nicht selbst in einer Liste steht */
  form(key: string): WordForm | undefined {
    const f = this.#derive(key)
    return f && !isFormProblem(f) ? f : undefined
  }

  /** warum ein Schlüssel, der wie eine Form aussieht, nicht passt */
  formProblem(key: string): string | undefined {
    const f = this.#derive(key)
    return isFormProblem(f) ? f.problem : undefined
  }

  /** Grundwort einer Form, sonst der Schlüssel selbst */
  baseOf(key: string): string {
    return this.form(key)?.base ?? key
  }

  #derive(key: string): WordForm | FormProblem | undefined {
    if (super.has(key)) return undefined
    this.#index()
    let f = this.#forms.get(key)
    if (f === undefined) {
      f = wordForm(key, (s) => this.#index().get(s) ?? []) ?? null
      this.#forms.set(key, f)
    }
    return f ?? undefined
  }

  #index(): Map<string, Word[]> {
    if (!this.#byHanzi || this.#indexed !== this.size) {
      const idx = new Map<string, Word[]>()
      for (const w of super.values()) {
        const list = idx.get(w.s)
        if (list) list.push(w)
        else idx.set(w.s, [w])
      }
      this.#byHanzi = idx
      this.#indexed = this.size
      // neue Wörter in den Listen können Formen ändern
      this.#forms.clear()
    }
    return this.#byHanzi
  }
}

/** Grundwort eines Schlüssels, wenn `words` Formen kennt, sonst der Schlüssel selbst */
export function baseKey(words: ReadonlyMap<string, Word>, key: string): string {
  return words instanceof WordsWithForms ? words.baseOf(key) : key
}

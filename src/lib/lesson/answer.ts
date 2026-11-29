// Antworten prüfen. Beim Satzbauen zählt der entstandene Satz, nicht die einzelnen Bausteine: Wer 你 + 好 statt
// 你好 legt, hat denselben Satz gebaut. Weitere richtige Wortstellungen stehen im Satz unter `alt`; eine Anrede, die
// durch ein Komma abgetrennt am Anfang oder Ende steht, darf auch am anderen Ende stehen (丽娜，再见！ und 再见，丽娜！).
// Satzzeichen wählt man nicht selbst: Das Antwortfeld zeigt sie an ihrer Stelle (answerLayout).
import type { Sentence } from '../content.ts'
import { plainHanzi } from '../sentence.ts'
import type { Word } from '../types.ts'

/**
 * Wörter, mit denen man jemanden anredet (dazu alle Personennamen): als eigener Satzteil vor oder nach dem Komma
 * eine Anrede. Verglichen werden die Zeichen.
 */
export const ADDRESS_WORDS: ReadonlySet<string> = new Set([
  '老师',
  '大家',
  '先生',
  '小姐',
  '女士',
  '同学',
  '同学们',
  '朋友们',
  '妈妈',
  '爸爸',
  '哥哥',
  '姐姐',
  '弟弟',
  '妹妹',
  '爷爷',
  '奶奶',
  '叔叔',
  '阿姨',
  '医生',
  '服务员',
])

/** Satzzeichen, die einen Satz in Teile gliedern (nicht 、, das Aufzählungen innerhalb eines Teils trennt) */
const CLAUSE_BREAK = /[，,；;：:]/

const hanziOf = (key: string) => key.split('|')[0]

/** Satzteile zwischen Kommas: die Wortschlüssel je Teil, in Satzfolge */
export function clausesOf(s: Pick<Sentence, 'zh' | 'words'>): string[][] {
  // Stellen (gezählt in gelesenen Zeichen), an denen ein neuer Satzteil beginnt
  const breaks: number[] = []
  let at = 0
  for (const ch of s.zh) {
    if (CLAUSE_BREAK.test(ch)) breaks.push(at)
    else if (plainHanzi(ch)) at++
  }
  const out: string[][] = [[]]
  let pos = 0
  for (const k of s.words) {
    while (breaks.length && pos >= breaks[0]) {
      breaks.shift()
      if (out[out.length - 1].length) out.push([])
    }
    out[out.length - 1].push(k)
    pos += [...hanziOf(k)].length
  }
  return out
}

/**
 * Weitere richtige Wortstellungen durch eine Anrede am anderen Ende (nur Zeichen): Besteht der erste Satzteil nur aus
 * Anreden (Namen, 老师, 王老师, 丽娜、欣怡), darf er auch am Ende stehen, und umgekehrt.
 */
export function vocativeOrders(s: Pick<Sentence, 'zh' | 'words'>, isAddress: (key: string) => boolean): string[] {
  const parts = clausesOf(s)
  if (parts.length < 2) return []
  const text = (ws: readonly string[]) => ws.map(hanziOf).join('')
  const vocative = (ws: readonly string[]) => ws.length > 0 && ws.every(isAddress)
  const out: string[] = []
  const first = parts[0]
  const last = parts[parts.length - 1]
  if (vocative(first)) out.push(text(parts.slice(1).flat()) + text(first))
  if (vocative(last)) out.push(text(last) + text(parts.slice(0, -1).flat()))
  return out
}

/** Ist das Wort eine Anrede? Personennamen (`names`, Wortschlüssel) und ADDRESS_WORDS */
export function addressCheck(names: ReadonlySet<string> | undefined): (key: string) => boolean {
  return (key) => !!names?.has(key) || ADDRESS_WORDS.has(hanziOf(key))
}

/**
 * Ergebnis beim Satzbau: `exact` (wie im Kurs), `alt` (weitere Wortstellung aus den Lerninhalten), `anrede` (Anrede am
 * anderen Ende) oder `false`
 */
export type BuildResult = 'exact' | 'alt' | 'anrede' | false

export function checkBuild(
  s: Pick<Sentence, 'zh' | 'alt' | 'words'>,
  chosen: readonly Pick<Word, 's'>[],
  isAddress: (key: string) => boolean = () => false,
): BuildResult {
  const answer = chosen.map((w) => w.s).join('')
  if (plainHanzi(s.zh) === answer) return 'exact'
  if ((s.alt ?? []).some((t) => plainHanzi(t) === answer)) return 'alt'
  if (vocativeOrders(s, isAddress).includes(answer)) return 'anrede'
  return false
}

export function buildIsCorrect(s: Pick<Sentence, 'zh' | 'alt' | 'words'>, chosen: readonly Pick<Word, 's'>[], isAddress?: (key: string) => boolean): boolean {
  return checkBuild(s, chosen, isAddress) !== false
}

/** Satzzeichen eines Satzes und ihre Stelle: nach wie vielen gelesenen Zeichen sie stehen */
export function punctuationOf(zh: string): { at: number; text: string }[] {
  const out: { at: number; text: string }[] = []
  let at = 0
  for (const ch of zh) {
    if (plainHanzi(ch)) at++
    else if (ch.trim()) {
      const last = out[out.length - 1]
      if (last && last.at === at) last.text += ch
      else out.push({ at, text: ch })
    }
  }
  return out
}

/** Ein gewählter Baustein im Antwortfeld (Stelle in `chosen`) mit den Satzzeichen, die ihm folgen (oft keine) */
export interface AnswerTile {
  tile: number
  marks: string
}

/**
 * Was im Antwortfeld steht: die gewählten Bausteine (ihre Zeichen in `chosen`), jeder mit den Satzzeichen des Satzes,
 * die ihm folgen: ein Zeichen im Satz, sobald die Bausteine bis dahin genau so viele Zeichen haben wie der Satz vor
 * dem Zeichen, am Ende das Schlusszeichen (。？！) hinter dem letzten Baustein, solange nicht gerade ein Komma den
 * Abschluss bildet. So steht ein richtig gebauter Satz mit allen Satzzeichen da, ohne dass man sie selbst wählen
 * muss, und ein Satzzeichen rutscht nie allein an den Anfang einer Zeile.
 */
export function answerLayout(zh: string, chosen: readonly string[]): AnswerTile[] {
  const marks = punctuationOf(zh)
  const total = [...plainHanzi(zh)].length
  const inner = marks.filter((m) => m.at > 0 && m.at < total)
  const end = marks
    .filter((m) => m.at === total)
    .map((m) => m.text)
    .join('')
  let at = 0
  const out = chosen.map((text, tile) => {
    at += [...text].length
    return { tile, marks: inner.filter((m) => m.at === at).map((m) => m.text).join('') }
  })
  const last = out[out.length - 1]
  if (last && !last.marks) last.marks = end
  return out
}

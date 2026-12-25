// Zeitangabe vor oder nach dem Subjekt. Wann etwas geschieht (早上, 明天, 八点 …), steht im Chinesischen vor dem Verb,
// entweder direkt nach dem Subjekt oder vor ihm am Anfang des Satzteils: 我早上喝茶。 und 早上我喝茶。 sind beide richtig
// (HSK-Lehrplan 2025, Stufe 1, Nr. 40; Grammatikkarte h1-g39). Bei mehreren Zeitangaben darf auch nur die größere vorn
// stehen: 早上我七点起床。
//
// Diese Datei findet solche Stellen in einem Satz. Sie entscheidet nichts allein: Was beim Satzbau als richtig gilt,
// steht in den Lerninhalten unter `alt`. Die Inhaltsprüfung verlangt, dass jede gefundene Stellung dort steht oder in
// scripts/content/order-exceptions.json begründet fehlt, und die Rückmeldung beim Satzbau nennt bei einer solchen
// Stellung den Grund. Fragewörter (几点, 什么时候) bleiben an ihrem Platz; nur eine Zeitangabe davor wandert mit
// (你晚上几点睡觉 → 晚上你几点睡觉). Reine Rechenlogik ohne Svelte-Zustand.
import type { Sentence } from '../content.ts'
import { plainHanzi } from '../sentence.ts'
import { clausesOf, punctuationOf } from './answer.ts'
import { PRONOUNS } from './distractors.ts'

/** Zeitwörter, die allein eine Zeitangabe sind (Zeichen); zusammengesetzte Angaben wie 八点 oder 星期一 erkennt timeBlock */
export const TIME_WORDS: ReadonlySet<string> = new Set([
  ...['今天', '明天', '昨天', '前天', '后天', '今年', '明年', '去年', '前年', '后年', '今晚'],
  ...['早上', '上午', '中午', '下午', '晚上', '白天', '现在', '周末', '星期日', '星期天', '每天'],
  ...['刚才', '最近', '平时', '以前', '以后', '春天', '夏天', '秋天', '冬天'],
])

/** Wörter für Personen, die (auch nach einem Pronomen: 我妈妈, 王老师) Subjekt sein können (Zeichen) */
export const PERSON_WORDS: ReadonlySet<string> = new Set([
  ...['妈妈', '爸爸', '哥哥', '姐姐', '弟弟', '妹妹', '儿子', '女儿', '爷爷', '奶奶', '叔叔', '阿姨', '丈夫', '妻子'],
  ...['孩子', '朋友', '男朋友', '女朋友', '小朋友', '家人', '老师', '同学', '同学们', '同事', '学生', '大学生'],
  ...['中学生', '小学生', '医生', '先生', '小姐', '女士', '服务员', '司机', '经理'],
])

const NUMBER = new Set([...'零一二三四五六七八九十百两'])
/** Fragewörter: Eine Zeitangabe, die fragt (几点, 什么时候, 星期几), bleibt an ihrem Platz */
const QUESTION = new Set(['几', '什么', '哪', '哪儿', '多少'])

/** Wie viele Wörter ab `i` eine Zeitangabe bilden, als Einheiten (早上 | 七点), ohne Fragewörter */
function timeUnits(c: readonly string[], i: number): number[] {
  const ends: number[] = []
  let j = i
  const num = (k: number) => {
    while (k < c.length && NUMBER.has(c[k])) k++
    return k
  }
  while (j < c.length) {
    const t = c[j]
    if (TIME_WORDS.has(t)) j++
    else if (t === '每' && ['天', '年', '周'].includes(c[j + 1])) j += 2
    else if (t === '每' && c[j + 1] === '个' && ['星期', '月'].includes(c[j + 2])) j += 3
    else if (['上', '下', '这'].includes(t) && c[j + 1] === '个' && ['星期', '月', '周末'].includes(c[j + 2])) j += 3
    else if (t === '星期' && NUMBER.has(c[j + 1])) j += 2
    else {
      const n = num(j)
      if (n === j) break
      if (c[n] === '点') {
        let k = n + 1
        if (c[k] === '半') k++
        else {
          const m = num(k)
          // Minuten (十分) oder Viertelstunden (一刻, 三刻)
          k = m > k && ['分', '刻'].includes(c[m]) ? m + 1 : m
        }
        j = k
      } else if (c[n] === '月') {
        const m = num(n + 1)
        j = m > n + 1 && ['号', '日'].includes(c[m]) ? m + 1 : n + 1
      } else if (['号', '日'].includes(c[n])) j = n + 1
      else break
    }
    ends.push(j)
  }
  return ends
}

/** Wie viele Wörter ab `i` das Subjekt bilden: Pronomen oder Name, dann Personenwörter (我妈妈, 王老师), oder nur diese */
function subjectLength(c: readonly string[], i: number, isName: (hanzi: string) => boolean): number {
  let j = i
  if (j < c.length && (PRONOUNS.has(c[j]) || isName(c[j]))) j++
  while (j < c.length && PERSON_WORDS.has(c[j])) j++
  return j - i
}

/** Wie viele Wörter am Anfang von `c` (Zeichen) eine Zeitangabe bilden (上个周末, 明天早上 …); 0: keine */
export function leadingTime(c: readonly string[]): number {
  const ends = timeUnits(c, 0)
  return ends.length ? ends[ends.length - 1] : 0
}

/** Wie viele Wörter ab `i` das Subjekt bilden (subjectLength), für andere Bereiche wie den Abschlusstest */
export const subjectAt = (c: readonly string[], i: number, isName: (hanzi: string) => boolean = () => false) => subjectLength(c, i, isName)

/** Ein Rest, vor dem Zeit und Subjekt die Plätze tauschen dürfen: nicht leer, kein 的 (我今天的课 ist kein Subjekt + Zeit) */
const predicate = (rest: readonly string[]) => rest.length > 0 && rest[0] !== '的'

/** Weitere Stellungen eines Satzteils (Zeichen der Wörter in Folge), ohne die eigene */
function clauseOrders(c: readonly string[], isName: (hanzi: string) => boolean): string[][] {
  const out: string[][] = []
  // Subjekt + Zeit + Rest → Zeit + Subjekt + Rest; bei mehreren Zeiteinheiten auch nur die vorderen nach vorn
  const sl = subjectLength(c, 0, isName)
  if (sl) {
    const ends = timeUnits(c, sl)
    const tl = ends.length ? ends[ends.length - 1] : sl
    if (ends.length && predicate(c.slice(tl)) && !QUESTION.has(c[sl])) {
      for (const e of ends) out.push([...c.slice(sl, e), ...c.slice(0, sl), ...c.slice(e)])
    }
  }
  // Zeit + Subjekt + Rest → Subjekt + Zeit + Rest; bei mehreren Zeiteinheiten auch nur die hinteren hinter das Subjekt
  const ends = timeUnits(c, 0)
  if (ends.length) {
    const tl = ends[ends.length - 1]
    const s = subjectLength(c, tl, isName)
    if (s && predicate(c.slice(tl + s))) {
      const subject = c.slice(tl, tl + s)
      for (const e of [0, ...ends.slice(0, -1)]) out.push([...c.slice(0, e), ...subject, ...c.slice(e, tl), ...c.slice(tl + s)])
    }
  }
  return out
}

/** Zeichen mit den Satzzeichen des Satzes an derselben Stelle (gezählt in gelesenen Zeichen) */
function withPunctuation(zh: string, plain: string): string {
  const marks = punctuationOf(zh)
  let out = ''
  let at = 0
  for (const ch of plain) {
    out += marks.filter((m) => m.at === at).map((m) => m.text).join('')
    out += ch
    at++
  }
  return out + marks.filter((m) => m.at === at).map((m) => m.text).join('')
}

/**
 * Stellungen eines Satzes, in denen Zeitangabe und Subjekt eines Satzteils die Plätze tauschen (mit Satzzeichen), jeder
 * Satzteil für sich, auch kombiniert. `isName`: Ist das (Zeichen) ein Personenname? Ohne passende Stelle: keine.
 */
export function timeOrders(s: Pick<Sentence, 'zh' | 'words'>, isName: (hanzi: string) => boolean = () => false): string[] {
  const clauses = clausesOf(s).map((c) => c.map((k) => k.split('|')[0]))
  const choices = clauses.map((c) => [c, ...clauseOrders(c, isName)])
  if (choices.every((x) => x.length === 1)) return []
  let combos: string[][][] = [[]]
  for (const x of choices) combos = combos.flatMap((pre) => x.map((c) => [...pre, c]))
  const own = plainHanzi(s.zh)
  const out: string[] = []
  for (const combo of combos) {
    const plain = combo.flat().join('')
    if (plain !== own && !out.some((o) => plainHanzi(o) === plain)) out.push(withPunctuation(s.zh, plain))
  }
  return out
}

/** Ist die gebaute Antwort (Zeichen ohne Satzzeichen) eine solche Stellung? Für den Grund in der Rückmeldung */
export function isTimeOrder(s: Pick<Sentence, 'zh' | 'words'>, answer: string, isName?: (hanzi: string) => boolean): boolean {
  return timeOrders(s, isName).some((t) => plainHanzi(t) === answer)
}

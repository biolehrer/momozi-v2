// Chinesisch in deutschen Texten (Grammatik): die chinesischen Stellen finden und mit Pinyin über den Zeichen versehen.
// Wird von der App und von der Inhaltsprüfung genutzt, deshalb nur abstreifbares TypeScript und Importe mit Endung.
//
// Woher das Pinyin einer Stelle kommt, der Reihe nach:
//   1. Pinyin in Klammern direkt dahinter, etwa „关系 (guānxi)“: Die Lesung steht schon im Text. Mit Pinyin über den
//      Zeichen blendet die App die Klammer aus, sonst stünde dasselbe zweimal da.
//   2. Die Stelle ist ein Satz des Kurses: Pinyin wie beim Satz selbst (mit den gesprochenen Tönen von 一 und 不).
//      Beispielsätze der Karte „Neues Wort“ (content/hskN/word-examples.json) haben kein gesprochenes Pinyin, nur ihre
//      Wörter: Die Silben kommen aus den Wortschlüsseln, die Töne von 一, 不 und 个 und der 3.-Ton-Sandhi wie bei 3.
//   3. Zerlegung in Wörter aus den geprüften Listen: möglichst wenige Wörter, bei Gleichstand möglichst viele aus dem
//      Kurs (HSK-Listen bis zur Stufe des Texts und Zusatzwörter). Für Zeichenfolgen, die es im Kurs nicht gibt,
//      zählen die übrigen HSK-Listen. Ergeben gleich gute Zerlegungen verschiedenes Pinyin (ein Wort mit mehreren
//      Lesungen) oder steht ein Zeichen in keiner Liste, bekommt die Stelle kein Pinyin. Die Inhaltsprüfung meldet
//      das; Abhilfe ist Pinyin in Klammern dahinter.
//      Wie bei den Sätzen steht das Pinyin so da, wie es gesprochen wird: mit den Tönen von 一 und 不, dem leichten 个
//      (spokenTones) und dem 3.-Ton-Sandhi (lib/pinyin/tone-shift.ts); `base` hält dann die Grundform fest.
import { inputToNumeric, normalizeNumeric, splitNumeric } from './pinyin/pinyin.ts'
import { plainHanzi, sentenceParts } from './sentence.ts'
import { shifted, thirdToneSandhi } from './pinyin/tone-shift.ts'
import { SYLLABLES } from './pinyin/syllables.ts'
import { wordKey, type Word } from './types.ts'

/** Chinesische Stelle: Schriftzeichen und chinesische Satzzeichen dazwischen */
const ZH_RUN = /([\p{Script=Han}，。？！、：；…]+)/u
export const isHanChar = (ch: string) => /\p{Script=Han}/u.test(ch)

/** Ein Zeichen einer chinesischen Stelle mit seiner Silbe in Zahlenschreibweise (leer bei Satzzeichen) */
export interface ZhChar {
  ch: string
  syl: string
  /** Grundform, wenn die Silbe hier anders klingt */
  base?: string
}

export type TextPart =
  | { kind: 'de'; text: string }
  /**
   * chinesische Stelle; `words`: die Zeichen mit Silben nach Wörtern gruppiert, Satzzeichen beim Wort davor (damit ein
   * Zeilenumbruch kein Wort trennt). Ohne `words`, wenn sich das Pinyin nicht eindeutig bestimmen lässt (Grund in `problem`).
   */
  | { kind: 'zh'; text: string; words?: ZhChar[][]; problem?: string }
  /** Pinyin in Klammern hinter einer Stelle (samt Leerzeichen davor): steht mit Pinyin-Anzeige schon über den Zeichen */
  | { kind: 'reading'; text: string }

export interface SentenceLike {
  zh: string
  words: readonly string[]
  /** gesprochenes Pinyin wie bei den Lernsätzen; fehlt es (Beispielsätze), gelten die Lesungen der Wörter */
  spoken?: string
}

/** Nachschlagen für chinesische Stellen einer HSK-Stufe */
export interface ZhReader {
  /** verschiedene Lesungen einer Zeichenfolge: aus dem Kurs (own), sonst aus den übrigen Listen; leer, wenn unbekannt */
  readingsOf(hanzi: string): { words: readonly Word[]; own: boolean }
  /** Zeichen im längsten Wort */
  maxLen: number
  /** Satz des Kurses mit genau diesen Zeichen (ohne Satzzeichen) */
  sentenceOf(plain: string): SentenceLike | undefined
  word(key: string): Word | undefined
}

/**
 * Nachschlagen aufbauen. `words`: alle Wörter (Schlüssel → Wort), `inCourse`: gehört das Wort zum Kurs bis zur Stufe
 * des Texts (HSK-Liste bis zu dieser Stufe oder Zusatzwort)? `secondary`: Wörter, deren Lesung nur zählt, wenn kein
 * Wort der Listen im Kurs dieselben Zeichen hat. So bleibt 了 die Partikel le, auch wenn 了 (liǎo) „bewältigen“ als
 * Zusatzwort im Kurs steht; wo liǎo gemeint ist, steht das Pinyin in Klammern dahinter.
 */
export function zhReader(
  words: Iterable<readonly [string, Word]>,
  inCourse: (key: string) => boolean,
  sentences: Iterable<SentenceLike>,
  secondary: (key: string) => boolean = () => false,
): ZhReader {
  const own = new Map<string, Map<string, Word>>()
  const ownSecondary = new Map<string, Map<string, Word>>()
  const other = new Map<string, Map<string, Word>>()
  const byKey = new Map<string, Word>()
  let maxLen = 1
  for (const [key, w] of words) {
    byKey.set(key, w)
    if (!w.s || !w.n) continue
    const target = inCourse(key) ? (secondary(key) ? ownSecondary : own) : other
    let m = target.get(w.s)
    if (!m) target.set(w.s, (m = new Map()))
    const r = normalizeNumeric(w.n)
    if (!m.has(r)) m.set(r, w)
    maxLen = Math.max(maxLen, [...w.s].length)
  }
  const bySentence = new Map<string, SentenceLike>()
  for (const s of sentences) {
    const plain = plainHanzi(s.zh)
    if (!bySentence.has(plain)) bySentence.set(plain, s)
  }
  const none = { words: [], own: false }
  return {
    readingsOf: (hanzi) => {
      const mine = own.get(hanzi) ?? ownSecondary.get(hanzi)
      if (mine) return { words: [...mine.values()], own: true }
      const rest = other.get(hanzi)
      return rest ? { words: [...rest.values()], own: false } : none
    },
    maxLen,
    sentenceOf: (plain) => bySentence.get(plain),
    word: (key) => byKey.get(key),
  }
}

/** Längste Pinyin-Silbe ohne Ton (zhuang, chuang, shuang) */
const SYLLABLE_MAX = 6
const TONE_MARK = /[āáǎàēéěèīíǐìōóǒòūúǔùǖǘǚǜ]/i
const toneless = (s: string) =>
  s
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .toLowerCase()
    .replace(/ü/g, 'v')

/** Alle Zerlegungen einer zusammengeschriebenen Pinyin-Gruppe („hǎoyìsi“) in Silben; Erhua-r nur am Ende, a/o/e nur am Anfang */
function splitsOf(group: string): string[][] {
  const chars = [...group.normalize('NFC')]
  const out: string[][] = []
  const walk = (pos: number, acc: string[]) => {
    if (out.length > 8) return
    if (pos === chars.length) {
      out.push(acc)
      return
    }
    for (let len = 1; len <= SYLLABLE_MAX && pos + len <= chars.length; len++) {
      const syl = chars.slice(pos, pos + len).join('')
      const plain = toneless(syl)
      const erhua = plain === 'r' && pos > 0 && pos + len === chars.length
      // mitten in einer Gruppe beginnt keine Silbe mit a, o, e: Dort stünde ein Apostroph (GB/T 16159, píng’ān)
      if (pos > 0 && /^[aoe]/.test(plain)) continue
      // Silben ohne Vokal (嗯 n, 呣 m) stehen nur allein, nie hinter einer anderen in derselben Gruppe
      if ((pos > 0 || pos + len < chars.length) && /^(n|ng|m|hm|hng)$/.test(plain)) continue
      if (SYLLABLES.has(plain) || erhua) walk(pos + len, [...acc, syl])
    }
  }
  walk(0, [])
  return out
}

/**
 * Pinyin in Klammern als Lesung der Zeichen `han` lesen, Silben in Zahlenschreibweise. null, wenn der Text kein
 * Pinyin ist (deutsche Wörter, Satzzeichen, kein Tonzeichen außer bei einer einzelnen leichten Silbe) oder sich nicht
 * eindeutig in genau so viele Silben zerlegen lässt, wie es Zeichen sind. Erhua-r gehört zu 儿 (nǎr für 哪儿).
 */
export function readingOf(note: string, han: readonly string[]): string[] | null {
  if (!/^[\p{L}\s'’-]+$/u.test(note)) return null
  // eine Silbe ohne Tonzeichen hinter einem einzelnen Zeichen: leichter Ton, etwa 过 (guo), 了 (le), 吧 (ba)
  if (!TONE_MARK.test(note)) {
    const plain = toneless(note.trim())
    return han.length === 1 && SYLLABLES.has(plain) ? [`${plain}5`] : null
  }
  const groups = note.split(/[\s'’-]+/).filter(Boolean)
  let combos: string[][] = [[]]
  for (const g of groups) {
    const splits = splitsOf(g)
    if (!splits.length) return null
    combos = combos.flatMap((c) => splits.map((s) => [...c, ...s])).filter((c) => c.length <= han.length)
    if (combos.length > 16) return null
  }
  // Erhua-r nur bei 儿 (哪儿 nǎr); 儿 kann auch eine volle Silbe sein (女儿 nǚ’ér)
  const fits = combos.filter((c) => c.length === han.length && c.every((syl, i) => toneless(syl) !== 'r' || (han[i] === '儿' && i > 0)))
  if (fits.length !== 1) return null
  return fits[0].map((syl) => (toneless(syl) === 'r' ? 'r5' : inputToNumeric(syl).numeric))
}

/** Beste Zerlegungen ab einer Stelle: Kosten (Wörter, davon nicht aus dem Kurs) und ihre Lesungen (höchstens zwei verschiedene) */
interface Best {
  words: number
  foreign: number
  options: { segs: string[]; syls: string[] }[]
}

/**
 * Silben eines Satzteils (ohne Satzzeichen) aus Wörtern: möglichst wenige Wörter, dann möglichst viele aus dem Kurs.
 * Bei unbekannten Zeichen oder mehrdeutigem Pinyin ein Grund statt Silben.
 */
function clauseFromWords(clause: readonly string[], reader: ZhReader): { segs: string[]; syls: string[] } | { problem: string } {
  const n = clause.length
  const best: (Best | undefined)[] = Array.from({ length: n + 1 })
  best[n] = { words: 0, foreign: 0, options: [{ segs: [], syls: [] }] }
  for (let i = n - 1; i >= 0; i--) {
    for (let len = 1; len <= Math.min(reader.maxLen, n - i); len++) {
      const rest = best[i + len]
      if (!rest) continue
      const hanzi = clause.slice(i, i + len).join('')
      const { words, own } = reader.readingsOf(hanzi)
      const fits = words.map((w) => splitNumeric(w.n)).filter((syls) => syls.length === len)
      if (!fits.length) continue
      const cand: Best = {
        words: rest.words + 1,
        foreign: rest.foreign + (own ? 0 : 1),
        options: fits.flatMap((syls) => rest.options.map((o) => ({ segs: [hanzi, ...o.segs], syls: [...syls, ...o.syls] }))),
      }
      const cur = best[i]
      if (!cur || cand.words < cur.words || (cand.words === cur.words && cand.foreign < cur.foreign)) best[i] = cand
      else if (cand.words === cur.words && cand.foreign === cur.foreign) cur.options.push(...cand.options)
      const b = best[i]!
      b.options = b.options.filter((o, k) => b.options.findIndex((q) => q.syls.join(' ') === o.syls.join(' ')) === k).slice(0, 2)
    }
  }
  const top = best[0]
  if (!top) {
    // erstes Zeichen, das in keinem Wort der Listen vorkommt
    const covered = (i: number) => {
      for (let a = Math.max(0, i - reader.maxLen + 1); a <= i; a++)
        for (let b = i + 1; b <= Math.min(n, a + reader.maxLen); b++) if (reader.readingsOf(clause.slice(a, b).join('')).words.length) return true
      return false
    }
    const missing = clause.find((_, i) => !covered(i))
    return { problem: missing ? `„${missing}“ steht in keiner Wortliste` : `„${clause.join('')}“ lässt sich nicht in Wörter der Listen zerlegen` }
  }
  if (top.options.length > 1) return { problem: `„${clause.join('')}“ ist mehrdeutig: ${top.options.map((o) => o.syls.join(' ')).join(' oder ')}` }
  return top.options[0]
}

const toneOf = (syl: string | undefined) => Number(syl?.match(/([1-5])$/)?.[1] ?? 0)
/** Zahlzeichen: Nach ihnen bleibt 一 im 1. Ton (十一, 二十一, 一百一十), vor ihnen wird 个 leicht (两个) */
const NUMERALS = new Set([...'零一二三四五六七八九十百千万两'])
/** Vor diesen Zahlzeichen bleibt 一 im 1. Ton (Zählen, 一十); vor 百, 千, 万 und 两 wechselt der Ton (一百 yìbǎi) */
const COUNTING = new Set([...'零二三四五六七八九十'])
/** Datumsangaben: 一月, 一号, 一日 */
const DATE = new Set(['月', '号', '日'])
/** Hier kann 一 Menge oder Ordnungszahl sein (一点 ein bisschen oder ein Uhr, 一楼 erster Stock): nicht raten */
const ONE_UNCLEAR = new Set(['点', '楼', '层', '年级', '班', '路', '等'])
/** Vor 个 nach diesen Wörtern wird 个 leicht gesprochen (一个 yí ge, 这个 zhè ge) */
const GE_AFTER = new Set([...NUMERALS, '几', '半', '这', '那', '哪', '每'])

/**
 * Gesprochene Töne von 一, 不 und 个 als eigenen Wörtern, wie die App sie auch bei Sätzen zeigt (Regeln aus den
 * Grammatikpunkten zum Tonwechsel): 不 vor einem 4. Ton bú, in „Verb 不 Verb“ leicht; 一 allein, am Ende einer Zahl,
 * nach 第, vor Datumswörtern und beim Zählen yī, sonst vor einem 4. Ton yí, vor anderen Tönen yì; 个 nach Zahlen und
 * 这/那/哪 leicht. In Wörtern der Listen (不客气, 一下) steht der Ton schon in der Liste.
 */
function spokenTones(segs: readonly string[], syls: readonly string[]): { syls: string[] } | { problem: string } {
  const out = [...syls]
  let pos = 0
  for (let k = 0; k < segs.length; k++) {
    const seg = segs[k]
    const prev = segs[k - 1]
    const next = segs[k + 1]
    const before = prev ? [...prev].at(-1) : undefined
    const after = next ? [...next][0] : undefined
    const nextTone = toneOf(syls[pos + [...seg].length])
    if (seg === '不' && syls[pos] === 'bu4') {
      if (prev && next && (prev === next || before === after)) out[pos] = 'bu5'
      else if (nextTone === 4) out[pos] = 'bu2'
    } else if (seg === '一' && syls[pos] === 'yi1') {
      const stays = !after || (before && (NUMERALS.has(before) || before === '第')) || DATE.has(after) || COUNTING.has(after) || next === '点钟'
      if (!stays && ONE_UNCLEAR.has(next!)) return { problem: `„一${next}“: Ton von 一 hängt von der Bedeutung ab` }
      if (!stays) out[pos] = nextTone === 4 || nextTone === 5 ? 'yi2' : 'yi4'
    } else if (seg === '个' && syls[pos] === 'ge4' && before && GE_AFTER.has(before)) out[pos] = 'ge5'
    pos += [...seg].length
  }
  return { syls: out }
}

/** Silben einer Stelle (je Zeichen, Satzzeichen ohne Silbe) und Zeichenzahl ihrer Wörter */
interface Reading {
  syls: string[]
  lens: number[]
  /** Grundformen, wo die Silbe anders klingt (je Zeichen wie `syls`) */
  bases?: (string | undefined)[]
}

/** Silben (Grundform je Zeichen der Stelle) wie gesprochen: 3.-Ton-Sandhi bis zum nächsten Satzzeichen */
function spokenReading(run: readonly string[], citation: readonly string[], said: readonly string[]): Pick<Reading, 'syls' | 'bases'> {
  const flow = thirdToneSandhi(said)
  const out = run.map((ch, j) => (citation[j] ? shifted(ch, citation[j], flow[j]) : { syl: '' }))
  return { syls: out.map((x) => x.syl), bases: out.map((x) => x.base) }
}

/** Silben einer Stelle aus Wörtern, Satzteil für Satzteil */
function fromWords(run: readonly string[], reader: ZhReader): Reading | { problem: string } {
  const cited: string[] = []
  const syls: string[] = []
  const lens: number[] = []
  let clause: string[] = []
  const flush = (): string | undefined => {
    if (!clause.length) return
    const r = clauseFromWords(clause, reader)
    if ('problem' in r) return r.problem
    const spoken = spokenTones(r.segs, r.syls)
    if ('problem' in spoken) return spoken.problem
    cited.push(...r.syls)
    syls.push(...spoken.syls)
    lens.push(...r.segs.map((seg) => [...seg].length))
    clause = []
  }
  for (const ch of run) {
    if (isHanChar(ch)) {
      clause.push(ch)
      continue
    }
    const problem = flush()
    if (problem) return { problem }
    cited.push('')
    syls.push('')
  }
  const problem = flush()
  return problem ? { problem } : { ...spokenReading(run, cited, syls), lens }
}

/**
 * Silben einer Stelle aus festen Wörtern (Schlüssel wie "还|hai2"): wie fromWords, nur ohne Suche nach der Zerlegung.
 * Die Lesung kommt aus der Liste (Namen groß: Lìnà), bei Formen ("帮|bang1|帮忙", "看看|kan4 kan5") aus dem Schlüssel.
 */
function fromKeys(run: readonly string[], keys: readonly string[], reader: ZhReader): Reading | { problem: string } {
  const cited: string[] = []
  const syls: string[] = []
  const lens: number[] = []
  let k = 0
  let segs: string[] = []
  let clause: string[] = []
  const flush = (): string | undefined => {
    if (!segs.length) return
    const spoken = spokenTones(segs, clause)
    if ('problem' in spoken) return spoken.problem
    cited.push(...clause)
    syls.push(...spoken.syls)
    lens.push(...segs.map((seg) => [...seg].length))
    segs = []
    clause = []
  }
  for (let i = 0; i < run.length; ) {
    if (!isHanChar(run[i])) {
      const problem = flush()
      if (problem) return { problem }
      cited.push('')
      syls.push('')
      i++
      continue
    }
    const key = keys[k++] ?? ''
    const [hanzi = '', pinyin = ''] = key.split('|')
    const chars = [...hanzi]
    const read = splitNumeric(reader.word(key)?.n ?? pinyin)
    if (!chars.length || read.length !== chars.length || run.slice(i, i + chars.length).join('') !== hanzi)
      return { problem: `Wort ${k} („${hanzi}“) passt nicht zu den Zeichen` }
    segs.push(hanzi)
    clause.push(...read)
    i += chars.length
  }
  if (k !== keys.length) return { problem: 'mehr Wörter als Zeichen' }
  const problem = flush()
  return problem ? { problem } : { ...spokenReading(run, cited, syls), lens }
}

/** Silben einer Stelle, die ein Satz des Kurses ist (Satzzeichen dürfen fehlen oder anders sein) */
function fromSentence(run: readonly string[], reader: ZhReader): Reading | { problem: string } | null {
  const s = reader.sentenceOf(plainHanzi(run.join('')))
  if (!s) return null
  if (s.spoken === undefined) return fromKeys(run, s.words, reader)
  const words = sentenceParts({ ...s, spoken: s.spoken }, reader.word).flatMap((p) => (p.kind === 'word' ? [p.chars] : []))
  const said = words.flat()
  let k = 0
  const at = run.map((ch) => (isHanChar(ch) ? said[k++] : undefined))
  return { syls: at.map((c) => c?.syl ?? ''), bases: at.map((c) => c?.base), lens: words.map((w) => w.length) }
}

/** Zeichen mit ihren Silben nach Wörtern gruppieren (`lens`: Zeichen je Wort); Satzzeichen gehören zum Wort davor */
function grouped(run: readonly string[], { syls, lens, bases }: Reading): ZhChar[][] {
  const out: ZhChar[][] = []
  let word = 0
  let left = 0
  run.forEach((ch, j) => {
    const c: ZhChar = bases?.[j] ? { ch, syl: syls[j] ?? '', base: bases[j] } : { ch, syl: syls[j] ?? '' }
    if (isHanChar(ch) && left === 0) {
      out.push([c])
      left = (lens[word++] ?? 1) - 1
    } else if (out.length) {
      out[out.length - 1].push(c)
      if (isHanChar(ch)) left--
    } else out.push([c])
  })
  return out
}

/**
 * Deutschen Text in deutsche und chinesische Teile zerlegen und jede chinesische Stelle mit Pinyin versehen (Reihenfolge
 * oben). Ohne `reader` bleiben die chinesischen Stellen ohne Pinyin.
 */
export function zhTextParts(text: string, reader?: ZhReader): TextPart[] {
  const pieces = text.split(ZH_RUN).filter(Boolean)
  const out: TextPart[] = []
  for (let i = 0; i < pieces.length; i++) {
    const piece = pieces[i]
    if (![...piece].some(isHanChar)) {
      out.push({ kind: 'de', text: piece })
      continue
    }
    if (!reader) {
      out.push({ kind: 'zh', text: piece })
      continue
    }
    const run = [...piece]
    const han = run.filter(isHanChar)
    // 1. Pinyin in Klammern direkt dahinter
    const next = pieces[i + 1]
    const m = next?.match(/^ ?\(([^()]*)\)/)
    const given = m ? readingOf(m[1], han) : null
    if (m && given) {
      let k = 0
      const cited = run.map((ch) => (isHanChar(ch) ? given[k++] : ''))
      out.push({ kind: 'zh', text: piece, words: grouped(run, { ...spokenReading(run, cited, cited), lens: [han.length] }) })
      out.push({ kind: 'reading', text: m[0] })
      pieces[i + 1] = next.slice(m[0].length)
      continue
    }
    // 2. Satz des Kurses, 3. Wörter
    const read = fromSentence(run, reader) ?? fromWords(run, reader)
    if ('problem' in read) out.push({ kind: 'zh', text: piece, problem: read.problem })
    else out.push({ kind: 'zh', text: piece, words: grouped(run, read) })
  }
  return out.filter((p) => p.text)
}

/**
 * Wortschlüssel eines Worts einer chinesischen Stelle (wie in den Wortlisten), etwa für die Pinyin-Stufe je Wort.
 * Hat die Zeichenfolge mehrere Lesungen, zählt die, deren Silben zur Stelle passen (Grundform vor Tonänderungen);
 * undefined, wenn keine oder mehr als eine passt.
 */
export function wordKeyOf(chars: readonly ZhChar[], reader: ZhReader): string | undefined {
  const han = chars.filter((c) => isHanChar(c.ch))
  const { words } = reader.readingsOf(han.map((c) => c.ch).join(''))
  if (words.length === 1) return wordKey(words[0])
  const plain = (syl: string) => syl.replace(/[1-5]$/, '')
  const said = han.map((c) => normalizeNumeric(c.base ?? c.syl))
  const fit = (exact: boolean) =>
    words.filter((w) => {
      const syls = splitNumeric(normalizeNumeric(w.n))
      return syls.length === said.length && syls.every((x, i) => (exact ? x === said[i] : plain(x) === plain(said[i])))
    })
  const exact = fit(true)
  const found = exact.length ? exact : fit(false)
  return found.length === 1 ? wordKey(found[0]) : undefined
}

import { describe, expect, it } from 'vitest'
import { wordKey, type Word } from './types'
import { readingOf, wordKeyOf, zhReader, zhTextParts, type TextPart } from './zh-text'

const W = (s: string, n: string): Word => ({ s, n, m: '' })
// Stufe je Wort; Zusatzwörter haben keine
const WORDS: [Word, number | undefined][] = [
  ...[
    W('你', 'ni3'),
    W('好', 'hao3'),
    W('你好', 'ni3 hao3'),
    W('我', 'wo3'),
    W('是', 'shi4'),
    W('老师', 'lao3 shi1'),
    W('不', 'bu4'),
    W('一', 'yi1'),
    W('个', 'ge4'),
    W('十', 'shi2'),
    W('分', 'fen1'),
    W('分钟', 'fen1 zhong1'),
    W('看', 'kan4'),
    W('喝', 'he1'),
    W('对', 'dui4'),
    W('不客气', 'bu2 ke4 qi5'),
    W('哪', 'na3'),
    W('哪儿', 'na3 r5'),
    W('月', 'yue4'),
    W('杯', 'bei1'),
    W('茶', 'cha2'),
    W('第', 'di4'),
    W('点', 'dian3'),
    W('百', 'bai3'),
    W('二', 'er4'),
    W('喜欢', 'xi3 huan5'),
    W('中国', 'Zhong1 guo2'),
    W('人', 'ren2'),
    W('吗', 'ma5'),
    W('德国', 'De2 guo2'),
  ].map((w): [Word, number] => [w, 1]),
  [W('十分', 'shi2 fen1'), 4],
  [W('看', 'kan1'), 5],
  [W('行', 'xing2'), 3],
  [W('行', 'hang2'), 5],
  [W('关系', 'guan1 xi4'), 3],
  [W('客气', 'ke4 qi5'), 4],
  [W('丽娜', 'Li4 na4'), undefined],
]
const level = new Map(WORDS.map(([w, l]) => [wordKey(w), l]))
const reader = zhReader(
  WORDS.map(([w]) => [wordKey(w), w] as const),
  (k) => (level.get(k) ?? 0) <= 1,
  [
    { zh: '我不是老师。', words: ['我|wo3', '不|bu4', '是|shi4', '老师|lao3 shi1'], spoken: 'wo3/bu2/shi4/lao3 shi1 .' },
    { zh: '你是老师，对不对？', words: ['你|ni3', '是|shi4', '老师|lao3 shi1', '对|dui4', '不|bu4', '对|dui4'], spoken: 'ni3/shi4/lao3 shi1 , dui4/bu5/dui4 ?' },
  ],
)

/** Silben der ersten chinesischen Stelle; Satzzeichen als „·“ */
function pinyin(text: string): string {
  const zh = zhTextParts(text, reader).find((p) => p.kind === 'zh')
  if (!zh || zh.kind !== 'zh') throw new Error('keine chinesische Stelle')
  if (!zh.words) return `?? ${zh.problem}`
  return zh.words
    .flat()
    .map((c) => c.syl || '·')
    .join(' ')
}

/** Wörter der ersten chinesischen Stelle, durch „|“ getrennt */
function words(text: string): string {
  const zh = zhTextParts(text, reader).find((p) => p.kind === 'zh')
  if (!zh || zh.kind !== 'zh' || !zh.words) throw new Error('keine chinesische Stelle mit Pinyin')
  return zh.words.map((w) => w.map((c) => c.ch).join('')).join('|')
}

describe('chinesische Stellen in deutschen Texten', () => {
  it('trennt deutsche und chinesische Teile; ohne Nachschlagen ohne Pinyin', () => {
    expect(zhTextParts('A 是 B: A ist B.')).toEqual<TextPart[]>([
      { kind: 'de', text: 'A ' },
      { kind: 'zh', text: '是' },
      { kind: 'de', text: ' B: A ist B.' },
    ])
    // Satzzeichen allein sind keine chinesische Stelle
    expect(zhTextParts('So: … und weiter').every((p) => p.kind === 'de')).toBe(true)
  })

  it('Wörter aus den Listen: Kurs zuerst, sonst die übrigen Listen, Schreibweise aus der Liste', () => {
    expect(pinyin('是 verbindet zwei Nomen')).toBe('shi4')
    // Pinyin wie gesprochen: 3.-Ton-Sandhi mit Grundform
    expect(pinyin('Gruß: 你好')).toBe('ni2 hao3')
    const zh = zhTextParts('你好', reader).find((p) => p.kind === 'zh')
    expect(zh?.kind === 'zh' && zh.words?.flat().map((c) => c.base)).toEqual(['ni3', undefined])
    // 看 kān gibt es erst in HSK 5: Im Kurs heißt es kàn
    expect(pinyin('看')).toBe('kan4')
    // 客气 steht nur in einer späteren Liste
    expect(pinyin('客气')).toBe('ke4 qi5')
    expect(pinyin('中国人 ist ein Chinese')).toBe('Zhong1 guo2 ren2')
    expect(pinyin('丽娜')).toBe('Li4 na4')
  })

  it('möglichst wenige Wörter, bei Gleichstand Wörter aus dem Kurs: 十分钟 ist 十 + 分钟, nicht 十分 + 钟', () => {
    expect(pinyin('十分钟')).toBe('shi2 fen1 zhong1')
  })

  it('kein Pinyin bei unbekannten Zeichen oder mehreren Lesungen', () => {
    expect(pinyin('Die Formen mit 钟')).toBe('?? „钟“ steht in keiner Wortliste')
    expect(pinyin('行')).toMatch(/^\?\? „行“ ist mehrdeutig: (xing2 oder hang2|hang2 oder xing2)$/)
  })

  it('Zusatzwörter mit denselben Zeichen wie ein Listenwort zählen nur, wenn das Listenwort fehlt', () => {
    const list = [W('了', 'le5'), W('拿', 'na2'), W('不', 'bu4')]
    const liao = W('了', 'liao3')
    const all = [...list, liao].map((w) => [wordKey(w), w] as const)
    const extra = (k: string) => k === wordKey(liao)
    const read = (r: ReturnType<typeof zhReader>, text: string) => {
      const zh = zhTextParts(text, r).find((p) => p.kind === 'zh')
      return zh?.kind === 'zh' && zh.words ? zh.words.flat().map((c) => c.syl).join(' ') : `?? ${zh?.kind === 'zh' ? zh.problem : ''}`
    }
    const withList = zhReader(all, () => true, [], extra)
    expect(read(withList, '拿了')).toBe('na2 le5')
    expect(read(withList, '拿不了 (ná bu liǎo)')).toBe('na2 bu5 liao3')
    // ohne die Unterscheidung wären beide Lesungen gleich gut
    expect(read(zhReader(all, () => true, []), '拿了')).toMatch(/mehrdeutig/)
    // gehört das Listenwort nicht zum Kurs, gilt das Zusatzwort
    expect(read(zhReader(all, (k) => k !== wordKey(list[0]), [], extra), '拿了')).toBe('na2 liao3')
  })

  it('Sätze des Kurses: Pinyin wie beim Satz, auch ohne oder mit anderen Satzzeichen', () => {
    expect(pinyin('我不是老师')).toBe('wo3 bu2 shi4 lao3 shi1')
    expect(pinyin('你是老师，对不对？')).toBe('ni3 shi4 lao3 shi1 · dui4 bu5 dui4 ·')
  })

  it('Sätze mit fester Zerlegung (Beispielsätze der Karte „Neues Wort“): Silben aus den Wörtern, Töne wie gesprochen', () => {
    const keyed = zhReader(
      WORDS.map(([w]) => [wordKey(w), w] as const),
      (k) => (level.get(k) ?? 0) <= 1,
      [
        { zh: '丽娜，你好！', words: ['丽娜|li4 na4', '你好|ni3 hao3'] },
        { zh: '我不看。', words: ['我|wo3', '不|bu4', '看|kan4'] },
        { zh: '我看看。', words: ['我|wo3', '看看|kan4 kan5'] },
        { zh: '我很好。', words: ['我|wo3', '很|hen3', '好|hao3'] },
        { zh: '一点。', words: ['一|yi1', '点|dian3'] },
        { zh: '我是。', words: ['你|ni3', '是|shi4'] },
      ],
    )
    const read = (text: string) => {
      const zh = zhTextParts(text, keyed).find((p) => p.kind === 'zh')
      if (!zh || zh.kind !== 'zh') throw new Error('keine chinesische Stelle')
      return zh.words ? zh.words.map((w) => w.map((c) => c.syl || '·').join(' ')).join(' | ') : `?? ${zh.problem}`
    }
    // Namen groß wie in der Liste, 3.-Ton-Sandhi im Wort und über Wortgrenzen bis zum Satzzeichen
    expect(read('丽娜，你好！')).toBe('Li4 na4 · | ni2 hao3 ·')
    expect(read('我很好。')).toBe('wo2 | hen2 | hao3 ·')
    // 不 vor dem 4. Ton, die gewählte Lesung (看 kān gäbe es auch), Formen lesen ihre Silben aus dem Schlüssel
    expect(read('我不看。')).toBe('wo3 | bu2 | kan4 ·')
    expect(read('我看看。')).toBe('wo3 | kan4 kan5 ·')
    expect(read('一点。')).toBe('?? „一点“: Ton von 一 hängt von der Bedeutung ab')
    expect(read('我是。')).toBe('?? Wort 1 („你“) passt nicht zu den Zeichen')
  })

  it('gesprochene Töne von 不: vor dem 4. Ton bú, in „Verb 不 Verb“ leicht, in Listenwörtern wie in der Liste', () => {
    expect(pinyin('不是')).toBe('bu2 shi4')
    expect(pinyin('不好')).toBe('bu4 hao3')
    expect(pinyin('我是老师不')).toBe('wo3 shi4 lao3 shi1 bu4')
    expect(pinyin('喝不喝')).toBe('he1 bu5 he1')
    expect(pinyin('对不对')).toBe('dui4 bu5 dui4')
    expect(pinyin('喜欢不喜欢')).toBe('xi3 huan5 bu5 xi3 huan5')
    expect(pinyin('不客气')).toBe('bu2 ke4 qi5')
  })

  it('gesprochene Töne von 一 und das leichte 个', () => {
    expect(pinyin('一个')).toBe('yi2 ge5')
    expect(pinyin('一杯茶')).toBe('yi4 bei1 cha2')
    expect(pinyin('一百')).toBe('yi4 bai3')
    // allein, am Ende einer Zahl, als Ordnungszahl, im Datum und beim Zählen bleibt es yī
    expect(pinyin('一')).toBe('yi1')
    expect(pinyin('十一')).toBe('shi2 yi1')
    expect(pinyin('一百一十')).toBe('yi4 bai3 yi1 shi2')
    expect(pinyin('第一个')).toBe('di4 yi1 ge5')
    expect(pinyin('一月')).toBe('yi1 yue4')
    expect(pinyin('一二')).toBe('yi1 er4')
    expect(pinyin('一、二')).toBe('yi1 · er4')
    // 一点: ein bisschen (yì) oder ein Uhr (yī)? Nicht raten
    expect(pinyin('一点')).toBe('?? „一点“: Ton von 一 hängt von der Bedeutung ab')
  })

  it('Pinyin in Klammern direkt dahinter ist die Lesung und entfällt, wenn Pinyin über den Zeichen steht', () => {
    const parts = zhTextParts('关系 (guānxi) wird leicht gesprochen.', reader)
    expect(parts).toEqual<TextPart[]>([
      {
        kind: 'zh',
        text: '关系',
        words: [
          [
            { ch: '关', syl: 'guan1' },
            { ch: '系', syl: 'xi5' },
          ],
        ],
      },
      { kind: 'reading', text: ' (guānxi)' },
      { kind: 'de', text: ' wird leicht gesprochen.' },
    ])
    expect(pinyin('In 哪儿 (nǎr) hört man ein r.')).toBe('na3 r5')
    // keine Lesung: deutscher Text, Satzzeichen, falsche Silbenzahl
    for (const text of ['吗 (ma, neutraler Ton)', '德国 (Dé von Deutsch)', '关系 (guān)']) {
      expect(zhTextParts(text, reader).some((p) => p.kind === 'reading')).toBe(false)
    }
    expect(pinyin('关系 (guān)')).toBe('guan1 xi4')
  })

  it('Zeichen nach Wörtern gruppiert, Satzzeichen beim Wort davor (kein Umbruch mitten im Wort)', () => {
    expect(words('十分钟')).toBe('十|分钟')
    expect(words('你好，老师！')).toBe('你好，|老师！')
    expect(words('你是老师，对不对？')).toBe('你|是|老师，|对|不|对？')
    expect(words('关系 (guānxi)')).toBe('关系')
  })

  it('Pinyin in Klammern in Silben zerlegen: genau eine Silbe je Zeichen, Erhua-r bei 儿', () => {
    expect(readingOf('bù hǎoyìsi', [...'不好意思'])).toEqual(['bu4', 'hao3', 'yi4', 'si5'])
    expect(readingOf('xièxie', [...'谢谢'])).toEqual(['xie4', 'xie5'])
    // eine einzelne Silbe ohne Tonzeichen: leichter Ton, nur hinter einem einzelnen Zeichen
    expect(readingOf('guo', ['过'])).toEqual(['guo5'])
    expect(readingOf('le', ['了'])).toEqual(['le5'])
    expect(readingOf('guo', [...'去过'])).toBeNull()
    expect(readingOf('links', ['边'])).toBeNull()
    expect(readingOf('gāogāoxìngxìng de', [...'高高兴兴地'])).toEqual(['gao1', 'gao1', 'xing4', 'xing4', 'de5'])
    expect(readingOf('fāndào dì-wǔ yè', [...'翻到第五页'])).toEqual(['fan1', 'dao4', 'di4', 'wu3', 'ye4'])
    expect(readingOf('Tiān’ānmén Xī', [...'天安门西'])).toEqual(['Tian1', 'an1', 'men2', 'Xi1'])
    expect(readingOf('Hànyǔ', [...'汉语'])).toEqual(['Han4', 'yu3'])
    expect(readingOf('yìdiǎnr', [...'一点儿'])).toEqual(['yi4', 'dian3', 'r5'])
    expect(readingOf('nǚ’ér', [...'女儿'])).toEqual(['nv3', 'er2'])
    expect(readingOf('Deutsch', [...'德国'])).toBeNull()
    expect(readingOf('ni hao', [...'你好'])).toBeNull()
  })
})

describe('wordKeyOf', () => {
  /** Schlüssel der Wörter der ersten chinesischen Stelle */
  const keys = (text: string) => {
    const zh = zhTextParts(text, reader).find((p) => p.kind === 'zh')
    if (!zh || zh.kind !== 'zh' || !zh.words) throw new Error('keine chinesische Stelle mit Pinyin')
    return zh.words.map((w) => wordKeyOf(w, reader))
  }

  it('findet die Wörter der Liste, auch hinter Tonänderungen und mit Satzzeichen', () => {
    expect(keys('So grüßt man: 你好！')).toEqual(['你好|ni3 hao3'])
    expect(keys('Antwort: 不客气。')).toEqual(['不客气|bu2 ke4 qi5'])
    expect(keys('Satz: 我不是老师。')).toEqual(['我|wo3', '不|bu4', '是|shi4', '老师|lao3 shi1'])
  })

  it('wählt bei mehreren Lesungen die passende', () => {
    expect(keys('Hier: 行 (háng)')).toEqual(['行|hang2'])
    expect(keys('Hier: 行 (xíng)')).toEqual(['行|xing2'])
  })
})

import { describe, expect, it } from 'vitest'
import { wordKey, type DictEntry, type Word } from '../types'
import { dictEntries, groupBySimp, itemEntries, matchTokens, search, tokenize, wordFromDict, type LibItem } from './search'

const item = (w: Word, source = 'HSK 1'): LibItem => ({ key: wordKey(w), word: w, source })
const reviewed = [
  item({ s: '你好', n: 'ni3 hao3', m: 'hallo; guten Tag' }),
  item({ s: '你', n: 'ni3', m: 'du; dir; dich' }),
  item({ s: '好', n: 'hao3', m: 'gut; schön' }),
  item({ s: '学校', n: 'xue2 xiao4', m: 'Schule' }),
  item({ s: '门', n: 'men2', m: 'Tür; Tor', x: 'Schule (Denkrichtung)' }),
  item({ s: '走', n: 'zou3', m: 'gehen; laufen' }),
  item({ s: '谢谢', n: 'xie4 xie5', m: 'danke' }),
]
const entries = itemEntries(reviewed)
const found = (q: string) => search(entries, q).map((e) => e.s)

describe('search', () => {
  it('findet Zeichen: genau, am Anfang, enthalten', () => {
    expect(found('你')).toEqual(['你', '你好'])
  })

  it('findet Pinyin mit und ohne Töne', () => {
    expect(found('nihao')).toEqual(['你好'])
    expect(found('ni3')[0]).toBe('你')
    expect(found('hǎo')[0]).toBe('好')
  })

  it('findet Bedeutungen, die Hauptbedeutung vor weiteren Bedeutungen', () => {
    expect(found('schule')).toEqual(['学校', '门'])
    expect(found('gehen')[0]).toBe('走')
  })

  it('beachtet Groß- und Kleinschreibung an der Trefferstelle', () => {
    const dict = dictEntries([
      ['竞走', 'jing4 zou3', 'Gehen (Sportdisziplin)'],
      ['走路', 'zou3 lu4', 'gehen; zu Fuß gehen'],
    ] as DictEntry[])
    expect(search(dict, 'gehen')[0].s).toBe('走路')
  })

  it('stellt seltene Zeichen nach hinten und Klammer-Erklärungen hinter echte Bedeutungen', () => {
    const dict = dictEntries([
      ['都灵', 'du1 ling2', 'Turin (Stadt in Italien)'],
      ['意大利', 'yi4 da4 li4', 'Italien (Staat in Süd Europa)'],
      ['意', 'yi4', 'Idee'],
      ['大', 'da4', 'groß'],
      ['利', 'li4', 'Nutzen'],
      ['都', 'dou1', 'alle'],
      ['灵', 'ling2', 'Geist'],
    ] as DictEntry[])
    expect(search(dict, 'Italien').map((e) => e.s)).toEqual(['意大利', '都灵'])
  })

  it('gibt bei leerer Eingabe nichts zurück', () => {
    expect(search(entries, '  ')).toEqual([])
  })

  // aus der früheren Suche im Tab „Wörter“: Zusatzwörter (ohne HSK-Stufe) und weitere Bedeutungen (x)
  it('findet Zusatzwörter über Bedeutung, Pinyin, Zeichen und weitere Bedeutungen', () => {
    const extra = itemEntries([
      item({ s: '中国', n: 'Zhong1 guo2', m: 'China' }),
      item({ s: '美元', n: 'mei3 yuan2', m: 'US-Dollar; amerikanischer Dollar' }, 'HSK 4'),
      item({ s: '美国', n: 'Mei3 guo2', m: 'USA; Amerika' }, 'Zusatzwort'),
      item({ s: '德语', n: 'De2 yu3', m: 'Deutsch (Sprache)', x: 'deutsche Sprache (auch 德文)' }, 'Zusatzwort'),
    ])
    const hits = (q: string) => search(extra, q).map((e) => e.s)
    expect(hits('Amerika')[0]).toBe('美国')
    expect(hits('meiguo')).toEqual(['美国'])
    expect(hits('Měiguó')).toEqual(['美国'])
    expect(hits('德语')).toEqual(['德语'])
    expect(hits('deutsche sprache')).toEqual(['德语'])
    expect(hits('dollar')).toEqual(['美元'])
    expect(search(extra, 'Amerika')[0].item?.source).toBe('Zusatzwort')
  })
})

describe('Wörterbuch-Treffer', () => {
  it('bekommen eine Kurzbedeutung und behalten alles als weitere Bedeutungen', () => {
    expect(wordFromDict({ s: '玉', n: 'yu4', m: 'Jade / Radikal Nr. 96 = Jade' })).toEqual({
      s: '玉',
      n: 'yu4',
      m: 'Jade',
      x: 'Jade / Radikal Nr. 96 = Jade',
    })
  })
})

describe('Vokabelliste einfügen', () => {
  const bySimp = groupBySimp(reviewed, (i) => i.word.s)
  const dict = groupBySimp(
    [
      { s: '老师', n: 'lao3 shi1', m: 'Lehrer' },
      { s: '行', n: 'xing2', m: 'gehen' },
      { s: '行', n: 'hang2', m: 'Reihe' },
    ],
    (e) => e.s,
  )
  const known = (s: string) => bySimp.has(s) || dict.has(s)

  it('holt die Wörter aus einem Text mit Pinyin und Übersetzungen', () => {
    expect(tokenize('1. 你好 nǐ hǎo – hallo\n2. 谢谢 (danke)', known)).toEqual(['你好', '谢谢'])
  })

  it('zerlegt unbekannte Zeichenfolgen in möglichst wenige bekannte Wörter', () => {
    expect(tokenize('谢谢你好', known, (s) => bySimp.has(s))).toEqual(['谢谢', '你好'])
    expect(tokenize('你好你好', known)).toEqual(['你好'])
  })

  it('nimmt geprüfte Wörter zuerst und bietet bei mehreren Lesungen die Wahl', () => {
    const m = matchTokens(['你好', '老师', '行', '猫'], bySimp, dict)
    expect(m.map((p) => p.options.length)).toEqual([1, 1, 2, 0])
    expect(m[0].options[0].source).toBe('HSK 1')
    expect(m[1].options[0].source).toBeUndefined()
  })
})

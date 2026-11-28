import { describe, expect, it } from 'vitest'
import type { Word } from './types'
import { levelBadge, matchWord, reviewedWords, searchWords, type WordHit } from './words'

describe('Abzeichen mit der HSK-Stufe', () => {
  it('Stufe des Worts, „vorgezogen“ nur über der Stufe der Lektion', () => {
    expect(levelBadge(1, 1)).toBe('HSK 1')
    expect(levelBadge(2, 1)).toBe('HSK 2 · vorgezogen')
    expect(levelBadge(1, 2)).toBe('HSK 1')
    expect(levelBadge(3)).toBe('HSK 3')
  })

  it('Wörter ohne Stufe sind Zusatzwörter', () => {
    expect(levelBadge(undefined, 1)).toBe('Zusatzwort')
    expect(levelBadge(undefined)).toBe('Zusatzwort')
  })
})

const W = (s: string, n: string, m: string, level?: number, x?: string): WordHit => ({ w: { s, n, m, ...(x ? { x } : {}) } as Word, level })
// Reihenfolge wie im Tab „Wörter“: HSK-Stufen, dann die Zusatzwörter
const hits: WordHit[] = [
  W('中国', 'Zhong1 guo2', 'China', 1),
  W('国', 'guo2', 'Land; Staat', 2),
  W('美元', 'mei3 yuan2', 'US-Dollar; amerikanischer Dollar', 4),
  W('美国', 'Mei3 guo2', 'USA; Amerika'),
  W('德语', 'De2 yu3', 'Deutsch (Sprache)', undefined, 'deutsche Sprache (auch 德文)'),
]
const found = (q: string, limit?: number) => searchWords(hits, q, limit).map((h) => h.w.s)

describe('Reihenfolge der geprüften Wörter', () => {
  it('nach Stufe, Zusatzwörter bei der Stufe ihrer ersten Lektion, unbenutzte am Ende', () => {
    const words = new Map<string, Word>(
      [
        ['沉|chen2', { s: '沉', n: 'chen2', m: 'sinken' }],
        ['好|hao3', { s: '好', n: 'hao3', m: 'gut' }],
        ['姓|xing4', { s: '姓', n: 'xing4', m: 'mit Nachnamen heißen' }],
        ['陈|chen2', { s: '陈', n: 'Chen2', m: 'Chen (Familienname)' }],
        ['北京|bei3 jing1', { s: '北京', n: 'Bei3 jing1', m: 'Peking' }],
      ].map(([k, w]) => [k as string, w as Word]),
    )
    const wordLevel = new Map([['沉|chen2', 5], ['好|hao3', 1], ['姓|xing4', 2]])
    const path = [
      { level: 1, words: ['好|hao3'], extra: ['姓|xing4', '陈|chen2'] },
      { level: 2, words: [], extra: ['陈|chen2'] },
    ]
    const order = reviewedWords(words, wordLevel, path)
    expect(order.map((h) => h.w.s)).toEqual(['好', '陈', '姓', '沉', '北京'])
    expect(order.map((h) => h.level)).toEqual([1, undefined, 2, 5, undefined])
  })
})

describe('Wörter suchen', () => {
  it('findet Zusatzwörter über Bedeutung, Pinyin und Zeichen', () => {
    expect(found('Amerika')).toEqual(['美国', '美元'])
    expect(found('meiguo')).toEqual(['美国'])
    expect(found('Měiguó')).toEqual(['美国'])
    expect(found('德语')).toEqual(['德语'])
    expect(found('deutsche sprache')).toEqual(['德语'])
  })

  it('genaue Treffer zuerst, sonst in der gegebenen Reihenfolge', () => {
    expect(found('国')).toEqual(['国', '中国', '美国'])
    expect(found('dollar')).toEqual(['美元'])
    expect(found('国', 2)).toEqual(['国', '中国'])
  })

  it('Bedeutungen erst ab zwei Buchstaben, leere Eingabe findet nichts', () => {
    expect(found('a')).toEqual([])
    expect(found('  ')).toEqual([])
    expect(matchWord(hits[0].w, 'Chi')).toBe(1)
    expect(matchWord(hits[0].w, 'china')).toBe(0)
  })

  it('Zusatzwörter behalten ihre fehlende Stufe', () => {
    expect(searchWords(hits, 'Amerika')[0].level).toBeUndefined()
    expect(searchWords(hits, 'Amerika')[1].level).toBe(4)
  })
})

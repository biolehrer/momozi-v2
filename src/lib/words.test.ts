import { describe, expect, it } from 'vitest'
import type { Word } from './types'
import { levelBadge, pinyinOrder, reviewedWords } from './words'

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
    // innerhalb einer Stufe nach Pinyin: chén vor hǎo
    expect(order.map((h) => h.w.s)).toEqual(['陈', '好', '姓', '沉', '北京'])
    expect(order.map((h) => h.level)).toEqual([undefined, 1, 2, 5, undefined])
  })
})

describe('Pinyin-Reihenfolge', () => {
  it('Buchstaben, dann Töne, ü nach u', () => {
    const w = (s: string, n: string) => ({ s, n })
    const list = [w('病', 'bing4'), w('便宜', 'pian2 yi5'), w('边', 'bian1'), w('没事', 'mei2 shi4'), w('绿', 'lv4'), w('路', 'lu4'), w('买', 'mai3'), w('卖', 'mai4')]
    expect([...list].sort(pinyinOrder).map((x) => x.s)).toEqual(['边', '病', '路', '绿', '买', '卖', '没事', '便宜'])
  })
})

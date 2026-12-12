import { describe, expect, it } from 'vitest'
import hsk1 from '../../../public/data/words/hsk1.json'
import hsk2 from '../../../public/data/words/hsk2.json'
import hsk3 from '../../../public/data/words/hsk3.json'
import { newReadings } from './new-reading'
import { wordKey, type Word } from '../types'

const entries = (list: { level: number; words: Word[] }[]) => {
  const level = new Map<string, number>()
  const all: [string, Word][] = []
  for (const l of list)
    for (const w of l.words) {
      all.push([wordKey(w), w])
      level.set(wordKey(w), l.level)
    }
  return { all, level }
}

describe('newReadings', () => {
  const w = (s: string, n: string, a?: string[]): Word => ({ s, n, m: '', ...(a ? { a } : {}) })
  const { all, level } = entries([
    { level: 1, words: [w('便宜', 'pian2 yi5'), w('东西', 'dong1 xi5'), w('得', 'de5'), w('不', 'bu4'), w('快乐', 'kuai4 le4')] },
    { level: 3, words: [w('方便', 'fang1 bian4'), w('西瓜', 'xi1 gua1'), w('得到', 'de2 dao4'), w('不错', 'bu2 cuo4'), w('音乐', 'yin1 yue4'), w('头发', 'tou2 fa5')] },
  ])
  const rank = new Map([['音乐|yin1 yue4', 5]])
  const nr = newReadings(all, (k) => level.get(k), (k) => rank.get(k))

  it('findet ein bekanntes Zeichen mit anderer Lesung, mit den bekannten Lesungen', () => {
    expect(nr('方便|fang1 bian4')).toEqual([{ ch: '便', syl: 'bian4', known: ['pian2'] }])
    expect(nr('音乐|yin1 yue4')).toEqual([{ ch: '乐', syl: 'yue4', known: ['le4'] }])
  })

  it('tonlos im Inneren eines Worts zählt nicht, ein tonloses Wort aus einem Zeichen schon', () => {
    expect(nr('西瓜|xi1 gua1')).toEqual([])
    expect(nr('得到|de2 dao4')).toEqual([{ ch: '得', syl: 'de2', known: ['de5'] }])
  })

  it('kein Fund bei 一/不, beim Neutralton des neuen Worts und bei unbekannten Zeichen', () => {
    expect(nr('不错|bu2 cuo4')).toEqual([])
    expect(nr('头发|tou2 fa5')).toEqual([])
    expect(nr('快乐|kuai4 le4')).toEqual([])
  })

  it('früher heißt auch: vorher im Pfad vorgestellt', () => {
    const more = [...all, ['乐|le4', w('乐', 'le4')] as [string, Word]]
    const lv = (k: string) => (k === '乐|le4' ? 3 : level.get(k))
    const order = new Map([['乐|le4', 2], ['音乐|yin1 yue4', 9]])
    const later = newReadings(more, lv, (k) => order.get(k))
    // 乐 lè kommt in derselben Stufe, aber vorher: keine neue Lesung für sich, 音乐 aber schon
    expect(later('乐|le4')).toEqual([])
    expect(later('音乐|yin1 yue4')).toEqual([{ ch: '乐', syl: 'yue4', known: ['le4'] }])
  })

  it('HSK 3 gegen HSK 1 und 2: genau die elf Zeichen des Struktur-Entwurfs', () => {
    const real = entries([hsk1 as never, hsk2 as never, hsk3 as never])
    const find = newReadings(real.all, (k) => real.level.get(k), () => undefined)
    const chars = new Set<string>()
    for (const [k] of real.all) if (real.level.get(k) === 3) for (const r of find(k)) chars.add(r.ch)
    expect([...chars].sort()).toEqual([...'还长只为乐便几要了着得'].sort())
  })
})

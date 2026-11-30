import { describe, expect, it } from 'vitest'
import { makeRng } from '../rng'
import { wordKey, type Word } from '../types'
import { pickNext, writeWeight } from './sketch'

const words: Word[] = ['一', '二', '三', '四', '五', '六', '七', '八', '九', '十'].map((s) => ({ s, n: 'a1', m: s }))

describe('writeWeight', () => {
  it('neue und wackelnde Wörter wiegen mehr als sichere', () => {
    expect(writeWeight(0)).toBe(1.25)
    expect(writeWeight(1)).toBe(0.25)
    expect(writeWeight(0.5)).toBeCloseTo(0.75)
  })
})

describe('pickNext', () => {
  it('nimmt keins der zuletzt gezeichneten Wörter', () => {
    const rng = makeRng(7)
    const recent: string[] = []
    for (let i = 0; i < 200; i++) {
      const w = pickNext(words, new Map(), recent, rng)!
      expect(recent.slice(-6)).not.toContain(wordKey(w))
      recent.push(wordKey(w))
    }
  })

  it('bevorzugt schwere Wörter', () => {
    const rng = makeRng(11)
    const weights = new Map(words.map((w) => [wordKey(w), w.s === '一' ? 1.25 : 0.25]))
    const count = new Map<string, number>()
    for (let i = 0; i < 2000; i++) {
      const w = pickNext(words, weights, [], rng)!
      count.set(w.s, (count.get(w.s) ?? 0) + 1)
    }
    expect(count.get('一')!).toBeGreaterThan(2 * count.get('二')!)
  })

  it('kommt mit einem oder keinem Wort zurecht', () => {
    expect(pickNext([], new Map(), [])).toBeNull()
    const one = [words[0]]
    expect(pickNext(one, new Map(), [wordKey(words[0])])).toBe(words[0])
  })
})

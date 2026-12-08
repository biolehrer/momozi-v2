import { describe, expect, it } from 'vitest'
import { makeRng } from '../rng.ts'
import { confusionRound, noteAnswers, pairKey, parsePair, SHOW_AT, topConfusion } from './tone-confusions.ts'
import { singleTone } from './tones.ts'

describe('Verwechslungen zählen', () => {
  it('ein falscher Ton zählt für das Paar, unabhängig von der Richtung', () => {
    const s = noteAnswers({}, [
      { target: 2, picked: 3 },
      { target: 3, picked: 2 },
      { target: 1, picked: 4 },
    ])
    expect(s).toEqual({ '2-3': 2, '1-4': 1 })
    expect(pairKey(3, 2)).toBe('2-3')
  })
  it('richtig erkannte Töne lassen ihre Paare abklingen, bis sie verschwinden', () => {
    let s = noteAnswers({}, [{ target: 2, picked: 3 }])
    s = noteAnswers(s, [{ target: 4, picked: 4 }])
    expect(s['2-3']).toBe(1)
    s = noteAnswers(s, [{ target: 3, picked: 3 }])
    expect(s['2-3']).toBeLessThan(1)
    for (let i = 0; i < 12; i++) s = noteAnswers(s, [{ target: 2, picked: 2 }])
    expect(s).toEqual({})
  })
  it('der leichte Ton zählt nicht', () => {
    expect(noteAnswers({}, [{ target: 5, picked: 2 }, { target: 3, picked: 5 }])).toEqual({})
  })
})

describe('topConfusion', () => {
  it('erst ab SHOW_AT, dann das stärkste Paar', () => {
    expect(topConfusion({ '2-3': SHOW_AT - 0.1 })).toBeNull()
    expect(topConfusion({ '2-3': 3, '1-4': 4 })).toEqual([1, 4])
  })
  it('drei Fehler ohne richtige dazwischen reichen', () => {
    const wrong = { target: 2, picked: 3 } as const
    expect(topConfusion(noteAnswers({}, [wrong, wrong, wrong]))).toEqual([2, 3])
  })
})

describe('parsePair', () => {
  it('liest „a-b“ und ordnet', () => {
    expect(parsePair('3-2')).toEqual([2, 3])
    expect(parsePair('2-2')).toBeNull()
    expect(parsePair('2-5')).toBeNull()
    expect(parsePair(null)).toBeNull()
  })
})

describe('confusionRound', () => {
  const pool = ['他|ta1', '人|ren2', '茶|cha2', '学|xue2', '我|wo3', '你|ni3', '好|hao3', '是|shi4']
  it('nur die beiden Töne, beide etwa gleich oft', () => {
    const r = confusionRound(pool, [2, 3], 6, makeRng(1))
    expect(r).toHaveLength(6)
    expect(r.every((k) => [2, 3].includes(singleTone(k)!))).toBe(true)
    expect(r.filter((k) => singleTone(k) === 2)).toHaveLength(3)
  })
  it('nimmt nur, was spielbar ist, und hört auf, wenn nichts mehr da ist', () => {
    const r = confusionRound(pool, [1, 4], 10, makeRng(2), (k) => k !== '是|shi4')
    expect(r).toEqual(['他|ta1'])
  })
})

import { describe, expect, it } from 'vitest'
import { trackPitch } from './pitch'
import {
  acceptTone,
  checkSyllable,
  clearTone,
  movement,
  checkTwoSyllables,
  cleanSyllable,
  dropWeakTail,
  spokenTones,
  targetCurve,
  toContour,
  toneScores,
  WORD_SCALE,
  type Tone,
} from './tone-check'
import { concat, syllable, toneF0 } from './synth.test-helper'

const TONES: Tone[] = [1, 2, 3, 4]

describe('checkSyllable', () => {
  it('erkennt die vier Töne einer künstlichen Stimme – hoch und tief, mit und ohne Rauschen', () => {
    for (const mid of [120, 230]) {
      for (const snr of [undefined, 15]) {
        for (const tone of TONES) {
          const r = checkSyllable(trackPitch(syllable({ f0: toneF0(tone, mid), snr }), 48000))
          expect(r.status, `Ton ${tone}, ${mid} Hz`).toBe('ok')
          expect(r.best, `Ton ${tone}, ${mid} Hz, Rauschen ${snr}`).toBe(tone)
          expect(acceptTone(r.scores!, tone)).toBe(true)
          for (const other of TONES) if (other !== tone) expect(acceptTone(r.scores!, other), `Ton ${tone} als ${other}`).toBe(false)
        }
      }
    }
  })

  it('Stille: keine Silbe; sehr kurze Silbe: zu kurz', () => {
    expect(checkSyllable(trackPitch(new Float32Array(24000), 48000)).status).toBe('silent')
    expect(checkSyllable(trackPitch(syllable({ f0: () => 200, duration: 0.06 }), 48000)).status).toBe('short')
  })
})

describe('toneScores', () => {
  const contour = (f: (t: number) => number) => Array.from({ length: 20 }, (_, i) => f(i / 19))
  it('flach → 1., steigend → 2., fallend-steigend → 3., fallend → 4. Ton', () => {
    const best = (c: number[], creak = false) => {
      const s = toneScores(c, creak)
      return TONES.reduce((a, b) => (s[b] > s[a] ? b : a))
    }
    expect(best(contour(() => 0))).toBe(1)
    expect(best(contour((t) => -2 + 6 * t * t))).toBe(2)
    expect(best(contour((t) => 3 * (2 * t - 1) ** 2 - 1.5))).toBe(3)
    expect(best(contour((t) => 4 - 8 * t))).toBe(4)
  })

  it('im Wort (kleinere Schwellen): kleiner Anstieg zählt als 2. Ton, gerade Stimme bleibt 1. Ton', () => {
    const small = contour((t) => -1 + 2.2 * t)
    expect(acceptTone(toneScores(small), 2)).toBe(false)
    expect(acceptTone(toneScores(small, false, WORD_SCALE), 2)).toBe(true)
    expect(acceptTone(toneScores(contour(() => 0.2), false, WORD_SCALE), 2)).toBe(false)
    expect(acceptTone(toneScores(contour(() => 0.2), false, WORD_SCALE), 1)).toBe(true)
  })

  it('Knarren am Ende spricht gegen den 1. Ton', () => {
    const flatFall = Array.from({ length: 20 }, (_, i) => 1 - (i / 19) * 2)
    expect(toneScores(flatFall, true)[4]).toBeGreaterThan(toneScores(flatFall, false)[4])
    expect(toneScores(flatFall, true)[1]).toBeLessThan(toneScores(flatFall, false)[1])
  })
})

describe('cleanSyllable', () => {
  it('verwirft Abschnitte mit Oktavfehler und überbrückt Lücken', () => {
    const f0 = [0, 200, 198, 196, 194, 192, 190, 188, 0, 0, 95, 94, 93, 0, 186, 190, 195, 200, 0]
    const hz = cleanSyllable(f0, 0, f0.length)!
    expect(Math.min(...hz)).toBeGreaterThan(180)
    expect(hz[0]).toBe(200)
    expect(hz[hz.length - 1]).toBe(200)
  })

  it('zu wenig Stimme: null', () => {
    expect(cleanSyllable([0, 200, 200, 0], 0, 4)).toBeNull()
  })
})

describe('dropWeakTail', () => {
  it('schneidet einen kurzen, leisen Nachlauf nach einer Lücke ab', () => {
    const f0 = [...Array(20).fill(200), 0, 0, 0, 0, 0, 100, 100, 100]
    const rms = [...Array(20).fill(0.2), 0.05, 0.05, 0.05, 0.05, 0.05, 0.02, 0.02, 0.02]
    expect(dropWeakTail({ f0: Float32Array.from(f0), rms: Float32Array.from(rms) }, [0, f0.length])).toEqual([0, 20])
  })

  it('lässt einen lauten zweiten Teil stehen (3. Ton nach Knarren)', () => {
    const f0 = [...Array(20).fill(200), 0, 0, 0, 0, 0, ...Array(8).fill(190)]
    const rms = [...Array(20).fill(0.2), ...Array(5).fill(0.05), ...Array(8).fill(0.15)]
    expect(dropWeakTail({ f0: Float32Array.from(f0), rms: Float32Array.from(rms) }, [0, f0.length])).toEqual([0, 33])
  })
})

describe('checkTwoSyllables', () => {
  /** zwei Silben mit stimmloser Lücke (wie vor sh, x, t) */
  const word = (a: (t: number) => number, b: (t: number) => number) => {
    const sec = (s: number) => Math.round(s * 48000)
    const first = syllable({ f0: a, duration: 0.3, pad: 0.25 })
    const second = syllable({ f0: b, duration: 0.35, pad: 0.25 })
    return concat(first.subarray(0, sec(0.55)), new Float32Array(sec(0.06)), second.subarray(sec(0.25)))
  }

  it('3 + 1 (老师): tiefe erste, hohe zweite Silbe', () => {
    const half3 = (t: number) => 180 * 2 ** ((-3 - 2 * t) / 12)
    const high1 = () => 180 * 2 ** (3 / 12)
    const r = checkTwoSyllables(trackPitch(word(half3, high1), 48000))
    expect(r.status).toBe('ok')
    expect(r.syllables!.map((s) => s.best)).toEqual([3, 1])
  })

  it('4 + 4 (电视): zwei Fälle', () => {
    const fall = (t: number) => 220 * 2 ** ((4 - 9 * t) / 12)
    const fall2 = (t: number) => 200 * 2 ** ((3 - 9 * t) / 12)
    const r = checkTwoSyllables(trackPitch(word(fall, fall2), 48000))
    expect(r.syllables!.map((s) => s.best)).toEqual([4, 4])
  })
})

describe('spokenTones', () => {
  it('3. vor 3. Ton wird zum 2.; neutraler Ton bleibt 5', () => {
    expect(spokenTones('ni3 hao3')).toEqual([2, 3])
    expect(spokenTones('lao3 shi1')).toEqual([3, 1])
    expect(spokenTones('xie4 xie5')).toEqual([4, 5])
    expect(spokenTones('hao3')).toEqual([3])
  })
})

describe('targetCurve', () => {
  it('Formen der Soll-Kurven', () => {
    const t1 = targetCurve(1, 'alone')
    const t2 = targetCurve(2, 'alone')
    const t3 = targetCurve(3, 'alone')
    const t4 = targetCurve(4, 'alone')
    expect(Math.max(...t1) - Math.min(...t1)).toBe(0)
    expect(t2[19]).toBeGreaterThan(t2[0])
    expect(Math.min(...t3)).toBeLessThan(t3[0])
    expect(t3[19]).toBeGreaterThan(Math.min(...t3))
    expect(t4[19]).toBeLessThan(t4[0])
    // halber 3. Ton vor einer weiteren Silbe steigt nicht
    const half = targetCurve(3, 'first')
    expect(half[19]).toBeLessThanOrEqual(half[0])
  })
})

describe('toContour', () => {
  it('Halbtöne relativ zum Median, gleichmäßig auf n Punkte', () => {
    const c = toContour(Float64Array.from([100, 200, 400]), 200, 5)
    expect(c.map((v) => Math.round(v))).toEqual([-12, -6, 0, 6, 12])
  })
})

describe('movement', () => {
  const contour = (f: (t: number) => number) => Array.from({ length: 20 }, (_, i) => f(i / 19))
  it('beschreibt, was die Stimme gemacht hat', () => {
    expect(movement(contour(() => 0.5))).toBe('flat')
    expect(movement(contour((t) => -3 + 6 * t))).toBe('rise')
    expect(movement(contour((t) => 4 - 8 * t))).toBe('fall')
    expect(movement(contour((t) => 3 * (2 * t - 1) ** 2 - 1.5))).toBe('dip')
  })
})

describe('clearTone', () => {
  it('nennt einen Ton nur bei deutlichem Vorsprung', () => {
    expect(clearTone({ 1: 0.05, 2: 0.9, 3: 0.2, 4: 0.01 })).toBe(true)
    expect(clearTone({ 1: 0.05, 2: 0.7, 3: 0.55, 4: 0.01 })).toBe(false)
    expect(clearTone({ 1: 0.5, 2: 0.1, 3: 0.1, 4: 0.1 })).toBe(false)
  })
})

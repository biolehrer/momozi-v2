import { describe, expect, it } from 'vitest'
import { compareSentence, moveOf, sentenceFrames } from './shadow'
import { makeRng } from '../rng'

const RATE = 16000

interface SynthWord {
  /** Formanten des Vokals (Hz) */
  vowel: [number, number, number]
  /** Tonhöhe in Halbtönen über die Dauer (0–1) */
  st: (t: number) => number
  dur: number
}

/** künstlicher „Satz“: Wörter als Vokale mit Tonverlauf, dazwischen kurze Pausen; `mid` Stimmlage, `scale` Formanten */
function sentence(
  words: SynthWord[],
  { mid = 220, scale = 1, tempo = 1, gap = 0.07, seed = 3 } = {},
): { samples: Float32Array; times: [number, number][] } {
  const rng = makeRng(seed)
  const pad = 0.2
  const total = pad * 2 + words.reduce((s, w) => s + w.dur * tempo + gap, 0)
  const out = new Float32Array(Math.round(total * RATE))
  const times: [number, number][] = []
  let pos = pad
  for (const w of words) {
    const n = Math.round(w.dur * tempo * RATE)
    const start = Math.round(pos * RATE)
    times.push([pos, pos + w.dur * tempo])
    const y1 = [0, 0, 0]
    const y2 = [0, 0, 0]
    let phase = 0
    for (let i = 0; i < n; i++) {
      const t = i / n
      phase += (mid * 2 ** (w.st(t) / 12)) / RATE
      let x = 0
      if (phase >= 1) {
        phase -= 1
        x = 1
      }
      for (let k = 0; k < 3; k++) {
        const f = w.vowel[k] * scale
        const bw = 60 + 0.06 * f
        const r = Math.exp((-Math.PI * bw) / RATE)
        const y = x * (1 - r) + 2 * r * Math.cos((2 * Math.PI * f) / RATE) * y1[k] - r * r * y2[k]
        y2[k] = y1[k]
        y1[k] = y
        x = y
      }
      out[start + i] = x * Math.min(1, i / (0.015 * RATE), (n - i) / (0.02 * RATE))
    }
    pos += w.dur * tempo + gap
  }
  let peak = 0
  for (const v of out) peak = Math.max(peak, Math.abs(v))
  for (let i = 0; i < out.length; i++) out[i] = (out[i] / peak) * 0.5 + (rng() - 0.5) * 1e-4
  return { samples: out, times }
}

const A: [number, number, number] = [800, 1200, 2500]
const I: [number, number, number] = [300, 2300, 3000]
const U: [number, number, number] = [320, 800, 2300]
const E: [number, number, number] = [500, 1700, 2500]
const O: [number, number, number] = [500, 900, 2400]

const high = () => 4
const rise = (t: number) => -2 + 6 * t
const fall = (t: number) => 4 - 8 * t
const low = () => -4

const WORDS: SynthWord[] = [
  { vowel: A, st: high, dur: 0.22 },
  { vowel: I, st: rise, dur: 0.25 },
  { vowel: U, st: low, dur: 0.2 },
  { vowel: E, st: fall, dur: 0.26 },
  { vowel: O, st: high, dur: 0.22 },
]

describe('sentenceFrames', () => {
  it('behält Pausen im Satz (anders als der Sprechbereich eines Worts)', () => {
    const db = new Float32Array(100).fill(-80)
    for (let i = 10; i < 30; i++) db[i] = -20
    for (let i = 50; i < 70; i++) db[i] = -20
    expect(sentenceFrames(db)).toEqual([10, 70])
  })
  it('lässt kurze Knackser am Rand weg', () => {
    const db = new Float32Array(100).fill(-80)
    db[2] = -10
    for (let i = 20; i < 60; i++) db[i] = -20
    expect(sentenceFrames(db)).toEqual([20, 60])
  })
})

describe('moveOf', () => {
  it('erkennt die groben Bewegungen', () => {
    expect(moveOf([-2, -1, 0, 1, 2, 3])).toBe('rise')
    expect(moveOf([3, 2, 1, 0, -1, -3])).toBe('fall')
    expect(moveOf([3, 3, 3, 3, 3, 3])).toBe('high')
    expect(moveOf([-3, -3.2, -3, -3.1, -3, -3])).toBe('low')
    expect(moveOf([0, -3, -4, -4, -3, 0])).toBe('dip')
  })
})

describe('compareSentence', () => {
  const ref = sentence(WORDS)
  const refRec = { samples: ref.samples, sampleRate: RATE }

  it('anderer Sprecher, langsamer, tiefer: nichts fällt auf', () => {
    const own = sentence(WORDS, {
      mid: 110,
      scale: 0.88,
      tempo: 1.3,
      gap: 0.12,
      seed: 5,
    })
    const r = compareSentence(refRec, { samples: own.samples, sampleRate: RATE }, ref.times)
    expect(r.status).toBe('ok')
    expect(r.words.map((w) => w.verdict).filter((v) => v !== 'ok' && v !== 'unclear')).toEqual([])
    expect(r.tempo).toBeGreaterThan(1.15)
    // die Wortzeiten landen ungefähr an den richtigen Stellen der eigenen Aufnahme
    r.spans.forEach((s, i) => {
      expect(Math.abs(s.own[0] - own.times[i][0])).toBeLessThan(0.08)
      expect(Math.abs(s.own[1] - own.times[i][1])).toBeLessThan(0.08)
    })
  })

  it('ein Wort mit umgekehrter Bewegung fällt als Melodie auf', () => {
    const wrong = WORDS.map((w, i) => (i === 3 ? { ...w, st: rise } : w))
    const own = sentence(wrong, { mid: 120, scale: 0.9, tempo: 1.1, seed: 9 })
    const r = compareSentence(refRec, { samples: own.samples, sampleRate: RATE }, ref.times)
    expect(r.status).toBe('ok')
    expect(r.words[3].verdict).toBe('melody')
    expect(r.words[3].refMove).toBe('fall')
    expect(r.words[3].ownMove).toBe('rise')
    expect(r.words.filter((w) => w.verdict === 'melody')).toHaveLength(1)
  })

  it('ein ausgelassenes Wort fällt auf', () => {
    const own = sentence(
      WORDS.filter((_, i) => i !== 2),
      { mid: 120, scale: 0.9, seed: 11 },
    )
    const r = compareSentence(refRec, { samples: own.samples, sampleRate: RATE }, ref.times)
    expect(['missing', 'sound']).toContain(r.words[2].verdict)
  })

  it('Stille: keine Stimme', () => {
    const r = compareSentence(refRec, { samples: new Float32Array(RATE), sampleRate: RATE }, ref.times)
    expect(r.status).toBe('silent')
  })

  it('flache Stimme wird als Hinweis erkannt', () => {
    const flat = WORDS.map((w) => ({ ...w, st: (t: number) => w.st(t) * 0.3 }))
    const own = sentence(flat, { mid: 120, scale: 0.9, seed: 13 })
    const r = compareSentence(refRec, { samples: own.samples, sampleRate: RATE }, ref.times)
    expect(r.flat).toBe(true)
  })
})

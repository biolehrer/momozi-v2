import { describe, expect, it } from 'vitest'
import { normalizeNumeric } from '../pinyin/pinyin'
import { syllable, toneF0 } from './synth.test-helper'
import { analyseTake, clipAndGain, tonesOfKey, TRIAL_ITEMS, utteranceCurve } from './trial'
import { trackPitch } from './pitch'
import hsk1 from '../../../public/data/words/hsk1.json'
import sentences from '../../../content/hsk1/sentences.json'

describe('TRIAL_ITEMS', () => {
  const keys = new Set(hsk1.words.map((w) => `${w.s}|${normalizeNumeric(w.n)}`))
  const ids = new Set(sentences.sentences.map((s) => s.id))

  it('nur Wörter aus der geprüften HSK-1-Liste, mit der richtigen Silbenzahl', () => {
    expect(TRIAL_ITEMS.one.length).toBe(22)
    expect(TRIAL_ITEMS.two.length).toBe(14)
    for (const it of TRIAL_ITEMS.one) {
      expect(keys.has(it.id), it.id).toBe(true)
      expect(tonesOfKey(it.id)).toHaveLength(1)
    }
    for (const it of TRIAL_ITEMS.two) {
      expect(keys.has(it.id), it.id).toBe(true)
      expect(tonesOfKey(it.id)).toHaveLength(2)
    }
  })

  it('Einsilber decken alle vier Töne ab', () => {
    const count = [0, 0, 0, 0, 0, 0]
    for (const it of TRIAL_ITEMS.one) count[tonesOfKey(it.id)[0]]++
    expect(count.slice(1, 5).every((c) => c >= 5)).toBe(true)
  })

  it('nur vorhandene Lernsätze', () => {
    for (const it of TRIAL_ITEMS.sentence) expect(ids.has(it.id), it.id).toBe(true)
  })
})

describe('analyseTake', () => {
  it('Einsilber: richtiger Ton wird angenommen, falscher nicht', () => {
    const samples = syllable({ f0: toneF0(4, 200) })
    const right = analyseTake(samples, 48000, { kind: 'one', id: '是|shi4' })
    expect(right.status).toBe('ok')
    expect(right.syllables[0]).toMatchObject({ target: 4, heard: 4, ok: true })
    const wrong = analyseTake(samples, 48000, { kind: 'one', id: '十|shi2' })
    expect(wrong.syllables[0]).toMatchObject({ target: 2, heard: 4, ok: false })
  })

  it('Stille: kein Urteil', () => {
    expect(analyseTake(new Float32Array(48000), 48000, { kind: 'one', id: '是|shi4' }).status).toBe('silent')
  })
})

describe('clipAndGain', () => {
  it('Ausschnitt um den Sprechbereich, leise Aufnahmen werden lauter', () => {
    const samples = syllable({ f0: () => 200, amplitude: 0.02, pad: 0.5, duration: 0.4 })
    const { clip, gain } = clipAndGain(samples, 48000, trackPitch(samples, 48000))
    expect(clip[0]).toBeGreaterThan(0.2)
    expect(clip[0]).toBeLessThan(0.5)
    expect(clip[1]).toBeGreaterThan(0.85)
    expect(clip[1]).toBeLessThan(1.3)
    expect(gain).toBeGreaterThan(3)
  })
})

describe('utteranceCurve', () => {
  it('Verlauf über den Sprechbereich, Mitte bei 0', () => {
    const samples = syllable({ f0: (t) => 150 + 100 * t })
    const curve = utteranceCurve(trackPitch(samples, 48000), 50)
    expect(curve).toHaveLength(50)
    const v = curve.filter((x): x is number => x !== null)
    expect(v[0]).toBeLessThan(-2)
    expect(v[v.length - 1]).toBeGreaterThan(2)
  })
})

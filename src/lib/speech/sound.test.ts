import { describe, expect, it } from 'vitest'
import { checkSound, decodeTemplates, dtw, encodeTemplates, soundFeatures, spectra, speechFrames, type Template } from './sound'
import { formantSyllable } from './synth.test-helper'

const A: [number, number, number] = [750, 1250, 2700]
const I: [number, number, number] = [300, 2300, 3000]
const U: [number, number, number] = [320, 800, 2400]
const R = 22050

describe('speechFrames', () => {
  it('nimmt den lauten Abschnitt und lässt einen Klick weit davor weg', () => {
    const x = formantSyllable({ from: A })
    const withClick = new Float32Array(Math.round(0.5 * R) + x.length)
    withClick[200] = 0.9
    withClick.set(x, Math.round(0.5 * R))
    const { db } = spectra(withClick, R)
    const [a] = speechFrames(db)!
    expect(a).toBeGreaterThan(50)
  })

  it('Stille: nichts', () => {
    expect(soundFeatures(new Float32Array(R), R)).toBeNull()
  })
})

describe('dtw', () => {
  it('gleiche Silbe nah (auch langsamer gesprochen), anderer Vokal fern, Abbruch über der Grenze', () => {
    const a = soundFeatures(formantSyllable({ from: A }), R)!
    const aSlow = soundFeatures(formantSyllable({ from: A, duration: 0.55, f0: 180 }), R)!
    const i = soundFeatures(formantSyllable({ from: I }), R)!
    expect(dtw(a, a)).toBe(0)
    expect(dtw(a, aSlow)).toBeLessThan(dtw(a, i) / 2)
    expect(dtw(a, i, dtw(a, aSlow))).toBe(Infinity)
  })
})

describe('Vorlagen', () => {
  it('überstehen Speichern und Laden fast unverändert', () => {
    const f = soundFeatures(formantSyllable({ from: A }), R)!
    const [t] = decodeTemplates(JSON.parse(JSON.stringify(encodeTemplates([{ key: '啊|a1', features: f }], 'test'))))
    expect(t.syllable).toBe('a')
    expect(t.features.n).toBe(f.n)
    expect(dtw(t.features, f)).toBeLessThan(0.5)
  })
})

describe('checkSound', () => {
  const tpl = (key: string, from: [number, number, number], to?: [number, number, number], fricative = 0): Template => ({
    key,
    syllable: key.split('|')[1].replace(/\d$/, ''),
    features: soundFeatures(formantSyllable({ from, to, fricative, f0: 230 }), R)!,
  })
  const templates = [tpl('啊|a1', A), tpl('衣|yi1', I), tpl('乌|wu1', U), tpl('爱|ai4', A, I), tpl('西|xi1', I, I, 0.12)]

  it('richtige Silbe passt, auch mit tieferer Stimme (Formanten −15 %, F0 120 Hz)', () => {
    expect(checkSound(formantSyllable({ from: A, f0: 210, seed: 9 }), R, 'a', templates).verdict).toBe('ok')
    expect(checkSound(formantSyllable({ from: A, f0: 120, scale: 0.85, seed: 9 }), R, 'a', templates).verdict).toBe('ok')
    expect(checkSound(formantSyllable({ from: I, to: I, fricative: 0.12, seed: 9 }), R, 'xi', templates).verdict).toBe('ok')
  })

  it('grob andere Silbe wird erkannt, Stille ergibt kein Urteil', () => {
    const r = checkSound(formantSyllable({ from: I, f0: 210, seed: 9 }), R, 'a', templates)
    expect(r.verdict).toBe('wrong')
    expect(r.closest).toBe('yi')
    expect(checkSound(new Float32Array(R), R, 'a', templates).verdict).toBe('silent')
  })
})

describe('checkSound bei Lärm', () => {
  it('urteilt nicht, wenn die Umgebung zu laut ist', async () => {
    const { addNoise } = await import('./synth.test-helper')
    const x = formantSyllable({ from: A, f0: 210, seed: 9 })
    addNoise(x, 5)
    const t: Template = { key: '啊|a1', syllable: 'a', features: soundFeatures(formantSyllable({ from: A }), R)! }
    expect(checkSound(x, R, 'a', [t]).verdict).toBe('noisy')
  })
})

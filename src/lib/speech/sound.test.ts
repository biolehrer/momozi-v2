import { describe, expect, it } from 'vitest'
import { checkSound, decodeTemplates, DIM, dtw, encodeTemplates, isOnsetRival, marginsFor, soundFeatures, soundVerdict, spectra, speechFrames, type Features, type Template } from './sound'
import { addNoise, concat, formantSyllable } from './synth.test-helper'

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

  it('digitale Stille am Anfang zählt nicht zum Grundrauschen', () => {
    // Mikrofon-Anlauf: 0,25 s reine Nullen, danach Raumgeräusch 25 dB unter der Silbe und eine lange Pause
    const voiced = concat(formantSyllable({ from: A }), new Float32Array(Math.round(1.2 * R)))
    addNoise(voiced, 25)
    const take = concat(new Float32Array(Math.round(0.25 * R)), voiced)
    const [a, b] = speechFrames(spectra(take, R).db)!
    expect(a).toBeGreaterThan(25)
    expect(b - a).toBeLessThan(60)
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

describe('Anlaut-Stufe', () => {
  it('gewichtet den Anfang stärker', () => {
    const seq = (first: number): Features => {
      const data = new Float32Array(20 * DIM)
      for (let i = 0; i < 20; i++) data[i * DIM] = i < 3 ? first : 1
      return { data, n: 20 }
    }
    const plain = dtw(seq(1), seq(6))
    expect(plain).toBeGreaterThan(0)
    expect(dtw(seq(1), seq(6), Infinity, 0.35, 4, 3)).toBeGreaterThan(2 * plain)
  })

  it('prüft Vokal, m, n, l, r am Anfang nur gegen Verschlusslaute mit gleichem Auslaut', () => {
    expect(isOnsetRival('ai', 'bai')).toBe(true)
    expect(isOnsetRival('mai', 'bai')).toBe(true)
    expect(isOnsetRival('nian', 'dian')).toBe(true)
    expect(isOnsetRival('ai', 'ba')).toBe(false)
    expect(isOnsetRival('mei', 'fei')).toBe(false)
    expect(isOnsetRival('mai', 'nai')).toBe(false)
    expect(isOnsetRival('shu', 'bu')).toBe(false)
  })

  it('lehnt ab, wenn eine der beiden Stufen deutlich gegen die verlangte Silbe spricht', () => {
    expect(soundVerdict(-2, undefined)).toBe('ok')
    expect(soundVerdict(9, undefined)).toBe('wrong')
    expect(soundVerdict(-2, 4)).toBe('ok')
    expect(soundVerdict(-2, 12)).toBe('wrong')
  })

  it('rechnet die Vorsprünge aus vorberechneten Abständen', () => {
    const t = (key: string): Template => ({ key, syllable: key.split('|')[1].replace(/\d$/, ''), features: { data: new Float32Array(DIM), n: 1 } })
    const templates = [t('爱|ai4'), t('白|bai2'), t('书|shu1')]
    const m = marginsFor('ai', { plain: Float64Array.from([10, 9, 30]), onset: Float64Array.from([20, 8, 40]) }, templates)
    expect(m.margin).toBe(1)
    expect(m.onsetMargin).toBe(12)
    expect(marginsFor('shu', { plain: Float64Array.from([10, 9, 30]), onset: Float64Array.from([20, 8, 40]) }, templates).onsetMargin).toBeUndefined()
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

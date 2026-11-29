import { describe, expect, it } from 'vitest'
import { makeRng } from '../rng'
import { decimate, medianF0, speechRange, trackPitch, voicedRuns } from './pitch'
import { syllable } from './synth.test-helper'

const voiced = (f0: Float32Array) => Array.from(f0).filter((v) => v > 0)

describe('decimate', () => {
  it('48 kHz → 12 kHz: tiefer Ton bleibt, hoher (über der neuen Nyquist-Frequenz) wird gedämpft', () => {
    const rate = 48000
    const tone = (f: number) => Float32Array.from({ length: rate }, (_, i) => Math.sin((2 * Math.PI * f * i) / rate))
    const rms = (x: Float32Array) => Math.sqrt(x.reduce((s, v) => s + v * v, 0) / x.length)
    const low = decimate(tone(300), rate)
    const high = decimate(tone(7000), rate)
    expect(low.rate).toBe(12000)
    expect(rms(low.data)).toBeGreaterThan(0.65)
    expect(rms(high.data)).toBeLessThan(0.05)
  })

  it('44,1 kHz → 11,025 kHz, 24 kHz → 12 kHz, 16 kHz bleibt', () => {
    const x = new Float32Array(1000)
    expect(decimate(x, 44100).rate).toBe(11025)
    expect(decimate(x, 24000).rate).toBe(12000)
    expect(decimate(x, 16000).rate).toBe(16000)
  })
})

describe('trackPitch', () => {
  it('misst eine gleichbleibende Stimme genau (Frauen- und Männerstimme)', () => {
    for (const f of [110, 220, 330]) {
      const track = trackPitch(syllable({ f0: () => f }), 48000)
      const v = voiced(track.f0)
      expect(v.length).toBeGreaterThan(30)
      expect(Math.abs(medianF0(track) - f) / f).toBeLessThan(0.01)
    }
  })

  it('folgt einem Anstieg ohne Oktavsprung', () => {
    const track = trackPitch(syllable({ f0: (t) => 160 + 160 * t, duration: 0.5 }), 44100)
    const v = voiced(track.f0)
    expect(v[0]).toBeLessThan(185)
    expect(v[v.length - 1]).toBeGreaterThan(290)
    for (let i = 1; i < v.length; i++) expect(Math.abs(Math.log2(v[i] / v[i - 1]))).toBeLessThan(0.1)
  })

  it('Stille und Rauschen ohne Stimme: keine Tonhöhe', () => {
    const silence = new Float32Array(48000)
    expect(voiced(trackPitch(silence, 48000).f0)).toHaveLength(0)
    const rng = makeRng(3)
    const noise = Float32Array.from({ length: 48000 }, () => (rng() * 2 - 1) * 0.1)
    expect(voiced(trackPitch(noise, 48000).f0).length).toBeLessThan(5)
  })

  it('bleibt bei Rauschen (15 dB Abstand) auf der richtigen Tonhöhe', () => {
    const track = trackPitch(syllable({ f0: () => 240, snr: 15 }), 48000)
    expect(voiced(track.f0).length).toBeGreaterThan(30)
    expect(Math.abs(medianF0(track) - 240)).toBeLessThan(5)
  })

  it('Sprechbereich und stimmhafte Abschnitte', () => {
    const track = trackPitch(syllable({ f0: () => 200, duration: 0.4, pad: 0.3 }), 48000)
    const range = speechRange(track)!
    expect(track.times[range[0]]).toBeGreaterThan(0.2)
    expect(track.times[range[0]]).toBeLessThan(0.35)
    expect(track.times[range[1]]).toBeGreaterThan(0.6)
    expect(track.times[range[1]]).toBeLessThan(0.8)
    expect(voicedRuns(track.f0)).toHaveLength(1)
  })
})

describe('voicedRuns', () => {
  it('überbrückt kurze Lücken', () => {
    const f0 = Float32Array.from([0, 200, 200, 0, 0, 210, 210, 0, 0, 0, 0, 220])
    expect(voicedRuns(f0)).toEqual([
      [1, 3],
      [5, 7],
      [11, 12],
    ])
    expect(voicedRuns(f0, 2)).toEqual([
      [1, 7],
      [11, 12],
    ])
  })
})

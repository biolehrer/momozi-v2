import { describe, expect, it } from 'vitest'
import { nextPodcastRate, podcastRateOf, rateLabel, stretch } from './time-stretch'

const SR = 48000

/** Ton, der in `secs` Sekunden von `f0` auf `f1` Hz gleitet (wie ein steigender Ton), mit Oberton */
function glide(f0: number, f1: number, secs: number, sr = SR): Float32Array {
  const data = new Float32Array(Math.round(secs * sr))
  let phase = 0
  for (let i = 0; i < data.length; i++) {
    const f = f0 + ((f1 - f0) * i) / data.length
    phase += (2 * Math.PI * f) / sr
    data[i] = 0.5 * Math.sin(phase) + 0.2 * Math.sin(2 * phase)
  }
  return data
}

/** Grundfrequenz um die Stelle `at` (Anteil 0–1) aus den Nulldurchgängen nach oben in 60 ms */
function pitchAt(data: Float32Array, at: number, sr = SR): number {
  const len = Math.round(0.06 * sr)
  const from = Math.round(at * data.length - len / 2)
  const ups: number[] = []
  for (let i = from + 1; i < from + len; i++) if (data[i - 1] < 0 && data[i] >= 0) ups.push(i)
  return ((ups.length - 1) * sr) / (ups[ups.length - 1] - ups[0])
}

const rms = (d: Float32Array, from: number, to: number) => {
  let s = 0
  for (let i = from; i < to; i++) s += d[i] * d[i]
  return Math.sqrt(s / (to - from))
}

describe('stretch', () => {
  it('lässt bei Tempo 1 alles, wie es ist', () => {
    const d = glide(200, 200, 0.2)
    expect(stretch(d, SR, 1)).toEqual(d)
  })

  it('dehnt die Dauer um den Kehrwert des Tempos', () => {
    const d = glide(200, 200, 1)
    expect(stretch(d, SR, 0.75).length).toBe(Math.ceil(d.length / 0.75))
    expect(stretch(d, SR, 0.9).length).toBe(Math.ceil(d.length / 0.9))
  })

  it('behält die Tonhöhe und den Tonverlauf', () => {
    const d = glide(150, 250, 1)
    for (const rate of [0.9, 0.75]) {
      const out = stretch(d, SR, rate)
      for (const at of [0.2, 0.5, 0.8]) {
        const want = pitchAt(d, at)
        expect(Math.abs(pitchAt(out, at) - want) / want).toBeLessThan(0.03)
      }
    }
  })

  it('behält die Lautstärke ohne Einbrüche', () => {
    // 200 Hz: Abschnitte von 10 ms umfassen genau zwei Schwingungen, ihre Lautstärke hängt dann nicht von der Phase ab
    const d = glide(200, 200, 1)
    const out = stretch(d, SR, 0.75)
    const ref = rms(d, 0, d.length)
    // keine Löcher und keine Spitzen an den Nahtstellen
    for (let i = 0; i + 480 <= out.length; i += 480) {
      expect(rms(out, i, i + 480) / ref).toBeGreaterThan(0.85)
      expect(rms(out, i, i + 480) / ref).toBeLessThan(1.15)
    }
  })

  it('ist schnell genug für einen ganzen Podcast', () => {
    const d = glide(150, 250, 20)
    const t = performance.now()
    stretch(d, SR, 0.75)
    // 20 s Aufnahme; großzügig, damit langsame Prüfrechner nicht scheitern
    expect(performance.now() - t).toBeLessThan(4000)
  })
})

describe('Podcast-Tempo', () => {
  it('liest nur bekannte Werte', () => {
    expect(podcastRateOf(0.75)).toBe(0.75)
    expect(podcastRateOf(0.5)).toBe(1)
    expect(podcastRateOf(undefined)).toBe(1)
  })

  it('wechselt reihum', () => {
    expect(nextPodcastRate(1)).toBe(0.9)
    expect(nextPodcastRate(0.9)).toBe(0.75)
    expect(nextPodcastRate(0.75)).toBe(1)
  })

  it('zeigt das Tempo mit Komma', () => {
    expect(rateLabel(0.75)).toBe('0,75×')
    expect(rateLabel(1)).toBe('1×')
  })
})

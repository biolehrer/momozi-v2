import { describe, expect, it } from 'vitest'
import { envelope, follow, levelAt, LEVEL_RATE } from './voice-level'

/** Sinuston: `parts` sind Abschnitte von [Sekunden, Amplitude] */
function tone(rate: number, parts: [number, number][]): Float32Array {
  const total = parts.reduce((s, [d]) => s + d, 0)
  const data = new Float32Array(Math.round(total * rate))
  let i = 0
  for (const [d, amp] of parts) {
    const end = i + Math.round(d * rate)
    for (; i < end; i++) data[i] = amp * Math.sin((2 * Math.PI * 220 * i) / rate)
  }
  return data
}

describe('envelope', () => {
  it('zerlegt in Fenster von 1/50 s', () => {
    const env = envelope(tone(8000, [[1, 0.5]]), 8000)
    expect(env.length).toBe(LEVEL_RATE)
  })

  it('laute Stellen erreichen 1, Stille bleibt 0', () => {
    const env = envelope(
      tone(8000, [
        [0.4, 0],
        [0.6, 0.5],
      ]),
      8000,
    )
    expect(env[5]).toBe(0)
    expect(env[40]).toBeCloseTo(1, 1)
  })

  it('hängt nicht von der Lautstärke der Aufnahme ab', () => {
    const parts = (a: number): [number, number][] => [
      [0.5, a / 4],
      [0.5, a],
    ]
    const quiet = envelope(tone(8000, parts(0.05)), 8000)
    const loud = envelope(tone(8000, parts(0.8)), 8000)
    expect(quiet[10]).toBeCloseTo(loud[10], 2)
    expect(quiet[40]).toBeCloseTo(loud[40], 2)
  })

  it('leise Silben bleiben sichtbar, aber unter den lauten', () => {
    const env = envelope(
      tone(8000, [
        [0.5, 0.15],
        [0.5, 0.5],
      ]),
      8000,
    )
    expect(env[10]).toBeGreaterThan(0.2)
    expect(env[10]).toBeLessThan(env[40])
  })

  it('eine stille Aufnahme ergibt nur Nullen', () => {
    const env = envelope(new Float32Array(4000), 8000)
    expect(env.every((v) => v === 0)).toBe(true)
  })
})

describe('levelAt', () => {
  const a = new Float32Array([0.2, 0.4, 0.6])
  const b = new Float32Array([0.9, 0.8])
  const tracks = [
    { start: 1, env: a },
    { start: 2, env: b },
  ]

  it('liest den Wert der laufenden Zeile ab', () => {
    expect(levelAt(tracks, 1)).toBeCloseTo(0.2, 6)
    expect(levelAt(tracks, 1 + 2.5 / LEVEL_RATE)).toBeCloseTo(0.6, 6)
    expect(levelAt(tracks, 2 + 1.5 / LEVEL_RATE)).toBeCloseTo(0.8, 6)
  })

  it('ist vor, zwischen und nach den Zeilen still', () => {
    expect(levelAt(tracks, 0.5)).toBe(0)
    expect(levelAt(tracks, 1.5)).toBe(0)
    expect(levelAt(tracks, 3)).toBe(0)
    expect(levelAt([], 1)).toBe(0)
  })
})

describe('follow', () => {
  it('steigt schneller, als es fällt', () => {
    const up = follow(0, 1, 1 / 60)
    const down = 1 - follow(1, 0, 1 / 60)
    expect(up).toBeGreaterThan(down)
  })

  it('kommt nach einer Weile beim Ziel an, bei jeder Bildrate', () => {
    for (const fps of [60, 120]) {
      let v = 0
      for (let f = 0; f < fps; f++) v = follow(v, 0.7, 1 / fps)
      expect(v).toBeCloseTo(0.7, 3)
    }
  })

  it('springt bei dt = 0 nicht', () => {
    expect(follow(0.3, 1, 0)).toBe(0.3)
  })
})

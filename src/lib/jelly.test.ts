import { describe, expect, it } from 'vitest'
import { edgesOf, heightFor, rowWave, simulate } from './jelly'

// rechtsbündige Reihe wie in der Kopfzeile: HSK, Serie, XP
const lay = (widths: number[], right = 380, gap = 8) => {
  let x = right
  return widths
    .slice()
    .reverse()
    .map((w) => {
      x -= w
      const s = { left: x, width: w }
      x -= gap
      return s
    })
    .reverse()
}

describe('rowWave', () => {
  it('endet genau in der Ruhelage', () => {
    const rest = lay([76, 52])
    const start = lay([76, 52, 58]).slice(0, 2)
    const { frames } = rowWave(rest, start, { wallRight: true })
    const last = frames.at(-1)!
    expect(last.x).toEqual([0, 0])
    expect(last.sx).toEqual([1, 1])
    expect(frames[0].x[0]).toBeCloseTo(-66)
  })

  it('läuft als Welle: der Nachbar an der Lücke bewegt sich zuerst und verformt sich stärker', () => {
    const rest = lay([76, 52])
    const start = lay([76, 52, 58]).slice(0, 2)
    const { frames } = rowWave(rest, start, { wallRight: true })
    // nach drei Bildern ist der nahe Knopf (Serie) schon weiter als der ferne (HSK)
    expect(frames[3].x[1]).toBeGreaterThan(frames[3].x[0])
    const most = (i: number) => Math.max(...frames.map((f) => Math.abs(f.sx[i] - 1)))
    expect(most(1)).toBeGreaterThan(most(0))
  })

  it('kommt zur Ruhe, ohne ewig nachzuschwingen', () => {
    const rest = lay([76, 52, 58])
    const start = rest.map((r, i) => (i === 2 ? { left: r.left + 9, width: r.width * 0.7 } : { ...r, left: r.left + 66 }))
    const { ms } = rowWave(rest, start, { wallRight: true })
    expect(ms).toBeLessThan(1400)
  })
})

describe('simulate', () => {
  it('nimmt Lage und Tempo auf und gibt sie am Ende weiter', () => {
    const rest = lay([52, 58])
    const pos = edgesOf(rest)
    const out = simulate(rest, rest, { pos, vel: pos.map(() => 0) }, { ms: 100 })
    expect(out.frames.length).toBe(7)
    expect(out.end.pos).toEqual(pos)
  })

  it('hält einen festen Knopf still, während der Stoß zu den Nachbarn läuft', () => {
    const rest = lay([82, 57, 59])
    const pos = edgesOf(rest)
    const vel = pos.map(() => 0)
    vel[1] = -150
    vel[4] = 150
    const out = simulate(rest, rest, { pos, vel }, { wallRight: true, pinned: 1 })
    expect(out.frames.every((f) => f.x[1] === 0 && f.sx[1] === 1)).toBe(true)
    expect(Math.max(...out.frames.map((f) => Math.abs(f.x[0])))).toBeGreaterThan(1)
  })
})

describe('heightFor', () => {
  it('macht einen gestauchten Knopf höher und einen gedehnten flacher', () => {
    expect(heightFor(0.7)).toBeGreaterThan(1)
    expect(heightFor(1.2)).toBeLessThan(1)
    expect(heightFor(1)).toBe(1)
  })
})

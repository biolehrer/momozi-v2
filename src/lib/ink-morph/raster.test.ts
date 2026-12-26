import { describe, expect, it } from 'vitest'
import { Coverage, fillPath, pathPolygons, strokeLine } from './raster'

const sum = (a: Float32Array) => a.reduce((s, v) => s + v, 0)

describe('Raster ohne Canvas', () => {
  it('füllt ein Rechteck mit genauer Fläche, auch an halben Pixeln', () => {
    const c = new Coverage(16)
    c.polygon([
      [2.5, 3],
      [10.5, 3],
      [10.5, 7.25],
      [2.5, 7.25],
    ])
    const a = c.take()
    expect(sum(a)).toBeCloseTo(8 * 4.25, 3)
    expect(a[4 * 16 + 5]).toBeCloseTo(1)
    expect(a[4 * 16 + 2]).toBeCloseTo(0.5)
  })

  it('füllt nach „nonzero“: zwei übereinanderliegende Flächen bleiben deckend 1', () => {
    const c = new Coverage(16)
    const sq: [number, number][] = [
      [2, 2],
      [8, 2],
      [8, 8],
      [2, 8],
    ]
    c.polygon(sq)
    c.polygon(sq.map(([x, y]) => [x + 2, y + 2] as [number, number]))
    const a = c.take()
    expect(Math.max(...a)).toBeCloseTo(1)
    expect(sum(a)).toBeCloseTo(36 + 36 - 16, 3)
  })

  it('liest SVG-Pfade mit Kurven und Abbildung', () => {
    const q = pathPolygons('M 0 0 L 100 0 Q 100 100 0 100 Z', [0.1, 0, 0, 0.1, 1, 1])
    expect(q).toHaveLength(1)
    expect(q[0][0]).toEqual([1, 1])
    expect(q[0][1]).toEqual([11, 1])
    const a = fillPath('M 0 0 L 100 0 L 100 100 L 0 100 Z', [0.1, 0, 0, 0.1, 2, 2], 16)
    expect(sum(a)).toBeCloseTo(100, 3)
  })

  it('zieht Linien mit runden Enden in der gewünschten Breite', () => {
    const a = strokeLine(
      [
        [4, 8],
        [28, 8],
      ],
      2,
      32,
    )
    expect(a[8 * 32 + 16]).toBeCloseTo(1)
    expect(a[2 * 32 + 16]).toBe(0)
    // Fläche ungefähr Länge × Breite plus Kreis an den Enden
    expect(sum(a)).toBeGreaterThan(24 * 2)
    expect(sum(a)).toBeLessThan(24 * 2 + Math.PI * 1.5 ** 2 + 8)
  })
})

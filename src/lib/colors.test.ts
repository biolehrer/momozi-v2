import { describe, expect, it } from 'vitest'
import { LEVEL_HUES, UNIT_HUES, unitHue, unitHueIndex } from './colors'

/** Farben, die sich ähneln: die beiden Grün, die beiden Blau, Rot und Rosa */
const ALIKE = [
  [3, 7],
  [5, 8],
  [4, 6],
]
const alike = (a: number, b: number) => a === b || ALIKE.some(([x, y]) => (a === x && b === y) || (a === y && b === x))

describe('unitHue', () => {
  it('HSK 1 wie bisher: eine Farbe je Einheit, ab Einheit 9 wieder von vorn', () => {
    expect([1, 2, 8, 9, 16, 17].map((n) => unitHue(n, 1))).toEqual([
      'hue-1',
      'hue-2',
      'hue-8',
      'hue-1',
      'hue-8',
      'hue-1',
    ])
  })
  it('jede Stufe beginnt mit einer anderen Farbe', () => {
    const starts = LEVEL_HUES.map((_, i) => unitHueIndex(1, i + 1))
    expect(new Set(starts).size).toBe(LEVEL_HUES.length)
  })
  it('jede Folge enthält alle Farben genau einmal', () => {
    for (const order of LEVEL_HUES) expect([...order].sort()).toEqual([1, 2, 3, 4, 5, 6, 7, 8])
  })
  it('nie gleiche oder ähnliche Farben nebeneinander, auch beim Wiederbeginn und über die Stufengrenze', () => {
    for (const [i, order] of LEVEL_HUES.entries()) {
      for (let k = 0; k < UNIT_HUES; k++)
        expect(alike(order[k], order[(k + 1) % UNIT_HUES]), `HSK ${i + 1}, Einheit ${k + 1}`).toBe(false)
    }
    // Stufengrenze mit der tatsächlichen Zahl der Einheiten (HSK 1 und 2: 8, HSK 3: 12); spätere Stufen mit 8 bis 16
    const units = [8, 8, 12, 8, 8, 8]
    for (let l = 1; l < LEVEL_HUES.length; l++) {
      const last = unitHueIndex(units[l - 1], l)
      expect(alike(last, unitHueIndex(1, l + 1)), `HSK ${l} → ${l + 1}`).toBe(false)
    }
  })
})

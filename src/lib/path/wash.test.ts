import { describe, expect, it } from 'vitest'
import { rollLayout } from './roll'
import { rollLandscape } from './scenery'
import { distantRidge, pathYRange, washLayers } from './wash'

describe('pathYRange', () => {
  it('liest absolute und relative Befehle', () => {
    expect(pathYRange('M0 50 L10 20 H30 V80 Z')).toEqual([20, 80])
    expect(pathYRange('M10 10 l5 5 v-20 h3 q1 -4 2 0')).toEqual([-9, 15])
    expect(pathYRange('M0 0 a2 2 0 1 0 4 0 a2 2 0 1 0 -4 0')).toEqual([0, 0])
    expect(pathYRange('M0 100 C10 0 20 0 30 100')).toEqual([0, 100])
    expect(pathYRange('')).toBeNull()
  })
})

describe('washLayers', () => {
  const H = 200
  const W = 1000
  it('streckt ferne Berge nach oben, höchstens bis 5 % der Höhe', () => {
    const L = washLayers([{ c: 'far', d: 'M0 200 L100 100 L200 200 Z' }], W, H)
    const berg = L.flatMap((l) => l.shapes).find((s) => s.d.startsWith('M0 200'))
    expect(berg?.t).toContain('scale(1 1.5)')
    const hoch = washLayers([{ c: 'far', d: 'M0 200 L100 8 L200 200 Z' }], W, H).flatMap((l) => l.shapes)
    expect(hoch.find((s) => s.d.startsWith('M0 200'))?.t).toBeUndefined()
  })
  it('behält die Reihenfolge, legt die Bergkette nach hinten und die Sonne vor die Ferne', () => {
    const L = washLayers(
      [
        { c: 'sun', d: 'M0 0 Z' },
        { c: 'far', d: 'M0 9 Z' },
        { c: 'far2', d: 'M1 9 Z' },
        { c: 'mist', d: 'M2 9 Z' },
        { c: 'roof', d: 'M3 9 Z' },
        { c: 'ink', d: 'M4 9 Z' },
      ],
      W,
      H,
    )
    expect(L.map((l) => l.kind)).toEqual(['far', 'plain', 'near'])
    const flat = L.flatMap((l) => l.shapes.map((s) => s.c))
    expect(flat).toEqual(['far2', 'far', 'far2', 'sun', 'mist', 'roof', 'ink'])
  })
  it('verliert in keiner Rolle eine Form', () => {
    for (const level of [1, 2, 3, 4, 5, 6])
      for (let u = 1; u <= 8; u++) {
        const l = rollLayout(16, H, u)
        const S = rollLandscape(u, l, level)
        expect(washLayers(S, l.width, H).reduce((n, g) => n + g.shapes.length, 0)).toBe(S.length + 1)
      }
  })
  it('zeichnet die Bergkette über die ganze Breite', () => {
    const d = distantRidge(W, H, 3)
    expect(d).toMatch(/^M-4 /)
    expect(d.endsWith('Z')).toBe(true)
  })
})

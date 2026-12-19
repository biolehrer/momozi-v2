import { describe, expect, it } from 'vitest'
import { PAGER_OVER, SHEET, pagesAt, sheetAt, tabFraction } from './tab-pager'

describe('tabFraction', () => {
  const x = [50, 180, 310]
  it('liegt auf den Plätzen bei ganzen Zahlen', () => {
    expect(tabFraction(x, 50)).toBe(0)
    expect(tabFraction(x, 180)).toBe(1)
    expect(tabFraction(x, 310)).toBe(2)
  })
  it('teilt den Weg zwischen zwei Plätzen gleichmäßig', () => {
    expect(tabFraction(x, 115)).toBeCloseTo(0.5)
    expect(tabFraction(x, 277.5)).toBeCloseTo(1.75)
  })
  it('geht über die Enden hinaus mit dem letzten Abstand weiter', () => {
    expect(tabFraction(x, 37)).toBeCloseTo(-0.1)
    expect(tabFraction(x, 323)).toBeCloseTo(2.1)
  })
  it('ist bei einem Platz immer 0', () => {
    expect(tabFraction([40], 90)).toBe(0)
  })
})

describe('pagesAt', () => {
  it('zeigt auf einem Reiter nur dessen Seite, unverschoben', () => {
    expect(pagesAt(1, 3)).toEqual([{ index: 1, shift: 0 }])
  })
  it('zeigt zwischen zwei Reitern beide, die nächste rechts daneben', () => {
    const p = pagesAt(0.25, 3)
    expect(p.map((q) => q.index)).toEqual([0, 1])
    expect(p[0].shift).toBeCloseTo(-0.25)
    expect(p[1].shift).toBeCloseTo(0.75)
  })
  it('lässt über das Ende hinaus nur die letzte Seite ein Stück mitgehen', () => {
    const p = pagesAt(2 + PAGER_OVER, 3)
    expect(p).toHaveLength(1)
    expect(p[0].index).toBe(2)
    expect(p[0].shift).toBeCloseTo(-PAGER_OVER)
    expect(pagesAt(-PAGER_OVER, 3)[0]).toMatchObject({ index: 0 })
  })
})

describe('sheetAt', () => {
  it('liegt in Ruhe bildschirmfüllend, ohne Spalt und Ecken', () => {
    expect(sheetAt(390, 1, 1, 0)).toEqual({ scale: 1, pitch: 390, radius: 0, lag: 0 })
  })
  it('wird angehoben kleiner, mit Spalt zwischen den Seiten', () => {
    const k = sheetAt(390, 1, 1, 1)
    expect(k.scale).toBeCloseTo(1 - SHEET.shrink)
    expect(k.pitch - 390 * k.scale).toBeCloseTo(SHEET.gap)
    expect(k.radius).toBe(SHEET.radius)
  })
  it('lässt den Inhalt hinter der Kopfzeile zurück, aber höchstens lagMax', () => {
    expect(sheetAt(390, 1.1, 1, 1).lag).toBeGreaterThan(0)
    expect(sheetAt(390, 0.9, 1, 1).lag).toBeLessThan(0)
    expect(sheetAt(390, 3, 0, 1).lag).toBe(SHEET.lagMax)
  })
})

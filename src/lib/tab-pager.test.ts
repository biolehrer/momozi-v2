import { describe, expect, it } from 'vitest'
import { CORNER, COVER, SHEET, coverDone, inFront, sheetAt, shotFit, tabFraction } from './tab-pager'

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

describe('CORNER', () => {
  it('rundet das voll angehobene, verkleinerte Blatt genau mit SHEET.radius', () => {
    expect(CORNER * sheetAt(390, 1, 1, 1).scale).toBeCloseTo(SHEET.radius)
  })
})

describe('inFront', () => {
  it('legt die Kopfzeile nach vorn, auch ohne eigenen z-index', () => {
    expect(inFront(true, null, 6)).toBe(true)
  })
  it('lässt den Inhalt unter der Kopfzeile hinten (er zieht nach)', () => {
    expect(inFront(false, null, 6)).toBe(false)
    expect(inFront(false, 6, 6)).toBe(false)
  })
  it('legt, was über der Kopfzeile liegt (Fenster), mit nach vorn', () => {
    expect(inFront(false, 40, 6)).toBe(true)
  })
  it('lässt ohne Kopfzeile alles hinten', () => {
    expect(inFront(false, 40, Infinity)).toBe(false)
  })
})

describe('shotFit', () => {
  const key = { w: 390, h: 844, font: '16px' }
  it('ist frisch auf demselben Bildschirm', () => {
    expect(shotFit(key, { ...key })).toBe('fresh')
  })
  it('bleibt brauchbar, wenn nur Höhe oder Schrift anders sind', () => {
    expect(shotFit(key, { ...key, h: 780 })).toBe('stale')
    expect(shotFit(key, { ...key, font: '18px' })).toBe('stale')
  })
  it('passt nicht mehr bei anderer Breite', () => {
    expect(shotFit(key, { ...key, w: 844 })).toBe('off')
  })
})

describe('coverDone', () => {
  it('deckt die neue Seite mindestens ein paar Bilder und COVER.min ms', () => {
    expect(coverDone(COVER.frames - 1, COVER.max, false)).toBe(false)
    expect(coverDone(COVER.frames, COVER.min - 1, false)).toBe(false)
    expect(coverDone(COVER.frames, COVER.min, false)).toBe(true)
  })
  it('wartet auf Animationen der Seite, aber höchstens COVER.max ms', () => {
    expect(coverDone(COVER.frames, COVER.min, true)).toBe(false)
    expect(coverDone(COVER.frames, COVER.max, true)).toBe(true)
  })
})

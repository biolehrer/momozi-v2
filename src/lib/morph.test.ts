import { describe, expect, it } from 'vitest'
import { clearShadow, cornerRadius, morphAt, morphStart } from './morph'

const popup = { left: 200, top: 200, width: 400, height: 300 }

describe('cornerRadius', () => {
  it('liest px, Prozent und Pillen', () => {
    expect(cornerRadius('12px', 100, 40)).toBe(12)
    expect(cornerRadius('50%', 44, 44)).toBe(22)
    expect(cornerRadius('999px', 120, 40)).toBe(20)
    expect(cornerRadius('0px', 50, 50)).toBe(0)
  })
})

describe('morphStart', () => {
  it('runder Knopf: Fenster schrumpft auf seine Höhe, Seiten weg, Kreis als Ecke', () => {
    const s = morphStart({ left: 100, top: 100, width: 44, height: 44 }, popup, 22)
    expect(s.scale).toBeCloseTo(44 / 300)
    expect(s.insetY).toBeCloseTo(0)
    expect(s.insetX).toBeCloseTo((400 - 300) / 2)
    expect(s.radius).toBeCloseTo(150)
    expect(s.dx).toBe(122 - 400)
    expect(s.dy).toBe(122 - 350)
  })
  it('breite Zeile: oben und unten beschnitten', () => {
    const s = morphStart({ left: 0, top: 0, width: 600, height: 60 }, popup, 12)
    expect(s.scale).toBeCloseTo(1.5)
    expect(s.insetX).toBeCloseTo(0)
    expect(s.insetY).toBeCloseTo((300 - 40) / 2)
  })
  it('die sichtbare Fläche ist am Anfang genau der Knopf', () => {
    const b = { left: 50, top: 80, width: 120, height: 36 }
    const s = morphStart(b, popup, 18)
    expect((popup.width - 2 * s.insetX) * s.scale).toBeCloseTo(b.width)
    expect((popup.height - 2 * s.insetY) * s.scale).toBeCloseTo(b.height)
  })
})

describe('morphAt', () => {
  const s = morphStart({ left: 100, top: 100, width: 44, height: 44 }, popup, 22)
  it('beginnt am Knopf', () => {
    const f = morphAt(0, s, 22)
    expect(f.scale).toBeCloseTo(s.scale, 2)
    expect(f.x).toBeCloseTo(s.dx)
    expect(f.insetX).toBeCloseTo(s.insetX)
    expect(f.radius).toBeCloseTo(s.radius)
  })
  it('endet als Fenster ohne Beschnitt', () => {
    expect(morphAt(1, s, 22)).toEqual({ scale: 1, x: 0, y: 0, insetX: 0, insetY: 0, radius: 22 })
  })
})

describe('clearShadow', () => {
  it('macht jede Schattenfarbe durchsichtig und lässt Maße stehen', () => {
    expect(clearShadow('rgba(60, 42, 20, 0.2) 0px 18px 50px 0px, rgb(0, 0, 0) 0px 3px 10px 0px')).toBe(
      'rgba(60, 42, 20, 0) 0px 18px 50px 0px, rgba(0, 0, 0, 0) 0px 3px 10px 0px',
    )
  })
})

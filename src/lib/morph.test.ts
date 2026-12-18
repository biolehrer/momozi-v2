import { describe, expect, it } from 'vitest'
import { cornerRadius, morphAt, morphStart, BUTTON_DIM } from './morph'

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
  it('misst den Knopf am Fenster', () => {
    const s = morphStart({ left: 100, top: 100, width: 44, height: 44 }, popup, 22, 22)
    expect(s.sx).toBeCloseTo(44 / 400)
    expect(s.sy).toBeCloseTo(44 / 300)
    expect(s.dx).toBe(122 - 400)
    expect(s.dy).toBe(122 - 350)
  })
})

describe('morphAt', () => {
  const s = morphStart({ left: 100, top: 100, width: 120, height: 40 }, popup, 20, 22)

  it('beginnt genau als Knopf: Größe, Lage und runde Ecken', () => {
    const f = morphAt(0, s)
    expect(400 * f.sx).toBeCloseTo(120, 1)
    expect(300 * f.sy).toBeCloseTo(40, 1)
    expect(f.x).toBeCloseTo(s.dx)
    // nach der Skalierung 20 px in beide Richtungen, also eine Pille
    expect(f.rx * f.sx).toBeCloseTo(20, 1)
    expect(f.ry * f.sy).toBeCloseTo(20, 1)
    expect(f.content).toBe(0)
    expect(f.skin).toBe(1)
    // Knopf zu sehen, Fenster noch nicht: beide blenden ineinander über
    expect(f.button).toBe(1)
    expect(f.shell).toBe(0)
  })

  it('der Inhalt bleibt unverzerrt', () => {
    for (const p of [0, 0.3, 0.6, 1]) {
      const f = morphAt(p, s)
      expect(f.sx * f.cx).toBeCloseTo(f.sy * f.cy, 2)
    }
  })

  it('der Inhalt wächst aus einem breiten Knopf, statt übergroß hereinzukommen', () => {
    // Listenzeile breiter als das Fenster, aber flach
    const wide = morphStart(
      { left: 0, top: 300, width: 600, height: 56 },
      { left: 40, top: 100, width: 520, height: 500 },
      12,
      22,
    )
    for (const p of [0, 0.3, 0.6]) {
      const f = morphAt(p, wide)
      expect(f.sx * f.cx).toBeLessThan(1)
      expect(f.sy * f.cy).toBeLessThanOrEqual(f.sy + 1e-9)
    }
  })

  it('endet als Fenster ohne Verzerrung', () => {
    expect(morphAt(1, s)).toEqual({
      x: 0,
      y: 0,
      sx: 1,
      sy: 1,
      rx: 22,
      ry: 22,
      cx: 1,
      cy: 1,
      content: 1,
      skin: 0,
      shell: 1,
      button: BUTTON_DIM,
    })
  })
})

import { describe, expect, it } from 'vitest'
import { rollLayout } from './roll'
import { miniLandscape, rollLandscape, SCENES, sceneOf } from './scenery'

/** alle Zahlen eines Pfads (Koordinaten und Maße) */
const numbers = (d: string) => (d.match(/-?\d+(\.\d+)?/g) ?? []).map(Number)

describe('sceneOf', () => {
  it('gibt jeder der acht Einheiten von HSK 1 ein eigenes Bild und fängt danach von vorn an', () => {
    expect(new Set([1, 2, 3, 4, 5, 6, 7, 8].map(sceneOf)).size).toBe(8)
    expect(sceneOf(1)).toBe('ankunft')
    expect(sceneOf(8)).toBe('mauer')
    expect(sceneOf(9)).toBe('ankunft')
    expect(sceneOf(0)).toBe(SCENES[7])
  })
})

describe('rollLandscape', () => {
  for (const unit of [1, 2, 3, 4, 5, 6, 7, 8, 9, 17]) {
    it(`zeichnet Einheit ${unit} ohne kaputte Zahlen, auf Handy- und Tablethöhe`, () => {
      for (const h of [260, 330, 520]) {
        const shapes = rollLandscape(unit, rollLayout(14, h, unit))
        expect(shapes.length).toBeGreaterThan(8)
        for (const s of shapes) {
          expect(s.d).toMatch(/^M/)
          expect(s.d).not.toMatch(/NaN|Infinity|undefined/)
        }
      }
    })
  }

  it('sieht für dieselbe Einheit immer gleich aus, für andere anders', () => {
    const l = rollLayout(12, 330, 2)
    expect(rollLandscape(2, l)).toEqual(rollLandscape(2, l))
    expect(rollLandscape(10, l)).not.toEqual(rollLandscape(2, l))
  })

  it('hat in Einheit 2 drei verschiedene Höfe, nicht dreimal denselben', () => {
    const shapes = rollLandscape(2, rollLayout(12, 330, 2))
    // Tor mit Laternen, Mondtor (Kreis als Wand), Bauernhaus mit Rauch
    expect(shapes.filter((s) => s.c === 'wall')).toHaveLength(1)
    expect(shapes.filter((s) => s.c === 'leaf')).toHaveLength(1)
    expect(shapes.some((s) => s.c === 'ink' && s.d.includes('t0 -12'))).toBe(true)
  })

  it('stellt Schilf, Boote und Steine unten zwischen die Stationen, nicht genau unter eine', () => {
    for (const unit of [1, 4, 5, 8]) {
      const l = rollLayout(14, 330, unit)
      for (const s of rollLandscape(unit, l).filter((x) => x.c === 'ink' || x.c === 'inkfill')) {
        const [x, y] = numbers(s.d)
        if (y < 330 * 0.85 || x < 60 || x > l.width - 80) continue
        for (const p of l.pts) expect(Math.abs(p.x - x)).toBeGreaterThanOrEqual(20)
      }
    }
  })
})

describe('miniLandscape', () => {
  it('liefert für jede Einheit ein kleines Bild mit Bergen', () => {
    for (let unit = 1; unit <= 8; unit++) {
      const shapes = miniLandscape(unit, 112, 44)
      expect(shapes.some((s) => s.c === 'far')).toBe(true)
      for (const s of shapes) expect(s.d).not.toMatch(/NaN|Infinity|undefined/)
    }
  })
})

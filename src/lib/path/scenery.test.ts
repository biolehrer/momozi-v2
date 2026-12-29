import { describe, expect, it } from 'vitest'
import { rollLayout } from './roll'
import { miniLandscape, rollLandscape, SCENES, sceneOf } from './scenery'
import { HSK6_DRAWN, SCENES_HSK6 } from './scenery-hsk6'

/** alle Zahlen eines Pfads (Koordinaten und Maße) */
const numbers = (d: string) => (d.match(/-?\d+(\.\d+)?/g) ?? []).map(Number)

describe('sceneOf', () => {
  it('gibt jeder der acht Einheiten von HSK 1 ein eigenes Bild und fängt danach von vorn an', () => {
    expect(new Set([1, 2, 3, 4, 5, 6, 7, 8].map((u) => sceneOf(u))).size).toBe(8)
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
    // Tor mit roten Flügeln, Mondtor mit Zierfenstern, Bauernhaus mit Rauch aus dem Schornstein
    const accent = shapes.filter((s) => s.c === 'accent').map((s) => s.d).join(' ')
    expect(accent).toMatch(/h\d/)
    expect(shapes.some((s) => s.c === 'ground' && s.d.includes(' a'))).toBe(true)
    expect(shapes.some((s) => s.c === 'twig' && s.d.includes('t0 -12'))).toBe(true)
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

describe('HSK 2', () => {
  it('hat acht eigene Themen, keins aus HSK 1', () => {
    const two = [1, 2, 3, 4, 5, 6, 7, 8].map((u) => sceneOf(u, 2))
    expect(new Set(two).size).toBe(8)
    for (const s of two) expect(SCENES).not.toContain(s)
    expect(sceneOf(1, 2)).toBe('stadt-schnee')
    expect(sceneOf(8, 2)).toBe('pfirsich')
    // Stufen ohne eigene Bilder nehmen die von HSK 1
    expect(sceneOf(3, 7)).toBe(sceneOf(3))
  })

  for (let unit = 1; unit <= 8; unit++) {
    it(`zeichnet Einheit ${unit} ohne kaputte Zahlen, auf Handy- und Tablethöhe`, () => {
      for (const h of [260, 330, 520]) {
        const shapes = rollLandscape(unit, rollLayout(16, h, unit), 2)
        expect(shapes.length).toBeGreaterThan(8)
        for (const s of shapes) {
          expect(s.d).toMatch(/^M/)
          expect(s.d).not.toMatch(/NaN|Infinity|undefined/)
        }
      }
      const mini = miniLandscape(unit, 112, 44, 2)
      expect(mini.length).toBeGreaterThan(2)
      for (const s of mini) expect(s.d).not.toMatch(/NaN|Infinity|undefined/)
    })
  }

  it('lässt die Rollen von HSK 1 unverändert und gibt derselben Nummer auf HSK 2 ein anderes Bild', () => {
    const l = rollLayout(14, 330, 3)
    expect(rollLandscape(3, l, 1)).toEqual(rollLandscape(3, l))
    expect(rollLandscape(3, l, 2)).not.toEqual(rollLandscape(3, l))
  })

  it('stellt Dinge unten zwischen die Stationen, nicht genau unter eine', () => {
    for (let unit = 1; unit <= 8; unit++) {
      const l = rollLayout(16, 330, unit)
      const low = rollLandscape(unit, l, 2).filter(
        (x) => (x.c === 'ink' || x.c === 'inkfill' || x.c === 'accent') && x.d.split('M').length < 12,
      )
      for (const s of low) {
        const [x, y] = numbers(s.d)
        if (y < 330 * 0.9 || x < 60 || x > l.width - 80) continue
        for (const p of l.pts) expect(Math.abs(p.x - x)).toBeGreaterThanOrEqual(16)
      }
    }
  })
})

describe('HSK 3', () => {
  const built = Array.from({ length: 12 }, (_, i) => i + 1)

  it('hat zwölf eigene Themen, keins aus HSK 1 oder 2', () => {
    const three = Array.from({ length: 12 }, (_, i) => sceneOf(i + 1, 3))
    const own = built.map((u) => sceneOf(u, 3))
    expect(new Set(own).size).toBe(own.length)
    const earlier = [1, 2, 3, 4, 5, 6, 7, 8].flatMap((u) => [sceneOf(u, 1), sceneOf(u, 2)])
    for (const s of three) expect(earlier).not.toContain(s)
    expect(sceneOf(1, 3)).toBe('wohnanlage')
    expect(sceneOf(9, 3)).toBe('mondfest')
  })

  for (let unit = 1; unit <= 12; unit++) {
    it(`zeichnet Einheit ${unit} ohne kaputte Zahlen, auf Handy- und Tablethöhe`, () => {
      for (const h of [260, 330, 520]) {
        const shapes = rollLandscape(unit, rollLayout(16, h, unit), 3)
        expect(shapes.length).toBeGreaterThan(8)
        for (const s of shapes) {
          expect(s.d).toMatch(/^M/)
          expect(s.d).not.toMatch(/NaN|Infinity|undefined/)
        }
      }
      const mini = miniLandscape(unit, 112, 44, 3)
      expect(mini.length).toBeGreaterThan(3)
      for (const s of mini) expect(s.d).not.toMatch(/NaN|Infinity|undefined/)
    })
  }

  it('gibt jeder Rolle ein anderes Bild', () => {
    const pics = built.map((u) => JSON.stringify(rollLandscape(u, rollLayout(16, 330, u), 3)))
    expect(new Set(pics).size).toBe(built.length)
  })

  it('lässt die Rollen von HSK 1 und 2 unverändert', () => {
    const l = rollLayout(14, 330, 3)
    expect(rollLandscape(3, l, 1)).toEqual(rollLandscape(3, l))
    expect(rollLandscape(3, l, 3)).not.toEqual(rollLandscape(3, l, 2))
  })
})

describe('HSK 4', () => {
  const units = Array.from({ length: 20 }, (_, i) => i + 1)

  it('hat zwanzig eigene Themen, keins aus HSK 1 bis 3', () => {
    const four = units.map((u) => sceneOf(u, 4))
    expect(new Set(four).size).toBe(20)
    const earlier = Array.from({ length: 12 }, (_, i) => i + 1).flatMap((u) => [
      sceneOf(u, 1),
      sceneOf(u, 2),
      sceneOf(u, 3),
    ])
    for (const s of four) expect(earlier).not.toContain(s)
    expect(sceneOf(1, 4)).toBe('kaiserstadt')
    expect(sceneOf(20, 4)).toBe('heimatdorf')
  })

  for (const unit of units) {
    it(`zeichnet Einheit ${unit} ohne kaputte Zahlen, auf Handy- und Tablethöhe`, () => {
      for (const h of [260, 330, 520]) {
        const shapes = rollLandscape(unit, rollLayout(16, h, unit), 4)
        expect(shapes.length).toBeGreaterThan(8)
        for (const s of shapes) {
          expect(s.d).toMatch(/^M/)
          expect(s.d).not.toMatch(/NaN|Infinity|undefined/)
        }
      }
      const mini = miniLandscape(unit, 112, 44, 4)
      expect(mini.length).toBeGreaterThan(3)
      for (const s of mini) expect(s.d).not.toMatch(/NaN|Infinity|undefined/)
    })
  }

  it('gibt jeder Rolle ein anderes Bild', () => {
    const pics = units.map((u) => JSON.stringify(rollLandscape(u, rollLayout(16, 330, u), 4)))
    expect(new Set(pics).size).toBe(units.length)
  })
})

describe('HSK 5', () => {
  const units = Array.from({ length: 32 }, (_, i) => i + 1)

  it('hat 32 eigene Themen, keins aus HSK 1 bis 4', () => {
    const five = units.map((u) => sceneOf(u, 5))
    expect(new Set(five).size).toBe(32)
    const earlier = Array.from({ length: 20 }, (_, i) => i + 1).flatMap((u) => [1, 2, 3, 4].map((l) => sceneOf(u, l)))
    for (const s of five) expect(earlier).not.toContain(s)
    expect(sceneOf(1, 5)).toBe('bahnhof')
    expect(sceneOf(16, 5)).toBe('flohmarkt')
    expect(sceneOf(32, 5)).toBe('glocke')
  })

  for (const unit of units) {
    it(`zeichnet Einheit ${unit} ohne kaputte Zahlen, auf Handy- und Tablethöhe`, () => {
      for (const h of [260, 330, 520]) {
        for (const n of [10, 16, 22]) {
          const shapes = rollLandscape(unit, rollLayout(n, h, unit), 5)
          expect(shapes.length).toBeGreaterThan(4)
          for (const s of shapes) {
            expect(s.d).toMatch(/^M/)
            expect(s.d).not.toMatch(/NaN|Infinity|undefined/)
          }
        }
      }
      const mini = miniLandscape(unit, 112, 44, 5)
      expect(mini.length).toBeGreaterThan(2)
      for (const s of mini) expect(s.d).not.toMatch(/NaN|Infinity|undefined/)
    })
  }
})

describe('HSK 6', () => {
  const units = Array.from({ length: 36 }, (_, i) => i + 1)

  it('hat 36 eigene Themen, keins aus HSK 1 bis 5', () => {
    const six = [...SCENES_HSK6]
    expect(new Set(six).size).toBe(36)
    const earlier = Array.from({ length: 32 }, (_, i) => i + 1).flatMap((u) => [1, 2, 3, 4, 5].map((l) => sceneOf(u, l)))
    for (const s of six) expect(earlier).not.toContain(s)
    expect(six[0]).toBe('laba')
    expect(six[17]).toBe('foxiangge')
    expect(six[35]).toBe('mittelachse')
  })

  it('zeigt nur gezeichnete Rollen, die übrigen bis dahin wie bisher mit Bildern aus HSK 1', () => {
    expect(sceneOf(1, 6)).toBe('laba')
    for (const u of units) {
      if (u <= HSK6_DRAWN) expect(sceneOf(u, 6)).toBe(SCENES_HSK6[u - 1])
      else expect(SCENES).toContain(sceneOf(u, 6))
    }
  })

  for (const unit of units) {
    it(`zeichnet Einheit ${unit} ohne kaputte Zahlen, auf Handy- und Tablethöhe`, () => {
      for (const h of [260, 330, 520]) {
        for (const n of [10, 16, 22]) {
          const shapes = rollLandscape(unit, rollLayout(n, h, unit), 6)
          expect(shapes.length).toBeGreaterThan(4)
          for (const s of shapes) {
            expect(s.d).toMatch(/^M/)
            expect(s.d).not.toMatch(/NaN|Infinity|undefined/)
          }
        }
      }
      const mini = miniLandscape(unit, 112, 44, 6)
      expect(mini.length).toBeGreaterThan(2)
      for (const s of mini) expect(s.d).not.toMatch(/NaN|Infinity|undefined/)
    })
  }
})

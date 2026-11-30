import { describe, expect, it } from 'vitest'
import { labelSides, STATION_OUT, trailOffsets, trailSegments, type StepKind } from './trail.ts'

// eine Einheit wie im Kurs: Lektionen, dazwischen Stationen, am Ende der Test
const UNIT: StepKind[] = ['neu', 'neu', 'neu', 'training', 'neu', 'neu', 'training', 'neu', 'gespraech', 'neu', 'geschichte', 'wiederholung']
// eine lange Strecke nur mit Lektionen
const LESSONS: StepKind[] = [...Array<StepKind>(12).fill('neu'), 'wiederholung']
// Startwerte wie die Nummern von 60 Einheiten
const SEEDS = Array.from({ length: 60 }, (_, i) => i + 1)

/** Wendepunkte: Knoten, an denen der Weg die Richtung wechselt */
const turnsOf = (x: number[]) => x.flatMap((v, i) => (i > 0 && i < x.length - 1 && (v - x[i - 1]) * (x[i + 1] - v) < 0 ? [i] : []))

describe('Form des Lernpfads', () => {
  it('beginnt in der Mitte unter dem Kopf der Einheit und bleibt im Spielraum', () => {
    for (const kinds of [UNIT, LESSONS])
      for (const seed of SEEDS) {
        const x = trailOffsets(kinds, seed)
        expect(x).toHaveLength(kinds.length)
        expect(x[0]).toBe(0)
        for (const v of x) expect(Math.abs(v)).toBeLessThanOrEqual(1)
      }
  })

  it('Stationen liegen weit draußen, der Test am Ende in der Mitte', () => {
    for (const seed of SEEDS) {
      const x = trailOffsets(UNIT, seed)
      UNIT.forEach((kind, i) => {
        if (kind === 'wiederholung') expect(x[i]).toBeCloseTo(0, 9)
        else if (kind !== 'neu') expect(Math.abs(x[i])).toBeGreaterThanOrEqual(STATION_OUT - 1e-9)
      })
    }
  })

  it('Zeichen-Knoten stehen wie Lektionen, nicht als Station am Scheitel', () => {
    const kinds: StepKind[] = ['neu', 'neu', 'training', 'neu', 'zeichen', 'gespraech', 'neu', 'wiederholung']
    let inside = 0
    for (const seed of SEEDS) {
      const x = trailOffsets(kinds, seed)
      expect(Math.abs(x[2])).toBeGreaterThanOrEqual(STATION_OUT - 1e-9)
      expect(Math.abs(x[5])).toBeGreaterThanOrEqual(STATION_OUT - 1e-9)
      if (Math.abs(x[4]) < STATION_OUT) inside++
    }
    // als Station stünde er nie weiter innen
    expect(inside).toBeGreaterThan(0)
  })

  it('nutzt beide Seiten; benachbarte Einheiten schwingen zuerst zu verschiedenen Seiten', () => {
    for (const kinds of [UNIT, LESSONS])
      for (const seed of SEEDS) {
        const x = trailOffsets(kinds, seed)
        expect(Math.max(...x)).toBeGreaterThan(0.3)
        expect(Math.min(...x)).toBeLessThan(-0.3)
        expect(Math.sign(x[1])).toBe(seed % 2 ? -1 : 1)
      }
  })

  it('je Einheit immer dieselbe Form, verschiedene Einheiten verschieden', () => {
    expect(trailOffsets(UNIT, 3)).toEqual(trailOffsets(UNIT, 3))
    const shapes = new Set(SEEDS.map((seed) => trailOffsets(UNIT, seed).map((v) => v.toFixed(2)).join(' ')))
    expect(shapes.size).toBe(SEEDS.length)
  })

  it('keine gleichmäßige Welle: Bögen verschieden weit und verschieden lang', () => {
    const widths: number[] = []
    const lengths = new Set<number>()
    for (const seed of SEEDS) {
      const x = trailOffsets(LESSONS, seed)
      const turns = turnsOf(x)
      widths.push(...turns.map((i) => Math.abs(x[i])))
      turns.slice(1).forEach((at, k) => lengths.add(at - turns[k]))
    }
    expect(Math.max(...widths) - Math.min(...widths)).toBeGreaterThan(0.4)
    expect(lengths.size).toBeGreaterThanOrEqual(3)
  })
})

describe('Beschriftung neben dem Knoten', () => {
  it('auf der Seite gegenüber der Auslenkung, dort ist mehr Platz', () => {
    expect(labelSides([0.5, -0.5, 0.2, -0.2])).toEqual(['left', 'right', 'left', 'right'])
  })

  it('in der Mitte auf der Seite, auf der der Weg nicht weiterführt', () => {
    expect(labelSides([0, 0.6])[0]).toBe('left')
    expect(labelSides([0, -0.6])[0]).toBe('right')
    // kommt von rechts und führt nach rechts weiter
    expect(labelSides([0.6, 0.05, 0.7])[1]).toBe('left')
    expect(labelSides([-0.6, -0.05, -0.7])[1]).toBe('right')
  })
})

describe('Weg zwischen den Knoten', () => {
  it('je Wegstück ein Pfad von Knoten zu Knoten', () => {
    const points = [
      { x: 0, y: 0 },
      { x: 0, y: 10 },
      { x: 0, y: 20 },
    ]
    expect(trailSegments(points)).toEqual(['M0 0C0 1.7 0 6.7 0 10', 'M0 10C0 13.3 0 18.3 0 20'])
    expect(trailSegments([{ x: 5, y: 5 }])).toEqual([])
  })

  it('ohne Knick: an jedem Knoten führt der Weg in derselben Richtung weiter', () => {
    const points = [
      { x: 0, y: 0 },
      { x: 80, y: 130 },
      { x: -60, y: 260 },
      { x: 40, y: 390 },
    ]
    const curves = trailSegments(points).map((d) => (d.match(/-?[\d.]+/g) ?? []).map(Number))
    curves.slice(1).forEach((next, k) => {
      const [, , , , c2x, c2y, px, py] = curves[k]
      const [, , c1x, c1y] = next
      // die Stützpunkte vor und nach dem Knoten liegen auf einer Geraden durch ihn, gleich weit entfernt
      expect(c2x + c1x).toBeCloseTo(2 * px, 0)
      expect(c2y + c1y).toBeCloseTo(2 * py, 0)
    })
  })
})

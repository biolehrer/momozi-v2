import { describe, expect, it } from 'vitest'
import { dropIndex, flungToward, glideResponse, isTap, moved, releaseVelocity, type Box } from './reorder'

// zwei Zeilen: drei Bausteine oben (y 0–50), einer darunter (y 60–110)
const box = (left: number, top: number): Box => ({ left, top, width: 50, height: 50 })
const BOXES = [box(0, 0), box(60, 0), box(120, 0), box(0, 60)]

describe('dropIndex', () => {
  it('in einer Zeile: vor dem ersten Baustein, dessen Mitte rechts vom Punkt liegt', () => {
    expect(dropIndex(BOXES, 10, 25)).toBe(0)
    expect(dropIndex(BOXES, 40, 25)).toBe(1)
    expect(dropIndex(BOXES, 100, 25)).toBe(2)
    expect(dropIndex(BOXES, 160, 25)).toBe(3)
  })

  it('in der nächsten Zeile und darunter', () => {
    expect(dropIndex(BOXES, 10, 80)).toBe(3)
    expect(dropIndex(BOXES, 40, 80)).toBe(4)
    expect(dropIndex(BOXES, 300, 200)).toBe(4)
  })

  it('zwischen zwei Zeilen: vor die untere', () => {
    expect(dropIndex(BOXES, 200, 55)).toBe(3)
  })

  it('über oder unter dem Feld: die nächste Zeile zählt, nicht Anfang oder Ende', () => {
    // knapp über der ersten Zeile, zwischen dem ersten und zweiten Baustein
    expect(dropIndex(BOXES, 50, -20)).toBe(1)
    // aus der Auswahl von unten kommend, eine Zeile mit drei Bausteinen
    const one = [box(0, 0), box(60, 0), box(120, 0)]
    expect(dropIndex(one, 100, 90)).toBe(2)
    expect(dropIndex(one, 20, 90)).toBe(0)
    expect(dropIndex(one, 400, 90)).toBe(3)
  })

  it('leeres Antwortfeld: an den Anfang', () => {
    expect(dropIndex([], 10, 10)).toBe(0)
  })
})

describe('moved', () => {
  it('nach vorn, nach hinten, an dieselbe Stelle', () => {
    expect(moved(['a', 'b', 'c', 'd'], 3, 0)).toEqual(['d', 'a', 'b', 'c'])
    expect(moved(['a', 'b', 'c', 'd'], 0, 3)).toEqual(['b', 'c', 'd', 'a'])
    expect(moved(['a', 'b', 'c', 'd'], 1, 1)).toEqual(['a', 'b', 'c', 'd'])
    expect(moved(['a', 'b', 'c', 'd'], 1, 2)).toEqual(['a', 'c', 'b', 'd'])
  })

  it('Stellen außerhalb: nichts geht verloren', () => {
    expect(moved(['a', 'b'], 5, 0)).toEqual(['a', 'b'])
    expect(moved(['a', 'b'], 0, 9)).toEqual(['b', 'a'])
  })
})

describe('Gleitdauer der Bausteine', () => {
  it('richtet sich nach dem Weg, zwischen 0,3 und 0,42 s gefühlter Dauer', () => {
    expect(glideResponse(10)).toBe(0.3)
    expect(glideResponse(200)).toBe(0.34)
    expect(glideResponse(2000)).toBe(0.42)
  })
})

describe('Antippen und Schnipsen', () => {
  it('zählt Wackeln und kurzes Rutschen als Tipp', () => {
    expect(isTap(0, 120)).toBe(true)
    expect(isTap(18, 300)).toBe(true)
    expect(isTap(30, 200)).toBe(false)
    expect(isTap(10, 800)).toBe(false)
  })

  it('misst die Geschwindigkeit über die letzten Punkte', () => {
    const samples = [
      { t: 0, x: 0, y: 0 },
      { t: 100, x: 0, y: 0 },
      { t: 140, x: 0, y: -20 },
      { t: 180, x: 10, y: -60 },
    ]
    const v = releaseVelocity(samples)
    expect(v.vx).toBeCloseTo(10 / 80)
    expect(v.vy).toBeCloseTo(-60 / 80)
    expect(releaseVelocity([])).toEqual({ vx: 0, vy: 0 })
    expect(releaseVelocity([{ t: 5, x: 1, y: 1 }])).toEqual({ vx: 0, vy: 0 })
  })

  it('erkennt ein Schnipsen auf das Feld zu, auch vom Rand aus', () => {
    // Feld oben, Baustein rechts darunter
    const field: Box = { left: 0, top: 0, width: 300, height: 60 }
    const tile = { x: 280, y: 200 }
    expect(flungToward({ vx: 0, vy: -0.8 }, tile, field)).toBe(true)
    expect(flungToward({ vx: -0.3, vy: -0.6 }, tile, field)).toBe(true)
    // zu langsam, zur Seite oder weg vom Feld
    expect(flungToward({ vx: 0, vy: -0.2 }, tile, field)).toBe(false)
    expect(flungToward({ vx: -0.8, vy: 0 }, tile, field)).toBe(false)
    expect(flungToward({ vx: 0, vy: 0.8 }, tile, field)).toBe(false)
    // schon im Feld
    expect(flungToward({ vx: 0, vy: -0.8 }, { x: 100, y: 30 }, field)).toBe(false)
  })
})

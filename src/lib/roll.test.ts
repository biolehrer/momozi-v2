import { describe, expect, it } from 'vitest'
import {
  ROD_W,
  ROLL_GAP,
  ROLL_START,
  ROLL_TAIL,
  ROOM_ABOVE,
  ROOM_BELOW,
  SEAL_AFTER,
  centerOn,
  easeInOut,
  inkPath,
  miniScenery,
  rollFrame,
  rollLayout,
  rollRng,
  rollScenery,
  shelfShare,
  wayPoints,
} from './roll'

describe('rollLayout', () => {
  it('legt die Stationen in gleichem Abstand nach rechts, das Siegel dahinter', () => {
    const l = rollLayout(9, 320, 2)
    expect(l.pts).toHaveLength(9)
    expect(l.pts[0].x).toBe(ROLL_START)
    for (let i = 1; i < 9; i++) expect(l.pts[i].x - l.pts[i - 1].x).toBe(ROLL_GAP)
    expect(l.seal.x).toBe(l.pts[8].x + SEAL_AFTER)
    expect(l.width).toBe(l.seal.x + ROLL_TAIL)
    expect(l.height).toBe(320)
  })

  it('lässt über jeder Station Platz für Momo und darunter für die Beschriftung', () => {
    for (const h of [180, 260, 420]) {
      for (let unit = 1; unit <= 8; unit++) {
        for (const p of rollLayout(11, h, unit).pts) {
          expect(p.y).toBeGreaterThanOrEqual(Math.min(ROOM_ABOVE, h / 2))
          expect(p.y).toBeLessThanOrEqual(Math.max(Math.min(ROOM_ABOVE, h / 2), h - ROOM_BELOW))
        }
      }
    }
  })

  it('läuft je Einheit etwas anders auf und ab', () => {
    const a = rollLayout(8, 320, 1).pts.map((p) => p.y)
    const b = rollLayout(8, 320, 2).pts.map((p) => p.y)
    expect(a).not.toEqual(b)
    expect(new Set(a).size).toBeGreaterThan(2)
  })

  it('kommt auch ohne Stationen aus', () => {
    const l = rollLayout(0, 300, 1)
    expect(l.pts).toEqual([])
    expect(l.width).toBeGreaterThan(0)
    expect(wayPoints(l)).toEqual([])
  })
})

describe('wayPoints und inkPath', () => {
  it('führt den Weg vom Rand durch alle Stationen bis vor das Siegel', () => {
    const l = rollLayout(4, 300, 3)
    const q = wayPoints(l)
    expect(q).toHaveLength(6)
    expect(q.slice(1, 5)).toEqual(l.pts)
    expect(q[0].x).toBeLessThan(l.pts[0].x)
    expect(q[5].x).toBeLessThan(l.seal.x)
  })

  it('zeichnet eine Kurve, die an jedem Punkt ankommt', () => {
    const q = [
      { x: 0, y: 0 },
      { x: 100, y: 50 },
      { x: 200, y: 0 },
    ]
    const d = inkPath(q)
    expect(d.startsWith('M0 0 C')).toBe(true)
    expect(d.match(/C/g)).toHaveLength(2)
    expect(d).toContain(' 100 50 C')
    expect(d.endsWith(' 200 0')).toBe(true)
    expect(inkPath([])).toBe('')
    expect(inkPath([{ x: 5, y: 6 }])).toBe('M5 6')
  })
})

describe('rollScenery', () => {
  it('ist für dieselbe Einheit immer gleich, für andere anders', () => {
    const l = rollLayout(9, 320, 2)
    expect(rollScenery(2, l)).toEqual(rollScenery(2, l))
    expect(rollScenery(3, l).far).not.toBe(rollScenery(2, l).far)
  })

  it('stellt keine Bäume unter Stationen oder das Siegel', () => {
    for (let unit = 1; unit <= 8; unit++) {
      const l = rollLayout(9, 320, unit)
      for (const t of rollScenery(unit, l).trees) {
        const x = Number(/^M(-?\d+)/.exec(t)![1])
        for (const p of l.pts) expect(Math.abs(p.x - x)).toBeGreaterThanOrEqual(57)
        expect(Math.abs(l.seal.x - x)).toBeGreaterThanOrEqual(69)
      }
    }
  })

  it('hat ab der zweiten Einheit ein Motiv zwischen zwei Stationen, die erste keins', () => {
    expect(rollScenery(4, rollLayout(9, 320, 4)).motif).toBeNull()
    const l = rollLayout(9, 320, 2)
    const m = rollScenery(2, l).motif!
    expect(m.kind).toBe('pagode')
    expect(m.x).toBeGreaterThan(l.pts[0].x)
    expect(m.x).toBeLessThan(l.seal.x)
  })

  it('liefert für die Übersicht zwei Hügelketten', () => {
    const m = miniScenery(1, 300, 50)
    expect(m.far).toMatch(/^M/)
    expect(m.near).toMatch(/Z$/)
  })
})

describe('rollRng', () => {
  it('liefert Zahlen zwischen 0 und 1, mit demselben Startwert dieselben', () => {
    const a = rollRng(42)
    const b = rollRng(42)
    for (let i = 0; i < 20; i++) {
      const v = a()
      expect(v).toBe(b())
      expect(v).toBeGreaterThan(0)
      expect(v).toBeLessThan(1)
    }
    expect(rollRng(0)()).toBeGreaterThan(0)
  })
})

describe('shelfShare', () => {
  it('zeigt, wie weit man ist, aber immer ein Stück', () => {
    expect(shelfShare(0, 9)).toBe(0.15)
    expect(shelfShare(1, 9)).toBe(0.15)
    expect(shelfShare(2, 9)).toBeCloseTo(0.222)
    expect(shelfShare(5, 10)).toBe(0.5)
    expect(shelfShare(12, 10)).toBe(1)
    expect(shelfShare(0, 0)).toBe(1)
  })
})

describe('Auf- und Einrollen', () => {
  it('fährt weich an und bremst ab', () => {
    expect(easeInOut(0)).toBe(0)
    expect(easeInOut(1)).toBe(1)
    expect(easeInOut(0.5)).toBeCloseTo(0.5)
    expect(easeInOut(0.1)).toBeLessThan(0.1)
    expect(easeInOut(0.9)).toBeGreaterThan(0.9)
    expect(easeInOut(-1)).toBe(0)
    expect(easeInOut(2)).toBe(1)
  })

  it('zeigt anfangs nur den Stab und am Ende das ganze Papier', () => {
    const start = rollFrame(0, 1500, 390, 18)
    expect(start.hidden).toBe(1500 - ROD_W)
    expect(start.rod).toBe(0)
    expect(start.scroll).toBe(0)
    const end = rollFrame(1, 1500, 390, 18)
    expect(end.hidden).toBe(0)
    expect(end.rod).toBe(1500 - ROD_W)
    expect(end.scroll).toBe(18 + 1500 - Math.round(390 * 0.8))
  })

  it('hält den Stab beim Rollen im Bild', () => {
    for (const p of [0.2, 0.5, 0.8]) {
      const f = rollFrame(p, 1500, 390, 18)
      const onScreen = 18 + f.rod - f.scroll
      expect(onScreen).toBeGreaterThanOrEqual(0)
      expect(onScreen).toBeLessThanOrEqual(390)
    }
  })

  it('holt eine Stelle in die Mitte', () => {
    expect(centerOn(600, 400, 18)).toBe(418)
    expect(centerOn(50, 400, 18)).toBe(0)
  })
})

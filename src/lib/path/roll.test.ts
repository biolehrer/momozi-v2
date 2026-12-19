import { describe, expect, it } from 'vitest'
import {
  PULL_NEED,
  PULL_SLOP,
  ROD_W,
  rollPull,
  PULL_GUARD,
  fingerSpeed,
  pullCalm,
  pullReady,
  pullRested,
  ROLL_GAP,
  ROLL_START,
  ROLL_TAIL,
  ROOM_ABOVE,
  ROOM_BELOW,
  SEAL_AFTER,
  centerOn,
  easeInOut,
  inkPath,
  pathMode,
  rollFrame,
  unrollScroll,
  rollLayout,
  MAX_SPREAD,
  rollRng,
  shelfShare,
  stationDots,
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

  it('zieht kurze Rollen bis an den Rand der Fläche, aber höchstens MAX_SPREAD-fach', () => {
    const fill = 1750
    const l = rollLayout(11, 320, 1, fill)
    expect(Math.abs(l.width - fill)).toBeLessThanOrEqual(1)
    const gaps = l.pts.slice(1).map((p, i) => p.x - l.pts[i].x)
    expect(Math.max(...gaps) - Math.min(...gaps)).toBeLessThanOrEqual(1)
    expect(l.seal.x).toBe(l.pts[10].x + SEAL_AFTER)
    // sehr breites Fenster: Abstand gedeckelt, die Rolle endet vor dem Rand
    const wide = rollLayout(5, 320, 1, 4000)
    expect(wide.pts[1].x - wide.pts[0].x).toBe(Math.round(ROLL_GAP * MAX_SPREAD))
    expect(wide.width).toBeLessThan(4000)
    // lange Rollen und schmale Flächen bleiben wie ohne `fill`
    expect(rollLayout(16, 320, 1, 1750)).toEqual(rollLayout(16, 320, 1))
    expect(rollLayout(11, 320, 1, 390)).toEqual(rollLayout(11, 320, 1))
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

describe('pathMode', () => {
  it('Handy und Tablet hochkant: Fenster unter der Rolle', () => {
    expect(pathMode(390, 700)).toBe('stack')
    expect(pathMode(732, 1100)).toBe('stack')
    expect(pathMode(460, 380)).toBe('stack')
    expect(pathMode(540, 330)).toBe('wide')
    expect(pathMode(660, 600)).toBe('stack')
  })
  it('quer: zweispaltiges Fenster darunter, auch bei wenig Höhe (nie daneben)', () => {
    expect(pathMode(756, 320)).toBe('wide')
    expect(pathMode(620, 300)).toBe('wide')
    expect(pathMode(1032, 570)).toBe('wide')
    expect(pathMode(1032, 730)).toBe('wide')
    expect(pathMode(1192, 830)).toBe('wide')
  })
  it('fast quadratisch bleibt untereinander', () => {
    expect(pathMode(800, 760)).toBe('stack')
  })
})

describe('stationDots', () => {
  it('markiert die Stationen im sichtbaren Ausschnitt', () => {
    const dots = stationDots([104, 228, 352, 476], ['done', 'current', 'open', 'locked'], 150, 400)
    expect(dots.map((d) => d.inView)).toEqual([false, true, true, false])
    expect(dots.map((d) => d.state)).toEqual(['done', 'current', 'open', 'locked'])
  })
})

describe('rollPull', () => {
  it('am Ende nach links weiterziehen führt zur nächsten Rolle', () => {
    expect(rollPull(-(PULL_SLOP + PULL_NEED / 2), false, true)).toEqual({ dir: 1, share: 0.5 })
    expect(rollPull(-PULL_NEED * 2, false, true)).toEqual({ dir: 1, share: 1 })
  })
  it('ein kurzer Wisch ans Ende zählt noch nicht', () => {
    expect(rollPull(-PULL_SLOP, false, true)).toEqual({ dir: 1, share: 0 })
    expect(rollPull(-120, false, true).share).toBeLessThan(1)
  })
  it('am Anfang nach rechts zur vorigen', () => {
    expect(rollPull(PULL_SLOP + PULL_NEED, true, false)).toEqual({ dir: -1, share: 1 })
  })
  it('mitten in der Rolle oder in die andere Richtung nichts', () => {
    expect(rollPull(-200, false, false)).toEqual({ dir: 0, share: 0 })
    expect(rollPull(80, false, true)).toEqual({ dir: 0, share: 0 })
  })
})

describe('unrollScroll', () => {
  it('folgt dem Stab, solange das Ziel weit weg ist', () => {
    expect(unrollScroll(100, 800)).toBe(100)
  })
  it('bleibt am Ziel stehen, wenn der Stab weiterläuft', () => {
    expect(unrollScroll(2000, 800)).toBe(800)
  })
  it('kommt weich an: nahe dem Ziel etwas davor, nie darüber, nie negativ', () => {
    const near = unrollScroll(800, 800)
    expect(near).toBeLessThan(800)
    expect(near).toBeGreaterThan(740)
    expect(unrollScroll(-50, 0)).toBe(0)
    let last = -1
    for (let f = 0; f < 1600; f += 20) {
      const s = unrollScroll(f, 800)
      expect(s).toBeGreaterThanOrEqual(last)
      expect(s).toBeLessThanOrEqual(800)
      last = s
    }
  })
})

describe('Schutz vor versehentlichem Weiterblättern', () => {
  it('zählt nur, wenn die Rolle schon eine Weile am Rand stand', () => {
    expect(pullRested(1000, 1000 + PULL_GUARD.rest)).toBe(true)
    expect(pullRested(1000, 1100)).toBe(false)
  })
  it('ein gewöhnlicher zügiger Zug gilt', () => {
    const since = pullCalm(null, 1, -0.8, 1000)
    expect(since).toBe(1000)
    expect(pullCalm(since, 1, -0.5, 1050)).toBe(1000)
    expect(pullReady(since, 1000 + PULL_GUARD.hold)).toBe(true)
  })
  it('ein schneller Wisch oder zu kurzer Zug setzt neu an', () => {
    expect(pullCalm(1000, 1, -PULL_GUARD.flick, 1100)).toBe(null)
    expect(pullCalm(1000, 0.9, 0, 1100)).toBe(null)
    expect(pullReady(null, 5000)).toBe(false)
  })
  it('misst das Tempo über die letzten Punkte', () => {
    const pts = [
      { t: 0, x: 0 },
      { t: 100, x: -10 },
      { t: 150, x: -60 },
      { t: 180, x: -90 },
    ]
    expect(fingerSpeed(pts)).toBeCloseTo(-80 / 80)
    expect(fingerSpeed([])).toBe(0)
    expect(fingerSpeed([{ t: 5, x: 3 }])).toBe(0)
    // steht der Finger still, kommen keine Punkte mehr: Tempo 0
    expect(fingerSpeed(pts, 180 + 81)).toBe(0)
    expect(fingerSpeed(pts, 200)).toBeCloseTo(-1)
  })
})

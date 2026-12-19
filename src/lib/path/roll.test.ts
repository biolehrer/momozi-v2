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
  pathMode,
  BUNDLE_T,
  ROD_R,
  bundleOpacity,
  bundleRadius,
  cubicBezier,
  rollEase,
  rollUpPlan,
  unrollPlan,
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

  it('folgt cubic-bezier: weich anfahren, lang auslaufen', () => {
    expect(cubicBezier(0, 0, 1, 1, 0.3)).toBeCloseTo(0.3, 4)
    expect(rollEase(0)).toBe(0)
    expect(rollEase(1)).toBe(1)
    expect(rollEase(0.1)).toBeLessThan(0.05)
    expect(rollEase(0.8)).toBeGreaterThan(0.95)
    for (let t = 0.05; t <= 1; t += 0.05) expect(rollEase(t)).toBeGreaterThanOrEqual(rollEase(t - 0.05))
  })

  it('wickelt das Papier dick um den Stab, solange viel zu ist, offen bleibt der Stab', () => {
    expect(bundleRadius(ROD_W, 2000)).toBe(ROD_R + BUNDLE_T)
    expect(bundleRadius(2000, 2000)).toBe(ROD_R)
    expect(bundleRadius(1000, 2000)).toBeGreaterThan(ROD_R + BUNDLE_T / 2)
    expect(bundleOpacity(1000, 2000)).toBe(1)
    expect(bundleOpacity(2000, 2000)).toBe(0)
  })

  it('rollt nur im sichtbaren Ausschnitt auf und hört auf, wenn das Bündel aus dem Bild ist', () => {
    // Handy, Bild mitten auf einer langen Rolle
    const p = unrollPlan(2000, 600, 390)
    expect(p.from).toBeGreaterThan(600)
    expect(p.from).toBeLessThan(640)
    expect(p.to).toBeGreaterThan(600 + 390)
    expect(p.stop).toBeGreaterThan(0.3)
    expect(p.stop).toBeLessThan(1)
    // am Ende der Bewegung ist das Bündel rechts aus dem Bild
    const edge = p.from + (p.to - p.from) * rollEase(p.stop)
    expect(edge - ROD_R - bundleRadius(edge, 2000)).toBeGreaterThan(600 + 390)
  })

  it('beginnt am Anfang des Papiers, wenn der im Bild ist, und endet am Ende des Papiers', () => {
    const start = unrollPlan(2000, -18, 390)
    expect(start.from).toBe(ROD_W)
    const short = unrollPlan(700, -18, 820)
    expect(short.to).toBe(700)
    expect(short.stop).toBe(1)
  })

  it('dauert auf Handy und iPad ähnlich lange, nicht nach der Länge der Rolle', () => {
    const phone = unrollPlan(2400, 600, 390)
    const pad = unrollPlan(2400, 600, 760)
    const ms = (p: { ms: number; stop: number }) => p.ms * p.stop
    expect(ms(phone)).toBeGreaterThan(500)
    expect(ms(pad)).toBeLessThan(ms(phone) * 1.8)
    expect(unrollPlan(5000, 600, 390).ms).toBe(phone.ms)
  })

  it('rollt vom rechten Bildrand bis an den linken ein', () => {
    const p = rollUpPlan(2000, 600, 390)
    expect(p.from).toBeGreaterThan(600 + 390)
    expect(p.to).toBeLessThan(640)
    expect(p.ms).toBeGreaterThan(0)
    expect(rollUpPlan(500, -18, 820).from).toBe(500)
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

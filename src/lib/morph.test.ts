import { describe, expect, it } from 'vitest'
import {
  cornerRadius,
  fitIndex,
  insetShape,
  restIndex,
  shapeClosed,
  follow,
  funnelContent,
  funnelPath,
  funnelShape,
  funnelShapeFrom,
  GLASS,
  inertia,
  INERTIA_STILL,
  stretchShape,
  morphAt,
  morphStart,
  BUTTON_DIM,
} from './morph'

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

describe('funnelShape (Fenster formt sich aus dem Knopf)', () => {
  const win = { left: 20, top: 60, width: 350, height: 240 }
  const btn = { left: 160, top: 8, width: 52, height: 36 }

  it('ist am Anfang genau das Fenster und am Ende genau der Knopf', () => {
    const a = funnelShape(0, win, btn, 20, 18)
    expect([a.top, a.bottom, a.topWidth, a.bottomWidth, a.topRadius]).toEqual([60, 300, 350, 350, 20])
    const b = funnelShape(1, win, btn, 20, 18)
    expect([b.top, b.bottom, b.topWidth, b.bottomWidth, b.bottomRadius]).toEqual([8, 44, 52, 52, 18])
    expect(b.topX).toBe(186)
    expect(b.bottomX).toBe(186)
  })

  it('hängt oben zuerst am Knopf und wird unten schneller schmal, als es hochläuft', () => {
    const f = funnelShape(0.6, win, btn, 20, 18)
    expect(f.top).toBeCloseTo(8, 0)
    expect(f.topWidth).toBeCloseTo(52, 0)
    // schmaler als auf dem halben Weg, aber noch nicht halb so hoch gelaufen
    expect(f.bottomWidth).toBeLessThan(350 - 0.6 * (350 - 52))
    expect(f.bottom).toBeGreaterThan(300 - 0.6 * (300 - 44))
  })

  it('wächst beim Überschwingen ein wenig über das Fenster hinaus und bleibt oben hängen', () => {
    const f = funnelShape(-0.1, win, btn, 20, 18, -0.1)
    expect(f.top).toBe(win.top)
    expect(f.topWidth).toBeGreaterThan(win.width)
    expect(f.bottom).toBeGreaterThan(win.top + win.height)
    expect(f.topX).toBe(win.left + win.width / 2)
  })

  it('läuft mit der Unterkante an einer eigenen Feder', () => {
    const slow = funnelShape(0.5, win, btn, 20, 18, 0.2)
    const fast = funnelShape(0.5, win, btn, 20, 18, 0.8)
    expect(slow.bottom).toBeGreaterThan(fast.bottom)
    expect(slow.top).toBe(fast.top)
  })

  it('zeichnet einen geschlossenen Umriss und setzt den Inhalt hinein', () => {
    const f = funnelShape(0.4, win, btn, 20, 18)
    const d = funnelPath(f, 8)
    expect(d.startsWith('M')).toBe(true)
    expect(d.endsWith('Z')).toBe(true)
    expect(d.split('L').length).toBe(18)
    const c = funnelContent(f)
    expect(c.top).toBe(f.top)
    expect(c.top + c.height).toBeCloseTo(f.bottom)
    expect(c.width).toBeLessThanOrEqual(Math.max(f.topWidth, f.bottomWidth))
  })
})

describe('fitIndex (Übergabe an den Knopf)', () => {
  const win = { left: 20, top: 60, width: 350, height: 240 }
  const btn = { left: 160, top: 8, width: 52, height: 36 }

  it('findet das erste Bild, in dem die Form genau der Knopf ist', () => {
    const shapes = [0, 0.5, 0.9, 1, 1].map((c) => funnelShape(c, win, btn, 20, 18))
    expect(fitIndex(shapes, btn)).toBe(3)
  })

  it('misst, wie weit die ganze Form zu ist, an der Kante, die am weitesten weg ist', () => {
    expect(shapeClosed(funnelShape(0, win, btn, 20, 18), win, btn)).toBe(0)
    expect(shapeClosed(funnelShape(1, win, btn, 20, 18), win, btn)).toBe(1)
    // die Oberkante ist schon am Knopf, die Unterkante noch nicht
    const half = funnelShape(0.7, win, btn, 20, 18, 0.5)
    expect(half.top).toBe(btn.top)
    expect(shapeClosed(half, win, btn)).toBeLessThan(0.5)
  })

  it('nimmt sonst das Bild, das dem Knopf am nächsten kommt', () => {
    const shapes = [0, 0.5, 0.9, 0.95, 0.9].map((c) => funnelShape(c, win, btn, 20, 18))
    expect(fitIndex(shapes, btn)).toBe(3)
  })
})

describe('restIndex (Übergabe an das Fenster)', () => {
  const win = { left: 20, top: 60, width: 350, height: 240 }
  const btn = { left: 160, top: 8, width: 52, height: 36 }

  it('übergibt erst, wenn die Form auch nach dem Überschwingen höchstens einen Viertelpixel neben dem Fenster liegt', () => {
    const shapes = [1, 0.5, -0.02, 0.01, 0, 0].map((c) => funnelShape(c, win, btn, 20, 18))
    expect(restIndex(shapes, win)).toBe(4)
  })

  it('fitIndex übergibt an den Knopf erst auf einen Viertelpixel genau', () => {
    const shapes = [0, 0.5, 0.995, 0.9999, 1].map((c) => funnelShape(c, win, btn, 20, 18))
    expect(fitIndex(shapes, btn)).toBe(3)
  })
})

describe('insetShape', () => {
  it('rückt Kanten, Breiten und Ecken um d nach innen', () => {
    const f = funnelShape(
      0,
      { left: 0, top: 10, width: 100, height: 50 },
      { left: 0, top: 0, width: 10, height: 10 },
      20,
      5,
    )
    const g = insetShape(f, 0.5)
    expect(g.top).toBe(10.5)
    expect(g.bottom).toBe(59.5)
    expect(g.topWidth).toBe(99)
    expect(g.topRadius).toBe(19.5)
    expect(g.topX).toBe(f.topX)
  })
})

describe('follow (Nachlaufen)', () => {
  it('hinkt hinterher, schwingt über und endet genau am Ziel', () => {
    const goal = Array.from({ length: 40 }, (_, i) => Math.min(1, i / 10))
    const got = follow(goal, 16)
    expect(got[5]).toBeLessThan(goal[5])
    expect(Math.max(...got)).toBeGreaterThan(1)
    expect(got.at(-1)).toBe(1)
  })
})

describe('funnelShapeFrom (Fenster über oder unter dem Knopf)', () => {
  const btn = { left: 20, top: 500, width: 350, height: 56 }
  const above = { left: 40, top: 80, width: 310, height: 260 }

  it('ist auch gespiegelt am Anfang das Fenster und am Ende der Knopf', () => {
    const a = funnelShapeFrom(0, above, btn, 20, 16, 0, GLASS)
    expect([a.top, a.bottom, a.topWidth, a.bottomWidth]).toEqual([80, 340, 310, 310])
    const b = funnelShapeFrom(1, above, btn, 20, 16, 1, GLASS)
    expect([b.top, b.bottom, b.topWidth, b.bottomWidth]).toEqual([500, 556, 350, 350])
  })

  it('hängt bei einem Fenster darüber unten am Knopf', () => {
    const f = funnelShapeFrom(0.7, above, btn, 20, 16, 0.7, GLASS)
    expect(Math.abs(f.bottom - 556)).toBeLessThan(Math.abs(f.top - 500))
  })

  it('rechnet bei einem Fenster darunter wie funnelShape', () => {
    const below = { left: 40, top: 600, width: 310, height: 200 }
    expect(funnelShapeFrom(0.4, below, btn, 20, 16)).toEqual(funnelShape(0.4, below, btn, 20, 16))
  })
})

describe('inertia und stretchShape (Tropfen)', () => {
  it('dehnt im Lauf, federt beim Anhalten gestaucht zurück und kommt zur Ruhe', () => {
    // 60 Schritte zu 4 ms mit 2 px/ms, dann 200 Schritte still
    const centers = Array.from({ length: 260 }, (_, i) => Math.min(i, 60) * 8)
    const d = inertia(centers, 4)
    expect(Math.max(...d.slice(0, 61))).toBeGreaterThan(0.08)
    expect(Math.min(...d.slice(60))).toBeLessThan(0)
    expect(Math.abs(d.at(-1)!)).toBeLessThan(0.005)
  })

  it('gerade gedämpft: dehnt im Lauf und hält ohne Zurückfedern an', () => {
    const centers = Array.from({ length: 260 }, (_, i) => Math.min(i, 60) * 8)
    const d = inertia(centers, 4, INERTIA_STILL)
    expect(Math.max(...d.slice(0, 61))).toBeGreaterThan(0.05)
    expect(Math.min(...d)).toBeGreaterThanOrEqual(0)
    expect(Math.abs(d.at(-1)!)).toBeLessThan(0.005)
  })

  it('bleibt in den Grenzen', () => {
    const d = inertia(
      Array.from({ length: 100 }, (_, i) => i * 400),
      4,
    )
    expect(Math.max(...d.map(Math.abs))).toBeLessThanOrEqual(0.15)
  })

  it('dehnt um die Mitte und macht die Form schmaler', () => {
    const f = funnelShape(
      0,
      { left: 0, top: 100, width: 200, height: 100 },
      { left: 0, top: 0, width: 50, height: 20 },
      10,
      10,
    )
    const g = stretchShape(f, 0.2)
    expect((g.top + g.bottom) / 2).toBeCloseTo(150)
    expect(g.bottom - g.top).toBeCloseTo(120)
    expect(g.topWidth).toBeLessThan(200)
    expect(stretchShape(f, 0)).toBe(f)
  })
})

describe('morphBands', () => {
  it('starke Geräte: 32 Bänder, kleine Fenster weniger', async () => {
    const { morphBands } = await import('./morph')
    expect(morphBands(600, 8, 8)).toBe(32)
    expect(morphBands(120, 8, 8)).toBe(10)
    expect(morphBands(40, 8, 8)).toBe(8)
  })
  it('schwache Geräte: höchstens 16', async () => {
    const { morphBands } = await import('./morph')
    expect(morphBands(600, 4, 8)).toBe(16)
    expect(morphBands(600, 8, 3)).toBe(16)
  })
})

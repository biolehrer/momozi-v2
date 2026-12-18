import { describe, expect, it } from 'vitest'
import { DROP, dropAttached, dropEnd, dropHalf, dropPath, dropShape, dropStretch, springStep } from './drop'

const size = { width: 150, height: 44, gap: 12 }

describe('dropShape', () => {
  it('ist ohne Zug nicht da', () => {
    const s = dropShape(0, size)
    expect(s.r).toBe(0)
    expect(dropPath(s, 300, 1, 50)).toBe('')
  })

  it('wölbt sich zuerst breit aus dem Rand: dort gut doppelt so hoch wie der Knopf, nach innen schnell schmaler', () => {
    const s = dropShape(0.4, size)
    expect(2 * dropHalf(s, 0.3)).toBeGreaterThan(2 * size.height)
    expect(dropHalf(s, 0.3)).toBeGreaterThan(dropHalf(s, 5))
  })

  it('hängt beim Lösen nur noch an einem dünnen Hals, der dann reißt', () => {
    const neck = (p: number) => {
      const s = dropShape(p, size)
      return Math.min(...Array.from({ length: 41 }, (_, i) => dropHalf(s, 0.3 + ((s.near + s.r - 0.3) * i) / 40)))
    }
    expect(neck(0.63)).toBeGreaterThan(0)
    expect(neck(0.63)).toBeLessThan(size.height / 3)
    expect(neck(0.7)).toBe(0)
  })

  it('ist gelöst eine Pille in voller Größe mit Abstand zum Rand', () => {
    const s = dropShape(1, size)
    expect(s.melt).toBe(0)
    expect(dropHalf(s, size.gap / 2)).toBe(0)
    expect(dropHalf(s, size.gap + size.width / 2)).toBeCloseTo(size.height / 2, 3)
    expect(dropEnd(s)).toBeCloseTo(size.gap + size.width)
  })

  it('löst sich, bevor der Zug zum Loslassen reicht', () => {
    expect(DROP.free).toBeLessThan(1)
    expect(dropHalf(dropShape(DROP.free, size), 1)).toBe(0)
  })

  it('wächst am linken Rand spiegelbildlich nach rechts', () => {
    const s = dropShape(1, size)
    const right = dropPath(s, 300, 1, 50)
    const left = dropPath(s, 0, -1, 50)
    const xs = (d: string) => [...d.matchAll(/(-?[\d.]+),/g)].map((m) => Number(m[1]))
    expect(Math.max(...xs(right))).toBeLessThanOrEqual(304)
    expect(Math.min(...xs(left))).toBeGreaterThanOrEqual(-4)
    expect(Math.max(...xs(left))).toBeCloseTo(size.gap + size.width, 0)
  })
})

describe('dropStretch', () => {
  const area = (s: { r: number; straight: number }) => Math.PI * s.r * s.r + 2 * s.r * s.straight

  it('macht die Pille länger und dünner, ohne Fläche zu gewinnen, und lässt ihre Mitte, wo sie ist', () => {
    const s = dropShape(0.8, size)
    const t = dropStretch(s, 20)
    expect(t.straight).toBeCloseTo(s.straight + 20)
    expect(t.r).toBeLessThan(s.r)
    expect(area(t)).toBeCloseTo(area(s), 6)
    expect(t.near + t.r + t.straight / 2).toBeCloseTo(s.near + s.r + s.straight / 2)
  })

  it('staucht höchstens bis zum Kreis und verschiebt auf Wunsch', () => {
    const s = dropShape(0.45, size)
    const t = dropStretch(s, -500, 6)
    expect(t.straight).toBe(0)
    expect(area(t)).toBeCloseTo(area(s), 6)
    expect(t.near + t.r).toBeCloseTo(s.near + s.r + s.straight / 2 + 6)
  })
})

describe('dropAttached', () => {
  it('hängt, bis der Hals reißt, danach nicht mehr', () => {
    expect(dropAttached(dropShape(0, size))).toBe(false)
    expect(dropAttached(dropShape(0.3, size))).toBe(true)
    expect(dropAttached(dropShape(0.63, size))).toBe(true)
    expect(dropAttached(dropShape(0.7, size))).toBe(false)
    expect(dropAttached(dropShape(1, size))).toBe(false)
  })
})

describe('springStep', () => {
  it('kommt am Ziel zur Ruhe und schwingt dabei leicht über', () => {
    let x = 0
    let v = 0
    let top = 0
    for (let i = 0; i < 120; i++) {
      ;({ x, v } = springStep(x, v, 1, 1 / 60))
      top = Math.max(top, x)
    }
    expect(x).toBeCloseTo(1, 3)
    expect(top).toBeGreaterThan(1)
    expect(top).toBeLessThan(1.15)
  })
})

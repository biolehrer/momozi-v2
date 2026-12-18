import { describe, expect, it } from 'vitest'
import { DROP, dropEnd, dropHalf, dropPath, dropShape, springStep } from './drop'

const size = { width: 150, height: 44, gap: 12 }

describe('dropShape', () => {
  it('ist ohne Zug nicht da', () => {
    const s = dropShape(0, size)
    expect(s.r).toBe(0)
    expect(dropPath(s, 300, 1, 50)).toBe('')
  })

  it('wölbt sich zuerst aus dem Rand: hängt dort gut doppelt so hoch an, wie der Knopf ist, und reicht nicht weit hinein', () => {
    const s = dropShape(0.4, size)
    expect(2 * dropHalf(s, 0)).toBeGreaterThan(2 * size.height)
    expect(dropHalf(s, 0.01)).toBeGreaterThan(dropHalf(s, 2))
    expect(dropEnd(s)).toBeLessThan(size.height)
  })

  it('hängt beim Lösen nur noch an einem dünnen Hals', () => {
    const s = dropShape(0.66, size)
    const neck = Math.min(...Array.from({ length: 20 }, (_, i) => dropHalf(s, (s.near * i) / 20)))
    expect(neck).toBeGreaterThan(0)
    expect(neck).toBeLessThan(s.r / 2)
  })

  it('ist gelöst eine Pille in voller Größe mit Abstand zum Rand', () => {
    const s = dropShape(1, size)
    expect(s.foot).toBe(0)
    expect(s.neck).toBe(0)
    expect(dropHalf(s, size.gap / 2)).toBe(0)
    expect(dropHalf(s, size.gap + size.width / 2)).toBeCloseTo(size.height / 2)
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

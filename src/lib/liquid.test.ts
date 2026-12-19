import { describe, expect, it } from 'vitest'
import { LIQUID, advance, pickIndex, restAt, resting, rubber, shapeOf, stretchFor, type Drop, type DropTarget } from './liquid'

/** den Tropfen in 60-Hz-Schritten laufen lassen, bis er ruht (höchstens `ms`) */
function run(b: Drop, t: DropTarget, ms = 3000) {
  const frames: Drop[] = [b]
  for (let i = 0; i < (ms / 1000) * 60 && !resting(b, t); i++) frames.push((b = advance(b, t, 1 / 60)))
  return frames
}

describe('liquid', () => {
  it('gleitet zum Ziel und kommt dort zur Ruhe', () => {
    const t = { x: 200, w: 80, lift: 0, held: false }
    const frames = run(restAt({ x: 40, w: 60 }), t)
    const end = frames.at(-1)!
    expect(resting(end, t)).toBe(true)
    expect(frames.length).toBeLessThan(120)
  })

  it('schwingt beim Gleiten leicht über das Ziel hinaus', () => {
    const t = { x: 200, w: 60, lift: 0, held: false }
    const max = Math.max(...run(restAt({ x: 40, w: 60 }), t).map((b) => b.x))
    expect(max).toBeGreaterThan(200.5)
    expect(max).toBeLessThan(230)
  })

  it('dehnt sich unterwegs und wird beim Bremsen kurz gestaucht (wabbelt)', () => {
    const t = { x: 300, w: 60, lift: 0, held: false }
    const d = run(restAt({ x: 0, w: 60 }), t).map((b) => b.d)
    expect(Math.max(...d)).toBeGreaterThan(1.1)
    expect(Math.min(...d)).toBeLessThan(0.97)
  })

  it('folgt am Finger straff', () => {
    const t = { x: 100, w: 60, lift: 1, held: true }
    let b = restAt({ x: 0, w: 60 })
    for (let i = 0; i < 12; i++) b = advance(b, t, 1 / 60)
    expect(Math.abs(b.x - 100)).toBeLessThan(5)
  })

  it('wächst angehoben und wird gedehnt flacher', () => {
    const lifted = shapeOf({ ...restAt({ x: 0, w: 50 }), lift: 1 }, 40)
    expect(lifted.w).toBeCloseTo(50 * (1 + LIQUID.grow))
    expect(lifted.h).toBeCloseTo(40 * (1 + LIQUID.grow))
    const long = shapeOf({ ...restAt({ x: 0, w: 50 }), d: 1.2 }, 40)
    expect(long.w).toBeGreaterThan(50)
    expect(long.h).toBeLessThan(40)
  })

  it('dehnt sich mit dem Tempo, aber begrenzt', () => {
    expect(stretchFor(0)).toBe(1)
    expect(stretchFor(-500)).toBe(stretchFor(500))
    expect(stretchFor(1e6)).toBe(1 + LIQUID.stretchMax)
  })

  it('gibt über die Enden hinaus nach wie ein Gummiband', () => {
    expect(rubber(50, 0, 100, 200)).toBe(50)
    const over = rubber(200, 0, 100, 200)
    expect(over).toBeGreaterThan(100)
    expect(over).toBeLessThan(160)
    expect(-rubber(-100, 0, 100, 200)).toBeCloseTo(rubber(200, 0, 100, 200) - 100)
  })

  it('rastet dort ein, wohin der Schwung trägt', () => {
    const centers = [50, 150, 250]
    expect(pickIndex(centers, 90, 0)).toBe(0)
    expect(pickIndex(centers, 90, 800)).toBe(1)
    expect(pickIndex(centers, 210, -900)).toBe(1)
    expect(pickIndex(centers, 400, 0)).toBe(2)
  })
})

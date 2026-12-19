import { describe, expect, it } from 'vitest'
import { LIQUID, advance, pickIndex, pressFor, restAt, resting, shapeOf, stretchFor, wallShift, type Drop, type DropTarget } from './liquid'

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

  it('prallt an der Wand ab und staucht sich dabei', () => {
    const t = { x: 200, w: 60, lift: 0, held: false, lo: 0, hi: 200 }
    const frames = run({ ...restAt({ x: 0, w: 60 }), v: 2500 }, t)
    expect(Math.max(...frames.map((b) => b.x))).toBeLessThanOrEqual(200)
    expect(Math.min(...frames.map((b) => b.d))).toBeLessThan(0.88)
    expect(resting(frames.at(-1)!, t)).toBe(true)
  })

  it('gegen die Wand gedrückt: gestaucht, die Kante bleibt an der Wand', () => {
    expect(pressFor(0, 60)).toBe(0)
    expect(pressFor(30, 60)).toBeGreaterThan(0)
    expect(pressFor(-30, 60)).toBeLessThan(0)
    expect(pressFor(1e6, 60)).toBeLessThanOrEqual(LIQUID.squashMax)
    const t = { x: 200, w: 60, lift: 1, held: true, hi: 200, press: pressFor(60, 60) }
    let b = restAt({ x: 200, w: 60 })
    for (let i = 0; i < 90; i++) b = advance(b, t, 1 / 60)
    expect(b.d).toBeLessThan(0.9)
    expect(b.x).toBe(200)
    // gestaucht (schmaler gezeichnet) rückt er zur Wand, angehoben (breiter) nach innen
    expect(wallShift(b, t, 60 * b.d, 60)).toBeGreaterThan(0)
    expect(wallShift(b, t, 75, 60)).toBeCloseTo(-7.5)
    expect(wallShift(restAt({ x: 100, w: 60 }), t, 75, 60)).toBe(0)
  })

  it('rastet dort ein, wohin der Schwung trägt', () => {
    const centers = [50, 150, 250]
    expect(pickIndex(centers, 90, 0)).toBe(0)
    expect(pickIndex(centers, 90, 800)).toBe(1)
    expect(pickIndex(centers, 210, -900)).toBe(1)
    expect(pickIndex(centers, 400, 0)).toBe(2)
  })
})

describe('Lupe und Leiste', () => {
  it('vergrößert mitten unter dem Tropfen am stärksten, am Rand nicht mehr', async () => {
    const { lensScale, LENS } = await import('./liquid')
    expect(lensScale(0, 40, 1)).toBeCloseTo(1 + LENS)
    expect(lensScale(20, 40, 1)).toBeGreaterThan(1)
    expect(lensScale(20, 40, 1)).toBeLessThan(1 + LENS)
    expect(lensScale(40, 40, 1)).toBe(1)
    expect(lensScale(0, 40, 0)).toBe(1)
  })

  it('gedrückt etwas größer, über das Ende gezogen in diese Richtung gedehnt', async () => {
    const { frameStretch } = await import('./liquid')
    const rest = frameStretch(0, 300, 0)
    expect(rest).toEqual({ sx: 1, sy: 1, anchor: 'center' })
    expect(frameStretch(0, 300, 1).sx).toBeCloseTo(1.015)
    const right = frameStretch(30, 300, 1)
    expect(right.anchor).toBe('left')
    expect(right.sx).toBeGreaterThan(1.015)
    expect(right.sy).toBeLessThan(right.sx)
    expect(frameStretch(-1000, 300, 1).sx).toBeCloseTo(1.135)
    expect(frameStretch(-30, 300, 1).anchor).toBe('right')
  })
})

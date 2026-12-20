import { describe, expect, it } from 'vitest'
import { SHOCK, shockAt, shockDuration, shockPath, shockStrength } from './shock'

describe('Stoßwelle', () => {
  it('beginnt an der Wand und läuft nach innen', () => {
    const peak = (age: number) => {
      let best = 0
      for (let u = 0; u <= 1; u += 0.01) if (shockAt(u, age, 1) > shockAt(best, age, 1)) best = u
      return best
    }
    expect(peak(0.02)).toBeLessThan(0.15)
    expect(peak(SHOCK.travel / 2)).toBeCloseTo(0.5, 1)
    expect(peak(SHOCK.travel * 0.9)).toBeGreaterThan(0.8)
  })

  it('ist an der Wand stärker als innen und verebbt', () => {
    const atWall = shockAt(SHOCK.rise / SHOCK.travel, SHOCK.rise, 1)
    const inside = shockAt(1, SHOCK.travel, 1)
    expect(atWall).toBeGreaterThan(inside * 3)
    expect(shockAt(0.5, shockDuration() + 0.01, 1)).toBe(0)
    expect(shockAt(0.5, 0.1, 0)).toBe(0)
  })

  it('folgt der Stärke des Stoßes', () => {
    expect(shockStrength(0)).toBe(0)
    expect(shockStrength(-SHOCK.full * 2)).toBe(1)
    expect(shockAt(0.2, 0.05, 0.5)).toBeCloseTo(shockAt(0.2, 0.05, 1) / 2)
  })

  it('zeichnet in Ruhe den gewöhnlichen Umriss, im Wulst ragt er hinaus', () => {
    const ys = (d: string) => [...d.matchAll(/(-?[\d.]+) (-?[\d.]+)/g)].map((m) => Number(m[2]))
    const calm = ys(shockPath(80, 32, 16, 1, 1, 1))
    expect(Math.min(...calm)).toBeCloseTo(0)
    expect(Math.max(...calm)).toBeCloseTo(32)
    const hit = ys(shockPath(80, 32, 16, 1, 0.05, 1))
    expect(Math.min(...hit)).toBeLessThan(-3)
    expect(Math.max(...hit)).toBeGreaterThan(35)
  })

  it('läuft am senkrechten Tropfen von oben oder unten, er wölbt sich links und rechts', () => {
    const pts = (d: string) => [...d.matchAll(/(-?[\d.]+) (-?[\d.]+)/g)].map((m) => [m[1], m[2]])
    const flat = pts(shockPath(80, 32, 16, 1, 0.05, 1))
    const upright = pts(shockPath(80, 32, 16, 1, 0.05, 1, true))
    // derselbe Umriss, nur gekippt: x und y vertauscht
    expect(upright).toEqual(flat.map(([x, y]) => [y, x]))
  })

  it('wölbt einen dicken Tropfen nicht weiter als einen mit der größten vollen Dicke', () => {
    const ys = (d: string) => [...d.matchAll(/(-?[\d.]+) (-?[\d.]+)/g)].map((m) => Number(m[2]))
    const bulge = (h: number) => Math.max(...ys(shockPath(300, h, 12, 1, 0.05, 1))) - h
    expect(bulge(2 * SHOCK.thick)).toBeGreaterThan(5)
    expect(bulge(200)).toBeCloseTo(bulge(2 * SHOCK.thick), 0)
  })
})

describe('Schatten am Wulst', () => {
  it('übersetzt box-shadow in drop-shadow, ohne Ringe', async () => {
    const { dropShadowOf } = await import('./shock')
    expect(dropShadowOf('none')).toBe('')
    expect(dropShadowOf('rgba(60, 42, 20, 0.14) 0px 1px 3px 0px')).toBe('drop-shadow(0px 1px 1.5px rgba(60, 42, 20, 0.14))')
    expect(dropShadowOf('rgba(0, 0, 0, 0.3) 0px 1px 4px 0px, rgba(0, 0, 0, 0.06) 0px 0px 0px 1px')).toBe(
      'drop-shadow(0px 1px 2px rgba(0, 0, 0, 0.3))',
    )
  })
})

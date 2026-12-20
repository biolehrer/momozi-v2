import { describe, expect, it } from 'vitest'
import { BOUNCY, CALM, SNAPPY, exitEase, outEase, settle, springAt } from './motion'

describe('Federn', () => {
  it('beginnen bei 0 und enden genau bei 1', () => {
    for (const s of [CALM, SNAPPY, BOUNCY]) {
      expect(s.ease(0)).toBeCloseTo(0, 5)
      expect(s.ease(1)).toBe(1)
    }
  })
  it('kommen ohne Ruck zur Ruhe: der letzte Schritt ist der kleinste', () => {
    for (const s of [CALM, SNAPPY, BOUNCY]) {
      const n = Math.round(s.ms / (1000 / 60))
      const at = Array.from({ length: n + 1 }, (_, i) => s.ease(i / n))
      const steps = at.slice(1).map((v, i) => Math.abs(v - at[i]))
      expect(steps.at(-1)!).toBeLessThan(0.002)
      expect(steps.at(-1)!).toBeLessThanOrEqual(steps.at(-2)!)
    }
  })
  it('ruhig schwingt nicht über, straff kaum, verspielt sichtbar', () => {
    const peak = (e: (p: number) => number) => Math.max(...Array.from({ length: 201 }, (_, i) => e(i / 200)))
    expect(peak(CALM.ease)).toBeLessThanOrEqual(1)
    expect(peak(SNAPPY.ease)).toBeGreaterThan(1.01)
    expect(peak(SNAPPY.ease)).toBeLessThan(1.05)
    expect(peak(BOUNCY.ease)).toBeGreaterThan(1.04)
  })
  it('Kommen dauert länger als Gehen (0,3–0,6 s gegen 0,18 s)', () => {
    expect(CALM.ms).toBeGreaterThanOrEqual(300)
    expect(CALM.ms).toBeLessThanOrEqual(600)
    expect(settle(0.4, 0)).toBeCloseTo(CALM.ms / 1000, 2)
  })
  it('kritisch gedämpfte Feder nähert sich 1 ohne zu schwingen', () => {
    const x = springAt(0.4, 0)
    let prev = 0
    for (let t = 0; t < 1; t += 0.01) {
      expect(x(t)).toBeGreaterThanOrEqual(prev)
      prev = x(t)
    }
  })
})

describe('Gehen', () => {
  it('beschleunigt', () => {
    expect(exitEase(0)).toBe(0)
    expect(exitEase(1)).toBe(1)
    expect(exitEase(0.5)).toBeLessThan(0.5)
  })
  it('gespiegelt für Svelte-Übergänge hinaus', () => {
    const e = outEase(exitEase)
    expect(e(0)).toBe(0)
    expect(e(1)).toBe(1)
    expect(e(0.5)).toBeGreaterThan(0.5)
  })
})

import { describe, expect, it } from 'vitest'
import { FOLD_EASE, bezier, foldFade, foldMs, foldSteps } from './disclose'

describe('Aufklappen', () => {
  it('rechnet cubic-bezier wie CSS', () => {
    const ease = bezier(0.25, 0.1, 0.25, 1)
    expect(ease(0)).toBe(0)
    expect(ease(1)).toBe(1)
    // Wert von CSS „ease“ bei der Hälfte
    expect(ease(0.5)).toBeCloseTo(0.8024, 3)
    const linear = bezier(0, 0, 1, 1)
    for (const p of [0.1, 0.37, 0.8]) expect(linear(p)).toBeCloseTo(p, 4)
  })

  it('Höhe beginnt sanft, schwingt nicht über und kommt ohne Ruck an', () => {
    const at = foldSteps(0, 1, 500)
    const steps = at.slice(1).map((v, i) => v - at[i])
    expect(Math.min(...steps)).toBeGreaterThanOrEqual(0)
    expect(Math.max(...at)).toBeLessThanOrEqual(1)
    expect(at.at(-1)).toBe(1)
    // kein Sprung im ersten Bild, ausrollend im letzten
    expect(steps[0]).toBeLessThan(0.01)
    expect(steps.at(-1)!).toBeLessThan(0.005)
    expect(FOLD_EASE(0.5)).toBeGreaterThan(0.5)
  })

  it('Zuklappen: Inhalt ist zügig ganz fort, lange bevor die Höhe zu ist', () => {
    expect(foldFade(1)).toBe(1)
    expect(foldFade(0.55)).toBe(0)
    expect(foldFade(0)).toBe(0)
    // t läuft von 1 nach 0; nach 40 % der Zeit ist nichts mehr zu sehen
    const back = foldSteps(1, 0, 400)
    expect(foldFade(back[Math.round(back.length * 0.4)])).toBe(0)
  })

  it('Dauer: kleine Bereiche zügig, große länger, nie träge; Zuklappen kürzer', () => {
    expect(foldMs(30, true)).toBeLessThan(foldMs(400, true))
    expect(foldMs(5000, true)).toBe(560)
    expect(foldMs(200, false)).toBeLessThan(foldMs(200, true))
  })
})

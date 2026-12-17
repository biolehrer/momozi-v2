import { describe, expect, it } from 'vitest'
import { MAX_SPEED, bounceAt, impactSpeed, rubberband } from './edge-bounce'

describe('rubberband', () => {
  it('gibt anfangs fast voll nach, dann immer weniger', () => {
    expect(rubberband(0, 800)).toBe(0)
    expect(rubberband(-20, 800)).toBe(0)
    const a = rubberband(20, 800)
    const b = rubberband(200, 800)
    expect(a).toBeGreaterThan(10)
    expect(a).toBeLessThan(20)
    expect(b).toBeLessThan(200 * 0.55)
    expect(rubberband(400, 800) - rubberband(200, 800)).toBeLessThan(b - rubberband(0, 800))
  })
  it('bleibt unter der Bildschirmhöhe', () => {
    expect(rubberband(1e6, 800)).toBeLessThan(800)
  })
})

describe('bounceAt', () => {
  it('federt vom Ausschlag ohne Überschwingen zurück', () => {
    expect(bounceAt(60, 0, 0)).toBe(60)
    let last = 60
    for (let t = 0.02; t < 1; t += 0.02) {
      const x = bounceAt(60, 0, t)
      expect(x).toBeGreaterThanOrEqual(0)
      expect(x).toBeLessThanOrEqual(last)
      last = x
    }
    expect(bounceAt(60, 0, 0.6)).toBeLessThan(0.5)
  })
  it('schwingt mit Schwung einmal hinaus und kommt zurück', () => {
    const peak = Math.max(...Array.from({ length: 50 }, (_, i) => bounceAt(0, MAX_SPEED, i / 100)))
    expect(peak).toBeGreaterThan(30)
    expect(peak).toBeLessThan(50)
    expect(Math.abs(bounceAt(0, MAX_SPEED, 0.7))).toBeLessThan(0.5)
    expect(bounceAt(0, -MAX_SPEED, 0.05)).toBeLessThan(0)
  })
})

describe('impactSpeed', () => {
  it('langsames Auslaufen gibt keinen Ausschlag, schnelles höchstens MAX_SPEED', () => {
    expect(impactSpeed(0.1)).toBe(0)
    expect(impactSpeed(-1)).toBe(1000)
    expect(impactSpeed(9)).toBe(MAX_SPEED)
  })
})

import { describe, expect, it } from 'vitest'
import { AWAY_SIDE, AWAY_UP, awayGoes, awayOffset } from './swipe-away.ts'

describe('awayOffset', () => {
  it('folgt nach oben und zur Seite ganz', () => {
    expect(awayOffset(-30, -20)).toEqual({ x: -30, y: -20 })
  })
  it('gibt nach unten nur gedämpft und begrenzt nach', () => {
    expect(awayOffset(0, 40).y).toBeLessThan(16)
    expect(awayOffset(0, 400).y).toBeLessThan(16)
  })
})

describe('awayGoes', () => {
  it('weit genug nach oben oder zur Seite geht er auch langsam', () => {
    expect(awayGoes(0, -AWAY_UP, 0, 0)).toBe(true)
    expect(awayGoes(AWAY_SIDE, 0, 0, 0)).toBe(true)
  })
  it('ein kurzer, schneller Wisch genügt', () => {
    expect(awayGoes(0, -14, 0, -0.8)).toBe(true)
    expect(awayGoes(-30, 0, -0.9, 0)).toBe(true)
  })
  it('kurz und langsam oder nach unten federt er zurück', () => {
    expect(awayGoes(0, -14, 0, -0.1)).toBe(false)
    expect(awayGoes(0, 30, 0, 1)).toBe(false)
    expect(awayGoes(40, 0, -0.9, 0)).toBe(false)
  })
})

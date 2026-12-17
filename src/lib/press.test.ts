import { describe, expect, it } from 'vitest'
import { MOVE_SLOP, PRESS_DELAY, TAP_SHOW, movedAway } from './press'

describe('Druckzustand', () => {
  it('kleines Zucken bleibt ein Tippen, weiteres Wandern beendet den Druck', () => {
    expect(movedAway(0, 0)).toBe(false)
    expect(movedAway(6, 6)).toBe(false)
    expect(movedAway(MOVE_SLOP + 1, 0)).toBe(true)
    expect(movedAway(0, -(MOVE_SLOP + 1))).toBe(true)
  })
  it('Finger wartet kurz, ein schneller Tipp bleibt trotzdem sichtbar', () => {
    expect(PRESS_DELAY).toBeLessThan(100)
    expect(TAP_SHOW).toBeGreaterThanOrEqual(PRESS_DELAY)
  })
})

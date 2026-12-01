import { describe, expect, it } from 'vitest'
import { MIN_CHAR_MS, WORD_MS, charBudget, paceMs, strokePace } from './stroke-pace'

describe('charBudget', () => {
  it('teilt die Zeit des Wortes auf seine Zeichen auf, mit einer Untergrenze je Zeichen', () => {
    expect(charBudget(1)).toBe(WORD_MS)
    expect(charBudget(2)).toBe(WORD_MS / 2)
    expect(charBudget(3)).toBe(MIN_CHAR_MS)
    expect(charBudget(0)).toBe(WORD_MS)
  })
})

describe('strokePace', () => {
  it('trifft die vorgesehene Zeit bei üblichen Strichzahlen', () => {
    for (const [strokes, budget] of [
      [6, 1500],
      [7, 750],
      [12, 750],
      [9, 600],
    ]) {
      expect(Math.abs(paceMs(strokes, strokePace(strokes, budget)) - budget)).toBeLessThan(budget * 0.05)
    }
  })

  it('bleibt bei sehr wenigen oder sehr vielen Strichen in vernünftigen Grenzen', () => {
    expect(strokePace(1, 1500).speed).toBe(1.5)
    expect(strokePace(30, 600).speed).toBe(12)
    expect(strokePace(0, 1500).speed).toBeGreaterThan(0)
  })
})

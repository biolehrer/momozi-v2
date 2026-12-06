import { describe, expect, it } from 'vitest'
import { canMaster, MASTERY_MAX_ERRORS, masteryErrors, masteryFailed, readMastered } from './mastery'

describe('Meisterprüfung', () => {
  it('zählt Fehler und ist mit einem Fehler zu viel vorbei', () => {
    expect(masteryErrors({ correct: 10, answered: 10 })).toBe(0)
    expect(masteryErrors({ correct: 7, answered: 10 })).toBe(3)
    expect(masteryFailed({ correct: 10 - MASTERY_MAX_ERRORS, answered: 10 })).toBe(false)
    expect(masteryFailed({ correct: 9 - MASTERY_MAX_ERRORS, answered: 10 })).toBe(true)
  })

  it('lässt sich erst mit dem Siegel der Rolle ablegen, im Testmodus immer', () => {
    const sealed = new Set(['u1'])
    expect(canMaster('u1', sealed)).toBe(true)
    expect(canMaster('u2', sealed)).toBe(false)
    expect(canMaster('u2', sealed, true)).toBe(true)
  })

  it('liest gemeisterte Rollen aus dem Speicher, Ungültiges fällt weg', () => {
    expect([...readMastered({ u1: 5, u2: 'x', u3: Number.NaN, u4: 7 })]).toEqual([
      ['u1', 5],
      ['u4', 7],
    ])
    for (const bad of [undefined, null, 3, 'u1', ['u1']]) expect(readMastered(bad).size).toBe(0)
  })
})

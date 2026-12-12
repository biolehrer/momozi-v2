import { describe, expect, it } from 'vitest'
import type { PathLesson, PathStep } from '../content'
import {
  enough,
  needed,
  PLACEMENT_TASKS,
  placementMinutes,
  placementResult,
  skippedAnswers,
  skippedRange,
  skippedUnits,
  skippedWords,
  tasksPerUnit,
  unitLabel,
  unitStart,
} from './placement'

/** kleiner Pfad: Einheit 1 mit zwei Lektionen und Training, Einheit 2 mit Lektion und Test, Einheit 3, Einheit 4 */
const step = (id: string, unit: number, kind: PathStep['kind'] = 'neu') =>
  ({ id, kind, unitId: `u${unit}`, unitNumber: unit, unitTitle: `Einheit ${unit}`, level: 1 }) as unknown as PathStep
const STEPS: PathStep[] = [
  step('l1', 1),
  step('l2', 1),
  step('tr1', 1, 'training'),
  step('l3', 2),
  step('w2', 2, 'wiederholung'),
  step('l4', 3),
  step('st3', 3, 'geschichte'),
  step('l5', 4),
]

describe('Vorspringen', () => {
  it('Aufgaben je Einheit: bis zu sechs, zusammen höchstens etwa zwanzig, mindestens zwei', () => {
    expect(tasksPerUnit(1)).toBe(6)
    expect(tasksPerUnit(3)).toBe(6)
    expect(tasksPerUnit(4)).toBe(5)
    expect(tasksPerUnit(5)).toBe(4)
    expect(tasksPerUnit(6)).toBe(3)
    expect(tasksPerUnit(7) * 7).toBeLessThanOrEqual(PLACEMENT_TASKS + 1)
    expect(tasksPerUnit(15)).toBe(2)
  })

  it('Anfang einer Einheit im Pfad', () => {
    expect(unitStart(STEPS, 'u3')).toBe(5)
    expect(unitStart(STEPS, 'u9')).toBe(-1)
    expect(unitStart(STEPS, undefined)).toBe(-1)
  })

  it('übersprungen werden die offenen Lektionen bis vor die Zieleinheit, je Einheit', () => {
    const units = skippedUnits(STEPS, new Set(['l1']), 1, 'u4')
    expect(units.map((u) => [u.id, u.lessons.map((l) => l.id)])).toEqual([
      ['u1', ['l2']],
      ['u2', ['l3', 'w2']],
      ['u3', ['l4']],
    ])
    // Einheit ohne offene Lektion fällt weg
    expect(skippedUnits(STEPS, new Set(['l1', 'l2']), 2, 'u3').map((u) => u.id)).toEqual(['u2'])
    // Ziel liegt nicht hinter dem nächsten Schritt
    expect(skippedUnits(STEPS, new Set(), 3, 'u2')).toEqual([])
    expect(skippedUnits(STEPS, new Set(), -1, 'u4')).toEqual([])
  })

  it('80 % genau rechnen', () => {
    expect(enough(12, 15)).toBe(true)
    expect(enough(11, 15)).toBe(false)
    expect(enough(32, 40)).toBe(true)
    expect(enough(3, 4)).toBe(false)
    expect(enough(4, 4)).toBe(true)
    expect(needed(20)).toBe(16)
    expect(needed(6)).toBe(5)
  })

  it('Auswertung: bestanden ab 80 %, sonst Empfehlung der ersten schwachen Einheit', () => {
    const units = [
      { id: 'u1', number: 1, level: 1, title: 'Begrüßen' },
      { id: 'u2', number: 2, level: 1, title: 'Familie' },
      { id: 'u3', number: 3, level: 1, title: 'Essen' },
    ]
    const unitOf = new Map([
      ['w:a', 'u1'],
      ['s:a', 'u1'],
      ['w:b', 'u2'],
      ['s:b', 'u2'],
      ['w:c', 'u3'],
      ['s:c', 'u3'],
    ])
    const all = Object.fromEntries([...unitOf.keys()].map((k) => [k, true]))
    expect(placementResult(all, unitOf, units)).toMatchObject({ correct: 6, total: 6, passed: true })
    expect(placementResult(all, unitOf, units).suggest).toBeUndefined()
    const weak = { ...all, 'w:b': false, 's:c': false }
    const r = placementResult(weak, unitOf, units)
    expect(r).toMatchObject({ correct: 4, total: 6, passed: false, suggest: 'u2' })
    expect(r.units.map((u) => [u.id, u.correct, u.total])).toEqual([
      ['u1', 2, 2],
      ['u2', 1, 2],
      ['u3', 1, 2],
    ])
    // nicht beantwortet zählt als falsch; Einheiten ohne Aufgabe fehlen in der Auswertung
    const partial = placementResult({ 'w:a': true }, new Map([['w:a', 'u1'], ['s:a', 'u1']]), units)
    expect(partial).toMatchObject({ correct: 1, total: 2, passed: false, suggest: 'u1' })
    expect(partial.units.map((u) => u.id)).toEqual(['u1'])
    expect(placementResult({}, new Map(), units)).toMatchObject({ total: 0, passed: false })
  })

  it('beim Sprung in die Lernkartei: nur Antworten aus übersprungenen Einheiten', () => {
    const units = [{ id: 'u1' }, { id: 'u2' }, { id: 'u3' }]
    const unitOf = new Map([
      ['w:a', 'u1'],
      ['w:b', 'u2'],
      ['w:c', 'u3'],
    ])
    const first = { 'w:a': true, 'w:b': false, 'w:c': true }
    // Sprung hinter alle abgefragten Einheiten: alles
    expect(skippedAnswers(first, unitOf, units, 'u4')).toEqual(first)
    // Sprung zur empfohlenen Einheit u2: nur u1 übersprungen
    expect(skippedAnswers(first, unitOf, units, 'u2')).toEqual({ 'w:a': true })
    expect(skippedAnswers(first, unitOf, units, 'u1')).toEqual({})
  })

  it('Dauer grob in Minuten', () => {
    expect(placementMinutes(0)).toBe(1)
    expect(placementMinutes(20)).toBe(4)
  })
})

describe('Sprung über Stufen hinweg', () => {
  it('nennt Einheiten einer anderen Stufe mit ihrer Stufe', () => {
    expect(unitLabel({ number: 3, level: 1 }, 1)).toBe('Einheit 3')
    expect(unitLabel({ number: 1, level: 2 }, 1)).toBe('HSK 2, Einheit 1')
  })

  it('fasst die übersprungenen Einheiten je Stufe zusammen', () => {
    const u = (level: number, ...numbers: number[]) => numbers.map((number) => ({ number, level }))
    expect(skippedRange(u(1, 2), 1)).toBe('Einheit 2')
    expect(skippedRange(u(1, 2, 3), 1)).toBe('Einheit 2 und 3')
    expect(skippedRange(u(1, 1, 2, 3, 4), 1)).toBe('Einheit 1 bis 4')
    expect(skippedRange([...u(1, 3, 4, 5, 6, 7, 8), ...u(2, 1)], 1)).toBe('HSK 1, Einheit 3 bis 8, und HSK 2, Einheit 1')
    expect(skippedRange([...u(1, 8), ...u(2, 1, 2, 3), ...u(3, 1)], 1)).toBe('HSK 1, Einheit 8, HSK 2, Einheit 1 bis 3, und HSK 3, Einheit 1')
    expect(skippedRange(u(2, 1, 2), 1)).toBe('HSK 2, Einheit 1 und 2')
    // Sprung zu HSK 2: Die Stufe des Ziels zählt, sonst läse man „Einheit 1 bis 8“ als Einheiten von HSK 2
    expect(skippedRange(u(1, 1, 2, 3, 4, 5, 6, 7, 8), 2)).toBe('HSK 1, Einheit 1 bis 8')
  })

  it('übersprungene Wörter in Pfad-Reihenfolge, ohne die Einheiten ab dem Ziel', () => {
    const lesson = (words: string[], extra?: string[]) => ({ words, ...(extra ? { extra } : {}) }) as unknown as PathLesson
    const units = [
      { id: 'u1', lessons: [lesson(['好|hao3']), lesson(['你|ni3'], ['丽娜|li4 na4'])] },
      { id: 'u2', lessons: [lesson(['八|ba1'])] },
    ]
    expect(skippedWords(units, 'u3')).toEqual(['w:好|hao3', 'w:你|ni3', 'w:丽娜|li4 na4', 'w:八|ba1'])
    expect(skippedWords(units, 'u2')).toEqual(['w:好|hao3', 'w:你|ni3', 'w:丽娜|li4 na4'])
  })
})

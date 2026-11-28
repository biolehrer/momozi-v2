import { describe, expect, it } from 'vitest'
import { daysUntilDue, isDue, MAX_BOX, pickForReview, rememberResult, type MemoryItem } from './memory'

// Zeitzone Europe/Berlin (vitest.config.ts)
const at = (d: number, h = 20) => new Date(2026, 10, d, h, 0).getTime()

describe('rememberResult', () => {
  it('neu und richtig: morgen ab Tagesbeginn wieder fällig', () => {
    const m = rememberResult(undefined, 'w:你|ni3', true, at(10))
    expect(m).toMatchObject({ box: 1, seen: 1, wrong: 0, last: at(10) })
    expect(m.due).toBe(new Date(2026, 10, 11, 0, 0).getTime())
    expect(isDue(m, at(11, 7))).toBe(true)
    expect(isDue(m, at(10, 23))).toBe(false)
  })

  it('neu und falsch: sofort wieder fällig', () => {
    const m = rememberResult(undefined, 'w:你|ni3', false, at(10))
    expect(m).toMatchObject({ box: 0, wrong: 1, due: at(10) })
  })

  it('Abstände wachsen, Fehler werfen zwei Fächer zurück', () => {
    let m = rememberResult(undefined, 'x', true, at(1))
    m = rememberResult(m, 'x', true, at(2))
    m = rememberResult(m, 'x', true, at(4))
    expect(m.box).toBe(3)
    expect(daysUntilDue(m, at(4))).toBe(4)
    m = rememberResult(m, 'x', false, at(8))
    expect(m.box).toBe(1)
    expect(m.wrong).toBe(1)
    expect(m.seen).toBe(4)
  })

  it('oberstes Fach bleibt oberstes Fach', () => {
    let m: MemoryItem | undefined
    for (let i = 0; i < 20; i++) m = rememberResult(m, 'x', true, at(1))
    expect(m!.box).toBe(MAX_BOX)
  })
})

describe('pickForReview', () => {
  const item = (id: string, box: number, due: number, wrong = 0): MemoryItem => ({ id, box, due, seen: 1, wrong, last: 0 })

  it('fällige zuerst, unsichere vor sicheren, Fehler zuerst', () => {
    const items = [item('a', 3, at(1)), item('b', 1, at(2)), item('c', 1, at(3), 2), item('d', 0, at(30))]
    expect(pickForReview(items, 3, at(10)).map((i) => i.id)).toEqual(['c', 'b', 'a'])
  })

  it('füllt mit den schwächsten noch nicht fälligen auf – oder nicht', () => {
    const items = [item('a', 3, at(1)), item('d', 0, at(30)), item('e', 2, at(30))]
    expect(pickForReview(items, 3, at(10)).map((i) => i.id)).toEqual(['a', 'd', 'e'])
    expect(pickForReview(items, 3, at(10), false).map((i) => i.id)).toEqual(['a'])
  })
})

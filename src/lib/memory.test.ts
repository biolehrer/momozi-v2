import { describe, expect, it } from 'vitest'
import { daysUntilDue, dueSummary, isDue, isSecure, MAX_BOX, pickForReview, rememberResult, runOf, type MemoryItem } from './memory'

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

describe('richtige Runden in Folge und sicher gelernt', () => {
  it('jede richtige Runde zählt weiter, ein Fehler setzt auf 0', () => {
    let m = rememberResult(undefined, 'w:你|ni3', true, at(1))
    m = rememberResult(m, 'w:你|ni3', true, at(2))
    expect(m.run).toBe(2)
    m = rememberResult(m, 'w:你|ni3', false, at(3))
    expect(m.run).toBe(0)
    m = rememberResult(m, 'w:你|ni3', true, at(4))
    expect(m.run).toBe(1)
  })

  it('Einträge von vor dem Feld: so viele richtige Runden, wie das Fach hoch ist', () => {
    const old: MemoryItem = { id: 'w:好|hao3', box: 4, due: at(1), seen: 5, wrong: 1, last: at(1) }
    expect(runOf(old)).toBe(4)
    expect(rememberResult(old, old.id, true, at(2)).run).toBe(5)
  })

  it('sicher ab Fach 3, also nach drei richtigen Runden ohne Fehler', () => {
    let m: MemoryItem | undefined
    expect(isSecure(m)).toBe(false)
    for (const d of [1, 2, 4]) {
      expect(isSecure(m)).toBe(false)
      m = rememberResult(m, 'x', true, at(d))
    }
    expect(m!.box).toBe(3)
    expect(isSecure(m)).toBe(true)
  })

  it('nach einem Fehler nicht mehr sicher, erst nach der nächsten richtigen Runde wieder (wenn das Fach reicht)', () => {
    let m: MemoryItem = { id: 'x', box: 6, due: at(1), seen: 6, wrong: 0, last: at(1), run: 6 }
    expect(isSecure(m)).toBe(true)
    m = rememberResult(m, 'x', false, at(2))
    expect(m.box).toBe(4)
    expect(isSecure(m)).toBe(false)
    m = rememberResult(m, 'x', true, at(3))
    expect(isSecure(m)).toBe(true)

    // aus Fach 3 fällt ein Fehler auf Fach 1: zwei richtige Runden bis Fach 3
    let n: MemoryItem = { id: 'y', box: 3, due: at(1), seen: 3, wrong: 0, last: at(1), run: 3 }
    n = rememberResult(n, 'y', false, at(2))
    n = rememberResult(n, 'y', true, at(3))
    expect(isSecure(n)).toBe(false)
    n = rememberResult(n, 'y', true, at(4))
    expect(isSecure(n)).toBe(true)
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

describe('dueSummary', () => {
  const item = (id: string, due: number): MemoryItem => ({ id, box: 1, due, seen: 1, wrong: 0, last: 0 })

  it('leere Kartei: nichts fällig, nichts wartet', () => {
    expect(dueSummary([], at(10))).toEqual({ words: 0, sentences: 0, nextInDays: null })
  })

  it('zählt fällige Wörter und Sätze getrennt und nennt das nächste noch nicht fällige', () => {
    const now = at(10)
    const tomorrow = rememberResult(undefined, 'w:明天', true, now).due
    const inFour = rememberResult(rememberResult(rememberResult(undefined, 's:x', true, now), 's:x', true, now), 's:x', true, now).due
    const items = [item('w:你好', now - 1), item('w:好', now), item('s:h1-001', at(2)), item('w:明天', tomorrow), item('s:x', inFour)]
    expect(dueSummary(items, now)).toEqual({ words: 2, sentences: 1, nextInDays: 1 })
    expect(dueSummary(items.slice(4), now)).toEqual({ words: 0, sentences: 0, nextInDays: 4 })
  })
})

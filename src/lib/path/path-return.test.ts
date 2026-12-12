import { describe, expect, it } from 'vitest'
import { MEMO_MAX_AGE_MS, NO_CHANGES, decodePath, encodePath, hasChanges, momoStartIndex, pathChanges, returnTimeline, type PathSnapshot } from './path-return'

const snap = (parts: [string, number][], reached: string[], done: string[]): PathSnapshot => ({
  parts: new Map(parts),
  reached: new Set(reached),
  done: new Set(done),
})

describe('pathChanges', () => {
  it('bleibt beim ersten Öffnen still', () => {
    expect(pathChanges(null, snap([['l1', 1]], ['l1'], []), 'l1')).toBe(NO_CHANGES)
  })

  it('ein Teil mehr: nur der Ring füllt sich', () => {
    const c = pathChanges(snap([['l1', 1]], ['l1'], []), snap([['l1', 2]], ['l1'], []), 'l1')
    expect([...c.ringFrom]).toEqual([['l1', 1]])
    expect(c.walked.size).toBe(0)
    expect(c.stamped.size).toBe(0)
    expect(c.popped).toBeNull()
  })

  it('Lektion geschafft: Ring, Stempel, Weg bis zum nächsten Knoten, der aufspringt', () => {
    const c = pathChanges(snap([['l1', 2]], ['l1'], []), snap([['l1', 3]], ['l1', 't1'], ['l1']), 't1')
    expect([...c.ringFrom]).toEqual([['l1', 2]])
    expect([...c.stamped]).toEqual(['l1'])
    expect([...c.walked]).toEqual(['t1'])
    expect(c.popped).toBe('t1')
  })

  it('viele neue Abschnitte auf einmal (alles freigeschaltet) bleiben still', () => {
    const ids = ['a', 'b', 'c', 'd', 'e']
    const c = pathChanges(snap([], ['a'], []), snap([], ids, []), 'e')
    expect(c.walked.size).toBe(0)
    expect(c.popped).toBeNull()
  })

  it('Einheit geschafft: ihre Rolle bekommt das Siegel, schon gesiegelte nicht noch einmal', () => {
    const before = { ...snap([], ['t1'], []), sealed: new Set(['u1']) }
    const after = { ...snap([], ['t1', 'l9'], ['t1']), sealed: new Set(['u1', 'u2']) }
    expect([...pathChanges(before, after, 'l9').sealed]).toEqual(['u2'])
    expect(pathChanges(after, after, 'l9').sealed.size).toBe(0)
    // ältere Merkstelle ohne Siegel: nichts zu vergleichen, es rollt nichts
    expect(pathChanges(snap([], ['t1'], []), after, 'l9').sealed.size).toBe(0)
  })

  it('Rolle gemeistert: sie malt sich in Farbe, schon gemeisterte nicht noch einmal', () => {
    const before = { ...snap([], ['t1'], []), mastered: new Set(['u1']) }
    const after = { ...snap([], ['t1'], []), mastered: new Set(['u1', 'u3']) }
    expect([...pathChanges(before, after, 't1').mastered]).toEqual(['u3'])
    expect(pathChanges(after, after, 't1').mastered.size).toBe(0)
    // ältere Merkstelle ohne gemeisterte Rollen: nichts zu vergleichen
    expect(pathChanges(snap([], ['t1'], []), after, 't1').mastered.size).toBe(0)
  })

  it('Station ganz geschafft: genau sie schließt sich, mehrere auf einmal nicht', () => {
    const before = { ...snap([['l1', 2]], ['l1'], []), finished: new Set(['l0']) }
    const after = { ...snap([['l1', 3]], ['l1', 't1'], []), finished: new Set(['l0', 'l1']) }
    expect(pathChanges(before, after, 't1').closed).toBe('l1')
    // ein weiterer Teil, aber noch nicht ganz geschafft: nichts schließt sich
    expect(pathChanges(before, { ...after, finished: new Set(['l0']) }, 'l1').closed).toBeNull()
    // zwei auf einmal (etwa nach „Alles freischalten“) bleiben still
    expect(pathChanges(before, { ...after, finished: new Set(['l0', 'l1', 't1']) }, 'l2').closed).toBeNull()
    // ältere Merkstelle ohne geschaffte Schritte: nichts zu vergleichen
    expect(pathChanges(snap([['l1', 2]], ['l1'], []), after, 't1').closed).toBeNull()
  })

  it('weniger als vorher (zurückgesetzt) bewegt nichts', () => {
    const c = pathChanges(snap([['l1', 3]], ['l1', 't1'], ['l1']), snap([['l1', 0]], ['l1'], []), 'l1')
    expect(c.ringFrom.size).toBe(0)
    expect(c.walked.size).toBe(0)
    expect(c.popped).toBeNull()
    expect(c.sealed.size).toBe(0)
  })
})

describe('returnTimeline', () => {
  it('Ring, dann Stempel, dann Weg, dann Knoten', () => {
    const c = pathChanges(snap([['l1', 2]], ['l1'], []), snap([['l1', 3]], ['l1', 't1'], ['l1']), 't1')
    const t = returnTimeline(c)
    expect(t.ring).toBeLessThan(t.stamp)
    expect(t.stamp).toBeLessThan(t.trail)
    expect(t.trail).toBeLessThan(t.pop)
  })

  it('Station geschafft: Ring wächst, schließt sich, sinkt, Knoten füllt sich, dann Stempel, Weg und Momo', () => {
    const before = { ...snap([['l1', 2]], ['l1'], []), finished: new Set<string>() }
    const after = { ...snap([['l1', 3]], ['l1', 't1'], ['l1']), finished: new Set(['l1']) }
    const t = returnTimeline(pathChanges(before, after, 't1'))
    expect(t.ring).toBeLessThan(t.join)
    expect(t.join).toBeLessThan(t.pulse)
    expect(t.pulse).toBeLessThan(t.fall)
    expect(t.fall).toBeLessThan(t.filled)
    expect(t.filled).toBeLessThanOrEqual(t.stamp)
    expect(t.stamp).toBeLessThan(t.trail)
    expect(t.trail).toBeLessThan(t.pop)
  })

  it('ohne Ring beginnt der Weg gleich', () => {
    // ein Training geschafft: kein Ring, kein Stempel
    const c = pathChanges(snap([], ['t1'], []), snap([], ['t1', 'l2'], []), 'l2')
    const t = returnTimeline(c)
    expect(t.trail).toBeCloseTo(0.3)
    expect(t.pop).toBeCloseTo(0.9)
  })
})

describe('Merkstelle über ein Neuladen hinweg', () => {
  const s: PathSnapshot = {
    parts: new Map([['l1', 2]]),
    reached: new Set(['l1']),
    done: new Set<string>(),
    sealed: new Set(['u1']),
    finished: new Set(['l0']),
  }

  it('übersteht JSON und vergleicht danach wie vorher', () => {
    const back = decodePath(encodePath(s, 1000), 2000)!
    expect([...back.parts]).toEqual([['l1', 2]])
    expect([...back.finished!]).toEqual(['l0'])
    expect(back.mastered).toBeUndefined()
    const now = { ...s, parts: new Map([['l1', 3]]), reached: new Set(['l1', 't1']), finished: new Set(['l0', 'l1']) }
    expect(pathChanges(back, now, 't1').closed).toBe('l1')
  })

  it('zu alt, kaputt oder fehlend: nichts zu vergleichen', () => {
    expect(decodePath(encodePath(s, 0), MEMO_MAX_AGE_MS + 1)).toBeNull()
    expect(decodePath('{kaputt', 0)).toBeNull()
    expect(decodePath(null, 0)).toBeNull()
  })

  it('weiß, ob sich etwas bewegt', () => {
    expect(hasChanges(NO_CHANGES)).toBe(false)
    expect(hasChanges({ ...NO_CHANGES, closed: 'l1' })).toBe(true)
  })
})

describe('momoStartIndex', () => {
  const base = { closing: -1, finale: false, inkFrom: -1, current: 3, popped: false, reduce: false }
  it('ganz geschaffte Station: Momo steht zuerst bei ihr (auch vor dem Abschluss einer Einheit)', () => {
    expect(momoStartIndex({ ...base, closing: 2, inkFrom: 3, popped: true })).toBe(2)
    expect(momoStartIndex({ ...base, closing: 5, finale: true })).toBe(5)
  })
  it('neu gegangener Weg bis zu seiner Station: Start auf der Station davor', () => {
    expect(momoStartIndex({ ...base, inkFrom: 3, popped: true })).toBe(2)
    expect(momoStartIndex({ ...base, inkFrom: 0, current: 1, popped: true })).toBe(0)
  })
  it('sonst sitzt er gleich an seiner Station', () => {
    expect(momoStartIndex(base)).toBe(-1)
    expect(momoStartIndex({ ...base, inkFrom: 3 })).toBe(-1)
    expect(momoStartIndex({ ...base, inkFrom: 3, popped: true, current: 0 })).toBe(-1)
    expect(momoStartIndex({ ...base, inkFrom: 3, popped: true, finale: true })).toBe(-1)
    expect(momoStartIndex({ ...base, inkFrom: 3, popped: true, reduce: true })).toBe(-1)
  })
})

import { describe, expect, it } from 'vitest'
import { makeRng } from '../rng'
import { isGraded, itemsOf, formOf, remixed, type Exercise } from './exercises'
import { answer, startSession } from './session'
import { addWriting, dueWriting, mixDueWriting, REVIEW_WRITE_MAX, WRITE_PER_PART, WRITE_PER_ROUND, writeable, writeNeed, writeSchedules } from './writing'

const q = (key: string): Exercise => ({ kind: 'word-choice', key, mode: 'zh-de', options: [key] })
const build: Exercise = { kind: 'build', id: 's1', prompt: 'de', tiles: [] }
const writes = (plan: readonly Exercise[]) => plan.flatMap((e, i) => (e.kind === 'write' ? [{ i, key: e.key }] : []))

describe('Schreiben in eine Runde streuen', () => {
  const plan: Exercise[] = [q('好|hao3'), build, q('茶|cha2'), build, q('你|ni3'), build, q('老师|lao3 shi1'), build]

  it('höchstens zwei, eine je Hälfte, dazu statt anstelle einer Abfrage', () => {
    expect(WRITE_PER_ROUND).toBe(2)
    expect(WRITE_PER_PART).toBe(1)
    for (let seed = 1; seed < 30; seed++) {
      const out = addWriting(plan, () => true, makeRng(seed))
      expect(out).toHaveLength(plan.length + 2)
      const w = writes(out)
      expect(w).toHaveLength(2)
      expect(w[0].key).not.toBe(w[1].key)
      // alle ursprünglichen Übungen bleiben in ihrer Reihenfolge
      expect(out.filter((e) => e.kind !== 'write')).toEqual(plan)
      // direkt vor der Abfrage desselben Worts
      for (const { i, key } of w) expect(out[i + 1]).toEqual(q(key))
    }
  })

  it('in einem Lektionsteil nur eine', () => {
    expect(writes(addWriting(plan, () => true, makeRng(3), WRITE_PER_PART))).toHaveLength(1)
  })

  it('nie ganz am Anfang der Runde', () => {
    for (let seed = 1; seed < 30; seed++) {
      const out = addWriting([q('好|hao3'), build, build, build], () => true, makeRng(seed))
      expect(writes(out)).toHaveLength(0)
    }
  })

  it('vor dem ersten Auftauchen des Worts, auch wenn es zuerst in den Paaren steht', () => {
    const p: Exercise[] = [build, build, { kind: 'pairs', keys: ['好|hao3', '茶|cha2'] }, build, q('好|hao3')]
    const out = addWriting(p, (k) => k === '好|hao3', makeRng(1), 1)
    expect(out[2]).toEqual({ kind: 'write', key: '好|hao3' })
    expect(out[3].kind).toBe('pairs')
  })

  it('keine neuen Wörter der Runde und keine, die getippt werden', () => {
    const p: Exercise[] = [
      build,
      { kind: 'word-intro', key: '好|hao3' },
      q('好|hao3'),
      { kind: 'type', key: '茶|cha2', prompt: 'de', seed: 1 },
      q('茶|cha2'),
      build,
    ]
    expect(writes(addWriting(p, () => true, makeRng(1)))).toHaveLength(0)
  })

  it('nur Wörter, die canWrite erlaubt; ohne passendes bleibt die Runde gleich', () => {
    const out = addWriting(plan, (k) => k === '你|ni3', makeRng(1))
    expect(writes(out).map((w) => w.key)).toEqual(['你|ni3'])
    expect(addWriting(plan, () => false, makeRng(1))).toEqual(plan)
  })

  it('je Abschnitt das dringendste Wort', () => {
    const need = (k: string) => (k === '茶|cha2' ? 1.5 : k === '老师|lao3 shi1' ? 0.9 : 0.2)
    for (let seed = 1; seed < 10; seed++) {
      expect(writes(addWriting(plan, () => true, makeRng(seed), 2, need)).map((w) => w.key)).toEqual(['茶|cha2', '老师|lao3 shi1'])
    }
  })
})

describe('Schreibübung in der Runde', () => {
  const ex: Exercise = { kind: 'write', key: '好|hao3' }

  it('zählt als Antwort, aber nicht für die Lernkartei der Wörter, und kommt nach einem Fehler wieder', () => {
    expect(isGraded(ex)).toBe(true)
    expect(itemsOf(ex)).toEqual([])
    expect(formOf(ex)).toBeUndefined()
    expect(remixed(ex, makeRng(1))).toEqual(ex)
    let s = startSession([ex, build, build])
    s = answer(s, false)
    expect(s.answered).toBe(1)
    expect(s.correct).toBe(0)
    expect(s.first).toEqual({})
    expect(s.queue.some((e) => e.ex.kind === 'write' && e.tries === 1)).toBe(true)
  })
})

describe('Lernstand von „Zeichen üben“', () => {
  const now = 1_000_000
  const due = { due: now - 1, retrievability: 0.8 }
  const later = { due: now + 1, retrievability: 0.95 }

  it('nur schon einmal geschriebene Wörter, keine Namen', () => {
    expect(writeable(undefined, false)).toBe(false)
    expect(writeable(later, false)).toBe(true)
    expect(writeable(later, true)).toBe(false)
  })

  it('fällige zuerst, sonst die am ehesten vergessenen', () => {
    expect(writeNeed(due, now)).toBeGreaterThan(writeNeed({ due: now + 1, retrievability: 0.1 }, now))
    expect(writeNeed({ due: now + 1, retrievability: 0.5 }, now)).toBeGreaterThan(writeNeed(later, now))
    expect(writeNeed(undefined, now)).toBe(0)
  })

  it('plant nur beim ersten Versuch, wenn fällig oder misslungen', () => {
    expect(writeSchedules(due, 3, true, now)).toBe(true)
    expect(writeSchedules(later, 3, true, now)).toBe(false)
    expect(writeSchedules(later, 1, true, now)).toBe(true)
    expect(writeSchedules(due, 1, false, now)).toBe(false)
    expect(writeSchedules(undefined, 2, true, now)).toBe(true)
  })
})

describe('Wiederholen mit Zeichen', () => {
  const now = 1_000_000
  const cards = new Map([
    ['好|hao3', { due: now - 10, retrievability: 0.9 }],
    ['茶|cha2', { due: now - 10, retrievability: 0.4 }],
    ['你|ni3', { due: now + 10, retrievability: 0.2 }],
    ['保罗|Bao3 luo2', { due: now - 10, retrievability: 0.1 }],
  ])
  it('nimmt nur fällige Karten, die in Frage kommen, die vergessenste zuerst', () => {
    expect(dueWriting(cards, now, (k) => !k.startsWith('保罗'))).toEqual(['茶|cha2', '好|hao3'])
  })
  it('verteilt die Schreibübungen gleichmäßig und schreibt kein Wort doppelt', () => {
    const plan: Exercise[] = [q('a'), q('b'), { kind: 'write', key: '好|hao3' }, q('c'), q('d')]
    const out = mixDueWriting(plan, ['茶|cha2', '好|hao3', '你|ni3'])
    expect(out).toHaveLength(7)
    expect(writes(out).map((w) => w.key).sort()).toEqual(['你|ni3', '好|hao3', '茶|cha2'])
    // nicht am Stück: zwischen zwei Schreibübungen steht immer eine andere Übung
    const at = writes(out).map((w) => w.i)
    for (let i = 1; i < at.length; i++) expect(at[i] - at[i - 1]).toBeGreaterThan(1)
  })
  it('setzt keine Schreibübung direkt neben eine, die schon im Plan steht', () => {
    const plan: Exercise[] = [q('a'), q('b'), { kind: 'write', key: '好|hao3' }, q('c'), q('d'), q('e')]
    const out = mixDueWriting(plan, ['茶|cha2'])
    const i = out.findIndex((e) => e.kind === 'write' && e.key === '茶|cha2')
    expect(out[i - 1]?.kind).not.toBe('write')
    expect(out[i + 1]?.kind).not.toBe('write')
  })
  it('höchstens REVIEW_WRITE_MAX, auch in einer leeren Runde', () => {
    const many = Array.from({ length: REVIEW_WRITE_MAX + 5 }, (_, i) => `w${i}|`)
    expect(mixDueWriting([], many)).toHaveLength(REVIEW_WRITE_MAX)
  })
})

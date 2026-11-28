import { describe, expect, it } from 'vitest'
import type { Exercise } from './exercises'
import { answer, currentEntry, isFinished, MAX_RETRIES, progressOf, RETRY_GAP, startSession } from './session'

const intro: Exercise = { kind: 'word-intro', key: 'a|a1' }
const q = (key: string): Exercise => ({ kind: 'word-choice', key, mode: 'zh-de', options: [key] })
const PLAN: Exercise[] = [intro, q('a|a1'), q('b|b1'), q('c|c1'), q('d|d1'), q('e|e1')]

describe('Übungsrunde', () => {
  it('richtig beantwortet: der Reihe nach bis zum Ende', () => {
    let s = startSession(PLAN)
    for (let i = 0; i < PLAN.length; i++) {
      expect(currentEntry(s)?.ex).toBe(PLAN[i])
      s = answer(s, true)
    }
    expect(isFinished(s)).toBe(true)
    expect(progressOf(s)).toBe(1)
    expect(s.answered).toBe(5) // Vorstellung zählt nicht
    expect(s.correct).toBe(5)
    expect(s.first).toEqual({ 'w:a|a1': true, 'w:b|b1': true, 'w:c|c1': true, 'w:d|d1': true, 'w:e|e1': true })
  })

  it('falsch beantwortet: kommt ein paar Übungen später wieder, der Balken bleibt stehen', () => {
    let s = answer(startSession(PLAN), true) // Vorstellung
    s = answer(s, false) // a falsch
    expect(progressOf(s)).toBe(1 / 6)
    expect(s.queue[RETRY_GAP].ex).toEqual(q('a|a1'))
    expect(s.queue[RETRY_GAP].tries).toBe(1)
    expect(s.first['w:a|a1']).toBe(false)
  })

  it('erster Versuch zählt für die Lernkartei, auch wenn die Wiederholung klappt', () => {
    let s = answer(startSession([q('a|a1')]), false)
    expect(currentEntry(s)?.tries).toBe(1) // nichts anderes mehr da: sofort wieder
    s = answer(s, true)
    expect(isFinished(s)).toBe(true)
    expect(s.first['w:a|a1']).toBe(false)
    expect(s.answered).toBe(1)
    expect(s.correct).toBe(0)
  })

  it(`höchstens ${MAX_RETRIES} Wiederholungen nach Fehlern`, () => {
    let s = startSession([q('a|a1')])
    for (let i = 0; i <= MAX_RETRIES; i++) s = answer(s, false)
    expect(isFinished(s)).toBe(true)
    expect(progressOf(s)).toBe(1)
  })

  it('Paare: Fehler je Element, keine Wiederholung', () => {
    const pairs: Exercise = { kind: 'pairs', keys: ['a|a1', 'b|b1', 'c|c1'] }
    const s = answer(startSession([pairs]), false, ['w:b|b1'])
    expect(isFinished(s)).toBe(true)
    expect(s.first).toEqual({ 'w:a|a1': true, 'w:b|b1': false, 'w:c|c1': true })
  })
})

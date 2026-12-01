import { describe, expect, it } from 'vitest'
import type { Exercise } from './exercises'
import { makeRng } from '../rng'
import { answer, currentEntry, dropPending, isFinished, MAX_RETRIES, noteSpoken, progressOf, RETRY_GAP, startSession } from './session'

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

  it('ohne Wiederholungen (Einstufungstest): ein Fehler zählt und es geht weiter', () => {
    let s = startSession([q('a|a1'), q('b|b1')], 0)
    s = answer(s, false)
    expect(s.queue.map((e) => e.tries)).toEqual([0])
    expect(s.done).toBe(1)
    s = answer(s, true)
    expect(isFinished(s)).toBe(true)
    expect(s.first).toEqual({ 'w:a|a1': false, 'w:b|b1': true })
    expect([s.correct, s.answered]).toEqual([1, 2])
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

describe('Sprechübungen in der Runde', () => {
  const speak = (key: string): Exercise => ({ kind: 'speak', key })

  it('zählen nicht als Antwort und kommen nie wieder', () => {
    let s = startSession([speak('a|a1'), q('a|a1')])
    s = answer(s, true)
    expect(s.answered).toBe(0)
    expect(s.first).toEqual({})
    expect(currentEntry(s)?.ex).toEqual(q('a|a1'))
    expect(progressOf(s)).toBe(1 / 2)
  })

  it('„Ich kann gerade nicht sprechen“: ausstehende Sprechübungen fallen weg, der Balken bleibt stimmig', () => {
    let s = startSession([q('a|a1'), speak('a|a1'), q('b|b1'), speak('b|b1')])
    s = answer(s, false) // a falsch: kommt wieder
    s = dropPending(s, (e) => e.kind === 'speak')
    expect(s.queue.map((e) => e.ex.kind)).toEqual(['word-choice', 'word-choice'])
    expect(s.total).toBe(2)
    s = answer(answer(s, true), true)
    expect(isFinished(s)).toBe(true)
    expect(progressOf(s)).toBe(1)
  })

  it('ohne Treffer bleibt die Runde unverändert', () => {
    const s = startSession([q('a|a1')])
    expect(dropPending(s, (e) => e.kind === 'speak')).toBe(s)
  })
})

describe('Wiederholung nach einem Fehler', () => {
  it('kommt mit neu gemischten Antworten wieder', () => {
    const ex: Exercise = { kind: 'translate', id: 's1', prompt: 'zh', options: ['s1', 's2', 's3'] }
    let s = answer(startSession([ex]), false, [], makeRng(5))
    const again = currentEntry(s)?.ex
    expect(again?.kind === 'translate' && again.options.indexOf('s1')).not.toBe(0)
    s = answer(s, true)
    expect(isFinished(s)).toBe(true)
  })
})

describe('Schwächen je Übungsform', () => {
  it('erster Versuch je Element und Form; es zählt die angezeigte Form (bei „Gerade nicht hören“ die stille)', () => {
    const silent: Exercise = { kind: 'word-choice', key: 'a|a1', mode: 'de-zh', options: ['a|a1'] }
    const listen: Exercise = { kind: 'word-choice', key: 'a|a1', mode: 'audio-zh', options: ['a|a1'], silent }
    let s = startSession([listen, q('a|a1')])
    s = answer(s, false, [], makeRng(1), silent) // still angezeigt, falsch: kommt wieder
    s = answer(s, true) // gelesen
    expect(currentEntry(s)?.ex.kind).toBe('word-choice')
    s = answer(s, true) // die Hörübung kommt wieder, jetzt mit Ton
    expect(isFinished(s)).toBe(true)
    expect(s.first).toEqual({ 'w:a|a1': false })
    expect(s.forms).toEqual({ 'w:a|a1|de-zh': false, 'w:a|a1|zh-de': true, 'w:a|a1|audio-zh': true })
  })

  it('Sätze: verstehen und bauen getrennt, Paare ohne Form', () => {
    let s = startSession([
      { kind: 'translate', id: 's1', prompt: 'audio', options: ['s1'] },
      { kind: 'build', id: 's1', prompt: 'de', tiles: [] },
      { kind: 'pairs', keys: ['a|a1', 'b|b1'] },
    ])
    s = answer(s, true)
    s = answer(s, false)
    s = answer(s, true, ['w:b|b1'])
    expect(s.forms).toEqual({ 's:s1|H': true, 's:s1|B': false })
  })

  it('Nachsprechen: nur der erste Ausgang je Wort, ohne Antwort', () => {
    let s = startSession([{ kind: 'speak', key: 'a|a1' }])
    s = noteSpoken(s, 'a|a1', false)
    s = noteSpoken(s, 'a|a1', true)
    expect(s.forms).toEqual({ 'w:a|a1|speak': false })
    expect(s.first).toEqual({})
    expect(s.answered).toBe(0)
  })
})

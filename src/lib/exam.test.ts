import { describe, expect, it } from 'vitest'
import type { TextTask } from './content'
import {
  balancedPick,
  EXAM_SLOTS,
  examAnswers,
  examNeeded,
  examOutline,
  examParts,
  examPercent,
  examQuestions,
  examResult,
  examTaskCount,
  examTaskUsable,
  pickReading,
  resumable,
  type ExamContent,
  type ExamState,
  type ExamTask,
  type SlotCandidates,
} from './exam'
import { makeRng } from './rng'

const units = ['u1', 'u2', 'u3', 'u4']
/** je Einheit `n` Kandidaten: „u1-a“, „u1-b“ … */
const many = (n: number, prefix = '') => new Map(units.map((u) => [u, Array.from({ length: n }, (_, i) => `${prefix}${u}-${String.fromCharCode(97 + i)}`)]))

describe('Abschlusstest: Eckdaten', () => {
  it('40 Aufgaben in vier Teilen, ohne Lesetext 36 in drei', () => {
    expect(examTaskCount(true)).toBe(40)
    expect(examParts(true).map((p) => p.name)).toEqual(['Hören', 'Lesen', 'Lesetext', 'Satzbau'])
    expect(examTaskCount(false)).toBe(36)
    expect(examParts(false).map((p) => p.id)).toEqual(['hoeren', 'lesen', 'satzbau'])
  })

  it('Aufbau für den Lehrplan: Aufgaben je Teil ergeben die Summe, Arten in Prüfungsreihenfolge', () => {
    const outline = examOutline(true)
    expect(outline.map((p) => [p.name, p.tasks])).toEqual([
      ['Hören', 12],
      ['Lesen', 12],
      ['Lesetext', 4],
      ['Satzbau', 12],
    ])
    expect(outline.reduce((n, p) => n + p.tasks, 0)).toBe(examTaskCount(true))
    expect(outline[0].kinds).toEqual(['Wörter hören', 'Sätze hören'])
    expect(outline[2].kinds).toEqual([])
    expect(examOutline(false).map((p) => p.id)).toEqual(['hoeren', 'lesen', 'satzbau'])
    expect(examOutline(false).reduce((n, p) => n + p.tasks, 0)).toBe(examTaskCount(false))
  })

  it('bestanden ab 80 %: 32 von 40, 29 von 36; Prozent gerundet', () => {
    expect(examNeeded(40)).toBe(32)
    expect(examNeeded(36)).toBe(29)
    expect(examPercent(35, 40)).toBe(88)
    expect(examPercent(27, 40)).toBe(68)
    expect(examPercent(0, 0)).toBe(0)
  })
})

describe('Abschlusstest: Auswahl über die Einheiten', () => {
  const all = (pick: Map<string, { unit: string; id: string }[]>) => [...pick.values()].flat()
  const perUnit = (pick: Map<string, { unit: string; id: string }[]>) => units.map((u) => all(pick).filter((p) => p.unit === u).length)

  it('jede Art bekommt ihre Zahl, jede Einheit etwa gleich viele, nichts doppelt', () => {
    for (let seed = 1; seed <= 20; seed++) {
      const sentences = many(20)
      const pick = balancedPick(
        [
          { slot: 'hearWord', byUnit: many(20, 'w'), pool: 'word' },
          ...(['hearSentence', 'readSentence', 'gap', 'buildDe', 'buildAudio'] as const).map((slot): SlotCandidates => ({ slot, byUnit: sentences, pool: 'sentence' })),
        ],
        units,
        makeRng(seed),
      )
      for (const [slot, list] of pick) expect(list).toHaveLength(EXAM_SLOTS[slot].tasks)
      const counts = perUnit(pick)
      expect(Math.max(...counts) - Math.min(...counts)).toBeLessThanOrEqual(1)
      const ids = all(pick).map((p) => p.id)
      expect(new Set(ids).size).toBe(ids.length)
    }
  })

  it('knappe Arten zuerst: Lücken gibt es nur in u1, sie bekommen ihre Sätze, bevor andere Arten sie nehmen', () => {
    const only = new Map([['u1', ['u1-a', 'u1-b', 'u1-c', 'u1-d', 'u1-e', 'u1-f']]])
    const pick = balancedPick(
      [
        { slot: 'gap', byUnit: only, pool: 'sentence' },
        { slot: 'readSentence', byUnit: many(6), pool: 'sentence' },
      ],
      units,
      makeRng(3),
    )
    expect(pick.get('gap')).toHaveLength(6)
    expect(pick.get('readSentence')!.every((p) => p.unit !== 'u1')).toBe(true)
  })

  it('fehlen Kandidaten, bleibt die Art kürzer; ohne Kandidaten ist sie leer', () => {
    const pick = balancedPick([{ slot: 'gap', byUnit: new Map([['u2', ['x', 'y']]]), pool: 'sentence' }], units, makeRng(1))
    expect(pick.get('gap')!.map((p) => p.id).sort()).toEqual(['x', 'y'])
    expect(pick.get('hearWord')).toEqual([])
  })

  it('innerhalb einer Art in der Reihenfolge der Einheiten', () => {
    const pick = balancedPick([{ slot: 'buildDe', byUnit: many(5), pool: 'sentence' }], units, makeRng(9))
    const order = pick.get('buildDe')!.map((p) => units.indexOf(p.unit))
    expect(order).toEqual([...order].sort((a, b) => a - b))
  })
})

describe('Abschlusstest: Lesetext', () => {
  const q = (n: number): TextTask[] => Array.from({ length: n }, (_, i) => ({ q: `Frage ${i}`, options: ['a', 'b'], answer: 0 }))
  const gap: TextTask = { type: 'gap', line: 'x', gap: 0, wrong: ['a', 'b'] }

  it('nur Verständnisfragen, höchstens vier', () => {
    expect(examQuestions({ questions: [gap, ...q(5)] })).toEqual([1, 2, 3, 4])
  })

  it('nicht derselbe Text wie beim letzten Mal, außer es gibt nur einen', () => {
    const texts = [
      { id: 'a', questions: q(4) },
      { id: 'b', questions: q(4) },
    ]
    for (let seed = 1; seed <= 10; seed++) expect(pickReading(texts, 'a', makeRng(seed))).toBe('b')
    expect(pickReading([texts[0]], 'a', makeRng(1))).toBe('a')
    expect(pickReading([], undefined, makeRng(1))).toBeUndefined()
  })
})

const word = (unit: string, key: string, part: 'hoeren' | 'lesen' | 'satzbau' = 'hoeren'): ExamTask => ({
  part,
  slot: 'hearWord',
  unit,
  ex: { kind: 'word-choice', key, mode: 'audio-zh', options: [key, '好|hao3'] },
})
const sentence = (unit: string, id: string): ExamTask => ({ part: 'satzbau', slot: 'buildDe', unit, ex: { kind: 'build', id, prompt: 'de', tiles: ['我|wo3', '是|shi4'] } })
const question = (q: number): ExamTask => ({ part: 'lesetext', text: 'pr1', q })

describe('Abschlusstest: Auswertung', () => {
  const tasks = [word('u1', 'a'), word('u2', 'b'), sentence('u2', 's1'), sentence('u3', 's2'), question(0), question(1)]

  it('Punkte insgesamt und je Teil, Fehler nach Stelle; fehlende Antworten zählen als falsch', () => {
    const r = examResult(tasks, [{ correct: true }, { correct: false }, { correct: false }, { correct: true }, { correct: true }], units)
    expect([r.correct, r.total, r.percent, r.needed, r.passed]).toEqual([3, 6, 50, 5, false])
    expect(r.parts).toEqual([
      { id: 'hoeren', name: 'Hören', correct: 1, total: 2 },
      { id: 'lesetext', name: 'Lesetext', correct: 1, total: 2 },
      { id: 'satzbau', name: 'Satzbau', correct: 1, total: 2 },
    ])
    expect(r.wrong).toEqual([1, 2, 5])
  })

  it('die zwei Einheiten mit den meisten Fehlern, bei Gleichstand die frühere; Fragen zum Lesetext zählen nicht', () => {
    const r = examResult(
      [word('u3', 'a'), word('u1', 'b'), word('u3', 'c'), word('u2', 'd'), question(0)],
      [{ correct: false }, { correct: false }, { correct: false }, { correct: false }, { correct: false }],
      units,
    )
    expect(r.weakest).toEqual(['u3', 'u1'])
    expect(examResult(tasks, tasks.map(() => ({ correct: true })), units)).toMatchObject({ passed: true, weakest: [], wrong: [] })
  })

  it('Lernkartei: Wörter und Sätze mit ihrer Antwort, ohne Fragen zum Lesetext und ohne Unbeantwortetes', () => {
    expect(examAnswers(tasks, [{ correct: true }, { correct: false }, { correct: true }, { correct: false }, { correct: true }])).toEqual({
      'w:a': true,
      'w:b': false,
      's:s1': true,
      's:s2': false,
    })
  })
})

describe('Abschlusstest: angefangener Versuch', () => {
  const has: ExamContent = {
    word: (k) => ['a', 'b', '好|hao3', '我|wo3', '是|shi4'].includes(k),
    sentence: (id) => (id === 's1' ? { words: ['我|wo3', '是|shi4'] } : undefined),
    question: (text, q) => (text === 'pr1' && q < 4 ? { q: 'Frage', options: ['a', 'b'], answer: 0 } : undefined),
  }
  const state: ExamState = { lesson: 't', started: 1, tasks: [word('u1', 'a'), sentence('u1', 's1'), question(3)], answers: [{ correct: true, given: 'a' }] }

  it('weiter, wenn alles noch im Kurs steht und der Versuch nicht fertig ist', () => {
    expect(resumable(state, 't', has)).toBe(true)
    expect(resumable(state, 'andere', has)).toBe(false)
    expect(resumable({ ...state, answers: state.tasks.map(() => ({ correct: true, given: '' })) }, 't', has)).toBe(false)
    expect(resumable(undefined, 't', has)).toBe(false)
  })

  it('neu anfangen, wenn ein Wort, ein Satz oder eine Frage fehlt', () => {
    expect(resumable({ ...state, tasks: [...state.tasks, word('u2', 'weg')] }, 't', has)).toBe(false)
    expect(resumable({ ...state, tasks: [...state.tasks, sentence('u2', 's9')] }, 't', has)).toBe(false)
    expect(resumable({ ...state, tasks: [...state.tasks, question(4)] }, 't', has)).toBe(false)
  })

  it('Lücke nur mit gültiger Stelle im Satz', () => {
    const gap = (g: number): ExamTask => ({ part: 'lesen', slot: 'gap', unit: 'u1', ex: { kind: 'gap', id: 's1', gap: g, options: ['我|wo3', 'a'] } })
    expect(examTaskUsable(gap(1), has)).toBe(true)
    expect(examTaskUsable(gap(2), has)).toBe(false)
  })
})

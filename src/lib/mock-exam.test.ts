import { describe, expect, it } from 'vitest'
import type { HeardLine, MockExamFile, TextLine } from './content'
import {
  canVisit,
  choicesOf,
  clock,
  exampleSolution,
  MOCK_ITEMS,
  MOCK_PARTS,
  mockReady,
  mockResult,
  mockTasks,
  newMockState,
  pickSets,
  readTime,
  resumeMock,
  sectionRange,
  solutionOf,
  startsPart,
  type MockSets,
} from './mock-exam'
import { makeRng } from './rng'

const line = (id: string): TextLine => ({ id, zh: '好', words: ['好|hao3'], spoken: 'hao3', de: 'gut' })
const heard = (id: string, voice: 'f' | 'm' = 'f'): HeardLine => ({ ...line(id), voice })
const three = (id: string) => [line(`${id}a`), line(`${id}b`), line(`${id}c`)]
const five = <T>(make: (n: number) => T) => Array.from({ length: MOCK_ITEMS }, (_, i) => make(i + 1))

/** kleiner Probetest mit `n` Sätzen je Form; die richtige Antwort ist jeweils vorhersagbar */
function fixture(n = 2): MockExamFile {
  const ids = (p: string) => Array.from({ length: n }, (_, k) => `h1-pt-${p}${k + 1}`)
  return {
    level: 1,
    hearReply: ids('ha').map((id) => ({
      id,
      example: { ask: heard(`${id}-0`), options: three(`${id}-0`), answer: 0 },
      items: five((i) => ({ ask: heard(`${id}-${i}`), options: three(`${id}-${i}`), answer: i % 3 })),
    })),
    hearQuestion: ids('hf').map((id) => ({
      id,
      example: { say: heard(`${id}-0`), ask: heard(`${id}-0q`, 'm'), options: three(`${id}-0`), answer: 2 },
      items: five((i) => ({ say: heard(`${id}-${i}`), ask: heard(`${id}-${i}q`, 'm'), options: three(`${id}-${i}`), answer: 1 })),
    })),
    // Antworten: Beispiel F (5), Aufgaben A–E
    readReply: ids('la').map((id) => ({
      id,
      options: 'abcdef'.split('').map((c) => line(`${id}-${c}`)),
      example: { line: line(`${id}-0`), answer: 5 },
      items: five((i) => ({ line: line(`${id}-${i}`), answer: i - 1 })),
    })),
    // Lücken: Beispiel 叫 (C), Aufgaben nehmen die übrigen Wörter
    readGap: ids('ll').map((id) => ({
      id,
      options: ['本|ben3', '喝|he1', '叫|jiao4', '呢|ne5', '太|tai4', '在|zai4'],
      example: { line: { ...line(`${id}-0`), words: ['她|ta1', '叫|jiao4'] }, gap: 1 },
      items: ['本|ben3', '喝|he1', '呢|ne5', '太|tai4', '在|zai4'].map((k, i) => ({ line: { ...line(`${id}-${i + 1}`), words: ['我|wo3', k] }, gap: 1 })),
    })),
    readText: ids('lt').map((id) => ({
      id,
      example: { text: [line(`${id}-0`)], ask: line(`${id}-0q`), options: three(`${id}-0`), answer: 0 },
      items: five((i) => ({ text: [line(`${id}-${i}`)], ask: line(`${id}-${i}q`), options: three(`${id}-${i}`), answer: 2 })),
    })),
  }
}

const SETS: MockSets = { hearReply: 'h1-pt-ha1', hearQuestion: 'h1-pt-hf1', readReply: 'h1-pt-la1', readGap: 'h1-pt-ll1', readText: 'h1-pt-lt1' }

describe('Probetest: Aufbau', () => {
  it('fünf Teile ohne Bilder in Prüfungsreihenfolge, je fünf Aufgaben', () => {
    expect(MOCK_PARTS.map((p) => `${p.section} ${p.number}`)).toEqual(['hoeren 2', 'hoeren 4', 'lesen 2', 'lesen 3', 'lesen 4'])
    const tasks = mockTasks()
    expect(tasks).toHaveLength(25)
    expect(tasks[0]).toEqual({ form: 'hearReply', item: 0 })
    expect(tasks[24]).toEqual({ form: 'readText', item: 4 })
  })

  it('Hören 10 Aufgaben, Lesen 15 in 15 Minuten', () => {
    expect(sectionRange('hoeren')).toEqual({ start: 0, end: 10 })
    expect(sectionRange('lesen')).toEqual({ start: 10, end: 25 })
    expect(readTime()).toBe(15 * 60_000)
  })

  it('ein Teil beginnt alle fünf Aufgaben', () => {
    expect([0, 5, 10, 15, 20].every(startsPart)).toBe(true)
    expect([1, 4, 9, 11, 24].some(startsPart)).toBe(false)
    expect(startsPart(25)).toBe(false)
  })

  it('Uhr in Minuten und Sekunden, aufgerundet', () => {
    expect(clock(15 * 60_000)).toBe('15:00')
    expect(clock(61_001)).toBe('1:02')
    expect(clock(9_000)).toBe('0:09')
    expect(clock(-5)).toBe('0:00')
  })
})

describe('Probetest: Sätze wählen', () => {
  it('startbereit erst mit einem vollständigen Satz je Form', () => {
    expect(mockReady(fixture())).toBe(true)
    expect(mockReady(undefined)).toBe(false)
    expect(mockReady({ ...fixture(), readGap: [] })).toBe(false)
    const short = fixture(1)
    short.readText[0].items.pop()
    expect(mockReady(short)).toBe(false)
  })

  it('nimmt je Form einen anderen Satz als beim letzten Mal', () => {
    const file = fixture(2)
    for (let seed = 0; seed < 20; seed++) {
      const sets = pickSets(file, SETS, makeRng(seed))!
      expect(sets).toEqual({ hearReply: 'h1-pt-ha2', hearQuestion: 'h1-pt-hf2', readReply: 'h1-pt-la2', readGap: 'h1-pt-ll2', readText: 'h1-pt-lt2' })
    }
  })

  it('gibt es nur einen Satz, kommt er wieder; ohne Satz für eine Form geht es nicht', () => {
    expect(pickSets(fixture(1), SETS, makeRng(1))).toEqual(SETS)
    expect(pickSets({ ...fixture(1), hearQuestion: [] }, undefined, makeRng(1))).toBeUndefined()
  })
})

describe('Probetest: Lösungen', () => {
  const file = fixture()

  it('drei Antworten je Höraufgabe und Text, sechs gemeinsame in Lesen 2 und 3', () => {
    expect(choicesOf(file, SETS, { form: 'hearReply', item: 0 })).toHaveLength(3)
    expect(choicesOf(file, SETS, { form: 'readReply', item: 3 })).toHaveLength(6)
    expect(choicesOf(file, SETS, { form: 'readGap', item: 0 })).toEqual(['本|ben3', '喝|he1', '叫|jiao4', '呢|ne5', '太|tai4', '在|zai4'])
  })

  it('Lückenwort als Stelle in den Wörtern A–F', () => {
    expect(mockTasks().slice(15, 20).map((t) => solutionOf(file, SETS, t))).toEqual([0, 1, 3, 4, 5])
    expect(exampleSolution(file, SETS, 'readGap')).toBe(2)
    expect(exampleSolution(file, SETS, 'readReply')).toBe(5)
    expect(exampleSolution(file, SETS, 'hearQuestion')).toBe(2)
  })

  it('Aufgabe in einem Satz, den es nicht gibt: keine Lösung', () => {
    expect(solutionOf(file, { ...SETS, readGap: 'h1-pt-ll9' }, { form: 'readGap', item: 0 })).toBe(-1)
    expect(choicesOf(file, { ...SETS, readText: 'h1-pt-lt9' }, { form: 'readText', item: 0 })).toEqual([])
  })
})

describe('Probetest: Ablauf', () => {
  it('im Hören nur die laufende Aufgabe, im Lesen jede Lese-Aufgabe', () => {
    expect(canVisit(3, 3)).toBe(true)
    expect(canVisit(3, 2)).toBe(false)
    expect(canVisit(3, 4)).toBe(false)
    expect(canVisit(3, 12)).toBe(false)
    expect(canVisit(10, 24)).toBe(true)
    expect(canVisit(17, 10)).toBe(true)
    expect(canVisit(17, 9)).toBe(false)
    expect(canVisit(17, 25)).toBe(false)
  })

  it('neuer Versuch: alles offen, volle Lesezeit, Fenster des ersten Teils noch nicht bestätigt', () => {
    const s = newMockState(1, SETS, true, 1000)
    expect(s.answers).toEqual(Array(25).fill(null))
    expect(s).toMatchObject({ level: 1, started: 1000, reached: 0, pinyin: true, readLeft: readTime(), begun: false })
  })
})

describe('Probetest: Auswertung', () => {
  const file = fixture()
  const right = mockTasks().map((t) => solutionOf(file, SETS, t))

  it('alles richtig', () => {
    const r = mockResult(file, { sets: SETS, answers: right })
    expect(r).toMatchObject({ correct: 25, total: 25, percent: 100, wrong: [], aboveOldPass: true })
    expect(r.sections).toEqual([
      { id: 'hoeren', correct: 10, total: 10 },
      { id: 'lesen', correct: 15, total: 15 },
    ])
  })

  it('offene Aufgaben zählen als falsch; Grenze der bisherigen HSK 1 bei 60 Prozent (15 von 25)', () => {
    const answers = right.map((a, i) => (i < 15 ? a : null))
    const r = mockResult(file, { sets: SETS, answers })
    expect(r).toMatchObject({ correct: 15, percent: 60, aboveOldPass: true })
    expect(r.wrong).toEqual([15, 16, 17, 18, 19, 20, 21, 22, 23, 24])
    expect(r.parts.map((p) => p.correct)).toEqual([5, 5, 5, 0, 0])
    const less = mockResult(file, { sets: SETS, answers: answers.map((a, i) => (i === 0 ? (a! + 1) % 3 : a)) })
    expect(less).toMatchObject({ correct: 14, percent: 56, aboveOldPass: false })
    expect(less.wrong[0]).toBe(0)
  })
})

describe('Probetest: Weitermachen', () => {
  const file = fixture()
  const state = { ...newMockState(1, SETS, false, 5), reached: 12, readLeft: 300_000, begun: true }

  it('ein passender Versuch geht weiter', () => {
    const answers = [...state.answers]
    answers[0] = 2
    answers[11] = 5
    expect(resumeMock({ ...state, answers }, 1, file)).toEqual({ ...state, answers })
  })

  it('ältere Versuche ohne „begun“ beginnen mit dem Fenster', () => {
    const { begun: _, ...old } = state
    expect(resumeMock(old, 1, file)?.begun).toBe(false)
  })

  it('verwirft Versuche, die nicht (mehr) passen', () => {
    const bad = (patch: Record<string, unknown>) => resumeMock({ ...state, ...patch }, 1, file)
    expect(resumeMock(null, 1, file)).toBeNull()
    expect(resumeMock('x', 1, file)).toBeNull()
    expect(resumeMock(state, 2, file)).toBeNull()
    expect(bad({ sets: { ...SETS, readGap: 'h1-pt-ll9' } })).toBeNull()
    expect(bad({ answers: state.answers.slice(1) })).toBeNull()
    expect(bad({ answers: state.answers.map((a, i) => (i === 0 ? 3 : a)) })).toBeNull()
    expect(bad({ answers: state.answers.map((a, i) => (i === 10 ? 5 : a)) })).not.toBeNull()
    expect(bad({ answers: state.answers.map((a, i) => (i === 10 ? 6 : a)) })).toBeNull()
    expect(bad({ answers: state.answers.map((a, i) => (i === 10 ? 1.5 : a)) })).toBeNull()
    expect(bad({ reached: 25 })).toBeNull()
    expect(bad({ readLeft: readTime() + 1 })).toBeNull()
    expect(bad({ readLeft: -1 })).toBeNull()
    expect(bad({ pinyin: 'ja' })).toBeNull()
  })
})

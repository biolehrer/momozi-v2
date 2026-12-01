import { describe, expect, it } from 'vitest'
import type { HeardLine, ExamFile, TextLine } from './content'
import {
  canVisit,
  choicesOf,
  clock,
  exampleSolution,
  EXAM_ITEMS,
  EXAM_PARTS,
  examReady,
  examResult,
  examNeeded,
  examTasks,
  isPicture,
  newExamState,
  pickSets,
  readTime,
  resumeExam,
  sectionRange,
  solutionOf,
  startsPart,
  type ExamSets,
} from './exam'
import { makeRng } from './rng'

const line = (id: string): TextLine => ({ id, zh: '好', words: ['好|hao3'], spoken: 'hao3', de: 'gut' })
const heard = (id: string, voice: 'f' | 'm' = 'f'): HeardLine => ({ ...line(id), voice })
const three = (id: string) => [line(`${id}a`), line(`${id}b`), line(`${id}c`)]
const five = <T>(make: (n: number) => T) => Array.from({ length: EXAM_ITEMS }, (_, i) => make(i + 1))

/** kleiner Abschlusstest mit `n` Sätzen je Form; die richtige Antwort ist jeweils vorhersagbar */
function fixture(n = 2): ExamFile {
  const ids = (p: string) => Array.from({ length: n }, (_, k) => `h1-pt-${p}${k + 1}`)
  return {
    level: 1,
    hearWord: ids('hb').map((id) => ({
      id,
      example: { ask: heard(`${id}-0`), options: three(`${id}-0`), answer: 1 },
      items: five((i) => ({ ask: heard(`${id}-${i}`), options: three(`${id}-${i}`), answer: (i + 1) % 3 })),
    })),
    hearReply: ids('ha').map((id) => ({
      id,
      example: { ask: heard(`${id}-0`), options: three(`${id}-0`), answer: 0 },
      items: five((i) => ({ ask: heard(`${id}-${i}`), options: three(`${id}-${i}`), answer: i % 3 })),
    })),
    // Wörter: Beispiel C (2), Aufgaben die übrigen der Reihe nach
    hearMatch: ids('hd').map((id) => ({
      id,
      options: 'abcdef'.split('').map((c) => line(`${id}-${c}`)),
      example: { lines: [heard(`${id}-0-1`), heard(`${id}-0-2`, 'm')], answer: 2 },
      items: [0, 1, 3, 4, 5].map((answer, i) => ({ lines: [heard(`${id}-${i + 1}-1`), heard(`${id}-${i + 1}-2`, 'm')], answer })),
    })),
    hearQuestion: ids('hf').map((id) => ({
      id,
      example: { say: heard(`${id}-0`), ask: heard(`${id}-0q`, 'm'), options: three(`${id}-0`), answer: 2 },
      items: five((i) => ({ say: heard(`${id}-${i}`), ask: heard(`${id}-${i}q`, 'm'), options: three(`${id}-${i}`), answer: 1 })),
    })),
    // Wörter: Beispiel A (0), Aufgaben B–F
    readMatch: ids('lb').map((id) => ({
      id,
      options: 'abcdef'.split('').map((c) => line(`${id}-${c}`)),
      example: { line: line(`${id}-0`), answer: 0 },
      items: five((i) => ({ line: line(`${id}-${i}`), answer: i })),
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

const SETS: ExamSets = {
  hearWord: 'h1-pt-hb1',
  hearReply: 'h1-pt-ha1',
  hearMatch: 'h1-pt-hd1',
  hearQuestion: 'h1-pt-hf1',
  readMatch: 'h1-pt-lb1',
  readReply: 'h1-pt-la1',
  readGap: 'h1-pt-ll1',
  readText: 'h1-pt-lt1',
}

describe('Abschlusstest: Aufbau', () => {
  it('alle acht Teile der HSK 1 in Prüfungsreihenfolge, je fünf Aufgaben: 40', () => {
    expect(EXAM_PARTS.map((p) => `${p.section} ${p.number}`)).toEqual([
      'hoeren 1',
      'hoeren 2',
      'hoeren 3',
      'hoeren 4',
      'lesen 1',
      'lesen 2',
      'lesen 3',
      'lesen 4',
    ])
    const tasks = examTasks()
    expect(tasks).toHaveLength(40)
    expect(tasks[0]).toEqual({ form: 'hearWord', item: 0 })
    expect(tasks[39]).toEqual({ form: 'readText', item: 4 })
  })

  it('Hören 20 Aufgaben, Lesen 20 in 20 Minuten wie in der Prüfung', () => {
    expect(sectionRange('hoeren')).toEqual({ start: 0, end: 20 })
    expect(sectionRange('lesen')).toEqual({ start: 20, end: 40 })
    expect(readTime()).toBe(20 * 60_000)
  })

  it('ein Teil beginnt alle fünf Aufgaben', () => {
    expect([0, 5, 10, 15, 20, 25, 30, 35].every(startsPart)).toBe(true)
    expect([1, 4, 9, 11, 24, 39].some(startsPart)).toBe(false)
    expect(startsPart(40)).toBe(false)
  })

  it('Uhr in Minuten und Sekunden, aufgerundet', () => {
    expect(clock(15 * 60_000)).toBe('15:00')
    expect(clock(61_001)).toBe('1:02')
    expect(clock(9_000)).toBe('0:09')
    expect(clock(-5)).toBe('0:00')
  })
})

describe('Abschlusstest: Sätze wählen', () => {
  it('startbereit erst mit einem vollständigen Satz je Form', () => {
    expect(examReady(fixture())).toBe(true)
    expect(examReady(undefined)).toBe(false)
    expect(examReady({ ...fixture(), readGap: [] })).toBe(false)
    const short = fixture(1)
    short.readText[0].items.pop()
    expect(examReady(short)).toBe(false)
  })

  it('nimmt je Form einen anderen Satz als beim letzten Mal', () => {
    const file = fixture(2)
    for (let seed = 0; seed < 20; seed++) {
      const sets = pickSets(file, SETS, makeRng(seed))!
      expect(Object.values(sets).every((id) => id.endsWith('2'))).toBe(true)
      expect(Object.keys(sets).sort()).toEqual(Object.keys(SETS).sort())
    }
  })

  it('gibt es nur einen Satz, kommt er wieder; ohne Satz für eine Form geht es nicht', () => {
    expect(pickSets(fixture(1), SETS, makeRng(1))).toEqual(SETS)
    expect(pickSets({ ...fixture(1), hearQuestion: [] }, undefined, makeRng(1))).toBeUndefined()
  })
})

describe('Abschlusstest: Lösungen', () => {
  const file = fixture()

  it('drei Antworten je Höraufgabe und Text, sechs gemeinsame in Lesen 2 und 3', () => {
    expect(choicesOf(file, SETS, { form: 'hearReply', item: 0 })).toHaveLength(3)
    expect(choicesOf(file, SETS, { form: 'hearQuestion', item: 4 })).toHaveLength(3)
    expect(choicesOf(file, SETS, { form: 'readReply', item: 3 })).toHaveLength(6)
    expect(choicesOf(file, SETS, { form: 'readGap', item: 0 })).toEqual(['本|ben3', '喝|he1', '叫|jiao4', '呢|ne5', '太|tai4', '在|zai4'])
  })

  it('Wörter statt Bildern: drei je Aufgabe in Hören 1, sechs gemeinsame in Hören 3 und Lesen 1', () => {
    expect(choicesOf(file, SETS, { form: 'hearWord', item: 2 })).toEqual(three('h1-pt-hb1-3'))
    expect(choicesOf(file, SETS, { form: 'hearMatch', item: 0 })).toHaveLength(6)
    expect(choicesOf(file, SETS, { form: 'readMatch', item: 4 }).map((c) => (typeof c === 'string' ? c : c.id))).toEqual(
      'abcdef'.split('').map((c) => `h1-pt-lb1-${c}`),
    )
    expect(examTasks().slice(0, 5).map((t) => solutionOf(file, SETS, t))).toEqual([2, 0, 1, 2, 0])
    expect(examTasks().slice(10, 15).map((t) => solutionOf(file, SETS, t))).toEqual([0, 1, 3, 4, 5])
    expect(examTasks().slice(20, 25).map((t) => solutionOf(file, SETS, t))).toEqual([1, 2, 3, 4, 5])
    expect(exampleSolution(file, SETS, 'hearWord')).toBe(1)
    expect(exampleSolution(file, SETS, 'hearMatch')).toBe(2)
    expect(exampleSolution(file, SETS, 'readMatch')).toBe(0)
  })

  it('Lückenwort als Stelle in den Wörtern A–F', () => {
    expect(examTasks().slice(30, 35).map((t) => solutionOf(file, SETS, t))).toEqual([0, 1, 3, 4, 5])
    expect(exampleSolution(file, SETS, 'readGap')).toBe(2)
    expect(exampleSolution(file, SETS, 'readReply')).toBe(5)
    expect(exampleSolution(file, SETS, 'hearQuestion')).toBe(2)
  })

  it('Aufgabe in einem Satz, den es nicht gibt: keine Lösung', () => {
    expect(solutionOf(file, { ...SETS, readGap: 'h1-pt-ll9' }, { form: 'readGap', item: 0 })).toBe(-1)
    expect(choicesOf(file, { ...SETS, readText: 'h1-pt-lt9' }, { form: 'readText', item: 0 })).toEqual([])
  })
})

describe('Abschlusstest: Ablauf', () => {
  it('im Hören nur die laufende Aufgabe, im Lesen jede Lese-Aufgabe', () => {
    expect(canVisit(3, 3)).toBe(true)
    expect(canVisit(3, 2)).toBe(false)
    expect(canVisit(3, 4)).toBe(false)
    expect(canVisit(13, 22)).toBe(false)
    expect(canVisit(20, 39)).toBe(true)
    expect(canVisit(27, 20)).toBe(true)
    expect(canVisit(27, 19)).toBe(false)
    expect(canVisit(27, 40)).toBe(false)
  })

  it('neuer Versuch: alles offen, volle Lesezeit, Fenster des ersten Teils noch nicht bestätigt', () => {
    const s = newExamState('h1-l44', SETS, true, 1000)
    expect(s.answers).toEqual(Array(40).fill(null))
    expect(s).toMatchObject({ lesson: 'h1-l44', started: 1000, reached: 0, pinyin: true, readLeft: readTime(), begun: false })
  })
})

describe('Abschlusstest: Auswertung', () => {
  const file = fixture()
  const right = examTasks().map((t) => solutionOf(file, SETS, t))

  it('alles richtig', () => {
    const r = examResult(file, { sets: SETS, answers: right })
    expect(r).toMatchObject({ correct: 40, total: 40, percent: 100, wrong: [], needed: 32, passed: true })
    expect(r.sections).toEqual([
      { id: 'hoeren', correct: 20, total: 20 },
      { id: 'lesen', correct: 20, total: 20 },
    ])
  })

  it('offene Aufgaben zählen als falsch; bestanden ab 80 Prozent (32 von 40)', () => {
    const answers = right.map((a, i) => (i < 32 ? a : null))
    const r = examResult(file, { sets: SETS, answers })
    expect(r).toMatchObject({ correct: 32, percent: 80, passed: true })
    expect(r.wrong).toEqual([32, 33, 34, 35, 36, 37, 38, 39])
    expect(r.parts.map((p) => p.correct)).toEqual([5, 5, 5, 5, 5, 5, 2, 0])
    const less = examResult(file, { sets: SETS, answers: answers.map((a, i) => (i === 0 ? (a! + 1) % 3 : a)) })
    expect(less).toMatchObject({ correct: 31, percent: 78, passed: false })
    expect(less.wrong[0]).toBe(0)
  })

  it('Grenze zum Bestehen', () => {
    expect(examNeeded(25)).toBe(20)
    expect(examNeeded(40)).toBe(32)
    expect(examNeeded(36)).toBe(29)
  })
})

describe('Abschlusstest: Weitermachen', () => {
  const file = fixture()
  const state = { ...newExamState('h1-l44', SETS, false, 5), reached: 22, readLeft: 300_000, begun: true }

  it('ein passender Versuch geht weiter', () => {
    const answers = [...state.answers]
    answers[0] = 2
    answers[21] = 5
    expect(resumeExam({ ...state, answers }, 'h1-l44', file)).toEqual({ ...state, answers })
  })

  it('Versuche aus der Fassung mit 25 Aufgaben (ohne Bildteile) fangen neu an', () => {
    const { hearWord: _a, hearMatch: _b, readMatch: _c, ...old } = SETS
    expect(resumeExam({ ...state, sets: old, answers: Array(25).fill(null), reached: 12 }, 'h1-l44', file)).toBeNull()
  })

  it('Versuche aus der Fassung mit Bildern fangen neu an', () => {
    const { hearWord: _a, readMatch: _b, ...rest } = SETS
    const sets = { ...rest, hearPicture: 'h1-pt-hb1', readPicture: 'h1-pt-lb1' }
    expect(resumeExam({ ...state, sets }, 'h1-l44', file)).toBeNull()
  })

  it('ältere Versuche ohne „begun“ beginnen mit dem Fenster', () => {
    const { begun: _, ...old } = state
    expect(resumeExam(old, 'h1-l44', file)?.begun).toBe(false)
  })

  it('verwirft Versuche, die nicht (mehr) passen', () => {
    const bad = (patch: Record<string, unknown>) => resumeExam({ ...state, ...patch }, 'h1-l44', file)
    expect(resumeExam(null, 'h1-l44', file)).toBeNull()
    expect(resumeExam('x', 'h1-l44', file)).toBeNull()
    expect(resumeExam(state, 'h1-l45', file)).toBeNull()
    expect(bad({ sets: { ...SETS, readGap: 'h1-pt-ll9' } })).toBeNull()
    expect(bad({ answers: state.answers.slice(1) })).toBeNull()
    expect(bad({ answers: state.answers.map((a, i) => (i === 0 ? 3 : a)) })).toBeNull()
    expect(bad({ answers: state.answers.map((a, i) => (i === 25 ? 5 : a)) })).not.toBeNull()
    expect(bad({ answers: state.answers.map((a, i) => (i === 25 ? 6 : a)) })).toBeNull()
    expect(bad({ answers: state.answers.map((a, i) => (i === 25 ? 1.5 : a)) })).toBeNull()
    expect(bad({ answers: state.answers.map((a, i) => (i === 10 ? 5 : a)) })).not.toBeNull()
    expect(bad({ answers: state.answers.map((a, i) => (i === 2 ? 3 : a)) })).toBeNull()
    expect(bad({ reached: 40 })).toBeNull()
    expect(bad({ readLeft: readTime() + 1 })).toBeNull()
    expect(bad({ readLeft: -1 })).toBeNull()
    expect(bad({ pinyin: 'ja' })).toBeNull()
  })
})

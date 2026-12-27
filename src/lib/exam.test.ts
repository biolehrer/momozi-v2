import { describe, expect, it } from 'vitest'
import type { HeardLine, ExamFile, TextLine } from './content'
import {
  examOfLesson,
  isMidTest,
  testName,
  canVisit,
  choicesOf,
  clock,
  exampleSolution,
  EXAM_ITEMS,
  EXAM_LAYOUTS,
  slotOf,
  timedRange,
  answerCount,
  charToWrite,
  writtenRight,
  WRITE_RIGHT,
  WRITE_WRONG,
  type ExamTask,
  examReady,
  examResult,
  examNeeded,
  examTasks,
  newExamState,
  pickSets,
  readTime,
  resumeExam,
  sectionRange,
  solutionOf,
  startsPart,
  type ExamSets,
  isRight,
  partSize,
  sentenceForms,
  otherForms,
  typedRight,
  textOf,
  sayOf,
  fillPieces,
  textResult,
  textLineRight,
  typedLines,
  joinTyped,
  hasExample,
  partNumber,
  partNumbers,
  EXAM_TEXT_WRONG_MAX,
  groupAt,
  talkOf,
  textWrongMax,
} from './exam'
import { makeRng } from './rng'

const L1 = EXAM_LAYOUTS[1]
const L2 = EXAM_LAYOUTS[2]
/** Aufgabe im ersten Block ihres Teils */
const task = (form: ExamTask['form'], item: number, block = 0): ExamTask => ({ form, item, block, slot: slotOf(form, block) })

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
    expect(L1.parts.map((p) => `${p.section} ${p.number}`)).toEqual([
      'hoeren 1',
      'hoeren 2',
      'hoeren 3',
      'hoeren 4',
      'lesen 1',
      'lesen 2',
      'lesen 3',
      'lesen 4',
    ])
    const tasks = examTasks(L1)
    expect(tasks).toHaveLength(40)
    expect(tasks[0]).toEqual(task('hearWord', 0))
    expect(tasks[39]).toEqual(task('readText', 4))
  })

  it('Hören 20 Aufgaben, Lesen 20 in 20 Minuten wie in der Prüfung', () => {
    expect(sectionRange(L1, 'hoeren')).toEqual({ start: 0, end: 20 })
    expect(sectionRange(L1, 'lesen')).toEqual({ start: 20, end: 40 })
    expect(readTime(L1)).toBe(20 * 60_000)
  })

  it('ein Teil beginnt alle fünf Aufgaben', () => {
    expect([0, 5, 10, 15, 20, 25, 30, 35].every((i) => startsPart(L1, i))).toBe(true)
    expect([1, 4, 9, 11, 24, 39].some((i) => startsPart(L1, i))).toBe(false)
    expect(startsPart(L1, 40)).toBe(false)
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
    expect(examReady(fixture(), L1)).toBe(true)
    expect(examReady(undefined, L1)).toBe(false)
    expect(examReady({ ...fixture(), readGap: [] }, L1)).toBe(false)
    const short = fixture(1)
    short.readText[0].items.pop()
    expect(examReady(short, L1)).toBe(false)
  })

  it('nimmt je Form einen anderen Satz als beim letzten Mal', () => {
    const file = fixture(2)
    for (let seed = 0; seed < 20; seed++) {
      const sets = pickSets(file, L1, SETS, makeRng(seed))!
      expect(Object.values(sets).every((id) => id.endsWith('2'))).toBe(true)
      expect(Object.keys(sets).sort()).toEqual(Object.keys(SETS).sort())
    }
  })

  it('gibt es nur einen Satz, kommt er wieder; ohne Satz für eine Form geht es nicht', () => {
    expect(pickSets(fixture(1), L1, SETS, makeRng(1))).toEqual(SETS)
    expect(pickSets({ ...fixture(1), hearQuestion: [] }, L1, undefined, makeRng(1))).toBeUndefined()
  })
})

describe('Abschlusstest: Lösungen', () => {
  const file = fixture()

  it('drei Antworten je Höraufgabe und Text, sechs gemeinsame in Lesen 2 und 3', () => {
    expect(choicesOf(file, SETS, task('hearReply', 0))).toHaveLength(3)
    expect(choicesOf(file, SETS, task('hearQuestion', 4))).toHaveLength(3)
    expect(choicesOf(file, SETS, task('readReply', 3))).toHaveLength(6)
    expect(choicesOf(file, SETS, task('readGap', 0))).toEqual(['本|ben3', '喝|he1', '叫|jiao4', '呢|ne5', '太|tai4', '在|zai4'])
  })

  it('Wörter statt Bildern: drei je Aufgabe in Hören 1, sechs gemeinsame in Hören 3 und Lesen 1', () => {
    expect(choicesOf(file, SETS, task('hearWord', 2))).toEqual(three('h1-pt-hb1-3'))
    expect(choicesOf(file, SETS, task('hearMatch', 0))).toHaveLength(6)
    expect(choicesOf(file, SETS, task('readMatch', 4)).map((c) => (typeof c === 'string' ? c : 'id' in c ? c.id : c.part))).toEqual(
      'abcdef'.split('').map((c) => `h1-pt-lb1-${c}`),
    )
    expect(examTasks(L1).slice(0, 5).map((t) => solutionOf(file, SETS, t))).toEqual([2, 0, 1, 2, 0])
    expect(examTasks(L1).slice(10, 15).map((t) => solutionOf(file, SETS, t))).toEqual([0, 1, 3, 4, 5])
    expect(examTasks(L1).slice(20, 25).map((t) => solutionOf(file, SETS, t))).toEqual([1, 2, 3, 4, 5])
    expect(exampleSolution(file, SETS, 'hearWord')).toBe(1)
    expect(exampleSolution(file, SETS, 'hearMatch')).toBe(2)
    expect(exampleSolution(file, SETS, 'readMatch')).toBe(0)
  })

  it('Lückenwort als Stelle in den Wörtern A–F', () => {
    expect(examTasks(L1).slice(30, 35).map((t) => solutionOf(file, SETS, t))).toEqual([0, 1, 3, 4, 5])
    expect(exampleSolution(file, SETS, 'readGap')).toBe(2)
    expect(exampleSolution(file, SETS, 'readReply')).toBe(5)
    expect(exampleSolution(file, SETS, 'hearQuestion')).toBe(2)
  })

  it('Aufgabe in einem Satz, den es nicht gibt: keine Lösung', () => {
    expect(solutionOf(file, { ...SETS, readGap: 'h1-pt-ll9' }, task('readGap', 0))).toBe(-1)
    expect(choicesOf(file, { ...SETS, readText: 'h1-pt-lt9' }, task('readText', 0))).toEqual([])
  })
})

describe('Abschlusstest: Ablauf', () => {
  it('im Hören nur die laufende Aufgabe, im Lesen jede Lese-Aufgabe', () => {
    expect(canVisit(L1, 3, 3)).toBe(true)
    expect(canVisit(L1, 3, 2)).toBe(false)
    expect(canVisit(L1, 3, 4)).toBe(false)
    expect(canVisit(L1, 13, 22)).toBe(false)
    expect(canVisit(L1, 20, 39)).toBe(true)
    expect(canVisit(L1, 27, 20)).toBe(true)
    expect(canVisit(L1, 27, 19)).toBe(false)
    expect(canVisit(L1, 27, 40)).toBe(false)
  })

  it('neuer Versuch: alles offen, volle Lesezeit, Fenster des ersten Teils noch nicht bestätigt', () => {
    const s = newExamState(L1, 'h1-l44', SETS, true, 1000)
    expect(s.answers).toEqual(Array(40).fill(null))
    expect(s).toMatchObject({ lesson: 'h1-l44', started: 1000, reached: 0, pinyin: true, readLeft: readTime(L1), begun: false })
  })
})

describe('Abschlusstest: Auswertung', () => {
  const file = fixture()
  const right = examTasks(L1).map((t) => solutionOf(file, SETS, t))

  it('alles richtig', () => {
    const r = examResult(file, L1, { sets: SETS, answers: right })
    expect(r).toMatchObject({ correct: 40, total: 40, percent: 100, wrong: [], needed: 32, passed: true })
    expect(r.sections).toEqual([
      { id: 'hoeren', correct: 20, total: 20 },
      { id: 'lesen', correct: 20, total: 20 },
    ])
  })

  it('offene Aufgaben zählen als falsch; bestanden ab 80 Prozent (32 von 40)', () => {
    const answers = right.map((a, i) => (i < 32 ? a : null))
    const r = examResult(file, L1, { sets: SETS, answers })
    expect(r).toMatchObject({ correct: 32, percent: 80, passed: true })
    expect(r.wrong).toEqual([32, 33, 34, 35, 36, 37, 38, 39])
    expect(r.parts.map((p) => p.correct)).toEqual([5, 5, 5, 5, 5, 5, 2, 0])
    const less = examResult(file, L1, { sets: SETS, answers: answers.map((a, i) => (i === 0 ? (a! + 1) % 3 : a)) })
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
  const state = { ...newExamState(L1, 'h1-l44', SETS, false, 5), reached: 22, readLeft: 300_000, begun: true }

  it('ein passender Versuch geht weiter', () => {
    const answers = [...state.answers]
    answers[0] = 2
    answers[21] = 5
    expect(resumeExam({ ...state, answers }, 'h1-l44', file, L1)).toEqual({ ...state, answers })
  })

  it('Versuche aus der Fassung mit 25 Aufgaben (ohne Bildteile) fangen neu an', () => {
    const { hearWord: _a, hearMatch: _b, readMatch: _c, ...old } = SETS
    expect(resumeExam({ ...state, sets: old, answers: Array(25).fill(null), reached: 12 }, 'h1-l44', file, L1)).toBeNull()
  })

  it('Versuche aus der Fassung mit Bildern fangen neu an', () => {
    const { hearWord: _a, readMatch: _b, ...rest } = SETS
    const sets = { ...rest, hearPicture: 'h1-pt-hb1', readPicture: 'h1-pt-lb1' }
    expect(resumeExam({ ...state, sets }, 'h1-l44', file, L1)).toBeNull()
  })

  it('ältere Versuche ohne „begun“ beginnen mit dem Fenster', () => {
    const { begun: _, ...old } = state
    expect(resumeExam(old, 'h1-l44', file, L1)?.begun).toBe(false)
  })

  it('verwirft Versuche, die nicht (mehr) passen', () => {
    const bad = (patch: Record<string, unknown>) => resumeExam({ ...state, ...patch }, 'h1-l44', file, L1)
    expect(resumeExam(null, 'h1-l44', file, L1)).toBeNull()
    expect(resumeExam('x', 'h1-l44', file, L1)).toBeNull()
    expect(resumeExam(state, 'h1-l45', file, L1)).toBeNull()
    expect(bad({ sets: { ...SETS, readGap: 'h1-pt-ll9' } })).toBeNull()
    expect(bad({ answers: state.answers.slice(1) })).toBeNull()
    expect(bad({ answers: state.answers.map((a, i) => (i === 0 ? 3 : a)) })).toBeNull()
    expect(bad({ answers: state.answers.map((a, i) => (i === 25 ? 5 : a)) })).not.toBeNull()
    expect(bad({ answers: state.answers.map((a, i) => (i === 25 ? 6 : a)) })).toBeNull()
    expect(bad({ answers: state.answers.map((a, i) => (i === 25 ? 1.5 : a)) })).toBeNull()
    expect(bad({ answers: state.answers.map((a, i) => (i === 10 ? 5 : a)) })).not.toBeNull()
    expect(bad({ answers: state.answers.map((a, i) => (i === 2 ? 3 : a)) })).toBeNull()
    expect(bad({ reached: 40 })).toBeNull()
    expect(bad({ readLeft: readTime(L1) + 1 })).toBeNull()
    expect(bad({ readLeft: -1 })).toBeNull()
    expect(bad({ pinyin: 'ja' })).toBeNull()
  })
})

/** HSK 2: die Formen von HSK 1 und die neuen, je zwei Sätze (Teile mit zwei Blöcken brauchen zwei) */
function fixture2(): ExamFile {
  const base = fixture(2)
  const ids = (p: string) => [1, 2].map((k) => `h2-pt-${p}${k}`)
  return {
    ...base,
    level: 2,
    hearTalk: ids('hc').map((id) => ({
      id,
      example: { lines: [heard(`${id}-0a`), heard(`${id}-0b`, 'm')], ask: heard(`${id}-0q`), options: three(`${id}-0`), answer: 0 },
      items: five((i) => ({ lines: [heard(`${id}-${i}a`), heard(`${id}-${i}b`, 'm')], ask: heard(`${id}-${i}q`), options: three(`${id}-${i}`), answer: 2 })),
    })),
    // Bausteine: Beispiel 十 (E, 4), Aufgaben die übrigen
    writePart: ids('sa').map((id) => ({
      id,
      options: ['女', '口', '木', '日', '十', '月'],
      example: { word: '什么|shen2 me5', char: 0, shown: '亻', answer: 4 },
      items: [0, 1, 2, 3, 5].map((answer) => ({ word: '好|hao3', char: 0, shown: '子', place: 'left' as const, answer })),
    })),
    writeChar: ids('sb').map((id) => ({
      id,
      example: { line: { ...line(`${id}-0`), zh: '喝茶', words: ['喝|he1', '茶|cha2'] }, gap: 1 },
      items: five((i) => ({ line: { ...line(`${id}-${i}`), zh: '时间', words: ['时间|shi2 jian1'] }, gap: 0, char: 1 })),
    })),
  }
}

describe('Abschlusstest HSK 2', () => {
  const file = fixture2()
  const tasks = examTasks(L2)
  const sets = pickSets(file, L2, undefined, makeRng(3))!

  it('neun Teile, Hören 2 und 3 und Lesen 3 in zwei Blöcken: 60 Aufgaben', () => {
    expect(L2.parts.map((p) => `${p.section} ${p.number}${p.blocks === 2 ? ' ×2' : ''}`)).toEqual([
      'hoeren 1',
      'hoeren 2 ×2',
      'hoeren 3 ×2',
      'lesen 1',
      'lesen 2',
      'lesen 3 ×2',
      'lesen 4',
      'schreiben 1',
      'schreiben 2',
    ])
    expect(tasks).toHaveLength(60)
    expect(sectionRange(L2, 'hoeren')).toEqual({ start: 0, end: 25 })
    expect(sectionRange(L2, 'lesen')).toEqual({ start: 25, end: 50 })
    expect(sectionRange(L2, 'schreiben')).toEqual({ start: 50, end: 60 })
    expect(tasks[10]).toEqual(task('hearMatch', 0, 1))
    expect(tasks[10].slot).toBe('hearMatch2')
  })

  it('HSK 1 hat kein Schreiben', () => {
    expect(sectionRange(L1, 'schreiben')).toEqual({ start: 40, end: 40 })
    expect(timedRange(L1)).toEqual({ start: 20, end: 40 })
  })

  it('eine Uhr für Lesen und Schreiben: 35 Minuten, frei springen zwischen beiden', () => {
    expect(timedRange(L2)).toEqual({ start: 25, end: 60 })
    expect(readTime(L2)).toBe(35 * 60_000)
    expect(canVisit(L2, 24, 25)).toBe(false)
    expect(canVisit(L2, 30, 59)).toBe(true)
    expect(canVisit(L2, 55, 25)).toBe(true)
  })

  it('Fenster vor jedem Teil und vor einem Block mit neuen Wahlen A–F', () => {
    const starts = tasks.flatMap((_, i) => (startsPart(L2, i) ? [i] : []))
    // Hören 3 (15–24) hat Antworten je Aufgabe: kein zweites Fenster bei 20
    expect(starts).toEqual([0, 5, 10, 15, 25, 30, 35, 40, 45, 50, 55])
  })

  it('zwei verschiedene Sätze für die zwei Blöcke, nach Möglichkeit andere als beim letzten Mal', () => {
    expect(sets.hearMatch).not.toBe(sets.hearMatch2)
    expect(sets.hearTalk).not.toBe(sets.hearTalk2)
    expect(sets.readReply).not.toBe(sets.readReply2)
    expect(Object.keys(sets)).toHaveLength(12)
    const again = pickSets(file, L2, sets, makeRng(4))!
    expect(again.writePart).not.toBe(sets.writePart)
    expect(new Set([again.hearTalk, again.hearTalk2])).toEqual(new Set([sets.hearTalk, sets.hearTalk2]))
  })

  it('startbereit erst mit zwei Sätzen für Teile mit zwei Blöcken', () => {
    expect(examReady(file, L2)).toBe(true)
    expect(examReady({ ...file, hearTalk: file.hearTalk!.slice(0, 1) }, L2)).toBe(false)
    expect(examReady({ ...file, writeChar: undefined }, L2)).toBe(false)
    expect(examReady(file, undefined)).toBe(false)
    expect(pickSets({ ...file, readReply: file.readReply.slice(0, 1) }, L2, undefined, makeRng(1))).toBeUndefined()
  })

  it('Gespräch und Frage: drei Antworten; Bausteine: sechs gemeinsame', () => {
    expect(choicesOf(file, sets, task('hearTalk', 1, 1))).toHaveLength(3)
    expect(solutionOf(file, sets, task('hearTalk', 1, 1))).toBe(2)
    expect(choicesOf(file, sets, task('writePart', 0))).toEqual(['女', '口', '木', '日', '十', '月'].map((part) => ({ part })))
    expect(tasks.slice(50, 55).map((t) => solutionOf(file, sets, t))).toEqual([0, 1, 2, 3, 5])
    expect(exampleSolution(file, sets, 'writePart')).toBe(4)
  })

  it('Zeichen schreiben: richtig oder falsch statt einer Wahl', () => {
    const t = task('writeChar', 2)
    expect(choicesOf(file, sets, t)).toEqual([])
    expect(answerCount(file, sets, t)).toBe(2)
    expect(solutionOf(file, sets, t)).toBe(WRITE_RIGHT)
    expect(exampleSolution(file, sets, 'writeChar')).toBe(-1)
    const it = file.writeChar![0].items[0]
    expect(charToWrite(it)).toBe('间')
    expect(charToWrite(file.writeChar![0].example)).toBe('茶')
    expect(writtenRight({ given: 0 })).toBe(true)
    expect(writtenRight({ given: 1 })).toBe(false)
  })

  it('Auswertung über drei Abschnitte, bestanden ab 48 von 60', () => {
    const right = tasks.map((t) => solutionOf(file, sets, t))
    const r = examResult(file, L2, { sets, answers: right.map((a, i) => (i < 48 ? a : i === 59 ? 0 : null)) })
    expect(r).toMatchObject({ correct: 48, total: 60, needed: 48, passed: true })
    expect(r.sections).toEqual([
      { id: 'hoeren', correct: 25, total: 25 },
      { id: 'lesen', correct: 23, total: 25 },
      { id: 'schreiben', correct: 0, total: 10 },
    ])
    expect(r.parts.map((p) => p.total)).toEqual([5, 10, 10, 5, 5, 10, 5, 5, 5])
  })

  it('Weitermachen prüft beide Blöcke und Schreiben 2', () => {
    const state = { ...newExamState(L2, 'h2-l40', sets, true, 1), reached: 52, readLeft: 60_000, begun: true }
    expect(resumeExam(state, 'h2-l40', file, L2)).toEqual(state)
    const { hearTalk2: _, ...missing } = sets
    expect(resumeExam({ ...state, sets: missing }, 'h2-l40', file, L2)).toBeNull()
    const written = state.answers.map((a, i) => (i === 57 ? WRITE_RIGHT : a))
    expect(resumeExam({ ...state, answers: written }, 'h2-l40', file, L2)).not.toBeNull()
    expect(resumeExam({ ...state, answers: state.answers.map((a, i) => (i === 57 ? 2 : a)) }, 'h2-l40', file, L2)).toBeNull()
    expect(resumeExam(state, 'h2-l40', file, L1)).toBeNull()
  })
})

describe('Abschlusstest HSK 3', () => {
  const L3 = EXAM_LAYOUTS[3]
  const n = (k: number) => Array.from({ length: k }, (_, i) => i)
  const six = (id: string) => 'abcdef'.split('').map((c) => line(`${id}-${c}`))
  const talk = (id: string, lines: number) => ({
    lines: n(lines).map((j) => heard(`${id}l${j}`, j % 2 ? 'm' : 'f')),
    ask: heard(`${id}q`),
    options: three(id),
    answer: 1,
  })
  const set = <T>(id: string, make: (i: number) => T, size = EXAM_ITEMS, block?: number) => ({
    id,
    ...(block ? { block } : {}),
    example: make(0),
    items: n(size).map((i) => make(i + 1)),
  })
  // Satz schreiben: 我们明天见面。, dazu die Fassung 明天我们见面
  const typing = (id: string) => ({
    line: { id, zh: '我们明天见面。', words: ['我们|wo3 men5', '明天|ming2 tian1', '见|jian4', '面|mian4'], spoken: '', de: 'Wir sehen uns morgen.' },
    word: 1,
    alt: [['明天|ming2 tian1', '我们|wo3 men5', '见|jian4', '面|mian4']],
  })
  const file: ExamFile = {
    level: 3,
    hearWord: [],
    hearReply: [],
    readMatch: [],
    hearMatch: ['h3-pt-hm1', 'h3-pt-hm2'].map((id) => ({ ...set(id, (i) => ({ lines: [heard(`${id}-${i}a`), heard(`${id}-${i}b`, 'm')], answer: i })), options: six(id) })),
    hearTalk: [set('h3-pt-ht1', (i) => talk(`h3-pt-ht1-${i}`, 2)), set('h3-pt-ht2', (i) => talk(`h3-pt-ht2-${i}`, 4), EXAM_ITEMS, 2)],
    hearQuestion: ['h3-pt-hq1', 'h3-pt-hq2'].map((id) =>
      set(id, (i) => ({ say: heard(`${id}-${i}s`), ask: heard(`${id}-${i}q`, 'm'), options: three(`${id}-${i}`), answer: 2 })),
    ),
    readReply: ['h3-pt-rr1', 'h3-pt-rr2'].map((id) => ({ ...set(id, (i) => ({ line: line(`${id}-${i}`), answer: i })), options: six(id) })),
    readGap: [
      { ...set('h3-pt-rg1', (i) => ({ line: { ...line(`rg1-${i}`), words: [`${i}|x`] }, gap: 0 })), options: n(6).map((i) => `${i}|x`) },
      { ...set('h3-pt-rg2', (i) => ({ before: line(`rg2-${i}b`), line: { ...line(`rg2-${i}`), words: [`${i}|x`] }, gap: 0 }), EXAM_ITEMS, 2), options: n(6).map((i) => `${i}|x`) },
    ],
    readText: [
      set('h3-pt-rt1', (i) => ({ text: [line(`rt1-${i}t`)], ask: line(`rt1-${i}q`), options: three(`rt1-${i}`), answer: 0 }), 6),
      set('h3-pt-rt2', (i) => ({ ...(i % 2 ? { text: [line(`rt2-${i}t`)] } : {}), ask: line(`rt2-${i}q`), options: three(`rt2-${i}`), answer: 0 }), 4, 2),
    ],
    writeChar: [set('h3-pt-wc1', (i) => ({ line: { ...line(`wc1-${i}`), words: ['好|hao3'] }, gap: 0 }))],
    writeSentence: [set('h3-pt-ws1', (i) => typing(`h3-pt-ws1-${i}`))],
  }
  const tasks = examTasks(L3)
  const sets = pickSets(file, L3, undefined, makeRng(5))!

  it('acht Teile, alle außer Schreiben in zwei Blöcken: 70 Aufgaben, Lesen 3 mit sechs und vier', () => {
    expect(L3.parts.map((p) => `${p.form} ${partSize(p)}`)).toEqual([
      'hearMatch 10',
      'hearTalk 10',
      'hearQuestion 10',
      'readReply 10',
      'readGap 10',
      'readText 10',
      'writeChar 5',
      'writeSentence 5',
    ])
    expect(tasks).toHaveLength(70)
    expect(sectionRange(L3, 'hoeren')).toEqual({ start: 0, end: 30 })
    expect(sectionRange(L3, 'lesen')).toEqual({ start: 30, end: 60 })
    expect(sectionRange(L3, 'schreiben')).toEqual({ start: 60, end: 70 })
    expect(tasks[56]).toEqual(task('readText', 0, 1))
    expect(examNeeded(70)).toBe(56)
  })

  it('Lesen und Schreiben zusammen 50 Minuten (Schreiben zwei je Aufgabe)', () => {
    expect(readTime(L3)).toBe(50 * 60_000)
  })

  it('Fenster auch vor zweiten Blöcken, die anders sind (längere Gespräche, Wechsel, zwei Fragen je Text)', () => {
    const starts = tasks.flatMap((_, i) => (startsPart(L3, i) ? [i] : []))
    expect(starts).toEqual([0, 5, 10, 15, 20, 30, 35, 40, 45, 50, 56, 60, 65])
  })

  it('jeder Block nimmt seinen eigenen Satz; fehlt einer, geht es nicht', () => {
    expect(examReady(file, L3)).toBe(true)
    expect(sets.hearTalk).toBe('h3-pt-ht1')
    expect(sets.hearTalk2).toBe('h3-pt-ht2')
    expect(sets.readGap2).toBe('h3-pt-rg2')
    expect(sets.readText2).toBe('h3-pt-rt2')
    expect(new Set([sets.hearMatch, sets.hearMatch2]).size).toBe(2)
    expect(examReady({ ...file, hearTalk: file.hearTalk!.slice(0, 1) }, L3)).toBe(false)
    expect(examReady({ ...file, readText: [file.readText[0], file.readText[0]] }, L3)).toBe(false)
    expect(pickSets({ ...file, readGap: file.readGap.slice(1) }, L3, undefined, makeRng(1))).toBeUndefined()
  })

  it('zweite Frage ohne eigenen Text nimmt den Text davor', () => {
    const items = file.readText[1].items
    expect(textOf(items, 0)[0].id).toBe('rt2-1t')
    expect(textOf(items, 1)[0].id).toBe('rt2-1t')
    expect(textOf(items, 2)[0].id).toBe('rt2-3t')
    expect(textOf([], 0)).toEqual([])
  })

  it('Satz schreiben: richtig ist der Satz oder eine weitere Fassung, Satzzeichen zählen nicht', () => {
    const it = typing('x')
    expect(sentenceForms(it)).toHaveLength(2)
    expect(typedRight(it, '我们明天见面')).toBe(true)
    expect(typedRight(it, '我们明天见面。')).toBe(true)
    expect(typedRight(it, '明天我们见面')).toBe(true)
    expect(typedRight(it, '我们见面明天')).toBe(false)
    expect(typedRight(it, '我们明天见')).toBe(false)
    expect(typedRight(it, '')).toBe(false)
    const t = task('writeSentence', 0)
    expect(isRight(file, sets, t, WRITE_RIGHT)).toBe(true)
    expect(isRight(file, sets, t, WRITE_WRONG)).toBe(false)
    expect(isRight(file, sets, t, null)).toBe(false)
    expect(answerCount(file, sets, t)).toBe(2)
  })

  it('„Auch richtig“ zeigt jede weitere Fassung einmal, nicht die, die nur anders zerlegt sind', () => {
    const line = { id: 'w', zh: '我正在家。', words: ['我|wo3', '正|zheng4', '在|zai4', '家|jia1'], spoken: '', de: 'Ich bin gerade zu Hause.' }
    const alt = [
      ['我|wo3', '正在|zheng4 zai4', '家|jia1'],
      ['我|wo3', '在|zai4', '家|jia1'],
      ['我|wo3', '在|zai4', '家|jia1', '呢|ne5'],
      ['我|wo3', '在|zai4', '家|jia1'],
    ]
    expect(otherForms({ line, alt })).toEqual(['我在家', '我在家呢'])
    expect(otherForms({ line })).toEqual([])
  })

  it('Auswertung; Weitermachen prüft die Blöcke und die getippten Sätze', () => {
    const right = tasks.map((t) => solutionOf(file, sets, t))
    expect(examResult(file, L3, { sets, answers: right })).toMatchObject({ correct: 70, passed: true })
    const state = { ...newExamState(L3, 'h3-l51', sets, false, 1), reached: 61, readLeft: 60_000, begun: true }
    expect(resumeExam(state, 'h3-l51', file, L3)).toEqual(state)
    expect(resumeExam({ ...state, sets: { ...sets, readText2: 'h3-pt-rt1' } }, 'h3-l51', file, L3)).toBeNull()
    const typed = { ...state, answers: state.answers.map((a, i) => (i === 66 ? WRITE_RIGHT : a)), typed: { 66: '我们明天见面' } }
    expect(resumeExam(JSON.parse(JSON.stringify(typed)), 'h3-l51', file, L3)).toEqual({ ...typed, typed: { '66': '我们明天见面' } })
    // getippter Text nur bei Aufgaben „Satz schreiben“ (60–64 sind Zeichen schreiben)
    expect(resumeExam({ ...typed, typed: { 60: '好' } }, 'h3-l51', file, L3)).toBeNull()
    expect(resumeExam({ ...typed, typed: { 66: 5 } }, 'h3-l51', file, L3)).toBeNull()
  })
})

describe('Abschlusstest HSK 4', () => {
  const L4 = EXAM_LAYOUTS[4]
  const n = (k: number) => Array.from({ length: k }, (_, i) => i)
  const four = (id: string) => 'abcd'.split('').map((c) => line(`${id}${c}`))
  const set = <T>(id: string, make: (i: number) => T, size: number, block?: number) => ({
    id,
    ...(block ? { block } : {}),
    example: make(0),
    items: n(size).map((i) => make(i + 1)),
  })
  const typing = (id: string, zh: string, words: string[]) => ({ line: { id, zh, words, spoken: '', de: 'x' } })
  // Text schreiben: vier Sätze, der zweite auch umgestellt richtig
  const essay = {
    topic: 'Mein Wochenende',
    lines: [
      typing('wt-1', '我们明天见面。', ['我们|wo3 men5', '明天|ming2 tian1', '见|jian4', '面|mian4']),
      { ...typing('wt-2', '我很忙。', ['我|wo3', '很|hen3', '忙|mang2']), alt: [['我|wo3', '太|tai4', '忙|mang2']] },
      typing('wt-3', '你好。', ['你|ni3', '好|hao3']),
      typing('wt-4', '谢谢。', ['谢谢|xie4 xie5']),
    ],
  }
  const file: ExamFile = {
    level: 4,
    hearWord: [],
    hearReply: [],
    hearMatch: [],
    readMatch: [],
    readReply: [],
    hearTalk: ['h4-pt-ht1', 'h4-pt-ht2'].map((id) =>
      set(id, (i) => ({ lines: [heard(`${id}-${i}a`), heard(`${id}-${i}b`, 'm')], ask: heard(`${id}-${i}q`), options: four(`${id}-${i}`), answer: 3 }), 7),
    ),
    hearQuestion: [
      set('h4-pt-hq1', (i) => ({ say: heard(`hq1-${i}s`), ask: heard(`hq1-${i}q`, 'm'), options: four(`hq1-${i}`), answer: 0 }), 10),
      set('h4-pt-hq2', (i) => ({ ...(i % 2 ? { say: heard(`hq2-${i}s`) } : {}), ask: heard(`hq2-${i}q`, 'm'), options: four(`hq2-${i}`), answer: 1 }), 8, 2),
    ],
    readGap: [
      { ...set('h4-pt-rg1', (i) => ({ line: { ...line(`rg1-${i}`), words: [`${i}|x`] }, gap: 0 }), 5), options: n(6).map((i) => `${i}|x`) },
      { ...set('h4-pt-rg2', (i) => ({ before: line(`rg2-${i}b`), line: { ...line(`rg2-${i}`), words: [`${i}|x`] }, gap: 0 }), 5, 2), options: n(6).map((i) => `${i}|x`) },
    ],
    readText: [
      set('h4-pt-rt1', (i) => ({ text: [line(`rt1-${i}t`)], ask: line(`rt1-${i}q`), options: four(`rt1-${i}`), answer: 2 }), 9),
      set('h4-pt-rt2', (i) => ({ ...(i % 2 ? { text: [line(`rt2-${i}t`)] } : {}), ask: line(`rt2-${i}q`), options: four(`rt2-${i}`), answer: 2 }), 6, 2),
    ],
    readFill: [
      { id: 'h4-pt-rf1', text: n(3).map((i) => line(`rf1-t${i}`)), options: n(3).map((i) => line(`rf1-o${i}`)), items: [{ at: 0, answer: 1 }, { at: 1, answer: 2 }, { at: 3, answer: 0 }] },
      {
        id: 'h4-pt-rf2',
        block: 2,
        text: n(4).map((i) => line(`rf2-t${i}`)),
        options: n(4).map((i) => line(`rf2-o${i}`)),
        items: [1, 2, 3, 4].map((at, i) => ({ at, answer: (i + 2) % 4 })),
      },
    ],
    writeSentence: [set('h4-pt-ws1', (i) => ({ ...typing(`ws-${i}`, '你好。', ['你|ni3', '好|hao3']), word: 1 }), 5)],
    writeText: [{ id: 'h4-pt-wt1', items: [essay] }],
  }
  const tasks = examTasks(L4)
  const sets = pickSets(file, L4, undefined, makeRng(5))!

  it('sieben Teile wie im Musterheft: 70 Aufgaben, Hören 32, Lesen 32, Schreiben 6', () => {
    expect(L4.parts.map((p) => `${p.form} ${partSize(p)}`)).toEqual([
      'hearTalk 14',
      'hearQuestion 18',
      'readGap 10',
      'readText 15',
      'readFill 7',
      'writeSentence 5',
      'writeText 1',
    ])
    expect(tasks).toHaveLength(70)
    expect(sectionRange(L4, 'hoeren')).toEqual({ start: 0, end: 32 })
    expect(sectionRange(L4, 'lesen')).toEqual({ start: 32, end: 64 })
    expect(sectionRange(L4, 'schreiben')).toEqual({ start: 64, end: 70 })
    expect(readTime(L4)).toBe(55 * 60_000)
    expect(examNeeded(70)).toBe(56)
  })

  it('Fenster vor jedem Teil und vor zweiten Blöcken, auch vor dem zweiten Text in Lesen 3', () => {
    const starts = tasks.flatMap((_, i) => (startsPart(L4, i) ? [i] : []))
    expect(starts).toEqual([0, 14, 24, 32, 37, 42, 51, 57, 60, 64, 69])
    expect(hasExample('readFill')).toBe(false)
    expect(hasExample('writeText')).toBe(false)
    expect(hasExample('readText')).toBe(true)
  })

  it('jeder Block nimmt seinen Satz; Hören 1 braucht zwei Sätze zu sieben', () => {
    expect(examReady(file, L4)).toBe(true)
    expect(sets.hearQuestion2).toBe('h4-pt-hq2')
    expect(sets.readFill).toBe('h4-pt-rf1')
    expect(sets.readFill2).toBe('h4-pt-rf2')
    expect(examReady({ ...file, hearTalk: file.hearTalk!.slice(0, 1) }, L4)).toBe(false)
    expect(examReady({ ...file, writeText: [] }, L4)).toBe(false)
  })

  it('vier Antworten je Aufgabe; Hören 2 mit zweiter Frage zum Text davor', () => {
    expect(choicesOf(file, sets, task('hearTalk', 3))).toHaveLength(4)
    expect(solutionOf(file, sets, task('readText', 0))).toBe(2)
    const items = file.hearQuestion[1].items
    expect(sayOf(items, 0)?.id).toBe('hq2-1s')
    expect(sayOf(items, 1)?.id).toBe('hq2-1s')
    expect(sayOf(items, 2)?.id).toBe('hq2-3s')
  })

  it('Lesen 3: gemeinsame Satzteile, Lücken im Text an ihrer Stelle', () => {
    const t = task('readFill', 1)
    expect(choicesOf(file, sets, t).map((c) => (c as TextLine).id)).toEqual(['rf1-o0', 'rf1-o1', 'rf1-o2'])
    expect(solutionOf(file, sets, t)).toBe(2)
    expect(exampleSolution(file, sets, 'readFill')).toBe(-1)
    const pieces = fillPieces(file.readFill![0]).map((p) => ('gap' in p ? `(${p.gap})` : p.line.id))
    expect(pieces).toEqual(['(0)', 'rf1-t0', '(1)', 'rf1-t1', 'rf1-t2', '(2)'])
  })

  it('Text schreiben: jeder Satz wie Satz schreiben, höchstens ein Satz falsch', () => {
    expect(EXAM_TEXT_WRONG_MAX).toBe(1)
    expect(typedLines('a\nb', 4)).toEqual(['a', 'b', '', ''])
    expect(joinTyped(['', '', ''])).toBe('')
    expect(joinTyped(['我', '', '你好'])).toBe('我\n\n你好')
    expect(textResult(essay, '我们明天见面\n我太忙\n你好\n谢谢')).toEqual({ right: [true, true, true, true], ok: true })
    expect(textResult(essay, '我们明天见面\n我忙\n你好\n谢谢').ok).toBe(true)
    expect(textResult(essay, '我们明天见面\n\n你\n谢谢')).toEqual({ right: [true, false, false, true], ok: false })
    const t = task('writeText', 0)
    expect(answerCount(file, sets, t)).toBe(2)
    expect(isRight(file, sets, t, WRITE_RIGHT)).toBe(true)
  })

  it('Text schreiben: gleichwertige Fassungen zählen auch (Zeitangabe, 上周末, 一起)', () => {
    const w = (s: string) => s.split(' ').map((x) => `${x}|x`)
    const line = {
      line: { id: 'x', zh: '上个周末，我和朋友去郊区爬山了。', words: w('上 个 周末 我 和 朋友 去 郊区 爬 山 了'), spoken: '', de: '' },
      alt: [w('上 个 周末 我 跟 朋友 去 郊区 爬 山 了')],
    }
    expect(textLineRight(line, '上个周末，我和朋友去郊区爬山了。')).toBe(true)
    expect(textLineRight(line, '我和朋友上个周末去郊区爬山了')).toBe(true)
    expect(textLineRight(line, '我和上个周末朋友去郊区爬山了')).toBe(false)
    expect(textLineRight(line, '我上个周末和朋友去郊区爬山了')).toBe(true)
    expect(textLineRight(line, '上周末我和朋友去郊区爬山了')).toBe(true)
    expect(textLineRight(line, '上个周末我和朋友一起去郊区爬山了')).toBe(true)
    expect(textLineRight(line, '上个周末我跟朋友一起去郊区爬山了')).toBe(true)
    expect(textLineRight(line, '下个周末我和朋友去郊区爬山了')).toBe(false)
    expect(textLineRight(line, '上个周末我去郊区爬山了')).toBe(false)
  })

  it('Weitermachen behält den getippten Text', () => {
    const state = { ...newExamState(L4, 'h4-l88', sets, false, 1), reached: 69, readLeft: 60_000, begun: true }
    const typed = { ...state, answers: state.answers.map((a, i) => (i === 69 ? WRITE_WRONG : a)), typed: { 69: '我们明天见面\n\n你好' } }
    expect(resumeExam(JSON.parse(JSON.stringify(typed)), 'h4-l88', file, L4)).toEqual({ ...typed, typed: { '69': '我们明天见面\n\n你好' } })
    expect(resumeExam({ ...typed, typed: { 60: '好' } }, 'h4-l88', file, L4)).toBeNull()
    const right = tasks.map((t) => solutionOf(file, sets, t))
    expect(examResult(file, L4, { sets, answers: right })).toMatchObject({ correct: 70, passed: true })
  })
})

describe('Abschlusstest HSK 5', () => {
  const L5 = EXAM_LAYOUTS[5]
  const n = (k: number) => Array.from({ length: k }, (_, i) => i)
  const four = (id: string) => 'abcd'.split('').map((c) => line(`${id}${c}`))
  /** Satz ohne Beispiel-Besonderheiten; `own(i)`: Aufgabe i hat ihren eigenen Text */
  const set = <T>(id: string, make: (i: number) => T, size: number, block?: number) => ({
    id,
    ...(block ? { block } : {}),
    example: make(0),
    items: n(size).map((i) => make(i + 1)),
  })
  const typing = (id: string) => ({ line: { id, zh: '你好。', words: ['你|ni3', '好|hao3'], spoken: '', de: 'x' } })
  const text = (id: string, k: number) => ({ topic: 'Ein Ausflug', lines: n(k).map((i) => typing(`${id}-${i}`)) })
  // je Block drei Sätze, wie ab HSK 5 vorgesehen
  const three = <T>(make: (k: number) => T) => [1, 2, 3].map(make)
  // Hören 1, zweiter Block: Gespräche mit 3, 2, 2, 2 Fragen
  const TALK_OWN = new Set([1, 4, 6, 8])
  // Hören 2: Texte mit 3, 3, 2 Fragen; Lesen 3: 3 + 4 und 4 + 4
  const HQ_OWN = new Set([1, 4, 7])
  const file: ExamFile = {
    level: 5,
    hearWord: [],
    hearReply: [],
    hearMatch: [],
    readMatch: [],
    readReply: [],
    readGap: [],
    hearTalk: [
      ...three((k) =>
        set(`h5-pt-ht1${k}`, (i) => ({ lines: [heard(`ht1${k}-${i}a`), heard(`ht1${k}-${i}b`, 'm')], ask: heard(`ht1${k}-${i}q`), options: four(`ht1${k}-${i}`), answer: 3 }), 10),
      ),
      ...three((k) =>
        set(
          `h5-pt-ht2${k}`,
          (i) => ({
            ...(i === 0 || TALK_OWN.has(i) ? { lines: [heard(`ht2${k}-${i}a`), heard(`ht2${k}-${i}b`, 'm')] } : {}),
            ask: heard(`ht2${k}-${i}q`),
            options: four(`ht2${k}-${i}`),
            answer: 0,
          }),
          9,
          2,
        ),
      ),
    ],
    hearQuestion: n(6).map((k) =>
      set(`h5-pt-hq${k}`, (i) => ({ ...(i === 0 || HQ_OWN.has(i) ? { say: heard(`hq${k}-${i}s`) } : {}), ask: heard(`hq${k}-${i}q`, 'm'), options: four(`hq${k}-${i}`), answer: 1 }), 8),
    ),
    readCloze: [3, 3, 3, 3, 3, 3, 4, 4, 4].map((gaps, k) => ({
      id: `h5-pt-lc${k}`,
      text: n(gaps).map((i) => line(`lc${k}-t${i}`)),
      items: n(gaps).map((i) => ({ at: i + 1, options: four(`lc${k}-${i}`), answer: i % 4 })),
    })),
    readOrder: n(6).map((k) => ({
      id: `h5-pt-lo${k}`,
      paras: n(5).map((j) => [line(`lo${k}-${j}`)]),
      items: [2, 0, 4, 1, 3].map((answer) => ({ answer })),
    })),
    readText: [7, 7, 7, 8, 8, 8].map((size, k) =>
      set(
        `h5-pt-lt${k}`,
        (i) => ({ ...(i === 0 || i === 1 || i === (size === 7 ? 4 : 5) ? { text: [line(`lt${k}-${i}t`)] } : {}), ask: line(`lt${k}-${i}q`), options: four(`lt${k}-${i}`), answer: 2 }),
        size,
      ),
    ),
    writeText: [
      ...three((k) => ({ id: `h5-pt-wt1${k}`, block: 1, items: [text(`wt1${k}`, 6)] })),
      ...three((k) => ({ id: `h5-pt-wt2${k}`, block: 2, items: [text(`wt2${k}`, 10)] })),
    ],
  }
  const tasks = examTasks(L5)

  it('sechs Teile wie im Musterheft: 72 Aufgaben, Hören 35, Lesen 35, Schreiben 2', () => {
    expect(L5.parts.map((p) => `${p.form} ${partSize(p)}`)).toEqual(['hearTalk 19', 'hearQuestion 16', 'readCloze 10', 'readOrder 10', 'readText 15', 'writeText 2'])
    expect(tasks).toHaveLength(72)
    expect(sectionRange(L5, 'hoeren')).toEqual({ start: 0, end: 35 })
    expect(sectionRange(L5, 'lesen')).toEqual({ start: 35, end: 70 })
    expect(sectionRange(L5, 'schreiben')).toEqual({ start: 70, end: 72 })
    expect(readTime(L5)).toBe(75 * 60_000)
    expect(examNeeded(72)).toBe(58)
    expect(hasExample('readCloze')).toBe(false)
    expect(hasExample('readOrder')).toBe(false)
  })

  it('Lückentext: drei Blöcke teilen sich die Sätze ihrer Größe; ohne genug Vierer geht es nicht', () => {
    expect(examReady(file, L5)).toBe(true)
    const sets = pickSets(file, L5, undefined, makeRng(7))!
    expect(sets.readCloze).not.toBe(sets.readCloze2)
    expect(file.readCloze!.find((s) => s.id === sets.readCloze3)!.items).toHaveLength(4)
    expect(examReady({ ...file, readCloze: file.readCloze!.slice(0, 6) }, L5)).toBe(false)
    expect(examReady({ ...file, readCloze: [file.readCloze![0], file.readCloze![8]] }, L5)).toBe(false)
  })

  it('drei Sätze je Block: drei Versuche hintereinander bringen jedes Mal andere', () => {
    for (const seed of [1, 2, 3, 4, 5]) {
      const rng = makeRng(seed)
      const a = pickSets(file, L5, undefined, rng)!
      const b = pickSets(file, L5, [a], rng)!
      const c = pickSets(file, L5, [b, a], rng)!
      for (const slot of ['hearTalk', 'hearTalk2', 'writeText', 'writeText2']) expect(new Set([a[slot], b[slot], c[slot]]).size).toBe(3)
      // ein vierter Versuch meidet wenigstens den letzten
      const d = pickSets(file, L5, [c, b], rng)!
      expect(d.hearTalk).not.toBe(c.hearTalk)
    }
  })

  it('weitere Fragen: Gruppe und Gespräch der Frage davor', () => {
    const items = file.hearTalk![3].items
    expect(groupAt(items, 0)).toEqual({ index: 0, size: 3 })
    expect(groupAt(items, 2)).toEqual({ index: 2, size: 3 })
    expect(groupAt(items, 3)).toEqual({ index: 0, size: 2 })
    expect(groupAt(items, 8)).toEqual({ index: 1, size: 2 })
    expect(talkOf(items, 2).map((l) => l.id)).toEqual(['ht21-1a', 'ht21-1b'])
  })

  it('Lesen 2: Absätze A–E gemeinsam, jede Stelle nennt ihren Absatz', () => {
    const sets = pickSets(file, L5, undefined, makeRng(2))!
    const t = { form: 'readOrder' as const, item: 2, block: 0, slot: 'readOrder' }
    expect(choicesOf(file, sets, t)).toHaveLength(5)
    expect(solutionOf(file, sets, t)).toBe(4)
    const starts = tasks.flatMap((_, i) => (startsPart(L5, i) ? [i] : []))
    // Teile, zweite Blöcke mit eigenem Fenster (Hören 1, Absätze, Aufsatz); Lückentext und Hören 2 laufen weiter
    expect(starts).toEqual([0, 10, 19, 35, 45, 50, 55, 70, 71])
    const cloze = { form: 'readCloze' as const, item: 1, block: 0, slot: 'readCloze' }
    expect(choicesOf(file, sets, cloze)).toHaveLength(4)
    expect(solutionOf(file, sets, cloze)).toBe(1)
  })

  it('Texte schreiben: je fünf Sätze darf einer falsch sein', () => {
    expect([4, 5, 8, 9, 10, 14].map(textWrongMax)).toEqual([1, 1, 1, 1, 2, 2])
    const essay = text('x', 10)
    const typed = (wrong: number) => n(10).map((i) => (i < wrong ? '' : '你好')).join('\n')
    expect(textResult(essay, typed(2)).ok).toBe(true)
    expect(textResult(essay, typed(3)).ok).toBe(false)
  })
})

describe('Zwischentest nach Teil 1 (ab HSK 5)', () => {
  const file = {
    level: 5,
    readCloze: [{ id: 'a', teil: 1 }, { id: 'b' }],
    readOrder: [{ id: 'c' }],
  } as unknown as ExamFile

  it('erkennt den Test in Teil 1 als Zwischentest', () => {
    expect(isMidTest({ kind: 'test', teil: 1 })).toBe(true)
    expect(isMidTest({ kind: 'test', teil: 2 })).toBe(false)
    expect(isMidTest({ kind: 'test' })).toBe(false)
    expect(isMidTest({ kind: 'wiederholung', teil: 1 })).toBe(false)
    expect(testName({ kind: 'test', teil: 1 })).toBe('Zwischentest')
    expect(testName({ kind: 'test', teil: 2 })).toBe('Abschlusstest')
  })

  it('gibt jedem Test seine Sätze: Zwischentest die mit teil 1, Abschlusstest die übrigen', () => {
    const mid = examOfLesson(file, { kind: 'test', teil: 1 })
    expect(mid.readCloze!.map((s) => s.id)).toEqual(['a'])
    expect(mid.readOrder).toEqual([])
    const end = examOfLesson(file, { kind: 'test', teil: 2 })
    expect(end.readCloze!.map((s) => s.id)).toEqual(['b'])
    expect(end.readOrder!.map((s) => s.id)).toEqual(['c'])
    expect(end.level).toBe(5)
  })
})

describe('Abschlusstest HSK 6', () => {
  const L6 = EXAM_LAYOUTS[6]
  const tasks = examTasks(L6)

  it('wie im Musterheft: 82 Aufgaben, Hören 40, Lesen 40, Schreiben 2', () => {
    expect(L6.parts.map((p) => `${p.form} ${partSize(p)}`)).toEqual(['hearQuestion 28', 'hearTalk 12', 'readCloze 10', 'readFill 10', 'readText 20', 'writeText 2'])
    expect(tasks).toHaveLength(82)
    expect(sectionRange(L6, 'hoeren')).toEqual({ start: 0, end: 40 })
    expect(sectionRange(L6, 'lesen')).toEqual({ start: 40, end: 80 })
    expect(sectionRange(L6, 'schreiben')).toEqual({ start: 80, end: 82 })
    expect(readTime(L6)).toBe(85 * 60_000)
  })

  it('Hören 1 und 2 sind eine Form in drei Blöcken, jeder Block mit der Nummer seines Prüfungsteils', () => {
    const hq = L6.parts[0]
    expect([0, 1, 2].map((b) => partNumber(hq, b))).toEqual([1, 2, 2])
    expect(partNumbers(hq)).toBe('1 und 2')
    expect(partNumbers(L6.parts[1])).toBe('3')
    expect(partNumber(L6.parts[1], 0)).toBe(3)
  })
})

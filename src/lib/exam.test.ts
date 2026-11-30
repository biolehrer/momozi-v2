import { describe, expect, it } from 'vitest'
import type { TextTask } from './content'
import {
  balancedPick,
  canVisit,
  EXAM_SLOTS,
  examAnswers,
  examNeeded,
  examOutline,
  examParts,
  examPercent,
  examQuestions,
  examResult,
  examSpans,
  examTaskCount,
  examTaskUsable,
  openCount,
  pickReading,
  resumeExam,
  spanAt,
  startsWithWindow,
  stepAfter,
  type ExamContent,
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

  it('offene Aufgaben (null) zählen als falsch und kommen nicht in die Lernkartei', () => {
    const answers = [{ correct: true }, null, null, { correct: true }, null, { correct: true }]
    expect(examResult(tasks, answers, units)).toMatchObject({ correct: 3, wrong: [1, 2, 4] })
    expect(examAnswers(tasks, answers)).toEqual({ 'w:a': true, 's:s2': true })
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

describe('Abschlusstest: Teile und Zurückgehen', () => {
  // Hören 0–2, Lesetext 3–4, Satzbau 5–6
  const tasks = [word('u1', 'a'), word('u1', 'b'), word('u2', 'c'), question(0), question(1), sentence('u1', 's1'), sentence('u2', 's2')]
  const spans = examSpans(tasks)

  it('Teile in Prüfungsreihenfolge mit Nummer und Stellen', () => {
    expect(spans.map((s) => [s.id, s.name, s.number, s.start, s.end])).toEqual([
      ['hoeren', 'Hören', 1, 0, 3],
      ['lesetext', 'Lesetext', 2, 3, 5],
      ['satzbau', 'Satzbau', 3, 5, 7],
    ])
    expect(spanAt(spans, 4)?.id).toBe('lesetext')
    expect(spanAt(spans, 7)).toBeUndefined()
  })

  it('zurück nur im laufenden Teil und nicht über die erreichte Aufgabe hinaus', () => {
    expect([0, 1, 2].map((i) => canVisit(spans, 1, i))).toEqual([true, true, false])
    // im Lesetext: Hören ist abgeschlossen
    expect([2, 3, 4].map((i) => canVisit(spans, 4, i))).toEqual([false, true, true])
    expect(canVisit(spans, 5, 4)).toBe(false)
  })

  it('Weiter: nächste Aufgabe im Teil, am Ende „Sicher weiter?“ mit dem nächsten Teil, zuletzt die Abgabe', () => {
    expect(stepAfter(spans, 0)).toEqual({ task: 1 })
    expect(stepAfter(spans, 2)).toEqual({ close: spans[0], next: spans[1] })
    expect(stepAfter(spans, 4)).toEqual({ close: spans[1], next: spans[2] })
    expect(stepAfter(spans, 6)).toEqual({ close: spans[2] })
  })

  it('Fenster beim Öffnen nur am Anfang eines Teils, der noch nicht begonnen ist', () => {
    const none = tasks.map(() => null)
    expect(startsWithWindow(spans, none, 0)).toBe(true)
    expect(startsWithWindow(spans, none, 3)).toBe(true)
    expect(startsWithWindow(spans, none, 4)).toBe(false)
    const first = none.map((a, i) => (i === 3 ? { correct: true } : a))
    expect(startsWithWindow(spans, first, 3)).toBe(false)
  })

  it('offene Aufgaben eines Teils', () => {
    expect(openCount(spans[0], [{ correct: false }, null, { correct: true }])).toBe(1)
    expect(openCount(spans[2], [])).toBe(2)
  })
})

describe('Abschlusstest: angefangener Versuch', () => {
  const has: ExamContent = {
    word: (k) => ['a', 'b', '好|hao3', '我|wo3', '是|shi4'].includes(k),
    sentence: (id) => (id === 's1' ? { words: ['我|wo3', '是|shi4'] } : undefined),
    question: (text, q) => (text === 'pr1' && q < 4 ? { q: 'Frage', options: ['a', 'b'], answer: 0 } : undefined),
  }
  const tasks = [word('u1', 'a'), sentence('u1', 's1'), question(3)]
  const state = {
    lesson: 't',
    started: 1,
    tasks,
    answers: [{ correct: true, given: 'a', choice: 0 }, null, null],
    reached: 1,
    pinyin: false,
    reading: 'pr1',
  }

  it('weiter, wenn alles noch im Kurs steht, mit Antworten an ihrer Stelle', () => {
    expect(resumeExam(state, 't', has)).toEqual(state)
    expect(resumeExam(state, 'andere', has)).toBeNull()
    expect(resumeExam(undefined, 't', has)).toBeNull()
  })

  it('auch ganz beantwortet, solange nicht abgegeben; Lücken und Bausteine als Wahl', () => {
    const all = { ...state, reached: 2, answers: [null, { correct: false, given: '是我', choice: [1, 0] }, { correct: true, given: 'a', choice: 0 }] }
    expect(resumeExam(all, 't', has)?.answers).toEqual(all.answers)
  })

  it('Versuche von früher (Antworten der Reihe nach): an der ersten offenen Aufgabe weiter, mit Pinyin', () => {
    const old = { lesson: 't', started: 1, tasks, answers: [{ correct: true, given: 'a' }] }
    expect(resumeExam(old, 't', has)).toEqual({ ...old, answers: [{ correct: true, given: 'a' }, null, null], reached: 1, pinyin: true })
    // früher gab die letzte Antwort den Test ab: ganz beantwortet heißt dort fertig
    expect(resumeExam({ ...old, answers: tasks.map(() => ({ correct: true, given: '' })) }, 't', has)).toBeNull()
  })

  it('neu anfangen bei ungültigem Stand', () => {
    expect(resumeExam({ ...state, reached: 3 }, 't', has)).toBeNull()
    expect(resumeExam({ ...state, reached: 1.5 }, 't', has)).toBeNull()
    expect(resumeExam({ ...state, pinyin: 'ja' }, 't', has)).toBeNull()
    expect(resumeExam({ ...state, answers: [{ correct: 'ja', given: 'a' }] }, 't', has)).toBeNull()
    expect(resumeExam({ ...state, answers: [{ correct: true, given: 'a', choice: -1 }] }, 't', has)).toBeNull()
    expect(resumeExam({ ...state, answers: [null, null, null, null] }, 't', has)).toBeNull()
  })

  it('neu anfangen, wenn ein Wort, ein Satz oder eine Frage fehlt', () => {
    const more = (t: ExamTask) => ({ ...state, tasks: [...tasks, t], answers: [...state.answers, null] })
    expect(resumeExam(more(word('u2', 'weg')), 't', has)).toBeNull()
    expect(resumeExam(more(sentence('u2', 's9')), 't', has)).toBeNull()
    expect(resumeExam(more(question(4)), 't', has)).toBeNull()
  })

  it('Lücke nur mit gültiger Stelle im Satz', () => {
    const gap = (g: number): ExamTask => ({ part: 'lesen', slot: 'gap', unit: 'u1', ex: { kind: 'gap', id: 's1', gap: g, options: ['我|wo3', 'a'] } })
    expect(examTaskUsable(gap(1), has)).toBe(true)
    expect(examTaskUsable(gap(2), has)).toBe(false)
  })
})

import { describe, expect, it } from 'vitest'
import { buildPath, type Lesson, type LessonFile } from './content'
import { count, syllabus } from './syllabus'

const reviewed = { by: 'Claude', date: '2026-11-28' }
const lesson = (id: string, more: Partial<Lesson> = {}): Lesson => ({
  id,
  title: id,
  kind: 'neu',
  words: [],
  grammar: [],
  sentences: [],
  practice: [],
  review: [],
  reviewed,
  ...more,
})

const files: LessonFile[] = [
  {
    level: 1,
    units: [
      {
        id: 'u1',
        title: 'Begrüßen',
        lessons: [
          lesson('l1', { words: ['你|ni3', '好|hao3'], extra: ['丽娜|li4 na4'], grammar: ['g1', 'k1'], parts: [{ words: ['你|ni3'] }, { words: ['好|hao3'] }] }),
          lesson('l2', { words: ['好|hao3', '是|shi4'], grammar: ['g2', 'gx'] }),
        ],
      },
      { id: 'u2', title: 'Zahlen', lessons: [lesson('l3', { kind: 'wiederholung', review: ['s1'] }), lesson('l4', { kind: 'test', review: ['s1'], parts: [{}, {}] })] },
    ],
  },
]
const path = buildPath(files)
const words = new Map(['你|ni3', '好|hao3', '丽娜|li4 na4', '是|shi4'].map((k) => [k, {}]))
const grammar = new Map([
  ['g1', { title: 'Begrüßen und verabschieden' }],
  ['g2', { title: 'Der Satz mit 是' }],
  ['k1', { title: 'Kultur: Namen' }],
])

describe('Lehrplan', () => {
  const [hsk1, hsk2] = syllabus(path, [1, 2], words, grammar)

  it('Einheiten mit ihren Lektionen in Pfad-Reihenfolge, Stufen ohne Lektionen bleiben leer', () => {
    expect(hsk1.units.map((u) => [u.number, u.title, u.lessons.map((l) => l.lesson.id)])).toEqual([
      [1, 'Begrüßen', ['l1', 'l2']],
      [2, 'Zahlen', ['l3', 'l4']],
    ])
    expect(hsk2).toEqual({ level: 2, units: [], lessons: 0, words: 0, grammar: 0, culture: 0 })
  })

  it('neue Wörter mit Zusatzwörtern, Grammatik und Kultur getrennt gezählt, Teile ab zwei', () => {
    const [l1, l2] = hsk1.units[0].lessons
    expect(l1.words).toEqual(['你|ni3', '好|hao3', '丽娜|li4 na4'])
    expect(l1.grammar).toEqual(['g1', 'k1'])
    expect(l1.facts).toEqual(['3 neue Wörter', '1 Grammatikpunkt', '1 Kultur-Einschub', '2 Teile'])
    expect(l2.facts).toEqual(['2 neue Wörter', '1 Grammatikpunkt'])
  })

  it('nur was die App kennt: unbekannte Grammatikpunkte und Wörter fehlen', () => {
    const l2 = hsk1.units[0].lessons[1]
    expect(l2.grammar).toEqual(['g2'])
    const [only] = syllabus(path, [1], new Map([['你|ni3', {}]]), grammar)
    expect(only.units[0].lessons[0].words).toEqual(['你|ni3'])
    expect(only.units[0].lessons[0].facts[0]).toBe('1 neues Wort')
  })

  it('Test (Wiederholung) und Abschlusstest ohne Wortzahlen', () => {
    const [l3, l4] = hsk1.units[1].lessons
    expect(l3.facts).toEqual(['Test'])
    expect(l4.facts).toEqual(['Abschlusstest', '2 Teile'])
  })

  it('Summen der Stufe: jedes Wort einmal', () => {
    expect(hsk1).toMatchObject({ lessons: 4, words: 4, grammar: 2, culture: 1 })
  })

  it('Einzahl und Mehrzahl', () => {
    expect(count(1, 'Teil', 'Teile')).toBe('1 Teil')
    expect(count(0, 'Teil', 'Teile')).toBe('0 Teile')
    expect(count(4, 'Teil', 'Teile')).toBe('4 Teile')
  })
})

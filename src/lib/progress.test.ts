import { describe, expect, it } from 'vitest'
import { buildPath, isReviewed, knownBefore, sentencesBefore, type LessonFile, type Lesson } from './content'
import { currentLevel, lessonStates, lessonXp, levelSummaries } from './progress'

const R = { by: 'Claude', date: '2026-11-28' }
const lesson = (id: string, extra: Partial<Lesson> = {}): Lesson => ({
  id,
  title: id,
  kind: 'neu',
  words: [],
  grammar: [],
  sentences: [],
  practice: [],
  review: [],
  reviewed: R,
  ...extra,
})
const FILES: LessonFile[] = [
  {
    level: 2,
    units: [{ id: 'h2-u01', title: 'Zwei', lessons: [lesson('h2-l01')] }],
  },
  {
    level: 1,
    units: [
      { id: 'h1-u01', title: 'Eins', lessons: [lesson('h1-l01', { words: ['a|a1'], sentences: ['s1'] }), lesson('h1-l02', { words: ['b|b1'], practice: ['s2'] })] },
      { id: 'h1-u02', title: 'Zwei', lessons: [lesson('h1-l03', { kind: 'wiederholung', review: ['s1'] })] },
    ],
  },
]

describe('isReviewed', () => {
  it('Form und Datum', () => {
    expect(isReviewed(R)).toBe(true)
    expect(isReviewed({ by: 'Claude', date: '2026-02-30' })).toBe(false)
    expect(isReviewed({ by: '', date: '2026-11-28' })).toBe(false)
    expect(isReviewed(undefined)).toBe(false)
    expect(isReviewed(R, '2026-11-27')).toBe(false)
    expect(isReviewed(R, '2026-11-28')).toBe(true)
  })
})

describe('buildPath', () => {
  it('Stufen der Reihe nach, Nummern je Stufe, Einheiten mitgeführt', () => {
    const path = buildPath(FILES)
    expect(path.map((l) => l.id)).toEqual(['h1-l01', 'h1-l02', 'h1-l03', 'h2-l01'])
    expect(path.map((l) => l.number)).toEqual([1, 2, 3, 1])
    expect(path[2]).toMatchObject({ unitId: 'h1-u02', unitNumber: 2, index: 2, level: 1 })
  })
  it('ab der ersten ungeprüften Lektion ist Schluss – auch für spätere Stufen', () => {
    const files = structuredClone(FILES)
    delete files[1].units[0].lessons[1].reviewed
    expect(buildPath(files).map((l) => l.id)).toEqual(['h1-l01'])
  })
  it('bekannte Wörter und Sätze vor einer Lektion', () => {
    const path = buildPath(FILES)
    expect([...knownBefore(path, 2)]).toEqual(['a|a1', 'b|b1'])
    expect(sentencesBefore(path, 2)).toEqual(['s1', 's2'])
    expect(knownBefore(path, 0).size).toBe(0)
  })
})

describe('lessonStates', () => {
  const path = buildPath(FILES)
  it('erste offene Lektion ist dran, der Rest gesperrt', () => {
    expect(lessonStates(path, new Set())).toEqual(['current', 'locked', 'locked', 'locked'])
    expect(lessonStates(path, new Set(['h1-l01']))).toEqual(['done', 'current', 'locked', 'locked'])
  })
  it('Testmodus: alles frei', () => {
    expect(lessonStates(path, new Set(['h1-l02']), true)).toEqual(['current', 'done', 'open', 'open'])
  })
})

describe('XP und Stufen', () => {
  const path = buildPath(FILES)
  it('Wiederholen bringt halbe XP', () => {
    expect(lessonXp('neu', false)).toBe(10)
    expect(lessonXp('neu', true)).toBe(5)
    expect(lessonXp('test', true)).toBe(10)
  })
  it('Stand je Stufe aus den abgeschlossenen Lektionen', () => {
    const s = levelSummaries(path, new Set(['h1-l01', 'h1-l03']), [1, 2, 3])
    expect(s).toEqual([
      { level: 1, lessons: 3, done: 2, xp: 20, maxXp: 30 },
      { level: 2, lessons: 1, done: 0, xp: 0, maxXp: 10 },
      { level: 3, lessons: 0, done: 0, xp: 0, maxXp: 0 },
    ])
  })
  it('aktuelle Stufe', () => {
    expect(currentLevel(path, new Set())).toBe(1)
    expect(currentLevel(path, new Set(['h1-l01', 'h1-l02', 'h1-l03']))).toBe(2)
    expect(currentLevel(path, new Set(path.map((l) => l.id)))).toBe(2)
  })
})

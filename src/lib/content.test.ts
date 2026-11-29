import { describe, expect, it } from 'vitest'
import {
  buildNodes,
  buildPath,
  insertKind,
  isNode,
  lessonRange,
  nextStepLabel,
  partCount,
  partsOf,
  pathSteps,
  sentencesByGrammar,
  stepAfter,
  stepPath,
  trainingLessons,
  unitsOf,
  unitStepsOf,
  type Lesson,
  type LessonFile,
  type PathNode,
  type PathNodeEntry,
} from './content'

describe('Einschübe: Grammatik oder Kultur', () => {
  it('Titel mit „Kultur:“ ist ein Kultur-Einschub, die Vorsilbe fällt weg', () => {
    expect(insertKind('Kultur: So funktionieren chinesische Namen')).toEqual({ label: 'Kultur', title: 'So funktionieren chinesische Namen' })
  })

  it('alles andere ist Grammatik und bleibt unverändert', () => {
    expect(insertKind('Fragen mit Fragewort: 什么, 谁, 哪')).toEqual({ label: 'Grammatik', title: 'Fragen mit Fragewort: 什么, 谁, 哪' })
    expect(insertKind('Kultur:')).toEqual({ label: 'Grammatik', title: 'Kultur:' })
  })
})

describe('Lernsätze je Grammatikpunkt', () => {
  const examples: Record<string, string[]> = { g1: ['s1', 's3', 'x9'], g2: ['s3', 's4'], g3: [] }
  const of = (id: string) => examples[id]

  it('jeder Satz beim letzten Grammatikpunkt, unter dessen Beispielen er steht', () => {
    const r = sentencesByGrammar({ grammar: ['g1', 'g2'], sentences: ['s1', 's2', 's3', 's4'] }, of)
    expect(r.groups).toEqual([
      { grammar: 'g1', sentences: ['s1'] },
      { grammar: 'g2', sentences: ['s3', 's4'] },
    ])
    expect(r.rest).toEqual(['s2'])
  })

  it('Reihenfolge der Lernsätze bleibt, Beispiele aus anderen Lektionen zählen nicht', () => {
    const r = sentencesByGrammar({ grammar: ['g2', 'g1'], sentences: ['s4', 's3', 's1'] }, of)
    expect(r.groups).toEqual([
      { grammar: 'g2', sentences: ['s4'] },
      { grammar: 'g1', sentences: ['s3', 's1'] },
    ])
    expect(r.rest).toEqual([])
  })

  it('Punkte ohne eigene Sätze und unbekannte Punkte ergeben leere Gruppen', () => {
    const r = sentencesByGrammar({ grammar: ['g3', 'gx'], sentences: ['s1'] }, of)
    expect(r.groups).toEqual([
      { grammar: 'g3', sentences: [] },
      { grammar: 'gx', sentences: [] },
    ])
    expect(r.rest).toEqual(['s1'])
  })
})

describe('Teile einer Lektion', () => {
  const lesson: Lesson = {
    id: 'l1',
    title: 'Eins',
    kind: 'neu',
    words: ['a|a1', 'b|b1', 'c|c1'],
    extra: ['x|x1'],
    grammar: ['g1'],
    sentences: ['s1', 's2'],
    practice: ['s3'],
    review: ['s0'],
    drills: [
      { s: 's3', gap: 0, wrong: ['b|b1'] },
      { s: 's0', gap: 1, wrong: ['a|a1'] },
      { s: 's1', gap: 0, wrong: ['c|c1'] },
    ],
  }

  it('ohne parts ist die ganze Lektion ein Teil', () => {
    expect(partCount(lesson)).toBe(1)
    expect(partsOf(lesson)).toEqual([
      {
        words: ['a|a1', 'b|b1', 'c|c1'],
        extra: ['x|x1'],
        grammar: ['g1'],
        sentences: ['s1', 's2'],
        practice: ['s3'],
        review: ['s0'],
        drills: lesson.drills,
      },
    ])
  })

  it('Teile mit allen Listen, Lücken beim Teil ihres Satzes', () => {
    const parted: Lesson = {
      ...lesson,
      parts: [{ words: ['a|a1', 'b|b1'], grammar: ['g1'], sentences: ['s1'] }, { words: ['c|c1'], extra: ['x|x1'], sentences: ['s2'], practice: ['s3'] }, { review: ['s0'] }],
    }
    const parts = partsOf(parted)
    expect(partCount(parted)).toBe(3)
    expect(parts.map((p) => p.words)).toEqual([['a|a1', 'b|b1'], ['c|c1'], []])
    expect(parts.map((p) => p.extra)).toEqual([[], ['x|x1'], []])
    expect(parts.map((p) => p.drills.map((d) => d.s))).toEqual([['s1'], ['s3'], ['s0']])
    expect(parts[2]).toMatchObject({ grammar: [], sentences: [], practice: [] })
  })

  it('eine leere Liste von Teilen zählt wie keine', () => {
    expect(partCount({ parts: [] })).toBe(1)
    expect(partsOf({ ...lesson, parts: [] })).toHaveLength(1)
  })
})

describe('Einheiten des Pfads', () => {
  const lesson = (id: string): Lesson => ({ id, title: id, kind: 'neu', words: [], grammar: [], sentences: [], practice: [], review: [], reviewed: { by: 'Claude', date: '2026-11-28' } })
  const path = buildPath([
    { level: 2, units: [{ id: 'u1', title: 'Wieder da', lessons: [lesson('b1')] }] },
    { level: 1, units: [{ id: 'u1', title: 'Hallo', lessons: [lesson('a1'), lesson('a2')] }, { id: 'u2', title: 'Zahlen', lessons: [lesson('a3')] }] },
  ])

  it('in Pfad-Reihenfolge, gleiche ID auf verschiedenen Stufen getrennt', () => {
    expect(unitsOf(path).map((u) => [u.level, u.id, u.number, u.title, u.lessons.map((l) => l.id)])).toEqual([
      [1, 'u1', 1, 'Hallo', ['a1', 'a2']],
      [1, 'u2', 2, 'Zahlen', ['a3']],
      [2, 'u1', 1, 'Wieder da', ['b1']],
    ])
  })

  it('leerer Pfad: keine Einheiten', () => {
    expect(unitsOf([])).toEqual([])
  })

  it('Training, Geschichte, Gespräch und Podcast sind keine Lektionen und zählen bei den Nummern nicht mit', () => {
    const training: PathNode = { id: 't1', kind: 'training', title: 'Training', goal: 'Du übst.', reviewed: { by: 'Claude', date: '2026-11-28' } }
    const unreviewed: PathNode = { id: 'st1', kind: 'geschichte', title: 'Geschichte' }
    expect(isNode(training)).toBe(true)
    expect(isNode(lesson('a1'))).toBe(false)
    const withNodes = buildPath([{ level: 1, units: [{ id: 'u1', title: 'Hallo', lessons: [lesson('a1'), training, unreviewed, lesson('a2')] }] }])
    expect(withNodes.map((l) => [l.id, l.number, l.index])).toEqual([
      ['a1', 1, 0],
      ['a2', 2, 1],
    ])
  })
})

describe('Weitere Knoten im Pfad', () => {
  const R = { by: 'Claude', date: '2026-11-28' }
  const lesson = (id: string, kind: Lesson['kind'] = 'neu', reviewed = true): Lesson => ({
    id,
    title: id,
    kind,
    words: [],
    grammar: [],
    sentences: [],
    practice: [],
    review: [],
    ...(reviewed ? { reviewed: R } : {}),
  })
  const node = (id: string, kind: PathNode['kind'], reviewed = true): PathNode => ({ id, kind, title: id, goal: 'Du übst.', ...(reviewed ? { reviewed: R } : {}) })
  const files = (a3Reviewed = true): LessonFile[] => [
    {
      level: 1,
      units: [
        {
          id: 'u1',
          title: 'Hallo',
          icon: 'card',
          goal: 'Du lernst, dich zu begrüßen.',
          lessons: [
            lesson('a1'),
            lesson('a2'),
            node('t1', 'training'),
            node('st1', 'geschichte'),
            lesson('a3', 'neu', a3Reviewed),
            node('x1', 'geschichte', false),
            node('cv1', 'gespraech'),
            lesson('w1', 'wiederholung'),
          ],
        },
        { id: 'u2', title: 'Zahlen', lessons: [lesson('a4'), node('pc1', 'podcast'), lesson('a5'), node('t2', 'training')] },
      ],
    },
  ]
  const path = buildPath(files())
  const nodes = buildNodes(files(), path)
  const steps = pathSteps(path, nodes)
  const ids = (xs: readonly { id: string }[]) => xs.map((x) => x.id)
  const nodeOf = (id: string) => nodes.find((n) => n.id === id)!

  it('Knoten mit Prüfvermerk, mit ihrer Stelle zwischen den Lektionen und dem Symbol der Einheit', () => {
    expect(nodes.map((n) => [n.id, n.kind, n.at, n.unitId, n.unitNumber, n.unitIcon])).toEqual([
      ['t1', 'training', 2, 'u1', 1, 'card'],
      ['st1', 'geschichte', 2, 'u1', 1, 'card'],
      ['cv1', 'gespraech', 3, 'u1', 1, 'card'],
      ['pc1', 'podcast', 5, 'u2', 2, undefined],
      ['t2', 'training', 6, 'u2', 2, undefined],
    ])
  })

  it('hinter der ersten ungeprüften Lektion stehen auch keine Knoten mehr', () => {
    const f = files(false)
    expect(ids(buildNodes(f, buildPath(f)))).toEqual(['t1', 'st1'])
  })

  it('Schritte: Lektionen und Knoten in Pfad-Reihenfolge, je Einheit gruppiert', () => {
    expect(ids(steps)).toEqual(['a1', 'a2', 't1', 'st1', 'a3', 'cv1', 'w1', 'a4', 'pc1', 'a5', 't2'])
    expect(unitStepsOf(steps).map((u) => [u.id, u.number, u.icon, u.goal, ids(u.steps)])).toEqual([
      ['u1', 1, 'card', 'Du lernst, dich zu begrüßen.', ['a1', 'a2', 't1', 'st1', 'a3', 'cv1', 'w1']],
      ['u2', 2, undefined, undefined, ['a4', 'pc1', 'a5', 't2']],
    ])
    expect(pathSteps([], [])).toEqual([])
  })

  it('ein Training übt die neuen Lektionen seit dem letzten Training oder Test', () => {
    expect(ids(trainingLessons(steps, nodeOf('t1')))).toEqual(['a1', 'a2'])
    // über Geschichte, Gespräch und Podcast hinweg, bis zur Wiederholung am Ende von Einheit 1
    expect(ids(trainingLessons(steps, nodeOf('t2')))).toEqual(['a4', 'a5'])
    expect(lessonRange(trainingLessons(steps, nodeOf('t2')))).toBe('Lektion 5 und 6')
  })

  it('Lektionen eines Trainings in Worten', () => {
    expect(lessonRange([])).toBe('')
    expect(lessonRange([{ number: 7 }])).toBe('Lektion 7')
    expect(lessonRange([{ number: 4 }, { number: 5 }])).toBe('Lektion 4 und 5')
    expect(lessonRange([{ number: 1 }, { number: 2 }, { number: 3 }])).toBe('Lektion 1 bis 3')
  })

  it('Adresse und Knopf zum nächsten Schritt', () => {
    expect(stepPath(path[0])).toBe('/lektion?id=a1')
    expect(stepPath(nodeOf('t1'))).toBe('/lektion?id=t1')
    expect(stepPath(nodeOf('st1'))).toBe('/geschichte?id=st1')
    expect(stepPath(nodeOf('cv1'))).toBe('/gespraech?id=cv1')
    expect(stepPath({ id: 'a b', kind: 'neu' })).toBe('/lektion?id=a%20b')
    expect(stepPath({ id: 'h1-l44', kind: 'test' })).toBe('/pruefung?id=h1-l44')
    expect([path[0], nodeOf('t1'), nodeOf('st1'), nodeOf('cv1'), path[3]].map(nextStepLabel)).toEqual([
      'Nächste Lektion',
      'Zum Training',
      'Zur Geschichte',
      'Zum Gespräch',
      'Nächste Lektion',
    ])
    expect(nextStepLabel({ kind: 'test' })).toBe('Zum Abschlusstest')
  })

  it('der nächste Schritt überspringt, was es noch nicht gibt', () => {
    const withSoon = steps.map((s) => (s.id === 'pc1' ? ({ ...s, soon: true } as PathNodeEntry) : s))
    expect(stepAfter(withSoon, 'a4')?.id).toBe('a5')
    expect(stepAfter(withSoon, 'st1')?.id).toBe('a3')
    expect(stepAfter(withSoon, 't2')).toBeUndefined()
    expect(stepAfter(withSoon, 'gibt-es-nicht')).toBeUndefined()
  })
})

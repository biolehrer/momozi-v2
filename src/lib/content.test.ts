import { describe, expect, it } from 'vitest'
import {
  byTeil,
  AUSSPRACHE_ID,
  buildNodes,
  buildPath,
  fillLessonRefs,
  insertKind,
  isNode,
  isReadingCard,
  isNodeStep,
  lessonRange,
  markUnvoicedPodcasts,
  allLinesVoiced,
  partCount,
  partsOf,
  pathSteps,
  sentencesByGrammar,
  stepPath,
  trainingLessons,
  unitsOf,
  unitStepsOf,
  variantIndex,
  kinIndex,
  variantsReached,
  ZEICHEN_CHARS,
  ZEICHEN_WORDS,
  withAussprache,
  withLessonRefs,
  withoutWriting,
  zeichenNodes,
  zeichenWords,
  type Lesson,
  type LessonFile,
  type PathNode,
  type PathNodeEntry,
  type Sentence,
  lessonsOfPart,
} from './content'
import { stepStates } from './progress'

describe('Einschübe: Grammatik oder Kultur', () => {
  it('Titel mit „Kultur:“ ist ein Kultur-Einschub, die Vorsilbe fällt weg', () => {
    expect(insertKind('Kultur: So funktionieren chinesische Namen')).toEqual({ label: 'Kultur', title: 'So funktionieren chinesische Namen' })
  })

  it('alles andere ist Grammatik und bleibt unverändert', () => {
    expect(insertKind('Fragen mit Fragewort: 什么, 谁, 哪')).toEqual({ label: 'Grammatik', title: 'Fragen mit Fragewort: 什么, 谁, 哪' })
    expect(insertKind('Kultur:')).toEqual({ label: 'Grammatik', title: 'Kultur:' })
  })
})

describe('isReadingCard', () => {
  it('Kultur-Einschub ohne Beispielsätze ist eine Karte zum Lesen', () => {
    expect(isReadingCard({ title: 'Kultur: Glückszahlen', examples: [] })).toBe(true)
  })

  it('mit Beispielsätzen oder als Grammatik nicht', () => {
    expect(isReadingCard({ title: 'Kultur: So funktionieren chinesische Namen', examples: ['h1-l05-s02'] })).toBe(false)
    expect(isReadingCard({ title: 'Begrüßen und verabschieden', examples: [] })).toBe(false)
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
        variants: [],
        fresh: [],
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

  it('Stellvertreter: Sätze mit einem Lernwort des Satzes, bei Regelsätzen nur Sätze derselben Regel; bunte zuerst', () => {
    const R = { by: 'Claude', date: '2026-11-28' }
    const base = { kind: 'neu' as const, extra: [], practice: [], review: [], reviewed: R }
    const files: LessonFile[] = [
      {
        level: 1,
        units: [
          {
            id: 'u1',
            title: 'Eins',
            lessons: [
              { ...base, id: 'l1', title: 'A', words: ['a|a1', 'b|b1'], grammar: ['g1'], sentences: ['r1', 'r2', 'p1'] },
              { ...base, id: 'l2', title: 'B', words: ['c|c1'], grammar: [], sentences: ['q1'], fresh: ['f1'], variants: ['v1'] },
            ],
          },
        ],
      },
    ]
    const words: Record<string, string[]> = {
      r1: ['a|a1', 'b|b1'],
      r2: ['a|a1'],
      p1: ['b|b1', 'x|x1'],
      q1: ['b|b1', 'c|c1'],
      f1: ['b|b1', 'c|c1', 'a|a1'],
      v1: ['c|c1', 'b|b1'],
    }
    const sentence = (id: string) => (words[id] ? ({ id, words: words[id], ...(id === 'v1' ? { of: 'q1' } : {}) } as Sentence) : undefined)
    const index = kinIndex(buildPath(files), sentence, (g) => (g === 'g1' ? ['r1', 'r2'] : undefined), (g) => (g === 'g1' ? ['q1'] : undefined))
    // r1 und r2 zeigen g1: nur Sätze dieser Regel (auch Übungssätze aus späteren Lektionen), nicht f1 mit denselben Wörtern
    expect(index.get('r1')?.map((r) => r.id)).toEqual(['r2', 'q1'])
    // p1 hat kein Muster: Sätze mit seinem Lernwort b, der bunte f1 dabei, keine Abwandlung
    expect(index.get('p1')?.map((r) => r.id)).toEqual(['r1', 'f1', 'q1'])
    expect(index.get('q1')?.map((r) => r.id)).toEqual(['f1'])
    expect(index.get('p1')?.find((r) => r.id === 'f1')).toEqual({ id: 'f1', lesson: 1, part: 0 })
  })

  it('Abwandlungen: je Satz, wo sie stehen, und welche man bis zu einem Teil erreicht hat', () => {
    const files: LessonFile[] = [
      {
        level: 1,
        units: [
          {
            id: 'u1',
            title: 'Eins',
            lessons: [
              { ...lesson, id: 'l1', reviewed: { by: 'Claude', date: '2026-11-28' }, variants: ['v1', 'v2'], parts: [{ sentences: ['s1', 's2'], variants: ['v1'] }, { practice: ['s3'], review: ['s0'], variants: ['v2'] }] },
              { ...lesson, id: 'l2', sentences: [], practice: [], review: [], drills: [], reviewed: { by: 'Claude', date: '2026-11-28' }, variants: ['v3'] },
            ],
          },
        ],
      },
    ]
    const of: Record<string, string> = { v1: 's1', v2: 's1', v3: 's3' }
    const index = variantIndex(buildPath(files), (id) => (of[id] ? ({ id, of: of[id] } as Sentence) : undefined))
    expect(index.get('s1')).toEqual([
      { id: 'v1', lesson: 0, part: 0 },
      { id: 'v2', lesson: 0, part: 1 },
    ])
    expect(index.get('s3')).toEqual([{ id: 'v3', lesson: 1, part: 0 }])
    expect(variantsReached(index.get('s1'), 0, 0)).toEqual(['v1'])
    expect(variantsReached(index.get('s1'), 0)).toEqual(['v1', 'v2'])
    expect(variantsReached(index.get('s1'), 1, -1)).toEqual(['v1', 'v2'])
    expect(variantsReached(index.get('s3'), 1, -1)).toEqual([])
    expect(variantsReached(undefined, 3)).toEqual([])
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

  it('gruppiert Einheiten nach ihren Teilen, ohne Teile eine Gruppe', () => {
    const us = [{ id: 'a', teil: 1 as const }, { id: 'b', teil: 1 as const }, { id: 'c', teil: 2 as const }]
    expect(byTeil(us)).toEqual([
      { teil: 1, units: [us[0], us[1]] },
      { teil: 2, units: [us[2]] },
    ])
    const plain: { id: string; teil?: 1 | 2 }[] = [{ id: 'x' }, { id: 'y' }]
    expect(byTeil(plain)).toEqual([{ units: plain }])
    expect(byTeil([])).toEqual([])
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

  it('Tests zählen nicht mit: nach dem Test geht es ohne Lücke weiter, je Stufe ab 1', () => {
    const test = { ...lesson('t1'), kind: 'wiederholung' as const }
    const exam = { ...lesson('x1'), kind: 'test' as const }
    const p = buildPath([
      { level: 1, units: [{ id: 'u1', title: 'Hallo', lessons: [lesson('a1'), lesson('a2'), test] }, { id: 'u2', title: 'Zahlen', lessons: [lesson('a3'), exam] }] },
      { level: 2, units: [{ id: 'u1', title: 'Wieder da', lessons: [lesson('b1')] }] },
    ])
    expect(p.map((l) => [l.id, l.number])).toEqual([
      ['a1', 1],
      ['a2', 2],
      ['t1', 2],
      ['a3', 3],
      ['x1', 3],
      ['b1', 1],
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
    expect(lessonRange(trainingLessons(steps, nodeOf('t2')))).toBe('Lektion 4 und 5') // der Test w1 zählt nicht mit
  })

  it('Lektionen eines Trainings in Worten', () => {
    expect(lessonRange([])).toBe('')
    expect(lessonRange([{ number: 7 }])).toBe('Lektion 7')
    expect(lessonRange([{ number: 4 }, { number: 5 }])).toBe('Lektion 4 und 5')
    expect(lessonRange([{ number: 1 }, { number: 2 }, { number: 3 }])).toBe('Lektion 1 bis 3')
  })

  it('Adresse eines Schritts', () => {
    expect(stepPath(path[0])).toBe('/lektion?id=a1')
    expect(stepPath(nodeOf('t1'))).toBe('/lektion?id=t1')
    expect(stepPath(nodeOf('st1'))).toBe('/geschichte?id=st1')
    expect(stepPath(nodeOf('cv1'))).toBe('/gespraech?id=cv1')
    expect(stepPath(nodeOf('pc1'))).toBe('/podcast?id=pc1')
    expect(stepPath({ id: 'a b', kind: 'neu' })).toBe('/lektion?id=a%20b')
    expect(stepPath({ id: 'h1-l44', kind: 'test' })).toBe('/pruefung?id=h1-l44')
  })

  it('ein Podcast ist zum Lesen, bis jede seiner Zeilen eine Aufnahme hat', () => {
    const marked = markUnvoicedPodcasts(nodes, new Set())
    expect(marked.filter((n) => n.unvoiced).map((n) => n.id)).toEqual(['pc1'])
    expect(markUnvoicedPodcasts(nodes, new Set(['pc1'])).some((n) => n.unvoiced)).toBe(false)
    // nur Podcasts: Ein Gespräch ohne Aufnahme liest man ohnehin
    expect(marked.find((n) => n.id === 'cv1')!.unvoiced).toBeUndefined()
    const line = (id: string) => ({ id, zh: '好', words: ['好|hao3'], spoken: 'hao3 .', de: 'gut' })
    const text = { lines: [line('pc1-01'), line('pc1-02')] }
    expect(allLinesVoiced(text, () => true)).toBe(true)
    expect(allLinesVoiced(text, (l) => l.id === 'pc1-01')).toBe(false)
    expect(allLinesVoiced({ lines: [] }, () => true)).toBe(false)
  })
})

describe('Zeichen-Knoten im Pfad', () => {
  const R = { by: 'Claude', date: '2026-11-28' }
  const lesson = (id: string, write: string[] = [], kind: Lesson['kind'] = 'neu'): Lesson => ({
    id,
    title: id,
    kind,
    words: [],
    grammar: [],
    sentences: [],
    practice: [],
    review: [],
    write,
    reviewed: R,
  })
  const node = (id: string, kind: PathNode['kind']): PathNode => ({ id, kind, title: id, reviewed: R })
  const w = (s: string) => `${s}|x`
  const build = (units: LessonFile['units']) => {
    const f: LessonFile[] = [{ level: 1, units }]
    const path = buildPath(f)
    const nodes = zeichenNodes(path, buildNodes(f, path))
    return { path, nodes, steps: pathSteps(path, nodes) }
  }
  const ids = (xs: readonly { id: string }[]) => xs.map((x) => x.id)

  it('wählt reihum aus jeder Lektion ein Wort, höchstens fünf Wörter mit zusammen acht Zeichen', () => {
    const a = { write: [w('你好'), w('你们')] }
    const b = { write: [w('大家'), w('我')] }
    const c = { write: [w('是'), w('学生'), w('他')] }
    expect(zeichenWords([a, b, c])).toEqual([w('你好'), w('大家'), w('是'), w('你们'), w('我')])
    expect(zeichenWords([{ write: ['一|yi1', '二|er4', '三|san1', '四|si4', '五|wu3', '六|liu4'] }])).toHaveLength(ZEICHEN_WORDS)
    // ein zu langes Wort wird übersprungen, ein kürzeres danach passt noch
    const long = zeichenWords([{ write: [w('一二三四'), w('五六七'), w('八九'), w('十')] }])
    expect(long).toEqual([w('一二三四'), w('五六七'), w('十')])
    expect(long.reduce((n, k) => n + [...k.split('|')[0]].length, 0)).toBeLessThanOrEqual(ZEICHEN_CHARS)
    expect(zeichenWords([{}, { write: [] }])).toEqual([])
  })

  it('hinter dem Training einer, erst nach der nächsten Lektion, mit Wörtern aus den Lektionen davor; vor dem Test einer mit dem Rest', () => {
    const { nodes, steps } = build([
      {
        id: 'u1',
        title: 'Eins',
        icon: 'card',
        lessons: [lesson('a1', [w('你')]), lesson('a2', [w('好')]), node('t1', 'training'), lesson('a3', [w('我')]), node('g1', 'gespraech'), lesson('a4'), lesson('w1', [], 'wiederholung')],
      },
    ])
    expect(ids(steps)).toEqual(['a1', 'a2', 't1', 'a3', 'g1', 't1-zeichen', 'a4', 'u1-zeichen', 'w1'])
    const [z, end] = nodes.filter((n) => n.kind === 'zeichen')
    expect([z.title, z.write, z.covers, z.unitId, z.unitNumber, z.unitIcon, z.level]).toEqual(['Zeichen schreiben', [w('你'), w('好')], ['a1', 'a2'], 'u1', 1, 'card', 1])
    expect([end.id, end.write, end.covers]).toEqual(['u1-zeichen', [w('我')], ['a3', 'a4']])
    expect(isNodeStep(z)).toBe(true)
    expect(stepPath(z)).toBe('/zeichen/pfad?id=t1-zeichen')
  })

  it('an derselben Stelle nach den Knoten aus lessons.json; ohne weitere Lektion direkt hinter dem Training', () => {
    const { steps } = build([
      {
        id: 'u1',
        title: 'Eins',
        lessons: [lesson('a1', [w('你')]), node('t1', 'training'), lesson('a2'), node('g1', 'gespraech'), lesson('a3'), lesson('w1', [], 'wiederholung')],
      },
    ])
    expect(ids(steps)).toEqual(['a1', 't1', 'a2', 'g1', 't1-zeichen', 'a3', 'w1'])
    const { steps: end } = build([{ id: 'u1', title: 'Eins', lessons: [lesson('a1', [w('你')]), node('t1', 'training'), lesson('w1', [], 'wiederholung')] }])
    expect(ids(end)).toEqual(['a1', 't1', 't1-zeichen', 'w1'])
  })

  it('hinter jedem Training einer mit den Lektionen seit dem vorigen, dazu einer am Ende: jede Lektion gehört zu genau einem', () => {
    const many = (from: number, n: number) => Array.from({ length: n }, (_, i) => lesson(`a${from + i}`, [w(String.fromCodePoint(0x4e00 + from + i))]))
    const { nodes, steps } = build([
      { id: 'u1', title: 'Lang', lessons: [...many(1, 2), node('t1', 'training'), ...many(3, 2), node('t2', 'training'), ...many(5, 3), lesson('w1', [], 'wiederholung')] },
      { id: 'u2', title: 'Ohne Test', lessons: [...many(10, 2), node('t4', 'training'), ...many(12, 2)] },
    ])
    expect(nodes.filter((n) => n.kind === 'zeichen').map((n) => [n.id, n.covers])).toEqual([
      ['t1-zeichen', ['a1', 'a2']],
      ['t2-zeichen', ['a3', 'a4']],
      ['u1-zeichen', ['a5', 'a6', 'a7']],
      ['t4-zeichen', ['a10', 'a11']],
      ['u2-zeichen', ['a12', 'a13']],
    ])
    expect(ids(steps)).toEqual([
      ...['a1', 'a2', 't1', 'a3', 't1-zeichen', 'a4', 't2', 'a5', 't2-zeichen', 'a6', 'a7', 'u1-zeichen', 'w1'],
      // ohne Test hinter der letzten Lektion der Einheit
      ...['a10', 'a11', 't4', 'a12', 't4-zeichen', 'a13', 'u2-zeichen'],
    ])
  })

  it('ist die Lektion nach dem Training die letzte, steht er direkt hinter ihr; liegt dann nichts dazwischen, wird aus beiden einer', () => {
    const { steps } = build([
      {
        id: 'u1',
        title: 'Eins',
        lessons: [lesson('a1', [w('你')]), node('t1', 'training'), lesson('a2', [w('好')]), node('g1', 'gespraech'), node('s1', 'geschichte'), lesson('w1', [], 'wiederholung')],
      },
    ])
    expect(ids(steps)).toEqual(['a1', 't1', 'a2', 't1-zeichen', 'g1', 's1', 'u1-zeichen', 'w1'])
    const { steps: tight, nodes } = build([
      { id: 'u1', title: 'Eins', lessons: [lesson('a1', [w('你')]), node('t1', 'training'), lesson('a2', [w('好')]), lesson('w1', [], 'wiederholung')] },
    ])
    expect(ids(tight)).toEqual(['a1', 't1', 'a2', 't1-zeichen', 'w1'])
    expect(nodes.find((n) => n.id === 't1-zeichen')).toMatchObject({ covers: ['a1', 'a2'], write: [w('你'), w('好')] })
  })

  it('Lektionen ohne Wörter zum Schreiben geben keinen; vor dem Test kommt er nach den Knoten an derselben Stelle', () => {
    const { steps, nodes } = build([
      { id: 'u1', title: 'Eins', lessons: [lesson('a1'), node('t1', 'training'), lesson('a2', [w('对')]), node('s1', 'geschichte'), lesson('w1', [], 'wiederholung')] },
      { id: 'u2', title: 'Zwei', lessons: [lesson('a3'), node('t2', 'training'), lesson('a4'), lesson('w2', [], 'wiederholung')] },
    ])
    expect(ids(steps)).toEqual(['a1', 't1', 'a2', 's1', 'u1-zeichen', 'w1', 'a3', 't2', 'a4', 'w2'])
    expect(nodes.find((n) => n.id === 'u1-zeichen')?.covers).toEqual(['a2'])
  })

  it('feste Stellen (Unit.zeichen): genau dort, Wörter gleichmäßig verteilt und nur aus Lektionen davor, auch ohne Training', () => {
    const { nodes, steps } = build([
      {
        id: 'u1',
        title: 'Eins',
        lessons: [
          lesson('a1', [w('一'), w('二'), w('三')]),
          node('p1', 'podcast'),
          lesson('a2', [w('四')]),
          node('g1', 'gespraech'),
          lesson('a3', [w('五'), w('六')]),
          node('s1', 'geschichte'),
          lesson('w1', [], 'wiederholung'),
        ],
        zeichen: [
          { id: 'z1', after: 'p1' },
          { id: 'z2', after: 'a2' },
          { id: 'z3', after: 's1' },
        ],
      },
    ])
    expect(ids(steps)).toEqual(['a1', 'p1', 'z1', 'a2', 'z2', 'g1', 'a3', 's1', 'z3', 'w1'])
    // 6 Wörter auf 3 Knoten: je 2; der erste kennt nur a1
    expect(nodes.filter((n) => n.kind === 'zeichen').map((n) => [n.id, n.write, n.covers])).toEqual([
      ['z1', [w('一'), w('二')], ['a1']],
      ['z2', [w('三'), w('四')], ['a1', 'a2']],
      ['z3', [w('五'), w('六')], ['a3']],
    ])
  })

  it('feste Stellen: ein Knoten ohne offene Wörter fällt weg, andere Einheiten rechnen weiter hinter dem Training', () => {
    const { steps } = build([
      { id: 'u1', title: 'Eins', lessons: [lesson('a1', [w('你')]), lesson('a2'), lesson('w1', [], 'wiederholung')], zeichen: [{ id: 'z1', after: 'a1' }, { id: 'z2', after: 'a2' }] },
      { id: 'u2', title: 'Zwei', lessons: [lesson('b1', [w('好')]), node('t2', 'training'), lesson('b2'), lesson('w2', [], 'wiederholung')] },
    ])
    expect(ids(steps)).toEqual(['a1', 'z1', 'a2', 'w1', 'b1', 't2', 'b2', 't2-zeichen', 'w2'])
  })

  it('Schalter „Zeichen schreiben im Lernpfad“ aus: dieselben Schritte ohne Zeichen-Knoten, nichts wird gesperrt', () => {
    const { path, nodes, steps } = build([
      {
        id: 'u1',
        title: 'Eins',
        lessons: [lesson('a1', [w('你')]), lesson('a2', [w('好')]), node('t1', 'training'), lesson('a3', [w('我')]), node('g1', 'gespraech'), lesson('a4'), lesson('w1', [], 'wiederholung')],
      },
    ])
    expect(ids(steps)).toEqual(expect.arrayContaining(['t1-zeichen', 'u1-zeichen']))
    const plain = pathSteps(path, withoutWriting(nodes))
    expect(ids(plain)).toEqual(ids(steps).filter((id) => !id.endsWith('-zeichen')))
    // nach dem Gespräch ist gleich die nächste Lektion dran, der Zeichen-Knoten dazwischen fehlt
    const done = new Set(['a1', 'a2', 't1', 'a3', 'g1'])
    expect(stepStates(plain, done)[ids(plain).indexOf('a4')]).toBe('current')
    expect(stepStates(steps, done)[ids(steps).indexOf('a4')]).toBe('locked')
  })

  it('stört die Trainings nicht: ein Training übt weiter die Lektionen seit dem letzten Training', () => {
    const { steps } = build([
      { id: 'u1', title: 'Eins', lessons: [lesson('a1', [w('你')]), node('t1', 'training'), lesson('a2'), lesson('a3'), node('t2', 'training'), lesson('w1', [], 'wiederholung')] },
    ])
    const t2 = steps.find((s) => s.id === 't2') as PathNodeEntry
    expect(ids(trainingLessons(steps, t2))).toEqual(['a2', 'a3'])
  })
})

describe('Knoten „Aussprache“ vor Lektion 1', () => {
  const R = { by: 'Claude', date: '2026-12-01' }
  const lesson = (id: string, write: string[] = []): Lesson => ({
    id,
    title: id,
    kind: 'neu',
    words: [],
    grammar: [],
    sentences: [],
    practice: [],
    review: [],
    write,
    reviewed: R,
  })
  const node = (id: string, kind: PathNode['kind']): PathNode => ({ id, kind, title: id, reviewed: R })
  const files: LessonFile[] = [
    { level: 2, units: [{ id: 'h2-u1', title: 'Zwei', lessons: [lesson('b1')] }] },
    {
      level: 1,
      units: [{ id: 'u1', title: 'Eins', icon: 'card', lessons: [node('g0', 'gespraech'), lesson('a1', ['你|ni3']), node('t1', 'training'), lesson('a2')] }],
    },
  ]
  const path = buildPath(files)
  const ids = (xs: readonly { id: string }[]) => xs.map((x) => x.id)

  it('steht vor allem anderen am Anfang von HSK 1, in Einheit 1, freiwillig', () => {
    const nodes = withAussprache(path, buildNodes(files, path))
    const steps = pathSteps(path, nodes)
    expect(ids(steps)).toEqual([AUSSPRACHE_ID, 'g0', 'a1', 't1', 'a2', 'b1'])
    expect(steps[0]).toMatchObject({ kind: 'aussprache', title: 'Aussprache', level: 1, unitId: 'u1', unitNumber: 1, unitIcon: 'card', optional: true })
  })

  it('bleibt vorn, wenn danach die Zeichen-Knoten dazukommen', () => {
    const steps = pathSteps(path, zeichenNodes(path, withAussprache(path, buildNodes(files, path))))
    expect(ids(steps)).toEqual([AUSSPRACHE_ID, 'g0', 'a1', 't1', 'a2', 't1-zeichen', 'b1'])
  })

  it('öffnet seine Erklärkarte und sperrt nichts', () => {
    const steps = pathSteps(path, withAussprache(path, buildNodes(files, path)))
    expect(stepPath(steps[0])).toBe('/aussprache')
    // sperrt nichts: dran ist das Gespräch davor, als hätte es den Knoten nicht gegeben
    expect(stepStates(steps, new Set()).slice(0, 3)).toEqual(['open', 'current', 'locked'])
  })

  it('ohne HSK 1 im Pfad kommt kein Knoten dazu', () => {
    const only2 = buildPath([files[0]])
    expect(withAussprache(only2, [])).toEqual([])
  })
})

describe('Verweise auf Lektionen in Lerntexten', () => {
  // Lektion 2 ist eine eingeschobene Länder-Lektion: Danach verschieben sich die Nummern
  const path = [
    { kind: 'neu', number: 1, grammar: ['g1'] },
    { kind: 'neu', number: 2, grammar: [] },
    { kind: 'neu', number: 3, grammar: ['g2', 'g3'] },
    { kind: 'wiederholung', number: 4, grammar: ['g4'] },
  ]

  it('Nummer der Lektion, die den Punkt einführt', () => {
    expect(fillLessonRefs('Mehr dazu in Lektion {lektion:g2}.', path)).toBe('Mehr dazu in Lektion 3.')
    expect(fillLessonRefs('Lektion {lektion:g1} und {lektion:g3}', path)).toBe('Lektion 1 und 3')
  })

  it('ohne neue Lektion mit dem Punkt (Pfad endet vorher): „…“ statt einer falschen Zahl', () => {
    expect(fillLessonRefs('in Lektion {lektion:g4}', path)).toBe('in Lektion …')
    expect(fillLessonRefs('in Lektion {lektion:g9}', path)).toBe('in Lektion …')
  })

  it('Text ohne Verweis bleibt, wie er ist', () => {
    expect(fillLessonRefs('Längere Ketten wie 我很好.', path)).toBe('Längere Ketten wie 我很好.')
  })

  it('alle Texte eines Grammatikpunkts', () => {
    const g = {
      title: 'T {lektion:g1}',
      summary: 'S {lektion:g2}',
      explain: ['E {lektion:g3}', 'ohne'],
      patterns: [{ form: 'F {lektion:g1}', de: 'D {lektion:g2}' }],
      pitfalls: ['P {lektion:g3}'],
    }
    expect(withLessonRefs(g, path)).toEqual({
      title: 'T 1',
      summary: 'S 3',
      explain: ['E 3', 'ohne'],
      patterns: [{ form: 'F 1', de: 'D 3' }],
      pitfalls: ['P 3'],
    })
    const { pitfalls: _, ...without } = g
    expect(withLessonRefs(without, path)).not.toHaveProperty('pitfalls')
  })
})

describe('lessonsOfPart', () => {
  it('Lektionen der Sätze eines Teils, in Reihenfolge, ohne Doppelte', () => {
    expect(lessonsOfPart({ review: ['h2-l01-s07', 'h2-l01-s09', 'h2-l02-s01', 'h2-l01-s07-v1'] })).toEqual(['h2-l01', 'h2-l02'])
    expect(lessonsOfPart({ sentences: ['h1-l12-s03'], review: ['h1-l10-s01'] })).toEqual(['h1-l12', 'h1-l10'])
    expect(lessonsOfPart({})).toEqual([])
  })
})

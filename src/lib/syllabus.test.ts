import { describe, expect, it } from 'vitest'
import { AUSSPRACHE_ID, buildNodes, buildPath, pathSteps, unitStepsOf, withAussprache, type Lesson, type LessonFile, type PathNode } from './content'
import { count, syllabus, unitOverview } from './syllabus'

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

  it('Stufe mit Teilen: Einheiten, Lektionen und neue Wörter je Teil', () => {
    const parted: LessonFile[] = [
      {
        level: 5,
        units: [
          { id: 'p1', title: 'Eins', teil: 1, lessons: [lesson('m1', { words: ['你|ni3'] }), lesson('m2', { words: ['好|hao3'] })] },
          { id: 'p2', title: 'Zwei', teil: 2, lessons: [lesson('m3', { words: ['是|shi4'] })] },
        ],
      },
    ]
    const [lv] = syllabus(buildPath(parted), [5], new Map([['你|ni3', {}], ['好|hao3', {}], ['是|shi4', {}]]), new Map(), (k) =>
      k === '是|shi4' ? undefined : 5,
    )
    // HSK-Wörter wie im Deck „HSK 5“, der Rest Zusatzwörter
    expect([lv.words, lv.hsk]).toEqual([3, 2])
    expect(lv.units.map((u) => u.teil)).toEqual([1, 2])
    expect(lv.parts).toEqual([
      { teil: 1, from: 1, to: 1, lessons: 2, words: 2 },
      { teil: 2, from: 2, to: 2, lessons: 1, words: 1 },
    ])
  })

  it('Einheiten mit ihren Lektionen in Pfad-Reihenfolge, Stufen ohne Lektionen bleiben leer', () => {
    expect(hsk1.units.map((u) => [u.number, u.title, u.lessons.map((l) => l.lesson.id)])).toEqual([
      [1, 'Begrüßen', ['l1', 'l2']],
      [2, 'Zahlen', ['l3', 'l4']],
    ])
    expect(hsk2).toEqual({ level: 2, units: [], lessons: 0, words: 0, hsk: 0, grammar: 0, culture: 0, contrast: 0, parts: [] })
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

  it('Summen der Stufe: jedes Wort einmal, Lektionen ohne Tests', () => {
    expect(hsk1).toMatchObject({ lessons: 2, words: 4, grammar: 2, culture: 1 })
  })

  it('Umfang je Einheit wie im Lernpfad, mit Symbol und Lernziel der Einheit', () => {
    expect(hsk1.units[0].facts).toEqual(['2 Lektionen', '4 neue Wörter', '2 Grammatikpunkte', '1 Kultur-Einschub'])
    expect(hsk1.units[1].facts).toEqual(['0 Lektionen'])
    const [withInfo] = syllabus(
      buildPath([{ level: 1, units: [{ id: 'u1', title: 'Begrüßen', icon: 'flag', goal: 'Du lernst grüßen.', lessons: [lesson('l1')] }] }]),
      [1],
      words,
      grammar,
    )
    expect(withInfo.units[0]).toMatchObject({ icon: 'flag', goal: 'Du lernst grüßen.' })
    expect(hsk1.units[0]).not.toHaveProperty('icon')
  })

  it('Einzahl und Mehrzahl', () => {
    expect(count(1, 'Teil', 'Teile')).toBe('1 Teil')
    expect(count(0, 'Teil', 'Teile')).toBe('0 Teile')
    expect(count(4, 'Teil', 'Teile')).toBe('4 Teile')
  })
})

describe('Kurzübersicht einer Einheit', () => {
  const node = (id: string, kind: PathNode['kind']): PathNode => ({ id, kind, title: `Titel ${id}`, reviewed })
  const withNodes: LessonFile[] = [
    {
      level: 1,
      units: [
        {
          id: 'u1',
          title: 'Begrüßen',
          lessons: [
            lesson('l1', { title: 'Hallo!', words: ['你|ni3', '好|hao3'], extra: ['丽娜|li4 na4'], grammar: ['g1', 'k1'] }),
            node('t1', 'training'),
            lesson('l2', { title: 'Wer ist das?', words: ['好|hao3', '是|shi4'], grammar: ['g2'] }),
            node('st1', 'geschichte'),
            node('pc1', 'podcast'),
            node('t2', 'training'),
            lesson('l3', { kind: 'wiederholung', review: ['s1'] }),
          ],
        },
        { id: 'u2', title: 'Zahlen', lessons: [lesson('l4', { title: 'Zahlen', words: ['是|shi4'] }), lesson('l5', { kind: 'test', review: ['s1'] })] },
      ],
    },
  ]
  const p = buildPath(withNodes)
  // Podcasts ohne Aufnahme liest man (course.svelte.ts): Sie zählen wie alle Schritte
  const nodes = buildNodes(withNodes, p).map((n) => (n.kind === 'podcast' ? { ...n, unvoiced: true } : n))
  const [u1, u2] = unitStepsOf(pathSteps(p, nodes))

  it('Umfang der neuen Lektionen: jedes Wort einmal, Kultur extra', () => {
    const o = unitOverview(u1.steps, new Set(), words, grammar)
    expect(o.facts).toEqual(['2 Lektionen', '4 neue Wörter', '2 Grammatikpunkte', '1 Kultur-Einschub'])
    expect(o.lessons).toBe(2)
  })

  it('weitere Schritte nach Art gezählt, auch ein Podcast ohne Aufnahme', () => {
    expect(unitOverview(u1.steps, new Set(), words, grammar).extras).toEqual(['2 Trainings', '1 Geschichte', '1 Podcast', '1 Test'])
    expect(unitOverview(u2.steps, new Set(), words, grammar).extras).toEqual(['1 Abschlusstest'])
  })

  it('Stand: geschaffte neue Lektionen; ganz geschafft erst mit allen Schritten, auch dem Podcast', () => {
    const lessonsDone = unitOverview(u1.steps, new Set(['l1', 'l2']), words, grammar)
    expect([lessonsDone.done, lessonsDone.complete]).toEqual([2, false])
    const noPodcast = unitOverview(u1.steps, new Set(['l1', 'l2', 't1', 't2', 'st1', 'l3']), words, grammar)
    expect([noPodcast.done, noPodcast.complete]).toEqual([2, false])
    const all = unitOverview(u1.steps, new Set(['l1', 'l2', 't1', 't2', 'st1', 'pc1', 'l3']), words, grammar)
    expect([all.done, all.complete]).toEqual([2, true])
  })

  it('der freiwillige Knoten „Aussprache“ vorn zählt weder zu den Schritten noch zum Stand', () => {
    const [start] = unitStepsOf(pathSteps(p, withAussprache(p, nodes)))
    expect(start.steps[0].id).toBe(AUSSPRACHE_ID)
    expect(unitOverview(start.steps, new Set(), words, grammar).extras).toEqual(['2 Trainings', '1 Geschichte', '1 Podcast', '1 Test'])
    expect(unitOverview(start.steps, new Set(['l1', 'l2', 't1', 't2', 'st1', 'pc1', 'l3']), words, grammar).complete).toBe(true)
  })

  it('was fehlt, entfällt: Einheit ohne Grammatik nennt nur Lektionen und Wörter', () => {
    expect(unitOverview(u2.steps, new Set(), words, grammar).facts).toEqual(['1 Lektion', '1 neues Wort'])
  })
})

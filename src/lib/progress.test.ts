import { describe, expect, it } from 'vitest'
import { buildNodes, buildPath, isReviewed, knownBefore, sentencesBefore, type LessonFile, type Lesson, type PathNodeEntry } from './content'
import {
  BEGINNER_LESSONS,
  beginnerPhase,
  currentLevel,
  finishPart,
  frontIndex,
  lessonXp,
  levelSummaries,
  momoIndex,
  nextLesson,
  partsShare,
  partsDone,
  stepStates,
  unitJustDone,
  unitsDone,
} from './progress'
import type { LessonProgress } from './types'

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
    // h1-l03 ist ein Test: Er trägt die Nummer der Lektion davor, gezählt werden nur neue Lektionen
    expect(path.map((l) => l.number)).toEqual([1, 2, 2, 1])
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

describe('XP und Stufen', () => {
  const path = buildPath(FILES)
  it('Wiederholen bringt halbe XP', () => {
    expect(lessonXp('neu', false)).toBe(10)
    expect(lessonXp('neu', true)).toBe(5)
    expect(lessonXp('test', false)).toBe(100)
    expect(lessonXp('test', true)).toBe(50)
  })
  const done = (id: string): [string, LessonProgress] => [id, { lessonId: id, level: 1, xp: 10, doneAt: 1, lastAt: 1, count: 1 }]
  it('Stand je Stufe aus den abgeschlossenen Lektionen (Tests zählen nur bei den XP)', () => {
    const s = levelSummaries(path, new Map([done('h1-l01'), done('h1-l03')]), [1, 2, 3])
    expect(s).toEqual([
      { level: 1, lessons: 2, done: 1, xp: 20, maxXp: 30, parts: [] },
      { level: 2, lessons: 1, done: 0, xp: 0, maxXp: 10, parts: [] },
      { level: 3, lessons: 0, done: 0, xp: 0, maxXp: 0, parts: [] },
    ])
  })
  it('Lektionen mit Teilen: XP je Teil, abgeschlossen erst mit allen Teilen', () => {
    const files = structuredClone(FILES)
    ;(files[1].units[0].lessons[0] as Lesson).parts = [{ words: ['a|a1'] }, { sentences: ['s1'] }, {}]
    const p = buildPath(files)
    const half: [string, LessonProgress] = ['h1-l01', { lessonId: 'h1-l01', level: 1, xp: 20, parts: 2, lastAt: 1, count: 2 }]
    expect(levelSummaries(p, new Map([half]), [1])[0]).toEqual({ level: 1, lessons: 2, done: 0, xp: 20, maxXp: 50, parts: [] })
    expect(levelSummaries(p, new Map([done('h1-l01')]), [1])[0]).toEqual({ level: 1, lessons: 2, done: 1, xp: 30, maxXp: 50, parts: [] })
  })
  it('Stufe mit Teilen: Stand auch je Teil', () => {
    const parted: LessonFile[] = [
      {
        level: 5,
        units: [
          { id: 'p1', title: 'Eins', teil: 1, lessons: [{ ...(FILES[0].units[0].lessons[0] as Lesson), id: 'm1' }] },
          { id: 'p2', title: 'Zwei', teil: 2, lessons: [{ ...(FILES[0].units[0].lessons[0] as Lesson), id: 'm2' }] },
        ],
      },
    ]
    const [s] = levelSummaries(buildPath(parted), new Map([done('m1')]), [5])
    expect(s.parts).toEqual([
      { teil: 1, lessons: 1, done: 1, xp: 10, maxXp: 10 },
      { teil: 2, lessons: 1, done: 0, xp: 0, maxXp: 10 },
    ])
  })
  it('aktuelle Stufe', () => {
    expect(currentLevel(path, new Set())).toBe(1)
    expect(currentLevel(path, new Set(['h1-l01', 'h1-l02', 'h1-l03']))).toBe(2)
    expect(currentLevel(path, new Set(path.map((l) => l.id)))).toBe(2)
    // nach einem Sprung: ab der Zieleinheit
    expect(currentLevel(path, new Set(), 3)).toBe(2)
  })
  it('nächste offene Lektion, nach einem Sprung ab der Zieleinheit', () => {
    expect(nextLesson(path, new Set())).toBe(0)
    expect(nextLesson(path, new Set(['h1-l01']))).toBe(1)
    expect(nextLesson(path, new Set(), 2)).toBe(2)
    expect(nextLesson(path, new Set(path.map((l) => l.id)))).toBe(path.length)
  })
})

describe('Teile einer Lektion', () => {
  const L = { id: 'l1', level: 1, kind: 'neu' as const, parts: [{}, {}, {}] }
  it('geschaffte Teile: alte Einträge und abgeschlossene Lektionen zählen ganz', () => {
    expect(partsDone(undefined, 3)).toBe(0)
    expect(partsDone({ parts: 1 }, 3)).toBe(1)
    expect(partsDone({ parts: 5 }, 3)).toBe(3)
    expect(partsDone({ doneAt: 1 }, 3)).toBe(3)
    expect(partsDone({ parts: 1, doneAt: 1 }, 4)).toBe(4)
  })
  it('der nächste offene Teil bringt volle XP, erst der letzte schließt die Lektion ab', () => {
    const a = finishPart(undefined, L, 0, 100)
    expect(a).toMatchObject({ xp: 10, fresh: true, done: 1, total: 3, complete: false })
    expect(a.record).toEqual({ lessonId: 'l1', level: 1, xp: 10, parts: 1, freshAt: 100, lastAt: 100, count: 1 })
    const b = finishPart(a.record, L, 1, 200)
    const c = finishPart(b.record, L, 2, 300)
    expect(c).toMatchObject({ xp: 10, fresh: true, done: 3, complete: true })
    expect(c.record).toMatchObject({ xp: 30, parts: 3, doneAt: 300, lastAt: 300, count: 3 })
  })
  it('Wiederholen (gemischte Runde oder schon geschaffter Teil): halbe XP, kein neuer Teil', () => {
    const a = finishPart(undefined, L, 0, 100)
    const again = finishPart(a.record, L, 0, 200)
    expect(again).toMatchObject({ xp: 5, fresh: false, done: 1, complete: false })
    const finished: LessonProgress = { lessonId: 'l1', level: 1, xp: 10, doneAt: 50, lastAt: 50, count: 1 }
    const mix = finishPart(finished, L, 'mix', 400)
    expect(mix).toMatchObject({ xp: 5, fresh: false, done: 3, complete: true })
    expect(mix.record).toMatchObject({ xp: 15, doneAt: 50, lastAt: 400, count: 2 })
  })
  it('Lektion ohne Teile (etwa der Abschlusstest): ein Teil, wie bisher', () => {
    const one = { id: 'l2', level: 1, kind: 'test' as const }
    const a = finishPart(undefined, one, 0, 100)
    expect(a).toMatchObject({ xp: 100, fresh: true, complete: true })
    expect(a.record.doneAt).toBe(100)
    expect(finishPart(a.record, one, 'mix', 200)).toMatchObject({ xp: 50, fresh: false })
  })
})

describe('Schritte im Pfad: Lektionen und Knoten', () => {
  // ein Podcast ohne Aufnahme (pc1) ist ein Schritt wie jeder andere: Man liest ihn
  const steps = [{ id: 'l1' }, { id: 'l2' }, { id: 't1' }, { id: 'pc1' }, { id: 'l3' }, { id: 'l4' }]

  it('dran ist der erste offene Schritt hinter dem letzten geschafften', () => {
    expect(stepStates(steps, new Set())).toEqual(['current', 'locked', 'locked', 'locked', 'locked', 'locked'])
    expect(stepStates(steps, new Set(['l1', 'l2', 't1']))).toEqual(['done', 'done', 'done', 'current', 'locked', 'locked'])
  })

  it('davor Ausgelassenes bleibt frei (etwa ein Training, das es beim Lernen noch nicht gab)', () => {
    expect(stepStates(steps, new Set(['l1', 'l2', 'l3']))).toEqual(['done', 'done', 'open', 'open', 'done', 'current'])
  })

  it('Testmodus: alles frei, was es gibt', () => {
    expect(stepStates(steps, new Set(['l1']), true)).toEqual(['done', 'current', 'open', 'open', 'open', 'open'])
  })

  it('alles geschafft: nichts mehr dran', () => {
    expect(stepStates(steps, new Set(['l1', 'l2', 't1', 'pc1', 'l3', 'l4']))).not.toContain('current')
  })

  it('nach einem Sprung: dran ist das Sprungziel, alles davor bleibt frei', () => {
    expect(stepStates(steps, new Set(), false, 4)).toEqual(['open', 'open', 'open', 'open', 'current', 'locked'])
    expect(stepStates(steps, new Set(['l1']), false, 4)).toEqual(['done', 'open', 'open', 'open', 'current', 'locked'])
    // schon weiter als das Sprungziel: wie ohne Sprung
    expect(stepStates(steps, new Set(['l1', 'l2', 't1', 'pc1', 'l3']), false, 1)).toEqual(['done', 'done', 'done', 'done', 'done', 'current'])
    // Sprungziel schon geschafft: der nächste offene Schritt danach
    expect(stepStates(steps, new Set(['l3']), false, 4)).toEqual(['open', 'open', 'open', 'open', 'done', 'current'])
    // ohne gültiges Ziel (Einheit gibt es nicht mehr): wie ohne Sprung
    expect(stepStates(steps, new Set(), false, -1)).toEqual(stepStates(steps, new Set()))
  })

  it('ein freiwilliger Knoten (Aussprache) ist immer offen oder geschafft, nie dran, und sperrt nichts', () => {
    const withStart = [{ id: 'a', optional: true }, ...steps]
    expect(stepStates(withStart, new Set())).toEqual(['open', 'current', 'locked', 'locked', 'locked', 'locked', 'locked'])
    expect(stepStates(withStart, new Set(['a']))).toEqual(['done', 'current', 'locked', 'locked', 'locked', 'locked', 'locked'])
    expect(stepStates(withStart, new Set(['l1']))).toEqual(['open', 'done', 'current', 'locked', 'locked', 'locked', 'locked'])
    // auch nach einem Sprung bleibt er offen
    expect(stepStates(withStart, new Set(), false, 5)).toEqual(['open', 'open', 'open', 'open', 'open', 'current', 'locked'])
  })
})

describe('XP für Knoten', () => {
  const files: LessonFile[] = [
    {
      level: 1,
      units: [
        {
          id: 'u1',
          title: 'Eins',
          lessons: [
            lesson('l1'),
            { id: 't1', kind: 'training', title: 'Training', reviewed: R },
            { id: 'st1', kind: 'geschichte', title: 'Geschichte', reviewed: R },
            { id: 'cv1', kind: 'gespraech', title: 'Gespräch', reviewed: R },
            { id: 'pc1', kind: 'podcast', title: 'Podcast', reviewed: R },
          ],
        },
      ],
    },
  ]
  const path = buildPath(files)
  // ein Podcast ohne Aufnahme zählt wie einer mit: Man liest ihn
  const nodes: PathNodeEntry[] = buildNodes(files, path).map((n) => (n.kind === 'podcast' ? { ...n, unvoiced: true } : n))
  const done = (id: string): [string, LessonProgress] => [id, { lessonId: id, level: 1, xp: 10, doneAt: 1, lastAt: 1, count: 1 }]

  it('Training, Geschichte, Gespräch und Podcast (auch ohne Aufnahme) zählen zur Stufe', () => {
    expect(levelSummaries(path, new Map(), [1], nodes)[0]).toEqual({ level: 1, lessons: 1, done: 0, xp: 0, maxXp: 50, parts: [] })
    expect(levelSummaries(path, new Map([done('l1'), done('st1'), done('cv1')]), [1], nodes)[0]).toEqual({ level: 1, lessons: 1, done: 1, xp: 30, maxXp: 50, parts: [] })
    expect(levelSummaries(path, new Map([done('l1'), done('st1'), done('cv1'), done('pc1')]), [1], nodes)[0]).toMatchObject({ xp: 40 })
    // ohne Knoten wie bisher
    expect(levelSummaries(path, new Map([done('l1')]), [1])[0]).toEqual({ level: 1, lessons: 1, done: 1, xp: 10, maxXp: 10, parts: [] })
  })

  it('ein freiwilliger Knoten zählt nicht zur Stufe', () => {
    const start: PathNodeEntry = { ...nodes[0], id: 'h1-aussprache', kind: 'aussprache', title: 'Aussprache', at: 0, optional: true }
    expect(levelSummaries(path, new Map([done('h1-aussprache')]), [1], [start, ...nodes])[0]).toEqual(levelSummaries(path, new Map(), [1], nodes)[0])
  })

  it('ein Knoten ist ein Teil: beim ersten Mal volle XP, danach halbe', () => {
    const cv = nodes.find((n) => n.id === 'cv1')!
    const first = finishPart(undefined, cv, 0, 100)
    expect(first).toMatchObject({ xp: 10, fresh: true, complete: true })
    expect(finishPart(first.record, cv, 0, 200)).toMatchObject({ xp: 5, fresh: false })
    expect(lessonXp('gespraech', false)).toBe(10)
  })
})

describe('Anfangszeit (Momo stellt sich vor)', () => {
  const path = [
    { id: 'l1', kind: 'neu' as const },
    { id: 't1', kind: 'wiederholung' as const },
    { id: 'l2', kind: 'neu' as const },
    { id: 'l3', kind: 'neu' as const },
    { id: 'l4', kind: 'neu' as const },
  ]

  it('bis drei neue Lektionen geschafft sind', () => {
    expect(BEGINNER_LESSONS).toBe(3)
    expect(beginnerPhase(path, new Set())).toBe(true)
    expect(beginnerPhase(path, new Set(['l1', 'l2']))).toBe(true)
    expect(beginnerPhase(path, new Set(['l1', 'l2', 'l3']))).toBe(false)
  })

  it('Tests und Knoten zählen nicht mit', () => {
    expect(beginnerPhase(path, new Set(['l1', 't1', 'l2']))).toBe(true)
    expect(beginnerPhase(path, new Set(['l1', 't1', 'l2', 'x9']))).toBe(true)
  })
})

describe('unitJustDone', () => {
  const step = (id: string, unitId: string, kind = 'neu') => ({
    id,
    kind,
    unitId,
    level: 1,
    unitNumber: unitId === 'u1' ? 1 : 2,
    unitTitle: unitId === 'u1' ? 'Begrüßen' : 'Familie',
    unitIcon: 'card',
  })
  const steps = [step('a', 'u1'), step('b', 'u1'), step('p', 'u1', 'podcast'), step('c', 'u2'), step('t', 'u2', 'test')]

  it('meldet die Einheit, wenn ihr letzter offener Schritt geschafft ist (auch ein Podcast)', () => {
    expect(unitJustDone(steps, new Set(['a', 'b', 'p']), 'p')).toEqual({ id: 'u1', level: 1, number: 1, title: 'Begrüßen', icon: 'card' })
    expect(unitJustDone(steps, new Set(['a', 'b']), 'b')).toBeNull()
  })

  it('wartet nicht auf freiwillige Schritte (Aussprache)', () => {
    const withStart = [{ ...step('ap', 'u1'), optional: true }, ...steps]
    expect(unitJustDone(withStart, new Set(['a', 'b', 'p']), 'p')).toEqual({ id: 'u1', level: 1, number: 1, title: 'Begrüßen', icon: 'card' })
  })

  it('schweigt, solange noch ein Schritt der Einheit offen ist', () => {
    expect(unitJustDone(steps, new Set(['b']), 'b')).toBeNull()
  })

  it('schweigt bei Schritten, die nicht geschafft sind oder fehlen', () => {
    expect(unitJustDone(steps, new Set(['a']), 'b')).toBeNull()
    expect(unitJustDone(steps, new Set(['a', 'b']), 'x')).toBeNull()
  })

  it('zählt den Abschlusstest nicht mit: die letzte Einheit ist mit ihrer letzten Lektion geschafft', () => {
    expect(unitJustDone(steps, new Set(['c']), 'c')).toMatchObject({ id: 'u2', number: 2 })
    expect(unitJustDone(steps, new Set(['c', 't']), 't')).toBeNull()
  })
})

describe('unitsDone', () => {
  const step = (id: string, unitId: string, extra: { kind?: string; optional?: boolean } = {}) => ({
    id,
    kind: 'neu',
    unitId,
    level: 1,
    unitNumber: 1,
    unitTitle: unitId,
    ...extra,
  })
  const steps = [
    step('ap', 'u1', { kind: 'aussprache', optional: true }),
    step('a', 'u1'),
    step('p', 'u1', { kind: 'podcast' }),
    step('b', 'u1'),
    step('c', 'u2'),
    step('t', 'u2', { kind: 'test' }),
  ]

  it('nur Einheiten, deren zählende Schritte alle geschafft sind', () => {
    expect(unitsDone(steps, new Set())).toEqual(new Set())
    expect(unitsDone(steps, new Set(['a']))).toEqual(new Set())
    expect(unitsDone(steps, new Set(['a', 'b']))).toEqual(new Set())
    expect(unitsDone(steps, new Set(['a', 'b', 'p']))).toEqual(new Set(['u1']))
    // Abschlusstest und freiwillige Schritte zählen nicht
    expect(unitsDone(steps, new Set(['a', 'b', 'p', 'c']))).toEqual(new Set(['u1', 'u2']))
  })
})

describe('Momos Station: dort, wo man zuletzt Neues geschafft hat', () => {
  // Einheit 1: a1 a2 a3, Einheit 2: b1 b2, Einheit 3: c1 c2 c3
  const steps = [{ id: 'a1' }, { id: 'a2' }, { id: 'a3' }, { id: 'b1' }, { id: 'b2' }, { id: 'c1' }, { id: 'c2' }, { id: 'c3' }]
  const rec = (list: [string, Partial<LessonProgress>][]) => new Map(list.map(([id, r]) => [id, r]))
  const states = (done: Set<string>, records: ReturnType<typeof rec>, jump?: { start: number; at: number }) =>
    stepStates(steps, done, false, jump?.start ?? -1, momoIndex(steps, records, done, jump))

  it('ohne Sprung: der nächste Schritt, wie bisher', () => {
    const done = new Set(['a1'])
    expect(momoIndex(steps, rec([['a1', { freshAt: 10, doneAt: 10 }]]), done)).toBe(1)
    expect(states(done, rec([['a1', { freshAt: 10, doneAt: 10 }]]))).toEqual(stepStates(steps, done))
    // noch nichts geschafft: nichts bekannt, Momo sitzt auf dem ersten offenen Schritt
    expect(momoIndex(steps, new Map(), new Set())).toBe(-1)
  })

  it('nach einem Sprung von Einheit 1 zu 3: Momo sitzt in Einheit 3, auch nachdem man dort weitergemacht hat', () => {
    const jump = { start: 5, at: 20 }
    const a1 = ['a1', { freshAt: 10, doneAt: 10 }] as [string, Partial<LessonProgress>]
    expect(states(new Set(['a1']), rec([a1]), jump)).toEqual(['done', 'open', 'open', 'open', 'open', 'current', 'locked', 'locked'])
    const done = new Set(['a1', 'c1'])
    expect(states(done, rec([a1, ['c1', { freshAt: 30, doneAt: 30 }]]), jump)).toEqual([
      'done', 'open', 'open', 'open', 'open', 'done', 'current', 'locked',
    ])
  })

  it('zurück in Einheit 1 und dort Neues geschafft: Momo sitzt dort, der Weg vorn bleibt frei', () => {
    const jump = { start: 5, at: 20 }
    const done = new Set(['a1', 'c1', 'a2'])
    const records = rec([
      ['a1', { freshAt: 10, doneAt: 10 }],
      ['c1', { freshAt: 30, doneAt: 30 }],
      ['a2', { freshAt: 40, doneAt: 40 }],
    ])
    expect(states(done, records, jump)).toEqual(['done', 'done', 'current', 'open', 'open', 'done', 'open', 'locked'])
    // erst ein Teil einer Lektion geschafft: Momo bleibt auf ihr
    const part = rec([...records, ['a3', { freshAt: 50, parts: 1 }]])
    expect(momoIndex(steps, part, done, jump)).toBe(2)
    // Einheit 1 fertig: weiter zur nächsten Lücke (Einheit 2)
    const more = new Set([...done, 'a3'])
    expect(momoIndex(steps, rec([...records, ['a3', { freshAt: 50, doneAt: 50 }]]), more, jump)).toBe(3)
    // alle Lücken geschafft: wieder vorn
    const all = new Set([...more, 'b1', 'b2'])
    expect(momoIndex(steps, rec([...records, ['b2', { freshAt: 60, doneAt: 60 }]]), all, jump)).toBe(6)
  })

  it('eine Wiederholung bewegt Momo nicht', () => {
    const jump = { start: 5, at: 20 }
    const done = new Set(['a1', 'c1'])
    // a1 wiederholt: lastAt neu, freshAt bleibt
    const records = rec([
      ['a1', { freshAt: 10, doneAt: 10, lastAt: 90 }],
      ['c1', { freshAt: 30, doneAt: 30 }],
    ])
    expect(momoIndex(steps, records, done, jump)).toBe(6)
    const lesson = { id: 'a1', level: 1, kind: 'neu' as const }
    const first = finishPart(undefined, lesson, 0, 10).record
    expect(first.freshAt).toBe(10)
    expect(finishPart(first, lesson, 'mix', 90).record.freshAt).toBe(10)
  })

  it('ein neuer Sprung nach dem Nachholen: Momo geht zum neuen Ziel', () => {
    const done = new Set(['a1', 'a2'])
    const records = rec([
      ['a1', { freshAt: 10, doneAt: 10 }],
      ['a2', { freshAt: 40, doneAt: 40 }],
    ])
    expect(momoIndex(steps, records, done, { start: 5, at: 50 })).toBe(5)
  })

  it('ältere Einträge ohne freshAt zählen mit ihrem Abschluss', () => {
    const done = new Set(['a1', 'c1'])
    expect(momoIndex(steps, rec([['a1', { doneAt: 10 }], ['c1', { doneAt: 30 }]]), done, { start: 5, at: 20 })).toBe(6)
  })

  it('Momos Station hinter dem ersten offenen Schritt gilt nur im Testmodus', () => {
    const done = new Set(['a1', 'b1'])
    const momo = momoIndex(steps, rec([['b1', { freshAt: 10, doneAt: 10 }]]), done)
    expect(momo).toBe(4)
    expect(frontIndex(steps, new Set(['a1']))).toBe(1)
    // b1 geschafft (Testmodus), Testmodus aus: frei bis b2 (hinter dem letzten geschafften), Momo dort
    expect(stepStates(steps, done, false, -1, momo)).toEqual(['done', 'open', 'open', 'done', 'current', 'locked', 'locked', 'locked'])
    // Momo auf einem gesperrten Schritt: zurück zum ersten offenen
    expect(stepStates(steps, new Set(['a1']), false, -1, 6)).toEqual(stepStates(steps, new Set(['a1'])))
  })
})

describe('partsShare', () => {
  it('gewichtet jede Lektion nach ihren Teilen', () => {
    // 1 von 6 Teilen der ersten Lektion, die zweite (3 Teile) ganz: 4 von 9
    expect(partsShare([{ done: 1, total: 6 }, { done: 3, total: 3 }])).toBeCloseTo(4 / 9)
  })
  it('ohne Lektionen 0, mehr geschaffte als vorhandene Teile zählen nur bis zum Ende', () => {
    expect(partsShare([])).toBe(0)
    expect(partsShare([{ done: 5, total: 4 }])).toBe(1)
  })
})

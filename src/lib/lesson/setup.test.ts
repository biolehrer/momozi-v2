import { describe, expect, it } from 'vitest'
import { buildPath, type GrammarPoint, type Lesson, type LessonFile, type ReadingText, type Sentence } from '../content'
import type { MemoryItem } from '../memory'
import type { Word } from '../types'
import { dueOf, isListening, itemsOf, type Exercise } from './exercises'
import { learnedContent } from '../grammar'
import { planForExam, planForLesson, planForPlacement, planForReview, planForTraining, splitItems, type CourseIndex } from './setup'

const W = (s: string, n: string, m: string): [string, Word] => [`${s}|${n}`, { s, n, m }]
const words = new Map<string, Word>([
  W('你', 'ni3', 'du'),
  W('好', 'hao3', 'gut'),
  W('你好', 'ni3 hao3', 'hallo'),
  W('我', 'wo3', 'ich'),
  W('是', 'shi4', 'sein'),
  W('老师', 'lao3 shi1', 'Lehrer(in)'),
  W('学生', 'xue2 sheng1', 'Schüler(in)'),
  W('猫', 'mao1', 'Katze'),
])
const S = (id: string, zh: string, w: string[], spoken: string, de: string): [string, Sentence] => [id, { id, zh, words: w, spoken, de }]
const sentences = new Map<string, Sentence>([
  S('s1', '你好！', ['你好|ni3 hao3'], 'ni2 hao3 !', 'Hallo!'),
  S('s2', '我是老师。', ['我|wo3', '是|shi4', '老师|lao3 shi1'], 'wo3/shi4/lao3 shi1 .', 'Ich bin Lehrer.'),
  S('s3', '我是学生。', ['我|wo3', '是|shi4', '学生|xue2 sheng1'], 'wo3/shi4/xue2 sheng1 .', 'Ich bin Schüler.'),
  S('s4', '我是猫。', ['我|wo3', '是|shi4', '猫|mao1'], 'wo3/shi4/mao1 .', 'Ich bin eine Katze.'),
])
const R = { by: 'Claude', date: '2026-11-28' }
const files: LessonFile[] = [
  {
    level: 1,
    units: [
      {
        id: 'u1',
        title: 'Eins',
        lessons: [
          { id: 'l1', title: 'Hallo', kind: 'neu', words: ['你好|ni3 hao3', '你|ni3', '好|hao3'], grammar: [], sentences: ['s1'], practice: [], review: [], reviewed: R },
          { id: 'l2', title: 'Ich', kind: 'neu', words: ['我|wo3', '是|shi4', '老师|lao3 shi1', '学生|xue2 sheng1'], grammar: [], sentences: ['s2'], practice: ['s3'], review: ['s1'], reviewed: R },
          { id: 'l3', title: 'Wiederholung', kind: 'wiederholung', words: [], grammar: [], sentences: [], practice: [], review: ['s1', 's2', 's3'], reviewed: R },
        ],
      },
      {
        id: 'u2',
        title: 'Zwei',
        lessons: [
          { id: 'l4', title: 'Katze', kind: 'neu', words: ['猫|mao1'], grammar: [], sentences: ['s4'], practice: [], review: [], reviewed: R },
          { id: 'l5', title: 'Wiederholung 2', kind: 'wiederholung', words: [], grammar: [], sentences: [], practice: [], review: ['s4'], reviewed: R },
          { id: 'l6', title: 'Test', kind: 'test', words: [], grammar: [], sentences: [], practice: [], review: ['s1', 's2', 's3', 's4'], reviewed: R },
        ],
      },
    ],
  },
]
const course: CourseIndex = {
  path: buildPath(files),
  words,
  sentences,
  grammar: new Map(),
  levelWords: new Map([[1, [...words.keys()]]]),
}
const audio = { word: () => true, sentence: () => true }
const NOW = new Date('2026-11-28T10:00:00').getTime()
const item = (id: string, due: number, box = 1): MemoryItem => ({ id, box, due, seen: 1, wrong: 0, last: due - 1 })

describe('Übungsrunde zusammenstellen', () => {
  it('erste Lektion: nur ihre Wörter und Sätze', () => {
    const plan = planForLesson(course, 0, [], NOW, audio, 1)
    const ids = new Set(plan.flatMap(itemsOf))
    expect([...ids].every((id) => ['w:你好|ni3 hao3', 'w:你|ni3', 'w:好|hao3', 's:s1'].includes(id))).toBe(true)
    // 你好！ ist nur ein Wort: kein Satzbau, sondern verstehen
    expect(plan.some((e) => e.kind === 'build')).toBe(false)
    expect(plan.some((e) => e.kind === 'translate' && e.id === 's1')).toBe(true)
  })

  it('fällige Elemente kommen mit, aber nur bis dahin Gelerntes', () => {
    const items = [item('w:你|ni3', NOW - 1), item('s:s1', NOW - 1), item('w:猫|mao1', NOW - 1)]
    const plan = planForLesson(course, 1, items, NOW, audio, 2)
    const ids = new Set(plan.flatMap(itemsOf))
    expect(ids.has('w:你|ni3')).toBe(true)
    expect(ids.has('w:猫|mao1')).toBe(false)
  })

  it('Fälliges: Wörter und Sätze, als Wiederholung gekennzeichnet; was zuletzt danebenging, hat gewackelt', () => {
    // dringende Wörter verdrängen die Sätze nicht: beide Arten werden je für sich ausgewählt
    const shaky: MemoryItem = { ...item('w:我|wo3', NOW - 1, 0), wrong: 2, run: 0 }
    const items = [shaky, ...['w:你|ni3', 'w:好|hao3', 'w:是|shi4'].map((id) => ({ ...item(id, NOW - 1, 0), wrong: 1, run: 1 })), item('s:s2', NOW - 1, 3)]
    for (let seed = 1; seed <= 5; seed++) {
      const due = planForLesson(course, 3, items, NOW, audio, seed).filter((e) => dueOf(e))
      const ids = due.flatMap(itemsOf)
      expect(ids).toContain('s:s2')
      expect(ids.filter((id) => id.startsWith('w:')).length).toBeGreaterThanOrEqual(2)
      for (const e of due) expect(dueOf(e)).toBe(itemsOf(e)[0] === shaky.id ? 'shaky' : 'older')
    }
  })

  it('Wiederholungslektion: Wörter der Einheit, Sätze aus review, nichts Neues', () => {
    const plan = planForLesson(course, 2, [], NOW, audio, 3)
    expect(plan.length).toBeGreaterThan(3)
    expect(plan.every((e) => e.kind !== 'word-intro' && e.kind !== 'grammar')).toBe(true)
    for (const id of plan.flatMap(itemsOf)) expect(['w:', 's:'].some((p) => id.startsWith(p))).toBe(true)
  })

  it('Wiederholungslektion: nur Wörter der eigenen Einheit', () => {
    const wordsInPlan = planForLesson(course, 4, [], NOW, audio, 5).flatMap(itemsOf).filter((id) => id.startsWith('w:'))
    expect(wordsInPlan.length).toBeGreaterThan(0)
    expect(wordsInPlan.every((id) => id === 'w:猫|mao1')).toBe(true)
  })

  it('Test: Wörter und Sätze aus der ganzen Stufe', () => {
    const ids = new Set(planForLesson(course, 5, [], NOW, audio, 6).flatMap(itemsOf))
    expect(ids.has('w:猫|mao1')).toBe(true)
    expect(ids.has('w:你好|ni3 hao3')).toBe(true)
    for (const s of ['s1', 's2', 's3', 's4']) expect(ids.has(`s:${s}`)).toBe(true)
  })

  it('Personennamen nur in Sätzen: weder in Lektion, Wiederholung, Test noch freier Wiederholung als Wort abgefragt', () => {
    const [l4, l5, l6] = files[0].units[1].lessons as Lesson[]
    const named: LessonFile[] = [
      {
        level: 1,
        units: [
          files[0].units[0],
          { ...files[0].units[1], lessons: [{ ...l4, extra: ['王|wang2'], practice: ['s5'] }, l5, { ...l6, review: [...l6.review, 's5'] }] },
        ],
      },
    ]
    const c: CourseIndex = {
      ...course,
      path: buildPath(named),
      words: new Map([...words, ['王|wang2', { s: '王', n: 'Wang2', m: 'Wang (Familienname)' }]]),
      sentences: new Map([...sentences, S('s5', '我是王老师。', ['我|wo3', '是|shi4', '王|wang2', '老师|lao3 shi1'], 'wo3/shi4/wang2/lao3 shi1 .', 'Ich bin Lehrer Wang.')]),
      names: new Set(['王|wang2']),
    }
    // Lektion 4 (führt 王 ein), Wiederholung der Einheit, Test der Stufe
    const asked = (ci: CourseIndex, index: number) => {
      const ids = new Set<string>()
      for (let seed = 1; seed <= 20; seed++) for (const id of planForLesson(ci, index, [], NOW, audio, seed).flatMap(itemsOf)) ids.add(id)
      return ids
    }
    for (const index of [3, 4, 5]) expect(asked(c, index).has('w:王|wang2')).toBe(false)
    expect(asked(c, 5).has('s:s5')).toBe(true)
    expect(asked(c, 5).has('w:猫|mao1')).toBe(true)
    // vorgestellt wird der Name trotzdem
    expect(planForLesson(c, 3, [], NOW, audio, 1).some((e) => e.kind === 'word-intro' && e.key === '王|wang2')).toBe(true)
    // auch nicht aus der Lernkartei (dort könnte er von früher stehen)
    const review = planForReview(c, 6, [item('w:王|wang2', NOW - 1, 0), item('w:猫|mao1', NOW - 1, 0)], NOW, audio, 3).flatMap(itemsOf)
    expect(review).not.toContain('w:王|wang2')
    // ohne die Angabe wäre 王 eine gewöhnliche Wortabfrage
    expect(asked({ ...c, names: undefined }, 5).has('w:王|wang2')).toBe(true)
  })

  it('mehr Sätze in review, als in eine Runde passen: jeder Durchgang wählt anders', () => {
    // 30 Sätze, von denen nur ein Teil in eine Runde passt; ohne Mischen kämen die letzten nie dran
    const many = Array.from({ length: 30 }, (_, i) => S(`m${i}`, '我是老师。', ['我|wo3', '是|shi4', '老师|lao3 shi1'], 'wo3/shi4/lao3 shi1 .', `Satz ${i}`))
    const lessons = files[0].units[0].lessons as Lesson[]
    const bigFiles: LessonFile[] = [
      { level: 1, units: [{ id: 'u1', title: 'Eins', lessons: [lessons[0], lessons[1], { ...lessons[2], id: 'lt', kind: 'test', review: many.map(([id]) => id) }] }] },
    ]
    const big: CourseIndex = { ...course, path: buildPath(bigFiles), sentences: new Map([...sentences, ...many]) }
    const seen = new Set<string>()
    for (let seed = 1; seed <= 10; seed++) for (const id of planForLesson(big, 2, [], NOW, audio, seed).flatMap(itemsOf)) seen.add(id)
    const late = many.slice(20).filter(([id]) => seen.has(`s:${id}`))
    expect(late.length).toBeGreaterThan(0)
  })

  it('freie Wiederholung aus der Lernkartei', () => {
    const items = [item('w:你|ni3', NOW - 1, 0), item('s:s1', NOW + 1e9, 3), item('w:好|hao3', NOW - 5, 2)]
    const plan = planForReview(course, 1, items, NOW, audio, 4)
    const ids = new Set(plan.flatMap(itemsOf))
    expect(ids.has('w:你|ni3')).toBe(true)
    expect(ids.has('w:好|hao3')).toBe(true)
    expect([...ids].every((id) => !id.includes('老师'))).toBe(true)
  })

  it('Wiederholung fragt in der Form ab, in der etwas zuletzt schwerfiel', () => {
    const items: MemoryItem[] = [
      { ...item('w:你|ni3', NOW - 1, 0), weak: { 'audio-zh': 2, 'de-zh': 1 } },
      { ...item('s:s2', NOW - 1, 0), weak: { H: 1 } },
    ]
    for (const seed of [1, 2, 3, 4]) {
      const plan = planForReview(course, 2, items, NOW, audio, seed)
      const ni = plan.filter((e) => e.kind === 'word-choice' && e.key === '你|ni3')
      expect(ni.length).toBeGreaterThan(0)
      for (const e of ni) expect(e.kind === 'word-choice' && e.mode).toBe('audio-zh')
      const s2 = plan.filter((e) => (e.kind === 'translate' || e.kind === 'build') && e.id === 's2')
      expect(s2).toEqual([expect.objectContaining({ kind: 'translate', prompt: 'audio' })])
    }
  })

  it('Wiederholung nimmt Wörter mit, die zuletzt beim Nachsprechen schwerfielen', () => {
    // alles andere fällig, 猫 nicht: ohne Schwäche fällt es hinten heraus
    const due = [...words.keys()].filter((k) => k !== '猫|mao1').map((k) => item(`w:${k}`, NOW - 1, 0))
    const all = [...due, ...['s1', 's2', 's3', 's4'].map((s) => item(`s:${s}`, NOW - 1, 0))]
    const cat = item('w:猫|mao1', NOW + 1e9, 3)
    const has = (plan: Exercise[]) => plan.some((e) => e.kind === 'word-choice' && e.key === '猫|mao1')
    expect(has(planForReview(course, 5, [...all, cat], NOW, audio, 1))).toBe(false)
    expect(has(planForReview(course, 5, [...all, { ...cat, weak: { speak: 0.5 } }], NOW, audio, 1))).toBe(false)
    for (const seed of [1, 2, 3]) expect(has(planForReview(course, 5, [...all, { ...cat, weak: { speak: 1 } }], NOW, audio, seed))).toBe(true)
  })

  describe('Lektionen mit Teilen', () => {
    const [l1, l2, l3] = files[0].units[0].lessons as Lesson[]
    const parted: LessonFile[] = [
      {
        level: 1,
        units: [
          {
            ...files[0].units[0],
            lessons: [
              l1,
              { ...l2, parts: [{ words: ['我|wo3', '是|shi4', '老师|lao3 shi1'], sentences: ['s2'] }, { words: ['学生|xue2 sheng1'], practice: ['s3'], review: ['s1'] }] },
              { ...l3, parts: [{ review: ['s1', 's2'] }, { review: ['s3'] }] },
            ],
          },
          files[0].units[1],
        ],
      },
    ]
    const c: CourseIndex = { ...course, path: buildPath(parted) }
    const all = (round: number | 'mix', index = 1) => Array.from({ length: 10 }, (_, i) => planForLesson(c, index, [], NOW, audio, i + 1, round))
    /** alle Wörter, die in einer Übung zu sehen sind: abgefragt, als Antwort, als Baustein */
    const visible = (e: Exercise) => ('key' in e ? [e.key] : []).concat(e.kind === 'word-choice' ? e.options : [], e.kind === 'build' ? e.tiles : [], e.kind === 'pairs' ? e.keys : [])

    it('ein Teil führt nur seine Wörter ein und zeigt nichts aus späteren Teilen', () => {
      for (const plan of all(0)) {
        expect(plan.filter((e) => e.kind === 'word-intro').map((e) => ('key' in e ? e.key : ''))).toEqual(['我|wo3', '是|shi4', '老师|lao3 shi1'])
        expect(plan.some((e) => 'id' in e && e.id === 's3')).toBe(false)
        expect(plan.flatMap(visible)).not.toContain('学生|xue2 sheng1')
      }
      for (const plan of all(1)) {
        expect(plan.filter((e) => e.kind === 'word-intro').map((e) => ('key' in e ? e.key : ''))).toEqual(['学生|xue2 sheng1'])
        expect(plan.some((e) => e.kind === 'build' && e.id === 's3')).toBe(true)
        expect(plan.some((e) => e.kind === 'translate' && e.id === 's1')).toBe(true)
      }
      // der spätere Teil festigt Sätze aus dem früheren
      expect(all(1).some((plan) => plan.some((e) => 'id' in e && e.id === 's2'))).toBe(true)
    })

    it('gemischte Runde einer geschafften Lektion: nichts Neues, Sätze aus allen Teilen', () => {
      const seen = new Set<string>()
      for (const plan of all('mix')) {
        expect(plan.some((e) => e.kind === 'word-intro' || e.kind === 'grammar')).toBe(false)
        for (const id of plan.flatMap(itemsOf)) seen.add(id)
      }
      expect(seen.has('s:s2') && seen.has('s:s3')).toBe(true)
    })

    it('Teil einer Wiederholung: nur seine Sätze, verstanden und gebaut', () => {
      for (const plan of all(1, 2)) {
        const sentencesInPlan = new Set(plan.flatMap(itemsOf).filter((id) => id.startsWith('s:')))
        expect([...sentencesInPlan]).toEqual(['s:s3'])
        expect(plan.some((e) => e.kind === 'build' && e.id === 's3')).toBe(true)
      }
    })

    it('ohne Teile: die gemischte Runde ist die Lektion noch einmal', () => {
      expect(planForLesson(c, 0, [], NOW, audio, 5, 'mix')).toEqual(planForLesson(c, 0, [], NOW, audio, 5, 0))
    })
  })

  describe('Sätze zu Grammatikregeln aus anderen Lektionen', () => {
    // g1 (是) erklärt Lektion 2 in Teil 1; weitere Übungssätze dazu in Teil 2 (s3) und in Lektion 4 (s4, s6).
    // g9 ist ein Kultur-Einschub und zählt nicht.
    const [l1, l2, l3] = files[0].units[0].lessons as Lesson[]
    const [l4, ...rest] = files[0].units[1].lessons as Lesson[]
    const point = (id: string, title: string, examples: string[]) => ({ id, level: 1, title, summary: '', explain: [], patterns: [], examples }) as GrammarPoint
    const c: CourseIndex = {
      ...course,
      path: buildPath([
        {
          level: 1,
          units: [
            {
              ...files[0].units[0],
              lessons: [
                l1,
                {
                  ...l2,
                  grammar: ['g1', 'g9'],
                  parts: [
                    { words: ['我|wo3', '是|shi4', '老师|lao3 shi1'], grammar: ['g1', 'g9'], sentences: ['s2'] },
                    { words: ['学生|xue2 sheng1'], practice: ['s3'], review: ['s1'] },
                  ],
                },
                l3,
              ],
            },
            { ...files[0].units[1], lessons: [{ ...l4, practice: ['s6'] }, ...rest] },
          ],
        },
      ]),
      sentences: new Map([...sentences, S('s6', '你是学生。', ['你|ni3', '是|shi4', '学生|xue2 sheng1'], 'ni3/shi4/xue2 sheng1 .', 'Du bist Schüler.')]),
      grammar: new Map([
        ['g1', point('g1', 'Sätze mit 是', ['s2'])],
        ['g9', point('g9', 'Kultur: Lehrer', ['s3'])],
      ]),
      practice: new Map([['g1', ['s3', 's4', 's6']]]),
    }
    const seeds = Array.from({ length: 10 }, (_, i) => i + 1)
    const sentencesOf = (plan: Exercise[]) => new Set(plan.flatMap(itemsOf).filter((id) => id.startsWith('s:')))

    it('ein Teil einer neuen Lektion bringt einen Satz zu jeder früheren Regel mit, nur aus Lektionen davor', () => {
      for (const seed of seeds) {
        const inPlan = sentencesOf(planForLesson(c, 3, [], NOW, audio, seed))
        // eigene Sätze von l4 und genau ein Satz zu g1 (s2 oder s3), nichts zum Kultur-Einschub allein
        const other = [...inPlan].filter((id) => !['s:s4', 's:s6'].includes(id))
        expect(other).toHaveLength(1)
        expect(['s:s2', 's:s3']).toContain(other[0])
      }
      // beide Sätze von g1 kommen vor, je nach Durchgang
      const seen = new Set(seeds.flatMap((seed) => [...sentencesOf(planForLesson(c, 3, [], NOW, audio, seed))]))
      expect(seen.has('s:s2') && seen.has('s:s3')).toBe(true)
    })

    it('die Lektion, die eine Regel erklärt, bekommt keine Sätze zu ihr aus anderen Lektionen', () => {
      for (const seed of seeds) for (const round of [0, 1]) {
        const inPlan = sentencesOf(planForLesson(c, 1, [], NOW, audio, seed, round))
        expect(inPlan.has('s:s4') || inPlan.has('s:s6')).toBe(false)
      }
    })

    it('gemischte Runde: Sätze zu ihren Regeln aus anderen Lektionen, sobald man sie hatte', () => {
      const all = learnedContent(c.path, () => Infinity)
      const upToL2 = learnedContent(c.path, (l) => (l.index <= 1 ? Infinity : 0))
      const seen = new Set<string>()
      for (const seed of seeds) {
        // ohne Lernstand oder nur bis Lektion 2: nur die eigenen Sätze
        for (const learned of [undefined, upToL2]) expect([...sentencesOf(planForLesson(c, 1, [], NOW, audio, seed, 'mix', learned))].sort()).toEqual(['s:s2', 's:s3'])
        // nach Lektion 4: dazu genau ein Satz zu g1 aus Lektion 4
        const inPlan = sentencesOf(planForLesson(c, 1, [], NOW, audio, seed, 'mix', all))
        const other = [...inPlan].filter((id) => !['s:s2', 's:s3'].includes(id))
        expect(other).toHaveLength(1)
        expect(['s:s4', 's:s6']).toContain(other[0])
        other.forEach((id) => seen.add(id))
      }
      expect(seen.size).toBe(2)
    })
  })

  it('splitItems trennt Wörter und Sätze', () => {
    expect(splitItems([item('w:a|a1', 0), item('s:x', 0), item('w:b|b1', 0)], (id) => id !== 'w:b|b1')).toEqual({ words: ['a|a1'], sentences: ['x'] })
  })
})

describe('Training', () => {
  const allowed = new Set(['w:你好|ni3 hao3', 'w:你|ni3', 'w:好|hao3', 'w:我|wo3', 'w:是|shi4', 'w:老师|lao3 shi1', 'w:学生|xue2 sheng1', 's:s1', 's:s2', 's:s3'])

  it('übt nur Wörter und Sätze der trainierten Lektionen, Wörter und Sätze gemischt', () => {
    for (const seed of [1, 2, 3]) {
      const plan = planForTraining(course, course.path.slice(0, 2), audio, seed)
      const ids = new Set(plan.flatMap(itemsOf))
      expect([...ids].filter((id) => !allowed.has(id))).toEqual([])
      expect(plan.some((e) => itemsOf(e).some((id) => id.startsWith('w:')))).toBe(true)
      expect(plan.some((e) => itemsOf(e).some((id) => id.startsWith('s:')))).toBe(true)
    }
  })

  it('je Grammatikpunkt kommt ein Lernsatz zum Bauen sicher vor', () => {
    const g1 = { id: 'g1', title: 'Sätze mit 是', examples: ['s2', 's3'] } as unknown as GrammarPoint
    const withGrammar: CourseIndex = {
      ...course,
      path: buildPath([{ ...files[0], units: [{ ...files[0].units[0], lessons: files[0].units[0].lessons.map((l) => (l.id === 'l2' ? { ...(l as Lesson), grammar: ['g1'] } : l)) }, files[0].units[1]] }]),
      grammar: new Map([['g1', g1]]),
    }
    for (const seed of [1, 2, 3, 4, 5]) {
      const plan = planForTraining(withGrammar, withGrammar.path.slice(0, 2), audio, seed)
      expect(plan.some((e) => e.kind === 'build' && e.id === 's2')).toBe(true)
    }
  })

  it('ohne Lektionen: nichts zu üben', () => {
    expect(planForTraining(course, [], audio, 1)).toEqual([])
  })

  it('fragt Wörter in der Form ab, in der sie zuletzt schwerfielen', () => {
    const weak: MemoryItem[] = [{ ...item('w:你|ni3', NOW + 1e9, 3), weak: { 'de-zh': 1 } }]
    for (const seed of [1, 2, 3]) {
      const ni = planForTraining(course, course.path.slice(0, 2), audio, seed, weak).filter((e) => e.kind === 'word-choice' && e.key === '你|ni3')
      expect(ni.length).toBeGreaterThan(0)
      for (const e of ni) expect(e.kind === 'word-choice' && e.mode).toBe('de-zh')
    }
  })
})

describe('Einstufungstest', () => {
  const units = [
    { id: 'u1', number: 1, title: 'Eins', lessons: course.path.slice(0, 3) },
    { id: 'u2', number: 2, title: 'Zwei', lessons: course.path.slice(3, 6) },
  ]

  it('fragt Einheit für Einheit Wörter und Sätze aus ihren offenen Lektionen ab und ordnet sie zu', () => {
    const { plan, unitOf } = planForPlacement(course, units, audio, 1)
    const ids = plan.flatMap(itemsOf)
    // je Einheit bis zu sechs Aufgaben, etwa zur Hälfte baubare Sätze (你好！ ist nur ein Wort; Einheit 1 hat nur
    // zwei), der Rest Wörter; Einheit 2 hat nur ein neues Wort und einen eigenen Satz
    expect(ids.length).toBe(8)
    expect(new Set(ids).size).toBe(ids.length)
    expect(ids.slice(0, 6).every((id) => unitOf.get(id) === 'u1')).toBe(true)
    expect(ids.slice(6).every((id) => unitOf.get(id) === 'u2')).toBe(true)
    expect(ids.filter((id) => id.startsWith('s:')).sort()).toEqual(['s:s2', 's:s3', 's:s4'])
    expect(unitOf.get('w:猫|mao1')).toBe('u2')
    // in jeder Einheit zuerst ein Wort, dann im Wechsel; Sätze verstehen und bauen im Wechsel
    expect(plan.map((e) => e.kind)).toEqual([
      'word-choice',
      'translate',
      'word-choice',
      'build',
      'word-choice',
      'word-choice',
      'word-choice',
      'translate',
    ])
    expect([...unitOf.keys()].sort()).toEqual([...ids].sort())
  })

  it('gleicher Startwert, gleicher Test; ohne Lektionen nichts', () => {
    expect(planForPlacement(course, units, audio, 7).plan).toEqual(planForPlacement(course, units, audio, 7).plan)
    expect(planForPlacement(course, [], audio, 7)).toEqual({ plan: [], unitOf: new Map() })
  })

  it('Bausteine nur aus Gelerntem bis zur letzten übersprungenen Lektion', () => {
    for (const seed of [1, 2, 3, 4, 5]) {
      const tiles = planForPlacement(course, units.slice(0, 1), audio, seed).plan.flatMap((e) => (e.kind === 'build' ? e.tiles : []))
      expect(tiles.length).toBeGreaterThan(0)
      expect(tiles.some((k) => k.startsWith('猫'))).toBe(false)
    }
  })
})

describe('Abschlusstest', () => {
  // wie der Kurs oben, dazu eine Lücke in Lektion 2
  const withDrill: LessonFile[] = structuredClone(files)
  ;(withDrill[0].units[0].lessons[1] as Lesson).drills = [{ s: 's2', gap: 2, wrong: ['猫|mao1', '你|ni3'] }]
  const c: CourseIndex = { ...course, path: buildPath(withDrill) }
  const reading = (id: string): ReadingText => ({
    id,
    title: 'Text',
    scene: 'Szene',
    speakers: {},
    lines: [],
    questions: [{ type: 'pairs', words: [] }, ...[1, 2, 3, 4, 5].map((n) => ({ q: `Frage ${n}`, options: ['ja', 'nein'], answer: 0 }))],
  })
  const texts = [reading('pr1'), reading('pr2')]

  it('Teile in Prüfungsreihenfolge; knappe Arten zuerst, jeder Satz und jedes Wort nur einmal', () => {
    const { tasks, reading: chosen } = planForExam(c, 1, texts, 'pr1', audio, 1)
    // die Lücke nimmt s2, Satzbau nach dem Gehörten s3 und s4; für die übrigen Satzarten bleibt nichts.
    // Hören: sechs Wörter, das einzige aus Einheit 2 (猫) zuerst, weil sie am wenigsten Aufgaben hat
    expect(tasks.map((t) => t.part)).toEqual([...Array(6).fill('hoeren'), 'lesen', ...Array(4).fill('lesetext'), 'satzbau', 'satzbau'])
    expect(chosen).toBe('pr2')
    const ex = tasks.flatMap((t) => (t.part === 'lesetext' ? [] : [t.ex]))
    expect(ex[6]).toMatchObject({ kind: 'gap', id: 's2', gap: 2 })
    expect(ex[6].kind === 'gap' && [...ex[6].options].sort()).toEqual(['你|ni3', '猫|mao1', '老师|lao3 shi1'])
    expect(ex.slice(7).map((e) => e.kind === 'build' && [e.id, e.prompt])).toEqual([
      ['s3', 'audio'],
      ['s4', 'audio'],
    ])
    expect(ex.slice(0, 6).every((e) => e.kind === 'word-choice' && e.mode === 'audio-zh')).toBe(true)
    const ids = ex.flatMap(itemsOf)
    expect(new Set(ids).size).toBe(ids.length)
    expect(tasks.find((t) => t.part !== 'lesetext' && itemsOf(t.ex).includes('w:猫|mao1'))).toMatchObject({ unit: 'u2' })
    // Fragen zum Lesetext: nur Verständnisfragen, höchstens vier
    expect(tasks.flatMap((t) => (t.part === 'lesetext' ? [t.q] : []))).toEqual([1, 2, 3, 4])
  })

  it('ohne Aufnahmen kein Hören; ohne Lesetext kein Lesetext', () => {
    const silent = { word: () => false, sentence: () => false }
    const { tasks, reading: chosen } = planForExam(c, 1, [], undefined, silent, 1)
    expect(chosen).toBeUndefined()
    expect(tasks.map((t) => (t.part === 'lesetext' ? t.part : t.slot))).toEqual(['gap', 'buildDe', 'buildDe'])
  })

  it('gleicher Startwert, gleicher Test; Stufe ohne Lektionen: nichts', () => {
    expect(planForExam(c, 1, texts, undefined, audio, 5)).toEqual(planForExam(c, 1, texts, undefined, audio, 5))
    expect(planForExam(c, 2, texts, undefined, audio, 5)).toEqual({ tasks: [] })
  })

  it('„Gerade nicht hören“ gibt es nur in Runden der Lektionsseite, nicht im Abschlusstest', () => {
    const rounds: Exercise[][] = [
      planForLesson(c, 1, [], NOW, audio, 3),
      planForTraining(c, c.path.slice(0, 2), audio, 3),
      planForReview(c, 2, [], NOW, audio, 3),
    ]
    for (const plan of rounds) for (const e of plan) expect('silent' in e && !!e.silent).toBe(isListening(e))
    expect(rounds[0].some(isListening)).toBe(true)
    const { tasks } = planForExam(c, 1, texts, undefined, audio, 1)
    expect(tasks.some((t) => t.part !== 'lesetext' && isListening(t.ex))).toBe(true)
    expect(tasks.some((t) => t.part !== 'lesetext' && 'silent' in t.ex)).toBe(false)
  })
})

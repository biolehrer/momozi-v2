import { describe, expect, it } from 'vitest'
import { buildPath, type LessonFile, type Sentence } from '../content'
import type { MemoryItem } from '../memory'
import type { Word } from '../types'
import { itemsOf } from './exercises'
import { planForLesson, planForReview, splitItems, type CourseIndex } from './setup'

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
    expect(plan.some((e) => e.kind === 'build' && e.id === 's1')).toBe(true)
  })

  it('fällige Elemente kommen mit, aber nur bis dahin Gelerntes', () => {
    const items = [item('w:你|ni3', NOW - 1), item('s:s1', NOW - 1), item('w:猫|mao1', NOW - 1)]
    const plan = planForLesson(course, 1, items, NOW, audio, 2)
    const ids = new Set(plan.flatMap(itemsOf))
    expect(ids.has('w:你|ni3')).toBe(true)
    expect(ids.has('w:猫|mao1')).toBe(false)
  })

  it('Wiederholungslektion: Wörter der Einheit, Sätze aus review, nichts Neues', () => {
    const plan = planForLesson(course, 2, [], NOW, audio, 3)
    expect(plan.length).toBeGreaterThan(3)
    expect(plan.every((e) => e.kind !== 'word-intro' && e.kind !== 'sentence-intro')).toBe(true)
    for (const id of plan.flatMap(itemsOf)) expect(['w:', 's:'].some((p) => id.startsWith(p))).toBe(true)
  })

  it('freie Wiederholung aus der Lernkartei', () => {
    const items = [item('w:你|ni3', NOW - 1, 0), item('s:s1', NOW + 1e9, 3), item('w:好|hao3', NOW - 5, 2)]
    const plan = planForReview(course, 1, items, NOW, audio, 4)
    const ids = new Set(plan.flatMap(itemsOf))
    expect(ids.has('w:你|ni3')).toBe(true)
    expect(ids.has('w:好|hao3')).toBe(true)
    expect([...ids].every((id) => !id.includes('老师'))).toBe(true)
  })

  it('splitItems trennt Wörter und Sätze', () => {
    expect(splitItems([item('w:a|a1', 0), item('s:x', 0), item('w:b|b1', 0)], (id) => id !== 'w:b|b1')).toEqual({ words: ['a|a1'], sentences: ['x'] })
  })
})

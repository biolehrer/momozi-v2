import { describe, expect, it } from 'vitest'
import type { PathLesson } from './content'
import type { RuleUnit } from './grammar'
import { lessonCulture } from './kultur'

describe('lessonCulture', () => {
  const lesson = { number: 1 } as PathLesson
  const unit = (level: number, id: string, rules: [string, boolean][]): RuleUnit => ({
    level,
    id,
    number: 1,
    title: id,
    rules: rules.map(([rid, culture]) => ({ id: rid, src: { lesson, part: 0 }, culture })),
  })
  it('sammelt nur Kultur-Einschübe, nach Stufen in Pfad-Reihenfolge', () => {
    const out = lessonCulture([
      unit(2, 'u1', [['h2-g07', true]]),
      unit(1, 'u1', [
        ['h1-g01', false],
        ['h1-g80', true],
      ]),
      unit(1, 'u2', [['h1-g02', false]]),
      unit(1, 'u3', [['h1-g83', true]]),
    ])
    expect(out.map((l) => [l.level, l.rules.map((r) => r.id)])).toEqual([
      [1, ['h1-g80', 'h1-g83']],
      [2, ['h2-g07']],
    ])
  })
})

import { describe, expect, it } from 'vitest'
import type { PathLesson } from './content'
import type { RuleUnit } from './grammar'
import { lessonCulture, lessonLabel } from './kultur'

describe('lessonCulture', () => {
  const lesson = { number: 1 } as PathLesson
  const unit = (level: number, id: string, rules: [string, boolean][]): RuleUnit => ({
    level,
    id,
    number: 1,
    title: id,
    rules: rules.map(([rid, culture]) => ({ id: rid, src: { lesson, part: 0 }, culture, contrast: false })),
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

describe('lessonLabel', () => {
  it('nennt die Lektion mit Titel', () => {
    expect(lessonLabel(6, 'Rot oder schwarz?', 'Was man nicht schenkt')).toBe('Lektion 6 · Rot oder schwarz?')
  })
  it('lässt den Titel weg, wenn die Karte genauso heißt', () => {
    expect(lessonLabel(14, 'Tanzen auf dem Platz', 'Tanzen auf dem Platz')).toBe('Lektion 14')
    expect(lessonLabel(3, 'Komm rein!', 'komm rein')).toBe('Lektion 3')
  })
})

// Prüft die Regel, dass jede ID einer Stufe mit ihrer Stufe beginnt (h3-…).
import { describe, expect, it } from 'vitest'
import { checkLevelIds } from './level-id-rules.ts'

describe('checkLevelIds', () => {
  it('lässt IDs mit der eigenen Stufe durch, auch tief in Texten', () => {
    const lessons = { level: 3, units: [{ id: 'h3-u01', zeichen: [{ id: 'h3-u01-zeichen', after: 'h3-l01' }], lessons: [{ id: 'h3-l01' }] }] }
    const podcasts = { level: 3, podcasts: [{ id: 'h3-pc01', lines: [{ id: 'h3-pc01-01' }], questions: [{ type: 'zh', q: { id: 'h3-pc01-q1' } }] }] }
    const r = checkLevelIds(3, [
      { file: 'content/hsk3/lessons.json', data: lessons },
      { file: 'content/hsk3/podcasts.json', data: podcasts },
    ])
    expect(r.problems).toEqual([])
    expect(r.count).toBe(6)
  })

  it('meldet IDs einer anderen Stufe oder ohne Stufe mit ihrer Stelle', () => {
    const sentences = { level: 3, sentences: [{ id: 'h3-l01-s01' }, { id: 'h2-l01-s01' }, { id: 'l01-s02' }] }
    const r = checkLevelIds(3, [{ file: 'content/hsk3/sentences.json', data: sentences }])
    expect(r.problems).toEqual([
      'content/hsk3/sentences.json sentences[1]: id „h2-l01-s01“ beginnt nicht mit „h3-“',
      'content/hsk3/sentences.json sentences[2]: id „l01-s02“ beginnt nicht mit „h3-“',
    ])
  })

  it('verwechselt h1- nicht mit h12-', () => {
    const r = checkLevelIds(1, [{ file: 'content/hsk1/grammar.json', data: { grammar: [{ id: 'h12-g01' }] } }])
    expect(r.problems).toHaveLength(1)
  })
})

import { describe, expect, it } from 'vitest'
import type { ShadowResult, WordResult } from './shadow'
import { shadowFeedback, tempoNote } from './shadow-feedback'

const word = (w: Partial<WordResult> = {}): WordResult => ({
  verdict: 'ok',
  sound: 0.6,
  stretch: 1,
  shape: 1,
  level: 0,
  ...w,
})
const result = (words: WordResult[], extra: Partial<ShadowResult> = {}): ShadowResult => ({
  status: 'ok',
  words,
  spans: [],
  tempo: 1,
  warp: 1,
  refCurve: [],
  ownCurve: [],
  curveStart: 0,
  sound: 0.65,
  flat: false,
  ...extra,
})
const LABELS = ['我', '很', '高兴']

describe('shadowFeedback', () => {
  it('nichts aufgefallen', () => {
    const f = shadowFeedback(result([word(), word(), word()]), LABELS)
    expect(f.kind).toBe('good')
    expect(f.head).toBe('Ganzer Satz, Melodie nah an der Vorlage')
    expect(f.marked).toEqual([])
    expect(f.notes).toEqual(['Tempo wie die Vorlage.'])
  })

  it('nennt fehlende Wörter, anderen Klang und Melodie konkret', () => {
    const f = shadowFeedback(
      result([word({ verdict: 'missing' }), word({ verdict: 'sound' }), word({ verdict: 'melody', refMove: 'rise', ownMove: 'fall', shape: 4 })]),
      LABELS,
    )
    expect(f.kind).toBe('hint')
    expect(f.head).toBe('3 Stellen klangen anders')
    expect(f.lines).toEqual(['Nicht gehört: 我', 'Klang anders als die Vorlage: 很', '高兴: Vorlage steigt, du fällst.'])
    expect(f.marked).toEqual([0, 1, 2])
  })

  it('gleiche Bewegung, aber andere Höhe', () => {
    const f = shadowFeedback(
      result([
        word(),
        word({
          verdict: 'melody',
          refMove: 'high',
          ownMove: 'high',
          level: -6,
        }),
        word(),
      ]),
      LABELS,
    )
    expect(f.head).toBe('Eine Stelle klang anders')
    expect(f.lines).toEqual(['很: bei dir deutlich tiefer als in der Vorlage.'])
  })

  it('höchstens drei Melodie-Zeilen, die stärksten, in Satzreihenfolge', () => {
    const words = [1, 5, 2, 6, 4].map((shape) => word({ verdict: 'melody', refMove: 'rise', ownMove: 'fall', shape }))
    const f = shadowFeedback(result(words), ['a', 'b', 'c', 'd', 'e'])
    expect(f.lines.map((l) => l[0])).toEqual(['b', 'd', 'e'])
  })

  it('anderer Satz, Stille, flache Stimme', () => {
    expect(shadowFeedback(result([], { status: 'other' }), LABELS).kind).toBe('bad')
    expect(shadowFeedback(result([], { status: 'silent' }), LABELS).kind).toBe('none')
    expect(shadowFeedback(result([word()], { flat: true }), LABELS).notes[0]).toMatch(/weniger als die Vorlage/)
  })
})

describe('tempoNote', () => {
  it('schneller, gleich, langsamer', () => {
    expect(tempoNote(0.7)).toBe('Etwas schneller als die Vorlage.')
    expect(tempoNote(1.1)).toBe('Tempo wie die Vorlage.')
    expect(tempoNote(1.62)).toBe('Langsamer als die Vorlage (etwa 1,6-mal so lang).')
  })
})

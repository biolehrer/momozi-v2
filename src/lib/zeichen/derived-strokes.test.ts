import { describe, expect, it } from 'vitest'
import { radicalStrokes } from './derived-strokes'

describe('Strichdaten aus dem Radikal eines Zeichens', () => {
  it('nimmt nur die markierten Striche, in ihrer Reihenfolge', () => {
    const src = { strokes: ['a', 'b', 'c'], medians: [[[0, 0]], [[1, 1]], [[2, 2]]], radStrokes: [0, 2] }
    expect(radicalStrokes(src)).toEqual({ strokes: ['a', 'c'], medians: [[[0, 0]], [[2, 2]]] })
  })
  it('ohne markiertes Radikal ein Fehler', () => {
    expect(() => radicalStrokes({ strokes: ['a'], medians: [[[0, 0]]] })).toThrow()
  })
})

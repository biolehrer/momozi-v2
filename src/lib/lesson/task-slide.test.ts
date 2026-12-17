import { describe, expect, it } from 'vitest'
import { slideDistance } from './task-slide'

describe('Aufgabenwechsel', () => {
  it('gleitet die halbe Breite, höchstens 240 px', () => {
    expect(slideDistance(390)).toBe(195)
    expect(slideDistance(1000)).toBe(240)
  })
})

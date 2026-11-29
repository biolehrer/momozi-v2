import { describe, expect, it } from 'vitest'
import { unitHue } from './colors'

describe('unitHue', () => {
  it('eine Farbe je Einheit, ab Einheit 9 wieder von vorn', () => {
    expect([1, 2, 8, 9, 16, 17].map(unitHue)).toEqual(['hue-1', 'hue-2', 'hue-8', 'hue-1', 'hue-8', 'hue-1'])
  })
})

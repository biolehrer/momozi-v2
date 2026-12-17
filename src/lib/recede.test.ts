import { describe, expect, it } from 'vitest'
import { isLarge, originFor } from './recede'

describe('isLarge', () => {
  it('hohe Fenster und breite Raster lassen die Seite zurücktreten', () => {
    expect(isLarge(390, 500, 390, 844)).toBe(true)
    expect(isLarge(760, 300, 1180, 820)).toBe(true)
  })
  it('kleine Rückfragen nicht', () => {
    expect(isLarge(320, 180, 390, 844)).toBe(false)
    expect(isLarge(420, 200, 1180, 820)).toBe(false)
  })
})

describe('originFor', () => {
  it('zeigt auf die Mitte des Bildschirms, im Element gemessen', () => {
    expect(originFor(0, 0, 400, 800)).toBe('200px 400px')
    expect(originFor(248, -600, 1180, 820)).toBe('342px 1010px')
  })
})

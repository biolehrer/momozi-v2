import { describe, expect, it } from 'vitest'
import { pageMotion } from './page-motion'

describe('Bewegung beim Seitenwechsel', () => {
  it('Vollbild kommt von unten und fährt nach unten weg', () => {
    expect(pageMotion('/', '/lektion', 'push')).toBe('up')
    expect(pageMotion('/lektion', '/', 'pop')).toBe('down')
    expect(pageMotion('/zeichen', '/zeichen/ueben', 'push')).toBe('up')
  })
  it('Unterseiten von rechts, zurück nach rechts', () => {
    expect(pageMotion('/ueben', '/grammatik', 'push')).toBe('forward')
    expect(pageMotion('/grammatik', '/ueben', 'pop')).toBe('back')
    expect(pageMotion('/einstellungen', '/speicher', 'push')).toBe('forward')
  })
  it('Ersetzen, Reiterwechsel über Verweise und gleiche Seite bewegen nichts', () => {
    expect(pageMotion('/zeichen', '/zeichen/decks', 'replace')).toBe(null)
    expect(pageMotion('/', '/einstellungen', 'push')).toBe(null)
    expect(pageMotion('/ueben', '/ueben', 'push')).toBe(null)
  })
})

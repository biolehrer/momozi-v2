import { describe, expect, it } from 'vitest'
import { KEEP, ScrollMemory } from './scroll-memory'

describe('Scrollposition je Seite', () => {
  it('zurück und Reiterwechsel: alte Lage, neu geöffnet: oben', () => {
    const m = new ScrollMemory()
    m.leave('/ueben?', 340)
    expect(m.arrive('/ueben?', 'pop')).toBe(340)
    expect(m.arrive('/ueben?', 'tab')).toBe(340)
    expect(m.arrive('/ueben?', 'push')).toBe(0)
    // nach dem Neuöffnen ist die alte Lage vergessen
    expect(m.arrive('/ueben?', 'pop')).toBe(0)
  })
  it('unbekannte Seiten beginnen oben', () => {
    expect(new ScrollMemory().arrive('/x?', 'pop')).toBe(0)
  })
  it('merkt sich nur eine begrenzte Zahl Seiten', () => {
    const m = new ScrollMemory()
    for (let i = 0; i <= KEEP; i++) m.leave(`/s${i}?`, 10)
    expect(m.arrive('/s0?', 'pop')).toBe(0)
    expect(m.arrive(`/s${KEEP}?`, 'pop')).toBe(10)
  })
})

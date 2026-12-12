import { describe, expect, it } from 'vitest'
import { axisOf, scrollsAlong } from './hold-page'

describe('Feste Flächen halten die Seite', () => {
  it('scrollt nur, was overflow auto/scroll hat und wirklich übersteht', () => {
    expect(scrollsAlong({ overflow: 'auto', size: 600, client: 400 })).toBe(true)
    expect(scrollsAlong({ overflow: 'scroll', size: 401, client: 400 })).toBe(false) // Rundung
    expect(scrollsAlong({ overflow: 'auto', size: 400, client: 400 })).toBe(false) // passt: Rückmeldung im Hochformat
    expect(scrollsAlong({ overflow: 'visible', size: 600, client: 400 })).toBe(false)
    expect(scrollsAlong({ overflow: 'hidden', size: 600, client: 400 })).toBe(false)
  })

  it('Richtung der Bewegung: die längere Achse', () => {
    expect(axisOf(30, 5)).toBe('x')
    expect(axisOf(-4, -40)).toBe('y')
    expect(axisOf(10, 10)).toBe('y')
  })
})

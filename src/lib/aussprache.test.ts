import { describe, expect, it } from 'vitest'
import { cardSyllables, shownSyllable, toneOfKey } from './aussprache'

describe('Erklärkarte „Aussprache“', () => {
  it('zeigt Silben mit Tonzeichen und ü', () => {
    expect(shownSyllable('xie4')).toBe('xiè')
    expect(shownSyllable('ma3')).toBe('mǎ')
    expect(shownSyllable('lv4')).toBe('lǜ')
    expect(shownSyllable('kaputt')).toBe('kaputt')
  })

  it('liest den Ton für die Farbe', () => {
    expect(toneOfKey('ma2')).toBe(2)
    expect(toneOfKey('ma')).toBe(0)
  })

  it('lädt jede Silbe der Karte einmal vor', () => {
    const card = {
      sounds: [
        { form: 'x', text: 'ch', listen: 'xie4' },
        { form: 'm', text: 'm', listen: 'ma1' },
      ],
      tones: [1, 2, 3, 4].map((n) => ({ text: 't', listen: `ma${n}`, de: 'd' })),
    }
    expect(cardSyllables(card)).toEqual(['xie4', 'ma1', 'ma2', 'ma3', 'ma4'])
  })
})

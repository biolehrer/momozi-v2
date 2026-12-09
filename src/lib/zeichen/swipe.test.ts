import { describe, expect, it } from 'vitest'
import { SWIPE_MIN, swipeTarget, tabGroup, tabIndex } from './swipe.ts'

describe('swipeTarget', () => {
  it('wechselt mit einem Wisch nach links von Schreiben zu Decks und nach rechts zurück', () => {
    expect(swipeTarget('/zeichen', -120, 10, 250)).toBe('/zeichen/decks')
    expect(swipeTarget('/zeichen/decks', 120, -10, 250)).toBe('/zeichen')
  })

  it('geht nicht über den Rand hinaus', () => {
    expect(swipeTarget('/zeichen', 120, 0, 250)).toBeNull()
    expect(swipeTarget('/zeichen/bausteine', -120, 0, 250)).toBeNull()
  })

  it('Bausteine nur, wenn es den Reiter gibt (ab HSK 2)', () => {
    expect(swipeTarget('/zeichen/decks', -120, 0, 250)).toBe('/zeichen/bausteine')
    expect(swipeTarget('/zeichen/decks', -120, 0, 250, (t) => t !== '/zeichen/bausteine')).toBeNull()
    expect(swipeTarget('/zeichen/bausteine', 120, 0, 250)).toBe('/zeichen/decks')
  })

  it('lässt kurze, schräge und langsame Bewegungen als Scrollen oder Tippen durch', () => {
    expect(swipeTarget('/zeichen', -(SWIPE_MIN - 1), 0, 200)).toBeNull()
    expect(swipeTarget('/zeichen', -100, 80, 200)).toBeNull()
    expect(swipeTarget('/zeichen', -100, 0, 1200)).toBeNull()
  })

  it('wirkt nur auf den Reitern, nicht in der Suche, auf einer Deck- oder Wortseite', () => {
    expect(swipeTarget('/zeichen/woerter', -120, 0, 200)).toBeNull()
    expect(swipeTarget('/zeichen/deck', 120, 0, 200)).toBeNull()
    expect(tabIndex('/zeichen/decks')).toBe(1)
    expect(tabIndex('/zeichen/wort')).toBe(-1)
  })

  it('wechselt unter „Pinyin üben“ zwischen Etappen und Tabelle, nie in einen anderen Bereich', () => {
    expect(swipeTarget('/pinyin', -120, 0, 200)).toBe('/pinyin/tabelle')
    expect(swipeTarget('/pinyin/tabelle', 120, 0, 200)).toBe('/pinyin')
    expect(swipeTarget('/pinyin/tabelle', -120, 0, 200)).toBeNull()
    expect(swipeTarget('/pinyin/etappe', -120, 0, 200)).toBeNull()
    expect(tabIndex('/pinyin/tabelle')).toBe(1)
    expect(tabGroup('/pinyin')).not.toBe(tabGroup('/zeichen'))
  })
})

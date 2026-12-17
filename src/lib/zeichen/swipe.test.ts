import { describe, expect, it } from 'vitest'
import { RUBBER_MAX, dragAxis, dragCommits, dragOffset, neighborTab, tabGroup, tabIndex } from './swipe.ts'

describe('neighborTab', () => {
  it('findet rechts und links den Nachbarn, nie über den Rand hinaus', () => {
    expect(neighborTab('/zeichen', 1)).toBe('/zeichen/decks')
    expect(neighborTab('/zeichen/decks', -1)).toBe('/zeichen')
    expect(neighborTab('/zeichen', -1)).toBeNull()
    expect(neighborTab('/zeichen/decks', 1)).toBeNull()
  })

  it('nur zu Reitern, die es gerade gibt', () => {
    expect(neighborTab('/pinyin', 1)).toBe('/pinyin/tabelle')
    expect(neighborTab('/pinyin', 1, (t) => t !== '/pinyin/tabelle')).toBeNull()
  })

  it('wirkt nur auf den Reitern, nicht in der Suche, auf einer Deck- oder Wortseite oder bei den Bausteinen', () => {
    expect(neighborTab('/zeichen/woerter', 1)).toBeNull()
    expect(neighborTab('/zeichen/deck', -1)).toBeNull()
    expect(tabIndex('/zeichen/decks')).toBe(1)
    expect(tabIndex('/zeichen/wort')).toBe(-1)
    expect(tabIndex('/zeichen/bausteine')).toBe(-1)
  })

  it('wechselt unter „Pinyin üben“ und „Töne“ nur innerhalb des Bereichs', () => {
    expect(neighborTab('/pinyin/tabelle', -1)).toBe('/pinyin')
    expect(neighborTab('/toene', 1)).toBe('/toene/uebersicht')
    expect(neighborTab('/pinyin/etappe', 1)).toBeNull()
    expect(tabGroup('/pinyin')).not.toBe(tabGroup('/zeichen'))
  })
})

describe('dragAxis', () => {
  it('entscheidet erst nach ein paar Pixeln', () => {
    expect(dragAxis(4, 3)).toBeNull()
  })
  it('waagerecht nur, wenn deutlich waagerechter als senkrecht', () => {
    expect(dragAxis(-14, 3)).toBe('x')
    expect(dragAxis(12, 11)).toBe('y')
    expect(dragAxis(2, 14)).toBe('y')
  })
})

describe('dragOffset', () => {
  it('folgt dem Finger ganz, wenn es in Zugrichtung einen Nachbarn gibt', () => {
    expect(dragOffset(-120, true)).toBe(-120)
  })
  it('gibt ohne Nachbarn gedämpft und begrenzt nach', () => {
    const a = dragOffset(60, false)
    expect(a).toBeGreaterThan(0)
    expect(a).toBeLessThan(60)
    expect(dragOffset(-5000, false)).toBeGreaterThan(-RUBBER_MAX)
    expect(Math.abs(dragOffset(-200, false))).toBeGreaterThan(Math.abs(dragOffset(-100, false)))
  })
})

describe('dragCommits', () => {
  const W = 390
  it('ein langsamer, weiter Zug wechselt', () => {
    expect(dragCommits(-180, -0.05, W, true)).toBe(true)
  })
  it('ein deutlicher, schneller Wisch wechselt', () => {
    expect(dragCommits(-80, -0.9, W, true)).toBe(true)
  })
  it('ein beiläufiger Wisch zur Seite wechselt nicht', () => {
    expect(dragCommits(-50, -0.9, W, true)).toBe(false)
    expect(dragCommits(-90, -0.5, W, true)).toBe(false)
  })
  it('ein kurzer, langsamer Zug gleitet zurück', () => {
    expect(dragCommits(-60, -0.1, W, true)).toBe(false)
  })
  it('wer zuletzt zurückzieht, bricht ab, auch nach weitem Weg', () => {
    expect(dragCommits(-200, 0.4, W, true)).toBe(false)
  })
  it('ohne Nachbarn nie', () => {
    expect(dragCommits(-300, -1, W, false)).toBe(false)
  })
  it('ein Zucken beim Antippen wechselt nicht', () => {
    expect(dragCommits(-8, -1, W, true)).toBe(false)
  })
})

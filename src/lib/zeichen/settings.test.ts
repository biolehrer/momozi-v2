import { describe, expect, it } from 'vitest'
import { DEFAULT_ZEICHEN, FLAGGED, LESSONS, practiceDeckIds, readSettings, sessionMatches } from './settings.ts'

describe('readSettings', () => {
  it('nimmt ohne Gespeichertes die Vorgaben: nur die Lektionen, kein Deck eingeschaltet', () => {
    const s = readSettings(undefined, [])
    expect(s).toEqual(DEFAULT_ZEICHEN)
    expect(s.source).toBe('lessons')
    expect(s.activeDecks).toEqual([])
    expect(practiceDeckIds(s)).toEqual([LESSONS])
  })

  it('ändert die Vorgaben nicht', () => {
    const s = readSettings(undefined, [])
    s.activeDecks.push('x')
    s.types.write = false
    expect(DEFAULT_ZEICHEN.activeDecks).toEqual([])
    expect(DEFAULT_ZEICHEN.types.write).toBe(true)
  })

  it('schaltet beim Umstieg von der ersten Fassung die alten Vorgaben ab, behält aber selbst gewählte Decks', () => {
    const decks = [
      { id: 'leer', words: [] },
      { id: 'kurs', words: [{ s: '学生', n: 'xue2 sheng1', m: 'Schüler' }] },
    ]
    const s = readSettings({ newPerDay: 15, activeDecks: [LESSONS, 'leer', 'kurs', 'hsk2'] }, decks)
    expect(s.source).toBe('lessons')
    expect(s.activeDecks).toEqual(['kurs', 'hsk2'])
    expect(s.newPerDay).toBe(15)
  })

  it('lässt in der neuen Fassung auch leere Decks eingeschaltet', () => {
    const s = readSettings({ source: 'own', activeDecks: ['leer'] }, [{ id: 'leer', words: [] }])
    expect(s.activeDecks).toEqual(['leer'])
    expect(practiceDeckIds(s)).toEqual(['leer'])
  })

  it('nimmt die automatischen Decks und Doppelte aus „Meine Decks“ heraus', () => {
    const s = readSettings({ source: 'own', activeDecks: [LESSONS, 'hsk1', FLAGGED, 'hsk1'] }, [])
    expect(s.activeDecks).toEqual(['hsk1'])
  })

  it('ergänzt fehlende Abfragearten und setzt eine unbekannte Quelle zurück', () => {
    const s = readSettings({ source: 'irgendwas' as never, types: { write: false } as never, activeDecks: [] }, [])
    expect(s.source).toBe('lessons')
    expect(s.types).toEqual({ write: false, pinyin: true, tone: true, meaning: true })
  })
})

describe('practiceDeckIds', () => {
  it('übt unter „Lektionen“ nur die Lektionswörter, auch wenn Decks eingeschaltet sind', () => {
    expect(practiceDeckIds({ source: 'lessons', activeDecks: ['hsk1'] })).toEqual([LESSONS])
  })

  it('übt unter „Meine Decks“ die eingeschalteten Decks, ohne die automatischen', () => {
    expect(practiceDeckIds({ source: 'own', activeDecks: ['hsk1', LESSONS, 'd1'] })).toEqual(['hsk1', 'd1'])
    expect(practiceDeckIds({ source: 'own', activeDecks: [] })).toEqual([])
  })
})

describe('sessionMatches', () => {
  it('zeigt eine offene Runde nur bei ihrer Quelle', () => {
    expect(sessionMatches({ source: 'own' }, 'own')).toBe(true)
    expect(sessionMatches({ source: 'own' }, 'lessons')).toBe(false)
  })

  it('zeigt Runden eines einzelnen Decks und der ersten Fassung immer', () => {
    expect(sessionMatches({ deckId: 'hsk1' }, 'lessons')).toBe(true)
    expect(sessionMatches({}, 'own')).toBe(true)
  })
})

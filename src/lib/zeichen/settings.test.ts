import { describe, expect, it } from 'vitest'
import { DEFAULT_ZEICHEN, FLAGGED, LESSONS, lessonDeckKeys, practiceDeckIds, readSettings, sameRound, sessionMatches } from './settings.ts'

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

describe('lessonDeckKeys', () => {
  // wie HSK 1, Lektion 1 und 2: write nennt nur ein Wort, eingeführt werden mehr, dazu Namen der Figuren
  const path = [
    {
      id: 'l1',
      words: ['你好|ni3 hao3', '好|hao3', '您|nin2', '老师|lao3 shi1'],
      extra: ['丽娜|li4 na4'],
      write: ['你好|ni3 hao3'],
    },
    { id: 'tr1' },
    { id: 'l2', words: ['谢谢|xie4 xie5', '我|wo3'], extra: ['不好意思|bu4 hao3 yi4 si5'], write: ['我|wo3'] },
    { id: 'test1', write: ['你好|ni3 hao3', '我|wo3'] },
  ]
  const names = new Set(['丽娜|li4 na4'])

  it('nimmt alle neuen Wörter einer abgeschlossenen Lektion, nicht nur die aus write', () => {
    expect(lessonDeckKeys(path, new Set(['l1']), names)).toEqual(['你好|ni3 hao3', '好|hao3', '您|nin2', '老师|lao3 shi1'])
  })

  it('lässt Namen weg, behält aber andere Zusatzwörter', () => {
    const keys = lessonDeckKeys(path, new Set(['l1', 'l2']), names)
    expect(keys).not.toContain('丽娜|li4 na4')
    expect(keys).toContain('不好意思|bu4 hao3 yi4 si5')
  })

  it('folgt dem Pfad, ohne Doppelte, und übergeht offene Lektionen', () => {
    expect(lessonDeckKeys(path, new Set(['l2', 'tr1', 'test1']), names)).toEqual([
      '谢谢|xie4 xie5',
      '我|wo3',
      '不好意思|bu4 hao3 yi4 si5',
      '你好|ni3 hao3',
    ])
    expect(lessonDeckKeys(path, new Set(['l1', 'l2', 'test1']), names)).toHaveLength(7)
    expect(lessonDeckKeys(path, new Set(), names)).toEqual([])
  })

  it('nimmt von einer begonnenen Lektion die Wörter der geschafften Teile', () => {
    const parted = [
      {
        id: 'l9',
        words: ['元旦|yuan2 dan4', '冻|dong4', '傍晚|bang4 wan3'],
        write: ['元旦|yuan2 dan4'],
        parts: [{ words: ['元旦|yuan2 dan4', '冻|dong4'] }, { words: ['傍晚|bang4 wan3'] }],
      },
    ]
    const one = (l: { id: string }) => (l.id === 'l9' ? 1 : 0)
    expect(lessonDeckKeys(parted, new Set(), names, one)).toEqual(['元旦|yuan2 dan4', '冻|dong4'])
    expect(lessonDeckKeys(parted, new Set(), names)).toEqual([])
    expect(lessonDeckKeys(parted, new Set(['l9']), names, one)).toEqual(['元旦|yuan2 dan4', '冻|dong4', '傍晚|bang4 wan3'])
  })
})

describe('sameRound', () => {
  it('setzt die Runde desselben Decks fort, nicht die eines anderen', () => {
    expect(sameRound({ deckId: 'hsk1' }, 'hsk1', 'lessons')).toBe(true)
    expect(sameRound({ deckId: 'hsk1' }, 'hsk2', 'lessons')).toBe(false)
    expect(sameRound({ source: 'lessons' }, 'hsk1', 'lessons')).toBe(false)
  })

  it('ohne Deck: die Runde der gewählten Quelle', () => {
    expect(sameRound({ source: 'lessons' }, undefined, 'lessons')).toBe(true)
    expect(sameRound({ source: 'own' }, undefined, 'lessons')).toBe(false)
    expect(sameRound({ deckId: 'hsk1' }, undefined, 'lessons')).toBe(false)
  })
})

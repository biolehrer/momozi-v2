import { describe, expect, it } from 'vitest'
import { emptyLernstand, lernstandFilename, LernstandError, parseLernstand } from './lernstand'

const file = (patch: Record<string, unknown>) => JSON.stringify({ ...emptyLernstand(1), ...patch })

describe('parseLernstand', () => {
  it('liest eine leere Datei', () => {
    expect(parseLernstand(file({}))).toEqual(emptyLernstand(1))
  })

  it('lehnt fremde, kaputte und neuere Dateien mit Meldung ab', () => {
    expect(() => parseLernstand('kein json')).toThrow(LernstandError)
    expect(() => parseLernstand(JSON.stringify({ app: 'zeichenweise', type: 'backup', version: 1 }))).toThrow('keine Lernstand-Datei')
    expect(() => parseLernstand(file({ version: 2 }))).toThrow('neueren Fassung')
  })

  it('lässt beschädigte Einträge weg und übernimmt nur bekannte Felder', () => {
    const s = parseLernstand(
      file({
        items: [{ id: 'w:a', box: 1, due: 2, seen: 1, wrong: 0, last: 1, evil: 'x' }, { id: 'w:b', box: 'eins' }, null, 'text'],
        activity: [{ at: 1, kind: 'lektion', lessonId: 'L', xp: 10, correct: 1, total: 2, id: 7 }, { at: 1, kind: 'quatsch', xp: 1, correct: 1, total: 1 }],
        days: [{ day: '2026-12-7', at: 1 }, { day: '<script>', at: 1 }],
        decks: [{ id: 'd1', name: 'K', createdAt: 1, words: [{ s: '我', n: 'wo3', m: 'ich', z: 1 }, { s: 5 }] }],
      }),
    )
    expect(s.items).toEqual([{ id: 'w:a', box: 1, due: 2, seen: 1, wrong: 0, last: 1 }])
    expect(s.activity).toEqual([{ at: 1, kind: 'lektion', lessonId: 'L', xp: 10, correct: 1, total: 2 }])
    expect(s.days).toEqual([{ day: '2026-12-7', at: 1 }])
    expect(s.decks[0].words).toEqual([{ s: '我', n: 'wo3', m: 'ich' }])
  })

  it('macht aus den Daten der Zeichenkarten wieder Zeitpunkte', () => {
    const fsrs = { due: '2026-12-08T10:00:00.000Z', last_review: '2026-12-07T10:00:00.000Z', stability: 1, difficulty: 5, scheduled_days: 1, learning_steps: 0, reps: 1, lapses: 0, state: 2 }
    const s = parseLernstand(file({ cards: [{ id: 'a#write', wordKey: 'a', type: 'write', createdAt: 1, fsrs, grade: 3 }, { id: 'b#write', wordKey: 'b', type: 'write', createdAt: 1, fsrs: { ...fsrs, due: 'nie' } }] }))
    expect(s.cards).toHaveLength(1)
    expect(s.cards[0].fsrs.due).toEqual(new Date('2026-12-08T10:00:00.000Z'))
    expect(s.cards[0].fsrs.last_review).toEqual(new Date('2026-12-07T10:00:00.000Z'))
    expect(s.cards[0].grade).toBe(3)
  })

  it('übernimmt nur Einstellungen, die mitwandern, und nur gültige Werte', () => {
    const s = parseLernstand(
      file({
        settings: { values: { pinyin: 'aus', voice: 'x', theme: 'dark', textSize: 30, toneColors: true }, at: { pinyin: 5, theme: 9 } },
        zeichenSettings: { values: { newPerDay: 500, types: { write: false }, source: 'own', activeDecks: ['d1', 3] }, at: { newPerDay: 2 } },
      }),
    )
    expect(s.settings).toEqual({ values: { pinyin: 'aus', toneColors: true }, at: { pinyin: 5 } })
    expect(s.zeichenSettings.values).toEqual({ newPerDay: 50, types: { write: false, pinyin: true, tone: true, meaning: true }, source: 'own', activeDecks: ['d1'] })
  })
})

describe('lernstandFilename', () => {
  it('nennt das Datum in Gerätezeit', () => {
    expect(lernstandFilename(new Date(2026, 11, 7, 23, 30))).toBe('momozi2-lernstand-2026-12-07.json')
    expect(lernstandFilename(new Date(2026, 0, 5), 'txt')).toBe('momozi2-lernstand-2026-01-05.txt')
  })
})

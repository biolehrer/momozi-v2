import { describe, expect, it } from 'vitest'
import type { MemoryItem } from '../memory'
import type { Activity, LessonProgress } from '../types'
import type { CardLogRecord, CardRecord, CustomDeck } from '../zeichen/types'
import { emptyLernstand, parseLernstand, SYNCED_SETTINGS, SYNCED_ZEICHEN, type Lernstand } from './lernstand'
import { isEmptyChange, mergeLernstand, summaryText } from './merge'
import { applied } from './testing'

const KEYS = { settings: SYNCED_SETTINGS, zeichen: SYNCED_ZEICHEN }
const merge = (local: Lernstand, incoming: Lernstand) => mergeLernstand(local, incoming, KEYS)

/** beide Geräte gleichen sich ab: erst A liest B, dann B liest A */
function syncBoth(a: Lernstand, b: Lernstand): [Lernstand, Lernstand] {
  const a2 = applied(a, merge(a, b).changes)
  const b2 = applied(b, merge(b, a2).changes)
  return [a2, b2]
}

const state = (patch: Partial<Lernstand>): Lernstand => ({
  ...emptyLernstand(),
  ...patch,
})

const round = (at: number, lessonId?: string, xp = 10): Activity => ({
  at,
  kind: lessonId ? 'lektion' : 'wiederholung',
  ...(lessonId ? { lessonId } : {}),
  xp,
  correct: 5,
  total: 6,
})

const lesson = (id: string, patch: Partial<LessonProgress> = {}): LessonProgress => ({
  lessonId: id,
  level: 1,
  xp: 10,
  parts: 1,
  lastAt: 100,
  count: 1,
  ...patch,
})

const item = (id: string, last: number, patch: Partial<MemoryItem> = {}): MemoryItem => ({
  id,
  box: 1,
  due: last + 86_400_000,
  seen: 1,
  wrong: 0,
  last,
  ...patch,
})

function card(id: string, lastReview: number | undefined, reps = 1): CardRecord {
  return {
    id,
    wordKey: id.split('#')[0],
    type: 'write',
    createdAt: 1,
    fsrs: {
      due: new Date(5_000_000),
      stability: 1,
      difficulty: 5,
      scheduled_days: 1,
      learning_steps: 0,
      reps,
      lapses: 0,
      state: 2,
      ...(lastReview !== undefined ? { last_review: new Date(lastReview) } : {}),
    },
  }
}

const rating = (cardId: string, at: number, practice = false): CardLogRecord => ({
  cardId,
  type: 'write',
  rating: 3,
  at,
  ...(practice ? { practice: true } : {}),
})

const deck = (id: string, name: string, words: string[], createdAt = 1, updatedAt?: number): CustomDeck => ({
  id,
  name,
  words: words.map((s) => ({ s, n: 'x1', m: 'y' })),
  createdAt,
  ...(updatedAt !== undefined ? { updatedAt } : {}),
})

describe('mergeLernstand', () => {
  it('legt die Protokolle beider Geräte zusammen und lässt Doppeltes weg', () => {
    const shared = round(1000, 'h1-l01')
    const phone = state({
      activity: [shared, round(2000, 'h1-l02')],
      cardLog: [rating('我|wo3#write', 50)],
      days: [{ day: '2026-12-6', at: 1 }],
    })
    const ipad = state({
      activity: [shared, round(3000)],
      cardLog: [rating('我|wo3#write', 50), rating('你|ni3#write', 60), rating('你|ni3#write', 61, true)],
      days: [{ day: '2026-12-7', at: 2 }],
    })
    const { changes, summary } = merge(phone, ipad)
    expect(changes.activity).toEqual([round(3000)])
    expect(changes.cardLog).toHaveLength(2)
    expect(changes.days).toEqual([{ day: '2026-12-7', at: 2 }])
    // Übungsbewertungen (practice) zählen in der Meldung nicht mit
    expect(summary).toMatchObject({ rounds: 1, ratings: 1, days: 1 })
  })

  it('nimmt bei Lektionen das Weitere, XP und Runden aus dem gemeinsamen Protokoll', () => {
    // beide Geräte hatten Teil 1 gemeinsam; dann schafft das Handy Teil 2, das iPad wiederholt Teil 1
    const base = round(100, 'L')
    const phone = state({
      lessons: [lesson('L', { parts: 2, xp: 20, count: 2, lastAt: 200, freshAt: 200 })],
      activity: [base, round(200, 'L')],
    })
    const ipad = state({
      lessons: [lesson('L', { parts: 1, xp: 15, count: 2, lastAt: 300, freshAt: 100 })],
      activity: [base, round(300, 'L', 5)],
    })
    const { changes, summary } = merge(ipad, phone)
    expect(changes.lessons).toEqual([
      {
        lessonId: 'L',
        level: 1,
        xp: 25,
        parts: 2,
        freshAt: 200,
        lastAt: 300,
        count: 3,
      },
    ])
    expect(summary.parts).toBe(1)
  })

  it('behält den frühesten Abschluss und zählt eine fehlende Teilzahl als ganz geschafft', () => {
    const a = state({ lessons: [lesson('L', { parts: 3, doneAt: 500 })] })
    const b = state({
      lessons: [{ lessonId: 'L', level: 1, xp: 30, doneAt: 400, lastAt: 400, count: 3 }],
    })
    const merged = merge(a, b).changes.lessons[0]
    expect(merged.parts).toBeUndefined()
    expect(merged.doneAt).toBe(400)
  })

  it('übernimmt neue Lektionen ganz', () => {
    const { changes, summary } = merge(state({}), state({ lessons: [lesson('L', { parts: 2 })] }))
    expect(changes.lessons).toEqual([lesson('L', { parts: 2 })])
    expect(summary.parts).toBe(2)
  })

  it('nimmt in der Lernkartei den zuletzt geübten Stand', () => {
    const local = state({
      items: [item('w:a', 100), item('w:b', 300), item('w:c', 200, { seen: 1 })],
    })
    const incoming = state({
      items: [item('w:a', 200, { box: 3 }), item('w:b', 100), item('w:c', 200, { seen: 2 }), item('w:d', 50)],
    })
    expect(merge(local, incoming).changes.items.map((i) => i.id)).toEqual(['w:a', 'w:c', 'w:d'])
  })

  it('nimmt bei Zeichenkarten die zuletzt bewertete, auch wenn das Datum als Text kommt', () => {
    const local = state({
      cards: [card('a#write', 1000), card('b#write', 3000), card('c#write', undefined, 0)],
    })
    const incoming = parseLernstand(
      JSON.stringify(
        state({
          cards: [card('a#write', 2000), card('b#write', 1000), card('c#write', 500)],
        }),
      ),
    )
    const changed = merge(local, incoming).changes.cards
    expect(changed.map((c) => c.id)).toEqual(['a#write', 'c#write'])
    expect(changed[0].fsrs.last_review).toBeInstanceOf(Date)
    expect(changed[0].fsrs.due).toBeInstanceOf(Date)
  })

  it('lässt gelöschte Decks gelöscht und nimmt das zuletzt geänderte', () => {
    const local = state({
      decks: [deck('d1', 'Kurs', ['我'], 1, 100), deck('d2', 'Alt', ['你'], 1, 50), deck('d3', 'Mein Deck', [])],
      zeichenSettings: {
        values: { activeDecks: ['d1', 'd2', 'hsk1'] },
        at: { activeDecks: 10 },
      },
    })
    const incoming = state({
      decks: [deck('d1', 'Kurs', ['我', '好'], 1, 200), deck('d4', 'Mein Deck', []), deck('d5', 'Neu', ['他'], 1, 300)],
      deletedDecks: { d2: 60 },
    })
    const { changes } = merge(local, incoming)
    expect(changes.decksPut.map((d) => d.id)).toEqual(['d1', 'd5'])
    expect(changes.decksDelete).toEqual(['d2'])
    expect(changes.meta.deletedDecks).toEqual({ d2: 60 })
    expect(changes.meta.zeichenSettings?.values.activeDecks).toEqual(['d1', 'hsk1'])
  })

  it('holt ein gelöschtes Deck zurück, wenn es danach noch geändert wurde', () => {
    const local = state({ deletedDecks: { d1: 100 } })
    const incoming = state({ decks: [deck('d1', 'Kurs', ['我'], 1, 150)] })
    expect(merge(local, incoming).changes.decksPut.map((d) => d.id)).toEqual(['d1'])
    expect(merge(state({ deletedDecks: { d1: 200 } }), incoming).changes.decksPut).toEqual([])
  })

  it('nimmt bei Markierungen, Sprung und Einstellungen die neuere Änderung', () => {
    const w = { s: '我', n: 'wo3', m: 'ich' }
    const local = state({
      marks: {
        a: { flag: true, at: 100, word: w },
        b: { flag: true, at: 300, word: w },
      },
      jump: { unit: 'h1-u02', at: 100 },
      settings: {
        values: { pinyin: 'immer', voice: 'f' },
        at: { pinyin: 100, voice: 500 },
      },
    })
    const incoming = state({
      marks: {
        a: { flag: false, at: 200, word: w },
        b: { flag: false, at: 200, word: w },
      },
      jump: { unit: 'h1-u03', at: 200 },
      settings: {
        values: { pinyin: 'aus', voice: 'm' },
        at: { pinyin: 200, voice: 400 },
      },
    })
    const { meta } = merge(local, incoming).changes
    expect(meta.marks?.a.flag).toBe(false)
    expect(meta.marks?.b.flag).toBe(true)
    expect(meta.jump).toEqual({ unit: 'h1-u03', at: 200 })
    expect(meta.settings).toEqual({
      values: { pinyin: 'aus', voice: 'f' },
      at: { pinyin: 200, voice: 500 },
    })
  })

  it('übernimmt Einstellungen ohne Zeitstempel nicht über gesetzte', () => {
    const local = state({ settings: { values: { pinyin: 'immer' }, at: {} } })
    expect(
      merge(local, state({ settings: { values: { pinyin: 'aus' }, at: {} } })).changes.meta.settings,
    ).toBeUndefined()
    // fehlt der Wert hier ganz, kommt der vom anderen Gerät
    expect(
      merge(state({}), state({ settings: { values: { pinyin: 'aus' }, at: {} } })).changes.meta.settings?.values.pinyin,
    ).toBe('aus')
  })

  it('vereinigt Etappen, gemeisterte Rollen und gesehene Hinweise', () => {
    const local = state({
      pinyin: { stages: { a: { at: 100, best: 0.9 } } },
      mastered: { u1: 300 },
      momoSeen: ['x'],
    })
    const incoming = state({
      pinyin: { stages: { a: { at: 200, best: 0.5 }, b: { at: 50, best: 1 } } },
      mastered: { u1: 200, u2: 400 },
      momoSeen: ['y', 'x'],
    })
    const { meta } = merge(local, incoming).changes
    expect(meta.pinyin).toEqual({
      stages: { a: { at: 200, best: 0.9 }, b: { at: 50, best: 1 } },
    })
    expect(meta.mastered).toEqual({ u1: 200, u2: 400 })
    expect(meta.momoSeen).toEqual(['x', 'y'])
    expect(meta.tones).toBeUndefined()
  })

  it('nimmt bei Schwächen der Bausteine den höheren Wert', () => {
    const { meta } = merge(state({ bausteinWeak: { 土: 1, 囗: 4 } }), state({ bausteinWeak: { 土: 3, 氵: 2 } })).changes
    expect(meta.bausteinWeak).toEqual({ 土: 3, 囗: 4, 氵: 2 })
    expect(merge(state({ bausteinWeak: { 土: 3 } }), state({ bausteinWeak: { 土: 1 } })).changes.meta.bausteinWeak).toBeUndefined()
  })

  it('ändert nichts, wenn dieselbe Datei noch einmal eingelesen wird', () => {
    const a = state({
      activity: [round(1, 'L')],
      lessons: [lesson('L')],
      items: [item('w:a', 1)],
      cards: [card('a#write', 5)],
      decks: [deck('d1', 'K', ['我'])],
    })
    const b = state({
      activity: [round(2)],
      items: [item('w:b', 2)],
      days: [{ day: '2026-12-7', at: 3 }],
      settings: { values: { pinyin: 'aus' }, at: { pinyin: 9 } },
    })
    const a2 = applied(a, merge(a, b).changes)
    const again = merge(a2, b)
    expect(isEmptyChange(again.changes)).toBe(true)
    expect(summaryText(again.summary)).toBe('Hier war schon alles auf dem neuesten Stand.')
    expect(isEmptyChange(merge(a, a).changes)).toBe(true)
  })

  it('bringt beide Geräte auf denselben Stand', () => {
    const phone = state({
      activity: [round(100, 'L'), round(400, 'M')],
      lessons: [lesson('L', { parts: 2, lastAt: 100, count: 1, xp: 10 }), lesson('M', { lastAt: 400, xp: 10 })],
      items: [item('w:a', 400), item('w:b', 100)],
      cards: [card('a#write', 100)],
      cardLog: [rating('a#write', 100)],
      days: [{ day: '2026-12-6', at: 100 }],
      decks: [deck('d1', 'Mein Deck', [])],
    })
    const ipad = state({
      activity: [round(200, 'L')],
      lessons: [lesson('L', { parts: 1, lastAt: 200, count: 1, xp: 10 })],
      items: [item('w:b', 300)],
      cards: [card('a#write', 300), card('b#write', 250)],
      cardLog: [rating('a#write', 300), rating('b#write', 250)],
      days: [{ day: '2026-12-7', at: 200 }],
      decks: [deck('d2', 'Mein Deck', ['好'], 1, 250)],
    })
    const [a, b] = syncBoth(phone, ipad)
    const norm = (s: Lernstand) =>
      JSON.parse(
        JSON.stringify({
          ...s,
          activity: [...s.activity].sort((x, y) => x.at - y.at),
          cardLog: [...s.cardLog].sort((x, y) => x.at - y.at),
          lessons: [...s.lessons].sort((x, y) => x.lessonId.localeCompare(y.lessonId)),
          items: [...s.items].sort((x, y) => x.id.localeCompare(y.id)),
          cards: [...s.cards].sort((x, y) => x.id.localeCompare(y.id)),
          days: [...s.days].sort((x, y) => x.day.localeCompare(y.day)),
          decks: [...s.decks].sort((x, y) => x.id.localeCompare(y.id)),
        }),
      )
    expect(norm(a)).toEqual(norm(b))
    expect(a.activity).toHaveLength(3)
    expect(a.lessons.find((l) => l.lessonId === 'L')).toMatchObject({
      parts: 2,
      xp: 20,
      count: 2,
      lastAt: 200,
    })
    expect(a.items.find((i) => i.id === 'w:b')?.last).toBe(300)
    // das leere „Mein Deck“ des Handys ist ein Doppel des gefüllten vom iPad und fällt weg
    expect(a.decks.map((d) => d.id)).toEqual(['d2'])
  })
})

describe('Lernstand zurücksetzen', () => {
  it('holt ein Zurücksetzen vom anderen Gerät nach und lässt Älteres auf beiden Seiten weg', () => {
    const phone = state({
      activity: [round(100, 'L'), round(300, 'M')],
      lessons: [lesson('L', { lastAt: 100 }), lesson('M', { lastAt: 300 })],
      items: [item('w:a', 100)],
      mastered: { u1: 100 },
    })
    // iPad hat um 200 zurückgesetzt und danach eine Runde gelernt
    const ipad = state({
      resetAt: 200,
      activity: [round(250)],
      days: [{ day: '2026-12-7', at: 250 }],
    })
    const { changes, summary } = merge(phone, ipad)
    expect(changes.resetBefore).toBe(200)
    expect(changes.meta.resetAt).toBe(200)
    expect(changes.activity).toEqual([round(250)])
    expect(summary.reset).toBe(true)
    expect(summaryText(summary)).toBe(
      'Auf dem anderen Gerät wurde der Lernstand zurückgesetzt, hier also auch. Dazugekommen: 1 Runde und 1 Lerntag.',
    )
    // in die andere Richtung kommt das Ältere nicht zurück
    const back = merge(ipad, phone).changes
    expect(back.resetBefore).toBeUndefined()
    expect(back.activity).toEqual([round(300, 'M')])
    expect(back.lessons.map((l) => l.lessonId)).toEqual(['M'])
    expect(back.items).toEqual([])
    expect(back.meta.mastered).toBeUndefined()
  })
})

describe('summaryText', () => {
  it('nennt, was dazukam', () => {
    expect(
      summaryText({
        parts: 3,
        rounds: 12,
        ratings: 1,
        days: 0,
        decks: 0,
        other: true,
      }),
    ).toBe('Dazugekommen: 3 Lektionsteile, 12 Runden und 1 Zeichen-Bewertung.')
    expect(
      summaryText({
        parts: 0,
        rounds: 1,
        ratings: 0,
        days: 0,
        decks: 0,
        other: false,
      }),
    ).toBe('Dazugekommen: 1 Runde.')
    expect(
      summaryText({
        parts: 0,
        rounds: 0,
        ratings: 0,
        days: 0,
        decks: 0,
        other: true,
      }),
    ).toBe('Kleinere Änderungen übernommen.')
  })
})

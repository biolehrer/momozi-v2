import { createEmptyCard, State } from 'ts-fsrs'
import { describe, expect, it } from 'vitest'
import { makeRng } from '../rng'
import { comeback, comebackLong, comebacks, comebackShort, rated, type Comeback, type ComebackInput } from './comeback'
import { CREDIT_GROWTH, CREDIT_RETENTION, dayDiff, dueOf, isDue, startOfDay } from './plan'
import { GRADES, intervalAt, type Grade4 } from './scheduler'
import type { CardRecord, QuizType } from './types'

// Zeitzone der Tests: Europe/Berlin (vitest.config.ts)
const DAY = 24 * 60 * 60 * 1000
const NOW = new Date('2026-12-05T18:30:00+01:00').getTime()

function rate(existing: CardRecord | undefined, type: QuizType, grade: Grade4, at: number, flawless = true): CardRecord {
  return rated({ existing, id: `你#${type}`, wordKey: '你', type, grade, at: new Date(at), practice: false, flawless })!
}

/** Karte nach einigen Bewertungen, jeweils an ihrem Termin (`late`: so viele Tage zu spät) */
function grown(type: QuizType, grades: Grade4[], start = NOW - 400 * DAY, late = 0): CardRecord {
  let c: CardRecord | undefined
  let at = start
  for (const g of grades) {
    c = rate(c, type, g, at)
    at = new Date(c.fsrs.due).getTime() + late * DAY
  }
  return c!
}

/** dieselbe Karte, zeitlich so verschoben, dass sie genau zum Zeitpunkt `at` fällig ist */
function dueAt(c: CardRecord, at: number): CardRecord {
  const shift = at - new Date(c.fsrs.due).getTime()
  const last = new Date(c.fsrs.last_review!).getTime() + shift
  return { ...c, fsrs: { ...c.fsrs, due: new Date(at), last_review: new Date(last) } }
}

/** leere Karte vom Kennenlernen */
function fresh(type: QuizType, at = NOW - DAY): CardRecord {
  return { id: `你#${type}`, wordKey: '你', type, fsrs: createEmptyCard(new Date(at)), createdAt: at }
}

/** Mittag des Tages, der `k` Kalendertage nach `t` liegt (Gerätezeit) */
function noonAfter(t: number, k: number): number {
  const d = new Date(t)
  d.setHours(12, 0, 0, 0)
  d.setDate(d.getDate() + k)
  return d.getTime()
}

describe('rated: die Karte nach einer Bewertung, wie rateCard sie speichert', () => {
  it('neue Karte: planbar ab dem nächsten Tag, mit Bewertung und Zeitpunkt', () => {
    const c = rate(undefined, 'meaning', 3, NOW)
    expect(c.fsrs.state).toBe(State.Review)
    expect(c.fsrs.scheduled_days).toBe(2)
    expect(c.grade).toBe(3)
    expect(c.createdAt).toBe(NOW)
    expect(new Date(c.fsrs.last_review!).getTime()).toBe(NOW)
    expect(c.clean).toBeUndefined()
  })

  it('behält den Zeitpunkt des Kennenlernens', () => {
    const intro = fresh('meaning', NOW - 3 * DAY)
    expect(rate(intro, 'meaning', 3, NOW).createdAt).toBe(NOW - 3 * DAY)
  })

  it('Schreiben: `clean` nur fehlerfrei mit Gut oder Leicht', () => {
    expect(rate(undefined, 'write', 3, NOW, true).clean).toBe(true)
    expect(rate(undefined, 'write', 4, NOW, true).clean).toBe(true)
    expect(rate(undefined, 'write', 3, NOW, false).clean).toBe(false)
    expect(rate(undefined, 'write', 2, NOW, true).clean).toBe(false)
    expect(rate(undefined, 'write', 1, NOW, true).clean).toBe(false)
  })

  it('Übung lässt eine bewertete Karte, wie sie ist, plant aber eine noch nie bewertete', () => {
    const known = grown('write', [3, 3])
    expect(rated({ existing: known, id: known.id, wordKey: '你', type: 'write', grade: 4, at: new Date(NOW), practice: true, flawless: true })).toBeUndefined()
    const intro = fresh('write')
    const first = rated({ existing: intro, id: intro.id, wordKey: '你', type: 'write', grade: 3, at: new Date(NOW), practice: true, flawless: true })
    expect(first?.fsrs.state).toBe(State.Review)
    expect(rated({ existing: undefined, id: intro.id, wordKey: '你', type: 'write', grade: 3, at: new Date(NOW), practice: true, flawless: true })).toBeDefined()
  })

  it('zum selben Zeitpunkt immer dieselbe Karte, Streuung eingeschlossen', () => {
    const mature = grown('write', [3, 3, 3, 3])
    for (const g of [2, 3, 4] as const) {
      const a = rate(mature, 'write', g, NOW)
      const b = rate(mature, 'write', g, NOW)
      expect(b.fsrs).toEqual(a.fsrs)
    }
  })

  it('zu einem anderen Zeitpunkt streut FSRS anders: deshalb bewertet die Runde zum Zeitpunkt der Zeile', () => {
    const mature = grown('write', [3, 3, 3, 3])
    expect(mature.fsrs.scheduled_days).toBeGreaterThan(20)
    const dues = new Set<number>()
    for (let ms = 0; ms < 200; ms++) dues.add(new Date(rate(mature, 'write', 3, NOW + ms).fsrs.due).getTime() - ms)
    expect(dues.size).toBeGreaterThan(1)
  })
})

describe('comeback: wann die Karte nach der Bewertung wiederkommt', () => {
  const input = (card: CardRecord | undefined, type: QuizType, o: Partial<ComebackInput> = {}): ComebackInput => ({
    card,
    type,
    at: NOW,
    practice: false,
    ...o,
  })

  it('nach „Nochmal“ gleich, in dieser Runde (auch in der Wiederholung)', () => {
    expect(comeback(input(undefined, 'write'), 1)).toBe('soon')
    expect(comeback(input(grown('write', [3, 3, 3]), 'write'), 1)).toBe('soon')
    expect(comeback(input(grown('write', [3, 3, 3]), 'write', { practice: true }), 1)).toBe('soon')
  })

  it('neues Wort: Schwer morgen, Gut in zwei Tagen, Leicht in gut einer Woche', () => {
    const o = input(fresh('meaning'), 'meaning')
    expect(comeback(o, 2)).toBe(1)
    expect(comeback(o, 3)).toBe(2)
    const easy = comeback(o, 4) as number
    expect(easy).toBeGreaterThanOrEqual(6)
    expect(easy).toBeLessThanOrEqual(10)
  })

  it('genau der Tag, den die gespeicherte Karte bekommt', () => {
    const mature = grown('meaning', [3, 3, 4, 3])
    for (const g of [2, 3, 4] as const) {
      const saved = rate(mature, 'meaning', g, NOW)
      expect(comeback(input(mature, 'meaning'), g)).toBe(dayDiff(NOW, new Date(saved.fsrs.due).getTime()))
    }
  })

  it('„Schwer“ nach dem halben Abstand seit der letzten Bewertung', () => {
    const c = grown('meaning', [3, 3, 3, 3])
    const last = NOW - 20 * DAY
    const card: CardRecord = { ...c, fsrs: { ...c.fsrs, last_review: new Date(last), due: new Date(NOW) } }
    expect(comeback(input(card, 'meaning'), 2)).toBe(10)
  })

  it('in der Wiederholung nach „Nochmal“ bleibt der Termin der ersten Antwort, egal wie bewertet', () => {
    const first = rate(grown('write', [3, 3, 3]), 'write', 1, NOW - 60_000)
    const o = input(first, 'write', { practice: true })
    const days = dayDiff(NOW, new Date(first.fsrs.due).getTime())
    expect(days).toBeGreaterThanOrEqual(1)
    expect([2, 3, 4].map((g) => comeback(o, g as Grade4))).toEqual([days, days, days])
  })

  it('Töne und Pinyin nach fehlerfreiem Schreiben später (dueOf), die Bedeutung nicht', () => {
    const write = rate(grown('write', [3, 3, 3]), 'write', 3, NOW - 2 * DAY)
    expect(write.clean).toBe(true)
    for (const type of ['tone', 'pinyin'] as const) {
      // jung genug, dass auch der spätere Termin unter der Höchstgrenze von einem Jahr bleibt
      const card = dueAt(grown(type, [3, 3]), NOW)
      const plain = comeback(input(card, type), 3) as number
      const credited = comeback(input(card, type, { write }), 3) as number
      const saved = rate(card, type, 3, NOW)
      const stretched = Math.min(intervalAt(saved.fsrs.stability, CREDIT_RETENTION), Math.round(saved.fsrs.scheduled_days * CREDIT_GROWTH))
      expect(credited).toBe(Math.max(plain, stretched))
      expect(credited / plain).toBeGreaterThan(1.2)
      expect(credited / plain).toBeLessThanOrEqual(CREDIT_GROWTH + 0.05)
    }
    const meaning = grown('meaning', [3, 3, 3])
    expect(comeback(input(meaning, 'meaning', { write }), 3)).toBe(comeback(input(meaning, 'meaning'), 3))
    // nach „Schwer“ keine Gutschrift (sonst hebelte sie die Halbierung aus)
    const tone = grown('tone', [3, 3, 3])
    expect(comeback(input(tone, 'tone', { write }), 2)).toBe(comeback(input(tone, 'tone'), 2))
  })

  it('Zeitumstellung im Frühjahr: 24 Stunden nach 23:30 Uhr ist übermorgen 0:30 Uhr', () => {
    const at = new Date('2027-03-27T23:30:00+01:00').getTime()
    const o = input(fresh('meaning', at - DAY), 'meaning', { at })
    expect(comeback(o, 2)).toBe(2)
  })

  it('Zeitumstellung im Herbst: kurz nach Mitternacht bewertet, frühestens morgen wieder', () => {
    const at = new Date('2027-10-31T00:30:00+02:00').getTime()
    const o = input(fresh('meaning', at - DAY), 'meaning', { at })
    const saved = rate(o.card, 'meaning', 2, at)
    expect(dayDiff(at, new Date(saved.fsrs.due).getTime())).toBe(0)
    expect(comeback(o, 2)).toBe(1)
  })

  it('stimmt mit dem Plan überein: an genau diesem Tag zum ersten Mal wieder fällig (isDue)', () => {
    const rand = makeRng(20261205)
    const types: QuizType[] = ['write', 'meaning', 'tone', 'pinyin']
    // Zeitpunkte über ein Jahr, auch an den Tagen der Zeitumstellung und kurz vor und nach Mitternacht
    const times = [
      new Date('2027-03-27T23:30:00+01:00').getTime(),
      new Date('2027-03-28T01:59:00+01:00').getTime(),
      new Date('2027-10-30T23:45:00+02:00').getTime(),
      new Date('2027-10-31T00:30:00+02:00').getTime(),
      new Date('2026-12-31T23:59:30+01:00').getTime(),
      ...Array.from({ length: 40 }, () => NOW + Math.floor(rand() * 365 * DAY)),
    ]
    let checked = 0
    for (const at of times) {
      for (const type of types) {
        const history = Array.from({ length: Math.floor(rand() * 6) }, () => (1 + Math.floor(rand() * 4)) as Grade4)
        const card = history.length ? grown(type, history, at - 500 * DAY, Math.floor(rand() * 5)) : fresh(type, at - DAY)
        // Bewertung frühestens nach der letzten, gern auch zu früh oder viel zu spät
        const last = card.fsrs.last_review ? new Date(card.fsrs.last_review).getTime() : -Infinity
        if (last >= at) continue
        const write = rand() < 0.5 ? rate(grown('write', [3, 3]), 'write', 3, Math.min(at, NOW) - DAY, rand() < 0.7) : undefined
        // Übung: die Wiederholung nach einem „Nochmal“ kurz vorher (am selben Tag)
        const missed = startOfDay(at - 60_000) === startOfDay(at) ? rate(card, type, 1, at - 60_000) : undefined
        for (const practice of [false, true]) {
          const before = practice ? missed : card
          if (!before) continue
          for (const g of [2, 3, 4] as const) {
            const o = input(before, type, { at, practice, write })
            const c = comeback(o, g) as number
            const next = rated({ existing: before, id: before.id, wordKey: '你', type, grade: g, at: new Date(at), practice, flawless: true }) ?? before
            expect(new Date(next.fsrs.last_review!).getTime()).toBeGreaterThanOrEqual(startOfDay(at))
            expect(c).toBeGreaterThanOrEqual(1)
            expect(isDue(next, at, undefined, write)).toBe(false)
            for (let k = 1; k < c; k++) expect(isDue(next, noonAfter(at, k), undefined, write), `${type} ${g} Tag ${k} von ${c}`).toBe(false)
            expect(isDue(next, noonAfter(at, c), undefined, write), `${type} ${g} Tag ${c}`).toBe(true)
            expect(dueOf(next, write)).toBeGreaterThan(at)
            checked++
          }
        }
      }
    }
    expect(checked).toBeGreaterThan(500)
  })

  it('comebacks: alle vier Tasten', () => {
    const o = input(fresh('write'), 'write')
    const all = comebacks(o)
    expect(Object.keys(all).map(Number)).toEqual([...GRADES])
    for (const g of GRADES) expect(all[g]).toBe(comeback(o, g))
  })
})

describe('comebackShort und comebackLong: die Zeile unter den Tasten', () => {
  const cases: [Comeback, string, string][] = [
    ['soon', 'gleich', 'kommt gleich wieder'],
    [0, 'heute', 'kommt heute wieder'],
    [1, 'morgen', 'kommt morgen wieder'],
    [2, '2 Tage', 'kommt in 2 Tagen wieder'],
    [30, '30 Tage', 'kommt in 30 Tagen wieder'],
    [31, '1 Monat', 'kommt in einem Monat wieder'],
    [38, '1 Monat', 'kommt in einem Monat wieder'],
    [46, '1,5 Monate', 'kommt in 1,5 Monaten wieder'],
    [61, '2 Monate', 'kommt in 2 Monaten wieder'],
    [100, '3,5 Monate', 'kommt in 3,5 Monaten wieder'],
    [290, '9,5 Monate', 'kommt in 9,5 Monaten wieder'],
    [305, '10 Monate', 'kommt in 10 Monaten wieder'],
    [350, '11 Monate', 'kommt in 11 Monaten wieder'],
    [358, '1 Jahr', 'kommt in einem Jahr wieder'],
    [365, '1 Jahr', 'kommt in einem Jahr wieder'],
  ]
  it.each(cases)('%s', (c, short, long) => {
    expect(comebackShort(c)).toBe(short)
    expect(comebackLong(c)).toBe(long)
  })

  it('passt unter eine der vier Tasten (höchstens 10 Zeichen)', () => {
    for (let d = 0; d <= 365; d++) expect(comebackShort(d).length).toBeLessThanOrEqual(10)
  })
})

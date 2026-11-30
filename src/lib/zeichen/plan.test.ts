import { createEmptyCard, fsrs, Rating, State } from 'ts-fsrs'
import { describe, expect, it } from 'vitest'
import { makeRng } from '../rng'
import { wordKey, type Word } from '../types'
import { cardId, dailyCounts, isDue, NEXT_SHOWN, overviewOf, planSession, SECURE_DAYS, toneQuizPossible, typesFor, uniteWords } from './plan'
import type { CardRecord, QuizType } from './types'

const ALL: Record<QuizType, boolean> = { write: true, pinyin: true, tone: true, meaning: true }
const NOW = new Date('2026-11-30T09:00:00+01:00').getTime()
const DAY = 24 * 60 * 60 * 1000

const ni: Word = { s: '你', n: 'ni3', m: 'du' }
const hao: Word = { s: '好', n: 'hao3', m: 'gut' }
const nihao: Word = { s: '你好', n: 'ni3 hao3', m: 'hallo' }
const er: Word = { s: '哪儿', n: 'na3 r5', m: 'wo' }

function record(w: Word, type: QuizType, due: number, state: State): CardRecord {
  const fsrsCard = { ...createEmptyCard(new Date(NOW - 10 * DAY)), due: new Date(due), state }
  return { id: cardId(wordKey(w), type), wordKey: wordKey(w), type, fsrs: fsrsCard, createdAt: NOW - 10 * DAY }
}

describe('isDue', () => {
  it('Wiederholungen sind ab ihrem Fälligkeitstag fällig, auch später am Tag', () => {
    const tonight = NOW + 10 * 60 * 60 * 1000 // 19 Uhr
    expect(isDue(record(ni, 'write', tonight, State.Review), NOW)).toBe(true)
    expect(isDue(record(ni, 'write', NOW + DAY, State.Review), NOW)).toBe(false)
  })

  it('Karten in der Lernphase erst ab ihrer genauen Zeit', () => {
    expect(isDue(record(ni, 'write', NOW + 10 * 60 * 1000, State.Learning), NOW)).toBe(false)
    expect(isDue(record(ni, 'write', NOW - 1, State.Relearning), NOW)).toBe(true)
  })

  it('verträgt Fälligkeiten als Text (aus einer Kopie)', () => {
    const c = record(ni, 'write', NOW - DAY, State.Review)
    const copy = JSON.parse(JSON.stringify(c)) as CardRecord
    expect(isDue(copy, NOW)).toBe(true)
  })

  it('rechnet mit Karten, die ts-fsrs selbst geplant hat', () => {
    const f = fsrs({ enable_fuzz: false })
    const first = f.next(createEmptyCard(new Date(NOW)), new Date(NOW), Rating.Good).card
    const rec: CardRecord = { id: 'x', wordKey: 'x', type: 'write', fsrs: first, createdAt: NOW }
    expect(isDue(rec, NOW)).toBe(false)
    expect(isDue(rec, NOW + 2 * DAY)).toBe(true)
  })
})

describe('Abfragearten', () => {
  it('Ton-Abfrage nur, wenn jede Silbe zu einem Zeichen gehört', () => {
    expect(toneQuizPossible(nihao)).toBe(true)
    expect(toneQuizPossible({ s: '你好', n: 'ni3', m: '' })).toBe(false)
    expect(toneQuizPossible({ s: '你', n: '', m: '' })).toBe(false)
  })

  it('lässt ausgeschaltete und unmögliche Arten weg', () => {
    expect(typesFor(nihao, ALL)).toEqual(['write', 'pinyin', 'tone', 'meaning'])
    expect(typesFor(nihao, { ...ALL, pinyin: false })).toEqual(['write', 'tone', 'meaning'])
    expect(typesFor({ s: '你', n: '', m: 'du' }, ALL)).toEqual(['write', 'meaning'])
  })

  it('fragt Erhua als eigene Silbe nicht ab, das Wort aber schon', () => {
    // 哪儿 hat zwei Zeichen und zwei Silben (na3 r5)
    expect(typesFor(er, ALL)).toContain('tone')
  })
})

describe('uniteWords', () => {
  it('nimmt jedes Wort einmal, in der Reihenfolge der Decks', () => {
    expect(uniteWords([[ni, hao], [hao, nihao]]).map((x) => x.s)).toEqual(['你', '好', '你好'])
  })
})

describe('Überblick und Übungsrunde', () => {
  const cards = new Map<string, CardRecord>()
  for (const t of ['write', 'pinyin', 'tone', 'meaning'] as QuizType[]) {
    const c = record(ni, t, t === 'write' ? NOW - DAY : NOW + 3 * DAY, State.Review)
    cards.set(c.id, c)
  }
  const words = [ni, hao, nihao]

  it('zählt fällige Karten, neue Wörter und gelernte Wörter', () => {
    const ov = overviewOf(words, cards, { enabled: ALL, newLimit: 1, now: NOW })
    expect(ov).toEqual({ due: 1, newToday: 1, learned: 1, secure: 0, total: 3, next: [hao] })
    expect(overviewOf(words, cards, { enabled: ALL, newLimit: 0, now: NOW }).newToday).toBe(0)
    expect(overviewOf(words, cards, { enabled: ALL, newLimit: Infinity, now: NOW }).newToday).toBe(2)
  })

  it('zeigt als Nächstes die neuen Wörter von heute in ihrer Reihenfolge, höchstens NEXT_SHOWN', () => {
    expect(overviewOf(words, cards, { enabled: ALL, newLimit: 2, now: NOW }).next).toEqual([hao, nihao])
    expect(overviewOf(words, cards, { enabled: ALL, newLimit: 0, now: NOW }).next).toEqual([])
    const many = Array.from({ length: 20 }, (_, i): Word => ({ s: String.fromCodePoint(0x4e00 + i), n: 'yi1', m: String(i) }))
    expect(overviewOf(many, cards, { enabled: ALL, newLimit: Infinity, now: NOW }).next).toHaveLength(NEXT_SHOWN)
  })

  it('zählt ein Wort als sicher, wenn jede eingeschaltete Abfrageart stabil in der Wiederholung ist', () => {
    const stable = (w: Word, t: QuizType, stability: number, state: State = State.Review): CardRecord => {
      const c = record(w, t, NOW + 30 * DAY, state)
      return { ...c, fsrs: { ...c.fsrs, stability } }
    }
    const all = (stability: number, skip?: QuizType, state?: State) =>
      new Map(
        (['write', 'pinyin', 'tone', 'meaning'] as QuizType[])
          .filter((t) => t !== skip)
          .map((t) => [cardId(wordKey(hao), t), stable(hao, t, t === 'tone' ? stability : SECURE_DAYS + 5, state)]),
      )
    const secure = (m: Map<string, CardRecord>, enabled = ALL) => overviewOf([hao], m, { enabled, newLimit: 0, now: NOW }).secure
    expect(secure(all(SECURE_DAYS))).toBe(1)
    expect(secure(all(SECURE_DAYS - 1))).toBe(0)
    // eine Abfrageart ohne Karte (etwa später eingeschaltet): noch nicht sicher
    expect(secure(all(SECURE_DAYS, 'pinyin'))).toBe(0)
    // ausgeschaltet zählt sie nicht
    expect(secure(all(SECURE_DAYS, 'pinyin'), { ...ALL, pinyin: false })).toBe(1)
    // vergessen und neu gelernt: wackelt wieder
    expect(secure(all(SECURE_DAYS + 10, undefined, State.Relearning))).toBe(0)
  })

  it('„Markiert“ übt alle Karten, auch nicht fällige', () => {
    expect(overviewOf([ni], cards, { enabled: ALL, newLimit: 0, everything: true, now: NOW }).due).toBe(4)
  })

  it('plant fällige Karten und so viele neue Wörter, wie das Limit erlaubt', () => {
    const items = planSession(words, cards, { enabled: ALL, newLimit: 1, now: NOW }, makeRng(3))
    const learn = items.filter((x) => x.kind === 'learn')
    expect(learn.map((x) => x.word.s)).toEqual(['好'])
    // 你: nur die fällige Schreib-Karte; 好: Kennenlernen und vier Abfragen
    expect(items.filter((x) => x.word.s === '你')).toEqual([{ kind: 'quiz', word: ni, type: 'write' }])
    expect(items.filter((x) => x.word.s === '好' && x.kind === 'quiz')).toHaveLength(4)
  })

  it('Karten ausgeschalteter Abfragearten kommen nicht dran', () => {
    const items = planSession([ni], cards, { enabled: { ...ALL, write: false }, newLimit: 0, now: NOW })
    expect(items).toEqual([])
  })
})

describe('dailyCounts', () => {
  // Montag, 30.11.2026, 9 Uhr in Gerätezeit (die Tage zählen in Gerätezeit, die Zeitzone der Tests ist beliebig)
  const MONDAY = new Date(2026, 10, 30, 9).getTime()

  it('zählt Antworten je Tag der letzten Woche, ältester Tag zuerst, mit Wochentag', () => {
    const at = (daysAgo: number, hour: number) => {
      return new Date(2026, 10, 30 - daysAgo, hour).getTime()
    }
    const days = dailyCounts([at(0, 8), at(0, 23), at(1, 0), at(6, 12), at(7, 23), MONDAY + DAY], MONDAY)
    expect(days).toHaveLength(7)
    expect(days.map((d) => d.count)).toEqual([1, 0, 0, 0, 0, 1, 2])
    expect(days.map((d) => d.weekday)).toEqual(['Di', 'Mi', 'Do', 'Fr', 'Sa', 'So', 'Mo'])
    expect(days[6].day).toBe('2026-11-30')
  })

  it('kennt die Zahl der Tage', () => {
    expect(dailyCounts([], MONDAY, 3).map((d) => d.day)).toEqual(['2026-11-28', '2026-11-29', '2026-11-30'])
  })
})

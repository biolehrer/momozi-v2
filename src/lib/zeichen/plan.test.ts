import { createEmptyCard, fsrs, Rating, State } from 'ts-fsrs'
import { describe, expect, it } from 'vitest'
import { makeRng } from '../rng'
import { wordKey, type Word } from '../types'
import { cardId, isDue, overviewOf, planSession, toneQuizPossible, typesFor, uniteWords } from './plan'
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
    expect(ov).toEqual({ due: 1, newToday: 1, learned: 1, total: 3 })
    expect(overviewOf(words, cards, { enabled: ALL, newLimit: 0, now: NOW }).newToday).toBe(0)
    expect(overviewOf(words, cards, { enabled: ALL, newLimit: Infinity, now: NOW }).newToday).toBe(2)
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

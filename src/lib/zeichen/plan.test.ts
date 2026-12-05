import { createEmptyCard, fsrs, Rating, State } from 'ts-fsrs'
import { describe, expect, it } from 'vitest'
import { makeRng } from '../rng'
import { wordKey, type Word } from '../types'
import { cardId, dayString, isDue, mixNew, NEXT_SHOWN, overviewOf, planPathRound, planSession, SECURE_DAYS, toneQuizPossible, typesFor, uniteWords } from './plan'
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

describe('mixNew (neue Wörter gemischt)', () => {
  const list = Array.from({ length: 40 }, (_, i): Word => ({ s: String.fromCodePoint(0x4e00 + i), n: 'yi1', m: String(i) }))

  it('mischt die Liste, behält jedes Wort genau einmal', () => {
    const out = mixNew(list, '2026-12-05')
    expect(out).not.toEqual(list)
    expect([...out].sort((a, b) => Number(a.m) - Number(b.m))).toEqual(list)
  })

  it('ist am selben Tag gleich, am nächsten Tag anders', () => {
    expect(mixNew(list, '2026-12-05')).toEqual(mixNew([...list].reverse(), '2026-12-05'))
    expect(mixNew(list, '2026-12-06')).not.toEqual(mixNew(list, '2026-12-05'))
  })

  it('ein gelerntes Wort verschiebt die übrigen nicht', () => {
    const out = mixNew(list, '2026-12-05')
    expect(mixNew(list.filter((w) => w !== out[0]), '2026-12-05')).toEqual(out.slice(1))
  })

  it('beginnt nicht mit einem Block aus dem Listenanfang', () => {
    const first = mixNew(list, '2026-12-05').slice(0, 8).map((w) => list.indexOf(w))
    expect(first.filter((i) => i < 8).length).toBeLessThan(5)
  })
})

describe('Überblick und Übungsrunde', () => {
  const cards = new Map<string, CardRecord>()
  for (const t of ['write', 'pinyin', 'tone', 'meaning'] as QuizType[]) {
    const c = record(ni, t, t === 'write' ? NOW - DAY : NOW + 3 * DAY, State.Review)
    cards.set(c.id, c)
  }
  const words = [ni, hao, nihao]
  // die neuen Wörter 好 und 你好 in der gemischten Reihenfolge dieses Tages
  const mixed = mixNew([hao, nihao], dayString(new Date(NOW)))

  it('zählt fällige Karten, neue Wörter und gelernte Wörter', () => {
    const ov = overviewOf(words, cards, { enabled: ALL, newLimit: 1, now: NOW })
    expect(ov).toEqual({ due: 1, newToday: 1, learned: 1, secure: 0, total: 3, next: [mixed[0]] })
    expect(overviewOf(words, cards, { enabled: ALL, newLimit: 0, now: NOW }).newToday).toBe(0)
    expect(overviewOf(words, cards, { enabled: ALL, newLimit: Infinity, now: NOW }).newToday).toBe(2)
  })

  it('zeigt als Nächstes die neuen Wörter von heute in ihrer Reihenfolge, höchstens NEXT_SHOWN', () => {
    expect(overviewOf(words, cards, { enabled: ALL, newLimit: 2, now: NOW }).next).toEqual(mixed)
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
    expect(learn.map((x) => x.word)).toEqual([mixed[0]])
    // 你: nur die fällige Schreib-Karte; das neue Wort: Kennenlernen und jede Abfrage, die es hat
    expect(items.filter((x) => x.word.s === '你')).toEqual([{ kind: 'quiz', word: ni, type: 'write' }])
    expect(items.filter((x) => x.word === mixed[0] && x.kind === 'quiz')).toHaveLength(typesFor(mixed[0], ALL).length)
  })

  it('Karten ausgeschalteter Abfragearten kommen nicht dran', () => {
    const items = planSession([ni], cards, { enabled: { ...ALL, write: false }, newLimit: 0, now: NOW })
    expect(items).toEqual([])
  })
})

describe('planPathRound (Zeichen-Knoten im Lernpfad)', () => {
  const rng = () => makeRng(7)
  const kinds = (items: ReturnType<typeof planPathRound>, w: Word) =>
    items.filter((x) => x.word.s === w.s).map((x) => (x.kind === 'learn' ? 'learn' : x.type))

  it('höchstens drei neue Wörter am Stück: Gruppen werden abgefragt, bevor die nächsten kommen', () => {
    const words = ['一', '二', '三', '四', '五'].map((s): Word => ({ s, n: 'yi1', m: s }))
    const items = planPathRound(words, new Map(), { enabled: ALL, now: NOW }, rng())
    expect(items.slice(0, 2).map((x) => x.kind)).toEqual(['learn', 'learn'])
    expect(items[2].kind).toBe('quiz')
    expect(items.filter((x) => x.kind === 'learn').map((x) => x.word.s)).toEqual(['一', '二', '三', '四', '五'])
    expect(items).toHaveLength(30)
  })

  it('neues Wort: kennenlernen, jede Abfrageart und ein zweites Mal schreiben, Kennenlernen zuerst', () => {
    const items = planPathRound([ni, hao], new Map(), { enabled: ALL, now: NOW }, rng())
    for (const w of [ni, hao]) {
      expect(kinds(items, w).sort()).toEqual(['learn', 'meaning', 'pinyin', 'tone', 'write', 'write'])
      const first = items.findIndex((x) => x.word.s === w.s)
      expect(items[first].kind).toBe('learn')
    }
  })

  it('schreiben ist immer dabei, auch wenn es unter „Zeichen üben“ aus ist', () => {
    const items = planPathRound([ni], new Map(), { enabled: { ...ALL, write: false, tone: false }, now: NOW }, rng())
    expect(kinds(items, ni).sort()).toEqual(['learn', 'meaning', 'pinyin', 'write', 'write'])
  })

  it('schon eingeführtes Wort: einmal schreiben, dazu was sonst fällig ist, ohne Kennenlernen', () => {
    const cards = new Map(
      [
        record(ni, 'write', NOW + 5 * DAY, State.Review),
        record(ni, 'pinyin', NOW - DAY, State.Review),
        record(ni, 'tone', NOW + 5 * DAY, State.Review),
        record(ni, 'meaning', NOW + 5 * DAY, State.Review),
      ].map((c) => [c.id, c]),
    )
    const items = planPathRound([ni], cards, { enabled: ALL, now: NOW }, rng())
    expect(kinds(items, ni).sort()).toEqual(['pinyin', 'write'])
  })

  it('ohne Wörter keine Karten', () => {
    expect(planPathRound([], new Map(), { enabled: ALL, now: NOW })).toEqual([])
  })
})

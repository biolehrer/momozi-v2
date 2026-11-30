// Was heute unter „Zeichen üben“ dran ist (aus Momozì, lib/srs.ts): fällige Karten und neue Wörter der gewählten
// Decks. Reine Rechenlogik ohne Datenbank und Svelte-Zustand (Tests: plan.test.ts); lib/zeichen/srs.ts holt die Karten
// aus der Datenbank und ruft diese Funktionen auf.
import { State } from 'ts-fsrs'
import { tonesOf } from '../pinyin.ts'
import { wordKey, type Word } from '../types.ts'
import { orderSession, type DueCard } from './order.ts'
import { QUIZ_TYPES, type CardRecord, type QuizType, type SessionItem } from './types.ts'

export function cardId(key: string, type: QuizType): string {
  return `${key}#${type}`
}

/** Tag als „JJJJ-MM-TT“ in Gerätezeit (Tageszähler für neue Wörter, offene Runde von heute) */
export function dayString(d = new Date()): string {
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`
}

/** Ende des Tages (Gerätezeit) in ms */
export function endOfDay(now: number): number {
  const d = new Date(now)
  d.setHours(23, 59, 59, 999)
  return d.getTime()
}

/**
 * Fällig? Wiederholungen (Tagesabstände) zählen ab ihrem Fälligkeitstag, Karten in der Lernphase (Minutenabstände)
 * erst ab ihrer genauen Zeit – sonst zählte eine Karte „in 10 Minuten“ den ganzen Tag als fällig.
 */
export function isDue(c: CardRecord | undefined, now: number, end = endOfDay(now)): boolean {
  if (!c) return true
  const due = new Date(c.fsrs.due).getTime()
  return c.fsrs.state === State.Review ? due <= end : due <= now
}

/** Ton-Abfrage nur, wenn jede Silbe zu einem Zeichen gehört und mindestens ein Ton bekannt ist */
export function toneQuizPossible(w: Word): boolean {
  if (!w.n) return false
  const t = tonesOf(w.n)
  return t.length === [...w.s].length && t.some((x) => x !== null)
}

/** Abfragearten, die für dieses Wort eingeschaltet und möglich sind */
export function typesFor(w: Word, enabled: Record<QuizType, boolean>): QuizType[] {
  return QUIZ_TYPES.filter((t) => {
    if (!enabled[t]) return false
    if (t === 'tone') return toneQuizPossible(w)
    if (t === 'pinyin') return !!w.n
    return true
  })
}

/** Wörter mehrerer Decks ohne Doppelte, in der Reihenfolge der Decks */
export function uniteWords(lists: Iterable<readonly Word[]>): Word[] {
  const out: Word[] = []
  const seen = new Set<string>()
  for (const list of lists) {
    for (const w of list) {
      const k = wordKey(w)
      if (seen.has(k)) continue
      seen.add(k)
      out.push(w)
    }
  }
  return out
}

export interface PlanOptions {
  enabled: Record<QuizType, boolean>
  /** so viele neue Wörter kommen dazu (Tageslimit abzüglich der heute schon eingeführten; Infinity für ein Deck) */
  newLimit: number
  /** alle Karten üben, auch nicht fällige (Deck „Markiert“) */
  everything?: boolean
  now: number
}

export interface Overview {
  /** fällige Karten */
  due: number
  /** neue Wörter, die heute noch kommen */
  newToday: number
  /** schon eingeführte Wörter */
  learned: number
  total: number
}

/** Fällige Karten und neue Wörter; ausgeblendete Wörter sind vorher herausgefiltert */
function collect(words: readonly Word[], cards: ReadonlyMap<string, CardRecord>, o: PlanOptions) {
  const end = endOfDay(o.now)
  const due: DueCard[] = []
  const fresh: Word[] = []
  for (const w of words) {
    const k = wordKey(w)
    const types = typesFor(w, o.enabled)
    const existing = types.map((t) => cards.get(cardId(k, t)))
    if (existing.every((c) => !c)) {
      fresh.push(w)
      continue
    }
    types.forEach((type, i) => {
      const c = existing[i]
      if (o.everything || isDue(c, o.now, end)) {
        due.push({ item: { kind: 'quiz', word: w, type }, at: c ? new Date(c.fsrs.due).getTime() : 0 })
      }
    })
  }
  return { due, fresh }
}

/** Überblick: fällige Karten, neue Wörter für heute, gelernte Wörter */
export function overviewOf(words: readonly Word[], cards: ReadonlyMap<string, CardRecord>, o: PlanOptions): Overview {
  const { due, fresh } = collect(words, cards, o)
  return {
    due: due.length,
    newToday: Math.max(0, Math.min(fresh.length, o.newLimit)),
    learned: words.length - fresh.length,
    total: words.length,
  }
}

/** Karten einer Übungsrunde: fällige zuerst nach Fälligkeit, neue Wörter dazwischen (orderSession) */
export function planSession(
  words: readonly Word[],
  cards: ReadonlyMap<string, CardRecord>,
  o: PlanOptions,
  rand: () => number = Math.random,
): SessionItem[] {
  const { due, fresh } = collect(words, cards, o)
  const limit = Math.max(0, o.newLimit)
  return orderSession(
    due,
    fresh.slice(0, limit).map((word) => ({ word, types: typesFor(word, o.enabled) })),
    rand,
  )
}

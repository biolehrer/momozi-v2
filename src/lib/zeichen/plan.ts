// Was heute unter „Zeichen üben“ dran ist (aus Momozì, lib/srs.ts): fällige Karten und neue Wörter der gewählten
// Decks, dazu die Runde eines Zeichen-Knotens im Lernpfad (planPathRound). Reine Rechenlogik ohne Datenbank und
// Svelte-Zustand (Tests: plan.test.ts); lib/zeichen/srs.ts holt die Karten aus der Datenbank und ruft diese Funktionen
// auf.
import { State } from 'ts-fsrs'
import { tonesOf } from '../pinyin.ts'
import { seedFrom } from '../rng.ts'
import { wordKey, type Word } from '../types.ts'
import { orderPathRound, orderSession, type DueCard, type PathFresh } from './order.ts'
import { QUIZ_TYPES, type CardRecord, type QuizType, type SessionItem } from './types.ts'

export function cardId(key: string, type: QuizType): string {
  return `${key}#${type}`
}

/** Ab so vielen Tagen Stabilität (FSRS: Abstand, nach dem man die Karte noch zu 90 % weiß) gilt eine Karte als sicher */
export const SECURE_DAYS = 21

/** so viele der neuen Wörter von heute zeigt der Überblick („Als Nächstes“) */
export const NEXT_SHOWN = 8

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

/**
 * Neue Wörter gemischt statt in Listenreihenfolge (sonst kämen in HSK 1 erst 爱, 八, 爸爸 … und in eigenen Decks alles
 * von oben nach unten). Jedes Wort bekommt aus Tag und Schlüssel einen festen Platz: Der Überblick („Als Nächstes“)
 * und die Runde zeigen am selben Tag dieselben Wörter in derselben Reihenfolge, und ein gelerntes Wort verschiebt die
 * übrigen nicht. Am nächsten Tag ist neu gemischt.
 */
export function mixNew(words: readonly Word[], day: string): Word[] {
  const rank = new Map(words.map((w) => [w, seedFrom(`${day}|${wordKey(w)}`)]))
  return [...words].sort((a, b) => rank.get(a)! - rank.get(b)! || (wordKey(a) < wordKey(b) ? -1 : 1))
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
  /** davon sicher: jede Abfrageart in der Wiederholung mit mindestens SECURE_DAYS Tagen Stabilität */
  secure: number
  total: number
  /** die ersten der neuen Wörter von heute, in der Reihenfolge, in der sie kommen (höchstens NEXT_SHOWN) */
  next: Word[]
}

/** Sicher gelernt: Für jede eingeschaltete Abfrageart gibt es eine Karte, und keine wackelt mehr */
function isSecure(cards: readonly (CardRecord | undefined)[]): boolean {
  return cards.length > 0 && cards.every((c) => !!c && c.fsrs.state === State.Review && c.fsrs.stability >= SECURE_DAYS)
}

/** Fällige Karten und neue Wörter (gemischt, mixNew); ausgeblendete Wörter sind vorher herausgefiltert */
function collect(words: readonly Word[], cards: ReadonlyMap<string, CardRecord>, o: PlanOptions) {
  const end = endOfDay(o.now)
  const due: DueCard[] = []
  const fresh: Word[] = []
  let secure = 0
  for (const w of words) {
    const k = wordKey(w)
    const types = typesFor(w, o.enabled)
    const existing = types.map((t) => cards.get(cardId(k, t)))
    if (existing.every((c) => !c)) {
      fresh.push(w)
      continue
    }
    if (isSecure(existing)) secure++
    types.forEach((type, i) => {
      const c = existing[i]
      if (o.everything || isDue(c, o.now, end)) {
        due.push({ item: { kind: 'quiz', word: w, type }, at: c ? new Date(c.fsrs.due).getTime() : 0 })
      }
    })
  }
  return { due, fresh: mixNew(fresh, dayString(new Date(o.now))), secure }
}

/** Überblick: fällige Karten, neue Wörter für heute, gelernte Wörter */
export function overviewOf(words: readonly Word[], cards: ReadonlyMap<string, CardRecord>, o: PlanOptions): Overview {
  const { due, fresh, secure } = collect(words, cards, o)
  const newToday = Math.max(0, Math.min(fresh.length, o.newLimit))
  return {
    due: due.length,
    newToday,
    learned: words.length - fresh.length,
    secure,
    total: words.length,
    next: fresh.slice(0, Math.min(newToday, NEXT_SHOWN)),
  }
}

/** Karten einer Übungsrunde: fällige zuerst nach Fälligkeit, neue Wörter gemischt dazwischen (orderSession) */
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

/**
 * Runde eines Zeichen-Knotens im Lernpfad, mit dem Schwerpunkt Schreiben: Ein neues Wort kommt wie unter „Zeichen üben“
 * (Kennenlernen mit Strichfolge, dann jede eingeschaltete Abfrageart) und wird eine Gruppe später ein zweites Mal aus
 * dem Gedächtnis geschrieben. Ein schon eingeführtes Wort wird einmal geschrieben, dazu kommt, was von ihm sonst fällig
 * ist. Schreiben ist immer dabei, auch wenn es unter „Zeichen üben“ ausgeschaltet ist. Neue Wörter kommen in Gruppen
 * von zwei, höchstens drei, und werden abgefragt, bevor die nächsten kommen (orderPathRound).
 */
export function planPathRound(
  words: readonly Word[],
  cards: ReadonlyMap<string, CardRecord>,
  o: Pick<PlanOptions, 'enabled' | 'now'>,
  rand: () => number = Math.random,
): SessionItem[] {
  const end = endOfDay(o.now)
  const known: DueCard[] = []
  const fresh: PathFresh[] = []
  for (const w of words) {
    const k = wordKey(w)
    const others = typesFor(w, o.enabled).filter((t) => t !== 'write')
    const write = cards.get(cardId(k, 'write'))
    const existing = others.map((t) => cards.get(cardId(k, t)))
    if (!write && existing.every((c) => !c)) {
      fresh.push({ word: w, types: ['write', ...others], later: ['write'] })
      continue
    }
    known.push({ item: { kind: 'quiz', word: w, type: 'write' }, at: write ? new Date(write.fsrs.due).getTime() : 0 })
    others.forEach((type, i) => {
      const c = existing[i]
      if (isDue(c, o.now, end)) known.push({ item: { kind: 'quiz', word: w, type }, at: c ? new Date(c.fsrs.due).getTime() : 0 })
    })
  }
  // bekannte Karten nach Fälligkeit
  const knownItems = known.sort((a, b) => a.at - b.at).map((d) => d.item)
  return orderPathRound(fresh, knownItems, rand)
}

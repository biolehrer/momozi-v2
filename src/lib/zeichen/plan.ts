// Was heute unter „Zeichen üben“ dran ist (aus Momozì, lib/srs.ts): fällige Karten und neue Wörter der gewählten
// Decks, dazu die Runde eines Zeichen-Knotens im Lernpfad (planPathRound). Reine Rechenlogik ohne Datenbank und
// Svelte-Zustand (Tests: plan.test.ts); lib/zeichen/srs.ts holt die Karten aus der Datenbank und ruft diese Funktionen
// auf.
import { State } from 'ts-fsrs'
import { tonesOf } from '../pinyin.ts'
import { seedFrom } from '../rng.ts'
import { wordKey, type Word } from '../types.ts'
import { orderPathRound, orderSession, type DueCard, type PathFresh } from './order.ts'
import { recallAt } from './scheduler.ts'
import { QUIZ_PRIORITY, QUIZ_TYPES, type CardRecord, type QuizType, type SessionItem } from './types.ts'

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

/**
 * Ein Wort, eine Abfrage am Tag: Sind mehrere Abfragearten eines Wortes fällig, kommt nur die wackeligste; die übrigen
 * warten bis morgen, solange man sie dann laut FSRS noch mit mindestens dieser Wahrscheinlichkeit weiß (Ziel beim
 * Wiederkommen: 90 %). Was nicht warten kann (frisch gelernte, wackelige Karten), kommt trotzdem, dann aber ohne eine
 * weitere, die warten könnte. Wer täglich übt, sieht so keine Karte später als bei dieser Erinnerung.
 * Grund: Die zweite Abfrage desselben Wortes am selben Tag ist leichter, weil die erste die Antwort schon gezeigt hat
 * (Schreiben zeigt das Zeichen, Pinyin und Bedeutung zeigen beide Lösungen). Das verfälscht die Bewertung, und ein
 * leichtes Wort kam so viermal hintereinander dran.
 */
export const WAIT_FLOOR = 0.85

/**
 * Neue Abfragearten eines Wortes (nach dem Kennenlernen noch nie abgefragt) kommen an Tagen, an denen das Wort sonst
 * Pause hätte, je Tag eine. Ab so vielen Kalendertagen nach dem Kennenlernen kommt die nächste auch an einem Tag, an dem
 * das Wort schon dran ist, damit sie bei einem Wort, das ständig fällig ist, nicht ewig wartet.
 */
export const NEW_TYPE_MAX_WAIT = 7

const DAY = 24 * 60 * 60 * 1000

/** Beginn des Tages (Gerätezeit) in ms */
export function startOfDay(now: number): number {
  const d = new Date(now)
  d.setHours(0, 0, 0, 0)
  return d.getTime()
}

/** Noch nie bewertet: leere Karte vom Kennenlernen oder gar keine (Abfrageart erst später eingeschaltet) */
function unanswered(c: CardRecord | undefined): boolean {
  return !c || c.fsrs.state === State.New
}

/** Heute (Gerätezeit) schon bewertet, hier oder im Zeichen-Knoten des Lernpfads? */
function ratedSince(c: CardRecord | undefined, start: number): boolean {
  const last = c?.fsrs.last_review
  return !!last && new Date(last).getTime() >= start
}

/** volle Kalendertage (Gerätezeit) von a bis b, Sommer- und Winterzeit herausgerechnet */
function dayDiff(a: number, b: number): number {
  return Math.round((startOfDay(b) - startOfDay(a)) / DAY)
}

/** Abfragearten in der Reihenfolge ihres Vorrangs (QUIZ_PRIORITY: Schreiben, Bedeutung, Töne, Pinyin) */
export function byPriority<T extends { type: QuizType }>(list: readonly T[]): T[] {
  return [...list].sort((a, b) => QUIZ_PRIORITY.indexOf(a.type) - QUIZ_PRIORITY.indexOf(b.type))
}

/**
 * Was von einem schon eingeführten Wort heute drankommt (ein Wort, eine Abfrage am Tag, siehe WAIT_FLOOR und
 * NEW_TYPE_MAX_WAIT; Vorrang nach QUIZ_PRIORITY):
 * 1. Schreiben, wenn es fällig ist: Es ist der Kern und wartet nie;
 * 2. andere fällige Abfragen, die keinen Tag warten können, alle;
 * 3. kam bis dahin nichts und war das Wort heute noch nicht dran: die fällige mit der geringsten Erinnerung (die
 *    wackeligste; bei Gleichstand nach Vorrang, Pinyin zuletzt);
 * 4. ist gar nichts fällig und war das Wort heute noch nicht dran: die nächste neue Abfrageart nach Vorrang (Schreiben,
 *    Bedeutung, Töne, Pinyin); ab NEW_TYPE_MAX_WAIT Tagen nach dem Kennenlernen kommt sie auch neben anderen.
 */
export function pickForWord(
  types: readonly QuizType[],
  existing: readonly (CardRecord | undefined)[],
  now: number,
  end = endOfDay(now),
): { type: QuizType; card: CardRecord | undefined }[] {
  const free = !existing.some((c) => ratedSince(c, startOfDay(now)))
  const tomorrow = now + DAY
  const cards = byPriority(types.map((type, i) => ({ type, card: existing[i] })))
  const reviews = cards
    .filter((x): x is { type: QuizType; card: CardRecord } => !unanswered(x.card) && isDue(x.card, now, end))
    .map((x) => ({
      ...x,
      recall: recallAt(x.card.fsrs, now),
      canWait: x.card.fsrs.state === State.Review && recallAt(x.card.fsrs, tomorrow) >= WAIT_FLOOR,
    }))
  const picks: { type: QuizType; card: CardRecord | undefined }[] = reviews.filter((r) => r.type === 'write' || !r.canWait)
  if (free && !picks.length && reviews.length) {
    // die wackeligste; bei Gleichstand die erste nach Vorrang
    picks.push(reviews.reduce((a, b) => (b.recall < a.recall ? b : a)))
  }
  const next = cards.find((x) => unanswered(x.card))
  if (next) {
    const since = Math.min(...existing.filter((c) => !!c).map((c) => c.createdAt))
    const waited = Number.isFinite(since) ? dayDiff(since, now) : 0
    if ((free && !reviews.length) || waited >= NEW_TYPE_MAX_WAIT) picks.push(next)
  }
  return picks.map(({ type, card }) => ({ type, card }))
}

/**
 * Fällige Karten und neue Wörter (gemischt, mixNew); ausgeblendete Wörter sind vorher herausgefiltert. Wörter, für die
 * keine eingeschaltete Abfrageart möglich ist (etwa nur „Töne“ an und kein Ton bekannt), kommen gar nicht dran.
 */
function collect(words: readonly Word[], cards: ReadonlyMap<string, CardRecord>, o: PlanOptions) {
  const end = endOfDay(o.now)
  const due: DueCard[] = []
  const fresh: Word[] = []
  let known = 0
  let secure = 0
  for (const w of words) {
    const k = wordKey(w)
    const types = typesFor(w, o.enabled)
    if (!types.length) continue
    const existing = types.map((t) => cards.get(cardId(k, t)))
    if (existing.every((c) => !c)) {
      fresh.push(w)
      continue
    }
    known++
    if (isSecure(existing)) secure++
    const picks = o.everything ? types.map((type, i) => ({ type, card: existing[i] })) : pickForWord(types, existing, o.now, end)
    for (const { type, card } of picks) {
      due.push({ item: { kind: 'quiz', word: w, type }, at: card ? new Date(card.fsrs.due).getTime() : 0 })
    }
  }
  return { due, fresh: mixNew(fresh, dayString(new Date(o.now))), known, secure }
}

/** Überblick: fällige Karten, neue Wörter für heute, gelernte Wörter */
export function overviewOf(words: readonly Word[], cards: ReadonlyMap<string, CardRecord>, o: PlanOptions): Overview {
  const { due, fresh, known, secure } = collect(words, cards, o)
  const newToday = Math.max(0, Math.min(fresh.length, o.newLimit))
  return {
    due: due.length,
    newToday,
    learned: known,
    secure,
    total: words.length,
    next: fresh.slice(0, Math.min(newToday, NEXT_SHOWN)),
  }
}

/**
 * Karten einer Übungsrunde: fällige zuerst nach Fälligkeit, neue Wörter gemischt dazwischen (orderSession). Ein neues
 * Wort kommt mit seiner Kennenlern-Karte und danach einer Abfrage, der ersten eingeschalteten nach Vorrang (Schreiben,
 * sonst Bedeutung, Töne, Pinyin); die übrigen Abfragearten kommen an den folgenden Tagen (pickForWord). Das Deck
 * „Markiert“ (everything) übt alles auf einmal.
 */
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
    fresh.slice(0, limit).map((word) => {
      const types = typesFor(word, o.enabled)
      const first = QUIZ_PRIORITY.find((t) => types.includes(t))
      return { word, types: o.everything || !first ? types : [first] }
    }),
    rand,
  )
}

/**
 * Runde eines Zeichen-Knotens im Lernpfad, nur Schreiben: Ein neues Wort lernt man mit der Strichfolge kennen, schreibt
 * es danach aus dem Gedächtnis und eine Gruppe später ein zweites Mal (`second`); war das erste Schreiben fehlerfrei,
 * fällt das zweite weg (Practice.svelte, dropSecond in order.ts). Ein schon eingeführtes Wort wird einmal geschrieben.
 * Pinyin, Töne und Bedeutung übt der Knoten nicht, die kommen unter „Zeichen üben“ an den folgenden Tagen. Schreiben
 * ist immer dabei, auch wenn es unter „Zeichen üben“ ausgeschaltet ist. Neue Wörter kommen in Gruppen von zwei,
 * höchstens drei, und werden abgefragt, bevor die nächsten kommen (orderPathRound).
 */
export function planPathRound(
  words: readonly Word[],
  cards: ReadonlyMap<string, CardRecord>,
  o: Pick<PlanOptions, 'enabled' | 'now'>,
  rand: () => number = Math.random,
): SessionItem[] {
  const known: DueCard[] = []
  const fresh: PathFresh[] = []
  for (const w of words) {
    const k = wordKey(w)
    const write = cards.get(cardId(k, 'write'))
    const others = typesFor(w, o.enabled).filter((t) => t !== 'write')
    if (!write && others.every((t) => !cards.get(cardId(k, t)))) {
      fresh.push({ word: w, types: ['write'], later: ['write'] })
      continue
    }
    known.push({ item: { kind: 'quiz', word: w, type: 'write' }, at: write ? new Date(write.fsrs.due).getTime() : 0 })
  }
  // bekannte Karten nach Fälligkeit
  const knownItems = known.sort((a, b) => a.at - b.at).map((d) => d.item)
  return orderPathRound(fresh, knownItems, rand)
}

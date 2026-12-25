// Was heute unter „Zeichen üben“ dran ist (aus Momozì, lib/srs.ts): fällige Karten und neue Wörter der gewählten
// Decks, dazu die Runde eines Zeichen-Knotens im Lernpfad (planPathRound). Reine Rechenlogik ohne Datenbank und
// Svelte-Zustand (Tests: plan.test.ts); lib/zeichen/srs.ts holt die Karten aus der Datenbank und ruft diese Funktionen
// auf.
import { State } from 'ts-fsrs'
import { tonesOf } from '../pinyin/pinyin.ts'
import { seedFrom } from '../rng.ts'
import { wordKey, type Word } from '../types.ts'
import { orderPathRound, orderSession, type DueCard, type PathFresh } from './order.ts'
import { intervalAt, recallAt, RETENTION } from './scheduler.ts'
import { QUIZ_PRIORITY, QUIZ_TYPES, type CardRecord, type QuizType, type SessionItem } from './types.ts'

export function cardId(key: string, type: QuizType): string {
  return `${key}#${type}`
}

/** Ab so vielen Tagen Stabilität (FSRS: Abstand, nach dem man die Karte noch zu 90 % weiß) gilt eine Karte als sicher */
export const SECURE_DAYS = 21

/**
 * Ab so vielen Tagen Stabilität gilt eine Karte als gefestigt: die Stufe zwischen „am Lernen“ und „sicher“. Bis jede
 * Abfrageart drei Wochen hält, vergehen bei täglichem Üben meist drei bis vier Wochen; ohne Zwischenstufe stand fast
 * alles so lange unter „am Lernen“, vom gestern neuen Wort bis zum fast sicheren.
 */
export const FIRM_DAYS = 7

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
 * erst ab ihrer genauen Zeit – sonst zählte eine Karte „in 10 Minuten“ den ganzen Tag als fällig. Eine heute schon
 * bewertete Wiederholung ist heute nicht mehr fällig, auch wenn die Zeitumstellung ihren Termin auf heute legt (im
 * Herbst kurz nach Mitternacht bewertet: 24 Stunden später ist noch derselbe Tag). `write`: die Schreib-Karte des
 * Wortes, wenn Schreiben eingeschaltet ist (für Töne und Pinyin, dueOf).
 */
export function isDue(c: CardRecord | undefined, now: number, end = endOfDay(now), write?: CardRecord): boolean {
  if (!c) return true
  const due = dueOf(c, write)
  return c.fsrs.state === State.Review ? due <= end && !ratedSince(c, startOfDay(now)) : due <= now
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

/** so viele Wörter der Kursreihenfolge bilden einen Block, in dem neue Wörter gemischt kommen (mixNew) */
export const COURSE_BLOCK = 10

/**
 * Neue Wörter gemischt statt in Listenreihenfolge (sonst kämen in HSK 1 erst 爱, 八, 爸爸 … und in eigenen Decks alles
 * von oben nach unten). Mit `order` (Stelle im Lernpfad, introOrder) kommen sie in Blöcken der Kursreihenfolge: erst
 * die zehn Wörter, die der Pfad zuerst einführt (in HSK 1 你好, 好, 您, 老师 …), gemischt, dann die nächsten zehn;
 * Wörter außerhalb des Pfads zuletzt. So kennt man die Bausteine und Zeichen, auf die eine Karte verweist, meist schon.
 * Jedes Wort bekommt aus Tag und Schlüssel einen festen Platz: Der Überblick („Als Nächstes“) und die Runde zeigen am
 * selben Tag dieselben Wörter in derselben Reihenfolge, und ein gelerntes Wort verschiebt die übrigen nicht. Am nächsten
 * Tag ist innerhalb der Blöcke neu gemischt.
 */
export function mixNew(words: readonly Word[], day: string, order?: ReadonlyMap<string, number>): Word[] {
  const block = (w: Word) => {
    const i = order?.get(wordKey(w))
    return i === undefined ? Infinity : Math.floor(i / COURSE_BLOCK)
  }
  const rank = new Map(words.map((w) => [w, seedFrom(`${day}|${wordKey(w)}`)]))
  return [...words].sort(
    (a, b) => (block(a) === block(b) ? 0 : block(a) < block(b) ? -1 : 1) || rank.get(a)! - rank.get(b)! || (wordKey(a) < wordKey(b) ? -1 : 1),
  )
}

export interface PlanOptions {
  enabled: Record<QuizType, boolean>
  /** so viele neue Wörter kommen dazu (Tageslimit abzüglich der heute schon eingeführten; Infinity für ein Deck) */
  newLimit: number
  /** alle Karten üben, auch nicht fällige (Deck „Markiert“) */
  everything?: boolean
  /** Stelle jedes Wortes im Lernpfad (introOrder): neue Wörter kommen in Kursreihenfolge (mixNew) */
  order?: ReadonlyMap<string, number>
  /**
   * höchstens so viele Karten in der Runde (PORTION in order.ts); nicht mit `everything`, das plant jedes Mal dieselben
   * Wörter und käme mit Portionen nie zum Ende
   */
  size?: number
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
  /** davon gefestigt, aber noch nicht sicher: jede Abfrageart mit mindestens FIRM_DAYS Tagen Stabilität */
  firm: number
  total: number
  /** die ersten der neuen Wörter von heute, in der Reihenfolge, in der sie kommen (höchstens NEXT_SHOWN) */
  next: Word[]
}

/** Für jede eingeschaltete Abfrageart gibt es eine Karte, und jede hält mindestens `days` Tage */
function holds(cards: readonly (CardRecord | undefined)[], days: number): boolean {
  return cards.length > 0 && cards.every((c) => !!c && c.fsrs.state === State.Review && c.fsrs.stability >= days)
}

/**
 * Schreiben plus eine weitere: Von einem Wort kommt am Tag Schreiben, wenn es fällig ist, und höchstens eine weitere
 * Abfrageart, die wackeligste (pickForWord). Die übrigen fälligen warten bis morgen, solange man sie dann laut FSRS
 * noch mit ihrer Zielerinnerung (targetOf, meist 90 %) minus diesem Spielraum weiß, meist also mit 85 %. Was nicht
 * warten kann (frisch vergessene, wackelige Karten), kommt trotzdem dazu. Wer täglich übt, sieht so keine Karte später
 * als bei dieser Erinnerung.
 * Grund: Die zweite Abfrage desselben Wortes am selben Tag ist leichter, weil die erste die Antwort schon gezeigt hat
 * (Schreiben zeigt das Zeichen, Pinyin und Bedeutung zeigen beide Lösungen). Das verfälscht die Bewertung, und ein
 * leichtes Wort kam so viermal hintereinander dran. Schreiben ist der Kern von „Zeichen üben“ und wartet nie.
 */
export const WAIT_MARGIN = 0.05

/**
 * Fehlerfreies Zeichnen zählt für Töne und Pinyin desselben Wortes mit (Zeichnen hat Vorrang). Wurde das Wort zuletzt
 * fehlerfrei und mit Gut oder Leicht geschrieben, kommen seine Töne und sein Pinyin erst, wenn man sie laut FSRS nur
 * noch mit dieser Wahrscheinlichkeit weiß statt mit 90 % (RETENTION), höchstens aber CREDIT_GROWTH-mal so spät wie
 * geplant: aus 35 Tagen werden 52. Ohne diese Grenze käme Pinyin nach „Gut“ erst in 5 Monaten, nach „Schwer“ (keine
 * Gutschrift) in einer Woche.
 * Beim Schreiben sieht man das Pinyin und hört das Wort, eine Abfrage der Töne ist es aber nicht. Darum bleiben
 * Stabilität und Schwierigkeit dieser Karten, wie FSRS sie aus ihren eigenen Antworten rechnet; nur ihr Termin rückt
 * nach hinten, wie bei einer niedrigeren Zielerinnerung. Nach „Nochmal“ oder „Schwer“ bei Tönen oder Pinyin gilt das
 * nicht: Dann kommen sie wie geplant, bis man sie wieder mit Gut oder Leicht wusste. Die Bedeutung bleibt eigenständig.
 */
export const CREDIT_RETENTION = 0.8

/** Gutschrift für Töne und Pinyin: höchstens so viel mal der geplante Abstand (CREDIT_RETENTION) */
export const CREDIT_GROWTH = 1.5

/**
 * Neue Abfragearten eines Wortes (nach dem Kennenlernen noch nie abgefragt) kommen ab dem Tag nach dem Kennenlernen auf
 * dem freien Platz neben dem Schreiben, je Tag eine. Ab so vielen Kalendertagen nach dem Kennenlernen kommt die nächste
 * auch, wenn der Platz besetzt ist, damit sie bei einem Wort, das ständig fällig ist, nicht ewig wartet.
 */
export const NEW_TYPE_MAX_WAIT = 7

const DAY = 24 * 60 * 60 * 1000

/** Töne oder Pinyin, zuletzt mit Gut oder Leicht bewertet, und das Wort zuletzt fehlerfrei geschrieben (CREDIT_RETENTION) */
function credited(c: CardRecord, write: CardRecord | undefined): boolean {
  return (c.type === 'tone' || c.type === 'pinyin') && c.fsrs.state === State.Review && (c.grade ?? 0) >= 3 && !!write?.clean
}

/** Zielerinnerung einer Karte: 90 % (RETENTION), Töne und Pinyin nach fehlerfreiem Schreiben CREDIT_RETENTION */
export function targetOf(c: CardRecord, write?: CardRecord): number {
  return credited(c, write) ? CREDIT_RETENTION : RETENTION
}

/** Termin einer Karte in ms: wie FSRS ihn geplant hat, Töne und Pinyin nach fehlerfreiem Schreiben später (CREDIT_RETENTION, CREDIT_GROWTH) */
export function dueOf(c: CardRecord, write?: CardRecord): number {
  const due = new Date(c.fsrs.due).getTime()
  if (!credited(c, write) || !c.fsrs.last_review) return due
  const days = Math.min(intervalAt(c.fsrs.stability, CREDIT_RETENTION), Math.round(c.fsrs.scheduled_days * CREDIT_GROWTH))
  return Math.max(due, new Date(c.fsrs.last_review).getTime() + days * DAY)
}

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
export function dayDiff(a: number, b: number): number {
  return Math.round((startOfDay(b) - startOfDay(a)) / DAY)
}

/** Abfragearten in der Reihenfolge ihres Vorrangs (QUIZ_PRIORITY: Schreiben, Bedeutung, Töne, Pinyin) */
export function byPriority<T extends { type: QuizType }>(list: readonly T[]): T[] {
  return [...list].sort((a, b) => QUIZ_PRIORITY.indexOf(a.type) - QUIZ_PRIORITY.indexOf(b.type))
}

/**
 * Was von einem schon eingeführten Wort heute drankommt: Schreiben plus eine weitere (siehe WAIT_MARGIN,
 * CREDIT_RETENTION und NEW_TYPE_MAX_WAIT; Vorrang nach QUIZ_PRIORITY):
 * 1. Schreiben, wenn es fällig ist oder noch nie abgefragt wurde: Es ist der Kern und wartet nie;
 * 2. andere fällige Abfragen, die keinen Tag warten können, alle;
 * 3. kam keine davon und war heute noch keine andere Abfrageart als Schreiben dran: die fällige, die am weitesten unter
 *    ihrer Zielerinnerung liegt (die wackeligste; bei Gleichstand nach Vorrang, Pinyin zuletzt);
 * 4. ist dann noch Platz: die nächste neue Abfrageart nach Vorrang (Bedeutung, Töne, Pinyin), aber nicht am Tag des
 *    Kennenlernens; ab NEW_TYPE_MAX_WAIT Tagen danach kommt sie auch, wenn kein Platz ist.
 * Wurde beim Kennenlernen noch gar nichts abgefragt (Runde vorher beendet), kommt nur die Abfrage, die dazugehört: die
 * erste nach Vorrang.
 */
export function pickForWord(
  types: readonly QuizType[],
  existing: readonly (CardRecord | undefined)[],
  now: number,
  end = endOfDay(now),
): { type: QuizType; card: CardRecord | undefined }[] {
  const cards = byPriority(types.map((type, i) => ({ type, card: existing[i] })))
  if (cards.every((x) => unanswered(x.card))) return cards.slice(0, 1)
  const write = cards.find((x) => x.type === 'write')
  const picks: { type: QuizType; card: CardRecord | undefined }[] = []
  if (write && (unanswered(write.card) || isDue(write.card, now, end))) picks.push(write)
  const tomorrow = now + DAY
  const due = cards
    .filter((x): x is { type: QuizType; card: CardRecord } => x.type !== 'write' && !unanswered(x.card) && isDue(x.card, now, end, write?.card))
    .map((x) => {
      const target = targetOf(x.card, write?.card)
      return {
        ...x,
        need: target - recallAt(x.card.fsrs, now),
        canWait: x.card.fsrs.state === State.Review && recallAt(x.card.fsrs, tomorrow) >= target - WAIT_MARGIN,
      }
    })
  const urgent = due.filter((x) => !x.canWait)
  picks.push(...urgent)
  let room = !urgent.length && !cards.some((x) => x.type !== 'write' && ratedSince(x.card, startOfDay(now)))
  if (room && due.length) {
    // die wackeligste; bei Gleichstand die erste nach Vorrang
    picks.push(due.reduce((a, b) => (b.need > a.need ? b : a)))
    room = false
  }
  const next = cards.find((x) => x.type !== 'write' && unanswered(x.card))
  if (next) {
    const since = Math.min(...existing.filter((c) => !!c).map((c) => c.createdAt))
    const waited = Number.isFinite(since) ? dayDiff(since, now) : 0
    if ((room && waited >= 1) || waited >= NEW_TYPE_MAX_WAIT) picks.push(next)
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
  let firm = 0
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
    if (holds(existing, SECURE_DAYS)) secure++
    else if (holds(existing, FIRM_DAYS)) firm++
    const picks = o.everything ? types.map((type, i) => ({ type, card: existing[i] })) : pickForWord(types, existing, o.now, end)
    for (const { type, card } of picks) {
      due.push({ item: { kind: 'quiz', word: w, type }, at: card ? new Date(card.fsrs.due).getTime() : 0 })
    }
  }
  return { due, fresh: mixNew(fresh, dayString(new Date(o.now)), o.order), known, secure, firm }
}

/** Überblick: fällige Karten, neue Wörter für heute, gelernte Wörter */
export function overviewOf(words: readonly Word[], cards: ReadonlyMap<string, CardRecord>, o: PlanOptions): Overview {
  const { due, fresh, known, secure, firm } = collect(words, cards, o)
  const newToday = Math.max(0, Math.min(fresh.length, o.newLimit))
  return {
    due: due.length,
    newToday,
    learned: known,
    secure,
    firm,
    total: words.length,
    next: fresh.slice(0, Math.min(newToday, NEXT_SHOWN)),
  }
}

/**
 * Karten einer Übungsrunde: fällige zuerst nach Fälligkeit, neue Wörter gemischt dazwischen (orderSession). Ein neues
 * Wort kommt mit seiner Kennenlern-Karte und danach einer Abfrage, der ersten eingeschalteten nach Vorrang (Schreiben,
 * sonst Bedeutung, Töne, Pinyin); die übrigen Abfragearten kommen ab dem nächsten Tag, je Tag eine (pickForWord). Das
 * Deck „Markiert“ (everything) übt alles auf einmal. Mit `size` nur die erste Portion (orderSession).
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
    o.everything ? Infinity : (o.size ?? Infinity),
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

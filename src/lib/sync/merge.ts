// Zwei Lernstände zusammenführen, etwa vom Handy und vom iPad. Beide Geräte dürfen zwischendurch ohne Abgleich lernen;
// nichts geht dabei verloren, weil Eintrag für Eintrag entschieden wird:
//  - Protokolle (Lernprotokoll, Bewertungen unter „Zeichen üben“, Lerntage): beide zusammen, Doppelte fallen weg
//  - Lernkartei und Zeichenkarten: je Wort und Satz der zuletzt geübte Stand (die Planung hängt am letzten Üben)
//  - Lektionen, Etappen, gemeisterte Rollen, gesehene Momo-Hinweise: jeweils das Weitere
//  - Decks, Markierungen, Sprung, Einstellungen: die zuletzt gemachte Änderung; gelöschte Decks bleiben gelöscht
// Restfall: Wer dasselbe Wort auf beiden Geräten übt, bevor sie sich abgleichen, behält in der Lernkartei den späteren
// Stand; das Protokoll hat beide Runden.
//
// Reine Rechenlogik ohne Speicher (gelesen und geschrieben wird in store.ts). Ergebnis sind nur die Änderungen am
// lokalen Stand, damit store.ts wenig schreibt und die Meldung zählen kann, was dazukam.
import type { MemoryItem } from '../memory'
import type { PinyinProgress } from '../pinyin/pinyin-course'
import type { Activity, LessonProgress } from '../types'
import type { Mark } from '../zeichen/marks.svelte'
import type { CardLogRecord, CardRecord, CustomDeck } from '../zeichen/types'
import type { DayRecord, JumpRecord, Lernstand, Stamped } from './lernstand'

/** Änderungen am lokalen Stand; Felder unter `meta` fehlen, wenn sich nichts ändert, sonst stehen sie ganz da */
export interface LernstandChanges {
  lessons: LessonProgress[]
  items: MemoryItem[]
  /** neue Einträge im Lernprotokoll */
  activity: Activity[]
  days: DayRecord[]
  cards: CardRecord[]
  /** neue Bewertungen unter „Zeichen üben“ */
  cardLog: CardLogRecord[]
  decksPut: CustomDeck[]
  decksDelete: string[]
  /** auf dem anderen Gerät zurückgesetzt: vorher alles Ältere als dieser Zeitpunkt löschen (resetBefore in store.ts) */
  resetBefore?: number
  meta: {
    resetAt?: number
    deletedDecks?: Record<string, number>
    jump?: JumpRecord
    mastered?: Record<string, number>
    marks?: Record<string, Mark>
    pinyin?: PinyinProgress
    tones?: PinyinProgress
    toneConfusions?: Record<string, number>
    bausteinWeak?: Record<string, number>
    momoSeen?: string[]
    settings?: Lernstand['settings']
    zeichenSettings?: Lernstand['zeichenSettings']
  }
}

/** was beim Zusammenführen dazukam (für die Meldung) */
export interface MergeSummary {
  /** neu geschaffte Teile von Lektionen und Knoten */
  parts: number
  /** neue Runden im Lernprotokoll */
  rounds: number
  /** neue Bewertungen unter „Zeichen üben“ */
  ratings: number
  /** neue Lerntage */
  days: number
  /** neue oder geänderte eigene Decks (gelöschte mitgezählt) */
  decks: number
  /** sonst etwas geändert: Lernkartei, Karten, Markierungen, Etappen, Einstellungen … */
  other: boolean
  /** auf dem anderen Gerät wurde der Lernstand zurückgesetzt */
  reset?: boolean
}

export function isEmptyChange(c: LernstandChanges): boolean {
  return (
    !c.lessons.length &&
    !c.items.length &&
    !c.activity.length &&
    !c.days.length &&
    !c.cards.length &&
    !c.cardLog.length &&
    !c.decksPut.length &&
    !c.decksDelete.length &&
    c.resetBefore === undefined &&
    !Object.keys(c.meta).length
  )
}

// ---------- Hilfen ----------

/** Vergleich unabhängig von der Reihenfolge der Schlüssel */
export function same(a: unknown, b: unknown): boolean {
  if (a === b) return true
  if (a instanceof Date || b instanceof Date)
    return a instanceof Date && b instanceof Date && a.getTime() === b.getTime()
  if (typeof a !== 'object' || typeof b !== 'object' || a === null || b === null) return false
  if (Array.isArray(a) !== Array.isArray(b)) return false
  if (Array.isArray(a) && Array.isArray(b)) return a.length === b.length && a.every((x, i) => same(x, b[i]))
  const ka = Object.keys(a).filter((k) => (a as Record<string, unknown>)[k] !== undefined)
  const kb = Object.keys(b).filter((k) => (b as Record<string, unknown>)[k] !== undefined)
  return (
    ka.length === kb.length &&
    ka.every((k) => same((a as Record<string, unknown>)[k], (b as Record<string, unknown>)[k]))
  )
}

const byKey = <T>(list: readonly T[], key: (x: T) => string) => new Map(list.map((x) => [key(x), x]))
const minOf = (a?: number, b?: number) => (a === undefined ? b : b === undefined ? a : Math.min(a, b))
const maxOf = (a?: number, b?: number) => (a === undefined ? b : b === undefined ? a : Math.max(a, b))
const time = (d: Date | string | number | undefined) => (d === undefined ? 0 : new Date(d).getTime() || 0)

/** Schlüssel eines Protokolleintrags: gleiche Runde auf beiden Geräten erkennen (die Nummern der Geräte unterscheiden sich) */
export const activityKey = (a: Activity) => `${a.at}|${a.kind}|${a.lessonId ?? ''}|${a.xp}|${a.correct}|${a.total}`
export const cardLogKey = (l: CardLogRecord) => `${l.cardId}|${l.at}|${l.rating}|${l.practice ? 1 : 0}`

/** Protokolle: was nur die andere Seite hat */
function newEntries<T>(local: readonly T[], incoming: readonly T[], key: (x: T) => string): T[] {
  const seen = new Set(local.map(key))
  const out: T[] = []
  for (const x of incoming) {
    const k = key(x)
    if (seen.has(k)) continue
    seen.add(k)
    out.push(x)
  }
  return out
}

/**
 * Lektion: das Weitere aus beiden Ständen. XP und Runden laufen je Gerät hoch und lassen sich darum nicht einfach
 * zusammenzählen; das zusammengeführte Lernprotokoll kennt aber jede Runde, also gilt das Größte aus beiden Ständen und
 * dem Protokoll. Fehlende Teile bedeuten „ganz geschafft“ (Einträge von vor den Teilen).
 */
export function mergeLesson(
  a: LessonProgress,
  b: LessonProgress,
  fromLog: { xp: number; count: number } = { xp: 0, count: 0 },
): LessonProgress {
  const parts = a.parts === undefined || b.parts === undefined ? undefined : Math.max(a.parts, b.parts)
  const doneAt = minOf(a.doneAt, b.doneAt)
  const freshAt = maxOf(a.freshAt, b.freshAt)
  return {
    lessonId: a.lessonId,
    level: a.level,
    xp: Math.max(a.xp, b.xp, fromLog.xp),
    ...(parts !== undefined ? { parts } : {}),
    ...(doneAt !== undefined ? { doneAt } : {}),
    ...(freshAt !== undefined ? { freshAt } : {}),
    lastAt: Math.max(a.lastAt, b.lastAt),
    count: Math.max(a.count, b.count, fromLog.count),
  }
}

/** geschaffte Teile (fehlt: ganz geschafft, hier als sehr groß gezählt) */
const partsOf = (l?: LessonProgress) => (l === undefined ? 0 : (l.parts ?? Infinity))

/** Lernkartei: der zuletzt geübte Stand, bei Gleichstand der öfter geübte, sonst der lokale */
export function newerItem(local: MemoryItem, incoming: MemoryItem): MemoryItem {
  if (incoming.last !== local.last) return incoming.last > local.last ? incoming : local
  return incoming.seen > local.seen ? incoming : local
}

/** Zeichenkarte: die zuletzt bewertete, bei Gleichstand die öfter geübte, sonst die lokale */
export function newerCard(local: CardRecord, incoming: CardRecord): CardRecord {
  const a = time(local.fsrs.last_review)
  const b = time(incoming.fsrs.last_review)
  if (a !== b) return b > a ? incoming : local
  return incoming.fsrs.reps > local.fsrs.reps ? incoming : local
}

/** Etappen: je Etappe der spätere Zeitpunkt und das beste Ergebnis */
export function mergeStages(a: PinyinProgress, b: PinyinProgress): PinyinProgress {
  const stages = { ...a.stages }
  for (const [id, s] of Object.entries(b.stages)) {
    const o = stages[id]
    stages[id] = o ? { at: Math.max(o.at, s.at), best: Math.max(o.best, s.best) } : s
  }
  return { stages }
}

/** Werte mit Zeitstempel je Schlüssel: der neuere Wert gilt, bei Gleichstand der lokale */
export function mergeStamped<T>(local: Stamped<T>, incoming: Stamped<T>, keys: readonly (keyof T)[]): Stamped<T> {
  const values: Partial<T> = { ...local.values }
  const at: Partial<Record<keyof T, number>> = { ...local.at }
  for (const k of keys) {
    if (incoming.values[k] === undefined) continue
    const mine = local.values[k] === undefined ? -1 : (local.at[k] ?? 0)
    const theirs = incoming.at[k] ?? 0
    if (theirs > mine) {
      values[k] = incoming.values[k]
      at[k] = theirs
    }
  }
  return { values, at }
}

const deckStamp = (d: CustomDeck) => d.updatedAt ?? d.createdAt

/** Zeitpunkt einer Zeichenkarte für „Lernstand zurücksetzen“: letzte Bewertung, sonst Anlage */
export const cardTime = (c: CardRecord) => Math.max(time(c.fsrs.last_review), c.createdAt)

/**
 * Was „Lernstand zurücksetzen“ zum Zeitpunkt `at` übrig lässt (wie resetProgress in progress.svelte.ts): Lektionen,
 * Lernkartei, Protokolle, Lerntage, Karten, Sprung und gemeisterte Rollen von davor fallen weg; Decks, Markierungen,
 * Etappen und Einstellungen bleiben
 */
export function afterReset(s: Lernstand, at: number): Lernstand {
  return {
    ...s,
    lessons: s.lessons.filter((l) => l.lastAt >= at),
    items: s.items.filter((i) => i.last >= at),
    activity: s.activity.filter((a) => a.at >= at),
    days: s.days.filter((d) => d.at >= at),
    cards: s.cards.filter((c) => cardTime(c) >= at),
    cardLog: s.cardLog.filter((l) => l.at >= at),
    jump: s.jump && s.jump.at >= at ? s.jump : undefined,
    mastered: Object.fromEntries(Object.entries(s.mastered).filter(([, t]) => t >= at)),
  }
}

// ---------- Zusammenführen ----------

/**
 * Lernstand `incoming` (etwa aus einer Datei) in den lokalen Stand einrechnen. Gibt nur zurück, was sich am lokalen
 * Stand ändert, und was dazukam.
 */
export function mergeLernstand(
  local: Lernstand,
  incoming: Lernstand,
  keys: { settings: readonly string[]; zeichen: readonly string[] },
): { changes: LernstandChanges; summary: MergeSummary } {
  const changes: LernstandChanges = {
    lessons: [],
    items: [],
    activity: [],
    days: [],
    cards: [],
    cardLog: [],
    decksPut: [],
    decksDelete: [],
    meta: {},
  }
  const summary: MergeSummary = {
    parts: 0,
    rounds: 0,
    ratings: 0,
    days: 0,
    decks: 0,
    other: false,
  }

  // zurückgesetzt: Älteres zählt auf keiner Seite mehr; kommt das Zurücksetzen vom anderen Gerät, wird es hier nachgeholt
  const resetAt = Math.max(local.resetAt ?? 0, incoming.resetAt ?? 0)
  if (resetAt) incoming = afterReset(incoming, resetAt)
  if (resetAt > (local.resetAt ?? 0)) {
    local = afterReset(local, resetAt)
    changes.resetBefore = resetAt
    changes.meta.resetAt = resetAt
    summary.reset = true
  }

  // Protokolle
  changes.activity = newEntries(local.activity, incoming.activity, activityKey)
  summary.rounds = changes.activity.length
  changes.cardLog = newEntries(local.cardLog, incoming.cardLog, cardLogKey)
  summary.ratings = changes.cardLog.filter((l) => !l.practice).length
  const localDays = byKey(local.days, (d) => d.day)
  for (const d of incoming.days) {
    const o = localDays.get(d.day)
    if (!o) {
      changes.days.push(d)
      localDays.set(d.day, d)
    } else if (d.at < o.at) changes.days.push({ day: d.day, at: d.at })
  }
  summary.days = changes.days.filter((d) => !local.days.some((x) => x.day === d.day)).length

  // Lektionen: XP und Runden je Lektion aus dem zusammengeführten Protokoll
  const fromLog = new Map<string, { xp: number; count: number }>()
  for (const a of [...local.activity, ...changes.activity]) {
    if (!a.lessonId) continue
    const s = fromLog.get(a.lessonId) ?? { xp: 0, count: 0 }
    s.xp += a.xp
    s.count++
    fromLog.set(a.lessonId, s)
  }
  const localLessons = byKey(local.lessons, (l) => l.lessonId)
  for (const l of incoming.lessons) {
    const o = localLessons.get(l.lessonId)
    const merged = o ? mergeLesson(o, l, fromLog.get(l.lessonId)) : l
    if (o && same(o, merged)) continue
    changes.lessons.push(merged)
    const gain = partsOf(merged) - partsOf(o)
    if (gain > 0) summary.parts += Number.isFinite(gain) ? gain : 1
  }

  // Lernkartei und Zeichenkarten
  const localItems = byKey(local.items, (i) => i.id)
  for (const i of incoming.items) {
    const o = localItems.get(i.id)
    if (!o || (newerItem(o, i) !== o && !same(o, i))) changes.items.push(i)
  }
  const localCards = byKey(local.cards, (c) => c.id)
  for (const c of incoming.cards) {
    const o = localCards.get(c.id)
    if (!o || (newerCard(o, c) !== o && !same(o, c))) changes.cards.push(c)
  }

  // Decks: das zuletzt geänderte; gelöscht bleibt gelöscht, wenn es danach nicht mehr geändert wurde
  const deleted: Record<string, number> = { ...local.deletedDecks }
  for (const [id, at] of Object.entries(incoming.deletedDecks)) deleted[id] = Math.max(deleted[id] ?? 0, at)
  const localDecks = byKey(local.decks, (d) => d.id)
  const skipped = new Set<string>()
  for (const d of incoming.decks) {
    const o = localDecks.get(d.id)
    if (!o) {
      // jedes Gerät legt beim ersten Öffnen von „Zeichen üben“ ein leeres „Mein Deck“ an: nicht doppelt übernehmen
      if (!d.words.length && local.decks.some((x) => x.name === d.name)) {
        skipped.add(d.id)
        continue
      }
      if ((deleted[d.id] ?? -1) >= deckStamp(d)) continue
      changes.decksPut.push(d)
    } else if (deckStamp(d) > deckStamp(o) && !same(o, d)) changes.decksPut.push(d)
  }
  // ein leeres lokales Deck, das auf dem anderen Gerät gleichnamig mit Wörtern existiert, ist dessen Doppel: weg damit
  for (const o of local.decks) {
    if (o.words.length || incoming.decks.some((d) => d.id === o.id)) continue
    if (incoming.decks.some((d) => d.name === o.name && d.words.length && !skipped.has(d.id)))
      deleted[o.id] = Math.max(deleted[o.id] ?? 0, deckStamp(o))
  }
  for (const o of local.decks) {
    const put = changes.decksPut.find((d) => d.id === o.id)
    if ((deleted[o.id] ?? -1) >= deckStamp(put ?? o)) {
      changes.decksDelete.push(o.id)
      changes.decksPut = changes.decksPut.filter((d) => d.id !== o.id)
    }
  }
  summary.decks = changes.decksPut.length + changes.decksDelete.length
  if (!same(deleted, local.deletedDecks)) changes.meta.deletedDecks = deleted

  // Kleinkram in „meta“
  const jump = !local.jump
    ? incoming.jump
    : incoming.jump && incoming.jump.at > local.jump.at
      ? incoming.jump
      : local.jump
  if (jump && !same(jump, local.jump)) changes.meta.jump = jump

  const mastered = { ...local.mastered }
  for (const [id, at] of Object.entries(incoming.mastered)) mastered[id] = Math.min(mastered[id] ?? Infinity, at)
  if (!same(mastered, local.mastered)) changes.meta.mastered = mastered

  const marks = { ...local.marks }
  for (const [k, m] of Object.entries(incoming.marks)) if (!marks[k] || m.at > marks[k].at) marks[k] = m
  if (!same(marks, local.marks)) changes.meta.marks = marks

  const pinyin = mergeStages(local.pinyin, incoming.pinyin)
  if (!same(pinyin, local.pinyin)) changes.meta.pinyin = pinyin
  const tones = mergeStages(local.tones, incoming.tones)
  if (!same(tones, local.tones)) changes.meta.tones = tones

  // Verwechslungen haben keinen Zeitstempel: der höhere Zählstand, damit eine Verwechslung eher geübt als vergessen wird
  const confusions = { ...local.toneConfusions }
  for (const [k, v] of Object.entries(incoming.toneConfusions)) confusions[k] = Math.max(confusions[k] ?? 0, v)
  if (!same(confusions, local.toneConfusions)) changes.meta.toneConfusions = confusions
  // Schwächen bei den Bausteinen ebenso: der höhere Wert, damit ein schwacher Baustein eher öfter drankommt
  const weak = { ...local.bausteinWeak }
  for (const [k, v] of Object.entries(incoming.bausteinWeak)) weak[k] = Math.max(weak[k] ?? 0, v)
  if (!same(weak, local.bausteinWeak)) changes.meta.bausteinWeak = weak

  const seen = [...local.momoSeen, ...incoming.momoSeen.filter((x) => !local.momoSeen.includes(x))]
  if (seen.length !== local.momoSeen.length) changes.meta.momoSeen = [...new Set(seen)]

  const settings = mergeStamped(
    local.settings,
    incoming.settings,
    keys.settings as (keyof Lernstand['settings']['values'])[],
  )
  if (!same(settings, local.settings)) changes.meta.settings = settings
  const zeichen = mergeStamped(
    local.zeichenSettings,
    incoming.zeichenSettings,
    keys.zeichen as (keyof Lernstand['zeichenSettings']['values'])[],
  )
  // eingeschaltete Decks: nur solche, die es nach dem Zusammenführen noch gibt
  if (zeichen.values.activeDecks) {
    const gone = new Set([...skipped, ...changes.decksDelete, ...Object.keys(deleted)])
    zeichen.values = {
      ...zeichen.values,
      activeDecks: zeichen.values.activeDecks.filter((id) => !gone.has(id)),
    }
  }
  if (!same(zeichen, local.zeichenSettings)) changes.meta.zeichenSettings = zeichen

  summary.other = changes.items.length > 0 || changes.cards.length > 0 || Object.keys(changes.meta).length > 0
  return { changes, summary }
}

/** kurze Meldung, etwa „3 Lektionsteile, 12 Runden und 40 Zeichen-Bewertungen dazu“ */
export function summaryText(s: MergeSummary): string {
  const n = (k: number, one: string, many: string) => `${k} ${k === 1 ? one : many}`
  const parts: string[] = []
  if (s.parts) parts.push(n(s.parts, 'Lektionsteil', 'Lektionsteile'))
  if (s.rounds) parts.push(n(s.rounds, 'Runde', 'Runden'))
  if (s.ratings) parts.push(n(s.ratings, 'Zeichen-Bewertung', 'Zeichen-Bewertungen'))
  if (s.days) parts.push(n(s.days, 'Lerntag', 'Lerntage'))
  if (s.decks) parts.push(n(s.decks, 'Deck', 'Decks'))
  const reset = s.reset ? 'Auf dem anderen Gerät wurde der Lernstand zurückgesetzt, hier also auch.' : ''
  if (!parts.length)
    return reset || (s.other ? 'Kleinere Änderungen übernommen.' : 'Hier war schon alles auf dem neuesten Stand.')
  const list = parts.length === 1 ? parts[0] : `${parts.slice(0, -1).join(', ')} und ${parts[parts.length - 1]}`
  return reset ? `${reset} Dazugekommen: ${list}.` : `Dazugekommen: ${list}.`
}

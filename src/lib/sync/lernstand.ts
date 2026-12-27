// Der ganze Lernstand als ein Objekt („Lernstand-Datei“): zum Übertragen auf ein anderes Gerät und zum Sichern.
// Hier stehen das Format, das Einlesen einer Datei (alles wird geprüft und nur Bekanntes übernommen) und die kurze
// Dateiname. Zusammengeführt wird in merge.ts, gelesen und geschrieben in store.ts.
//
// Je Gerät bleiben: Geräte-Einstellungen (alles außer SYNCED_SETTINGS), kleine Vorlieben in localStorage (Zeichenblatt,
// Sprechpause, Rückweg im Pfad), angefangene Runden und Abschlusstests, die Zahl heute eingeführter Zeichen und die
// Zwischenspeicher für Aussprache und Strichfolgen.
import type { ConfusionStats } from '../tones/tone-confusions'
import { WEAK_MAX } from '../zeichen/baustein-quiz'
import type { MemoryItem } from '../memory'
import type { PinyinProgress } from '../pinyin/pinyin-course'
import type { Activity, LessonProgress, Settings } from '../types'
import type { Mark } from '../zeichen/marks.svelte'
import {
  QUIZ_TYPES,
  type CardLogRecord,
  type CardRecord,
  type CustomDeck,
  type ZeichenSettings,
} from '../zeichen/types'

export const LERNSTAND_APP = 'momozi2'
export const LERNSTAND_VERSION = 1

/** Einstellungen, die mit dem Lernstand wandern; Farbschema, Schriftgröße, Klänge, Vibration, Tastatur und Testschalter bleiben je Gerät */
export const SYNCED_SETTINGS = [
  'voice',
  'toneColors',
  'pinyin',
  'strokeIntro',
  'zeichenInPath',
  'reviewZeichen',
] as const satisfies readonly (keyof Settings)[]
export type SyncedSetting = (typeof SYNCED_SETTINGS)[number]

/** Einstellungen unter „Zeichen üben“: alle wandern mit */
export const SYNCED_ZEICHEN = [
  'newPerDay',
  'types',
  'source',
  'activeDecks',
] as const satisfies readonly (keyof ZeichenSettings)[]
export type SyncedZeichen = (typeof SYNCED_ZEICHEN)[number]

/** Werte mit dem Zeitpunkt ihrer letzten Änderung je Schlüssel (fehlt: nie geändert); beim Zusammenführen gilt der neuere */
export interface Stamped<T> {
  values: Partial<T>
  at: Partial<Record<keyof T, number>>
}

export interface DayRecord {
  day: string
  at: number
}

/** Sprung im Pfad (progress.svelte.ts) */
export interface JumpRecord {
  unit: string
  at: number
}

export interface Lernstand {
  app: typeof LERNSTAND_APP
  type: 'lernstand'
  version: typeof LERNSTAND_VERSION
  /** erstellt (ms) */
  created: number
  lessons: LessonProgress[]
  items: MemoryItem[]
  /** Lernprotokoll ohne die Nummer des Geräts */
  activity: Activity[]
  days: DayRecord[]
  cards: CardRecord[]
  cardLog: CardLogRecord[]
  decks: CustomDeck[]
  /** gelöschte eigene Decks: ID → Zeitpunkt, damit sie nicht vom anderen Gerät zurückkommen */
  deletedDecks: Record<string, number>
  jump?: JumpRecord
  mastered: Record<string, number>
  marks: Record<string, Mark>
  pinyin: PinyinProgress
  tones: PinyinProgress
  toneConfusions: ConfusionStats
  /** Schwächen bei „Bausteine üben“ (lib/zeichen/baustein-quiz.ts) */
  bausteinWeak: Record<string, number>
  momoSeen: string[]
  settings: Stamped<Pick<Settings, SyncedSetting>>
  zeichenSettings: Stamped<Pick<ZeichenSettings, SyncedZeichen>>
  /** zuletzt „Lernstand zurücksetzen“ (fehlt: nie): Älteres gilt dann auf allen Geräten als gelöscht */
  resetAt?: number
}

/** leerer Lernstand (etwa ein neues Gerät) */
export function emptyLernstand(created = 0): Lernstand {
  return {
    app: LERNSTAND_APP,
    type: 'lernstand',
    version: LERNSTAND_VERSION,
    created,
    lessons: [],
    items: [],
    activity: [],
    days: [],
    cards: [],
    cardLog: [],
    decks: [],
    deletedDecks: {},
    mastered: {},
    marks: {},
    pinyin: { stages: {} },
    tones: { stages: {} },
    toneConfusions: {},
    bausteinWeak: {},
    momoSeen: [],
    settings: { values: {}, at: {} },
    zeichenSettings: { values: {}, at: {} },
  }
}

// ---------- Einlesen ----------

type Loose = Record<string, unknown>

const isObj = (v: unknown): v is Loose => typeof v === 'object' && v !== null && !Array.isArray(v)
const isNum = (v: unknown): v is number => typeof v === 'number' && Number.isFinite(v)
const isStr = (v: unknown): v is string => typeof v === 'string'
const optNum = (v: unknown): number | undefined => (isNum(v) ? v : undefined)
/** nur gesetzte Felder übernehmen */
const defined = <T extends object>(o: T): T =>
  Object.fromEntries(Object.entries(o).filter(([, v]) => v !== undefined)) as T

function list<T>(v: unknown, read: (x: Loose) => T | undefined): T[] {
  if (!Array.isArray(v)) return []
  const out: T[] = []
  for (const x of v) {
    if (!isObj(x)) continue
    const r = read(x)
    if (r !== undefined) out.push(r)
  }
  return out
}

function record<T>(v: unknown, read: (x: unknown) => T | undefined): Record<string, T> {
  const out: Record<string, T> = {}
  if (!isObj(v)) return out
  for (const [k, x] of Object.entries(v)) {
    const r = read(x)
    if (r !== undefined) out[k] = r
  }
  return out
}

function readLesson(x: Loose): LessonProgress | undefined {
  if (!isStr(x.lessonId) || !isNum(x.level) || !isNum(x.xp) || !isNum(x.lastAt) || !isNum(x.count)) return undefined
  return defined({
    lessonId: x.lessonId,
    level: x.level,
    xp: x.xp,
    parts: optNum(x.parts),
    doneAt: optNum(x.doneAt),
    freshAt: optNum(x.freshAt),
    lastAt: x.lastAt,
    count: x.count,
  })
}

function readItem(x: Loose): MemoryItem | undefined {
  if (!isStr(x.id) || !isNum(x.box) || !isNum(x.due) || !isNum(x.seen) || !isNum(x.wrong) || !isNum(x.last))
    return undefined
  const weak = record(x.weak, (v) => (isNum(v) ? v : undefined))
  return defined({
    id: x.id,
    box: x.box,
    due: x.due,
    seen: x.seen,
    wrong: x.wrong,
    last: x.last,
    run: optNum(x.run),
    weak: isObj(x.weak) ? weak : undefined,
  })
}

const KINDS: readonly Activity['kind'][] = ['lektion', 'wiederholung', 'einstufung', 'pruefung', 'meisterung']

function readActivity(x: Loose): Activity | undefined {
  if (
    !isNum(x.at) ||
    !KINDS.includes(x.kind as Activity['kind']) ||
    !isNum(x.xp) ||
    !isNum(x.correct) ||
    !isNum(x.total)
  )
    return undefined
  return defined({
    at: x.at,
    kind: x.kind as Activity['kind'],
    lessonId: isStr(x.lessonId) ? x.lessonId : undefined,
    xp: x.xp,
    correct: x.correct,
    total: x.total,
  })
}

function readDay(x: Loose): DayRecord | undefined {
  return isStr(x.day) && /^\d{4}-\d{1,2}-\d{1,2}$/.test(x.day) && isNum(x.at) ? { day: x.day, at: x.at } : undefined
}

/** Zeitpunkt aus einer Datei: In JSON stehen Daten als Text, IndexedDB speichert sie als Date */
function toDate(v: unknown): Date | undefined {
  if (v instanceof Date) return Number.isNaN(v.getTime()) ? undefined : v
  if (!isStr(v) && !isNum(v)) return undefined
  const d = new Date(v)
  return Number.isNaN(d.getTime()) ? undefined : d
}

function readCard(x: Loose): CardRecord | undefined {
  if (
    !isStr(x.id) ||
    !isStr(x.wordKey) ||
    !QUIZ_TYPES.includes(x.type as CardRecord['type']) ||
    !isNum(x.createdAt) ||
    !isObj(x.fsrs)
  )
    return undefined
  const f = x.fsrs
  const due = toDate(f.due)
  if (!due) return undefined
  // Pflicht sind die Werte, mit denen ts-fsrs rechnet; weitere Zahlen (etwa aus älteren Fassungen) bleiben, wie sie sind
  const required = ['stability', 'difficulty', 'scheduled_days', 'reps', 'lapses', 'state'] as const
  if (required.some((k) => !isNum(f[k]))) return undefined
  const fsrs = defined({
    ...Object.fromEntries(Object.entries(f).filter(([k, v]) => isNum(v) && k !== 'due' && k !== 'last_review')),
    due,
    last_review: toDate(f.last_review),
  }) as unknown as CardRecord['fsrs']
  return defined({
    id: x.id,
    wordKey: x.wordKey,
    type: x.type as CardRecord['type'],
    fsrs,
    createdAt: x.createdAt,
    grade:
      x.grade === 1 || x.grade === 2 || x.grade === 3 || x.grade === 4 ? (x.grade as CardRecord['grade']) : undefined,
    clean: x.clean === true ? true : undefined,
  })
}

function readCardLog(x: Loose): CardLogRecord | undefined {
  if (!isStr(x.cardId) || !QUIZ_TYPES.includes(x.type as CardRecord['type']) || !isNum(x.rating) || !isNum(x.at))
    return undefined
  return defined({
    cardId: x.cardId,
    type: x.type as CardRecord['type'],
    rating: x.rating,
    at: x.at,
    practice: x.practice === true ? (true as const) : undefined,
  })
}

/** ein Wort aus einem Deck oder einer Markierung: nur die bekannten Felder, Längen begrenzt */
function readWord(v: unknown): CustomDeck['words'][number] | undefined {
  if (!isObj(v) || !isStr(v.s) || !v.s || v.s.length > 40 || !isStr(v.m)) return undefined
  return defined({
    s: v.s,
    n: isStr(v.n) ? v.n.slice(0, 120) : '',
    m: v.m.slice(0, 200),
    x: isStr(v.x) ? v.x.slice(0, 600) : undefined,
    h: v.h === 1 ? (1 as const) : undefined,
    a: Array.isArray(v.a) ? v.a.filter((a): a is string => isStr(a) && a.length <= 40).slice(0, 6) : undefined,
  })
}

function readDeck(x: Loose): CustomDeck | undefined {
  if (!isStr(x.id) || !isStr(x.name) || !isNum(x.createdAt) || !Array.isArray(x.words)) return undefined
  const words = x.words.map(readWord).filter((w) => w !== undefined)
  return defined({
    id: x.id,
    name: x.name.slice(0, 60),
    words,
    createdAt: x.createdAt,
    updatedAt: optNum(x.updatedAt),
  })
}

function readMark(v: unknown): Mark | undefined {
  if (!isObj(v) || !isNum(v.at)) return undefined
  const word = readWord(v.word)
  if (!word) return undefined
  return defined({
    flag: typeof v.flag === 'boolean' ? v.flag : undefined,
    hidden: typeof v.hidden === 'boolean' ? v.hidden : undefined,
    at: v.at,
    word,
  })
}

function readStages(v: unknown): PinyinProgress {
  const stages = isObj(v)
    ? record(v.stages, (s) => (isObj(s) && isNum(s.at) && isNum(s.best) ? { at: s.at, best: s.best } : undefined))
    : {}
  return { stages }
}

function readStamps<K extends string>(v: unknown, keys: readonly K[]): Partial<Record<K, number>> {
  const out: Partial<Record<K, number>> = {}
  if (!isObj(v)) return out
  for (const k of keys) if (isNum(v[k])) out[k] = v[k]
  return out
}

/** Einstellungen, die mitwandern, mit Zeitstempeln (aus einer Datei oder aus „meta“) */
export function readStampedSettings(v: unknown): Lernstand['settings'] {
  if (!isObj(v)) return { values: {}, at: {} }
  const raw = isObj(v.values) ? v.values : {}
  const values: Lernstand['settings']['values'] = {}
  if (raw.voice === 'f' || raw.voice === 'm') values.voice = raw.voice
  if (raw.pinyin === 'immer' || raw.pinyin === 'automatisch' || raw.pinyin === 'aus') values.pinyin = raw.pinyin
  for (const k of ['toneColors', 'strokeIntro', 'zeichenInPath', 'reviewZeichen'] as const)
    if (typeof raw[k] === 'boolean') values[k] = raw[k]
  return { values, at: readStamps(v.at, SYNCED_SETTINGS) }
}

/** Einstellungen unter „Zeichen üben“ mit Zeitstempeln (aus einer Datei oder aus „meta“) */
export function readStampedZeichen(v: unknown): Lernstand['zeichenSettings'] {
  if (!isObj(v)) return { values: {}, at: {} }
  const raw = isObj(v.values) ? v.values : {}
  const values: Lernstand['zeichenSettings']['values'] = {}
  if (isNum(raw.newPerDay)) values.newPerDay = Math.min(50, Math.max(0, Math.round(raw.newPerDay)))
  if (isObj(raw.types)) {
    const types = raw.types
    values.types = Object.fromEntries(QUIZ_TYPES.map((t) => [t, types[t] !== false])) as ZeichenSettings['types']
  }
  if (raw.source === 'lessons' || raw.source === 'own') values.source = raw.source
  if (Array.isArray(raw.activeDecks)) values.activeDecks = raw.activeDecks.filter(isStr)
  return { values, at: readStamps(v.at, SYNCED_ZEICHEN) }
}

/** Fehler beim Einlesen, mit einer Meldung für die Oberfläche */
export class LernstandError extends Error {}

/** Text einer Lernstand-Datei lesen und prüfen; Unbekanntes und Beschädigtes fällt weg */
export function parseLernstand(text: string): Lernstand {
  let data: unknown
  try {
    data = JSON.parse(text)
  } catch {
    throw new LernstandError('Diese Datei lässt sich nicht lesen. Ist es eine Lernstand-Datei von Momozì 2?')
  }
  if (!isObj(data) || data.app !== LERNSTAND_APP || data.type !== 'lernstand')
    throw new LernstandError('Das ist keine Lernstand-Datei von Momozì 2.')
  if (data.version !== LERNSTAND_VERSION)
    throw new LernstandError('Diese Datei stammt aus einer neueren Fassung der App. Bitte die App erst aktualisieren.')
  const jump =
    isObj(data.jump) && isStr(data.jump.unit) && isNum(data.jump.at)
      ? { unit: data.jump.unit, at: data.jump.at }
      : undefined
  return defined({
    app: LERNSTAND_APP,
    type: 'lernstand' as const,
    version: LERNSTAND_VERSION,
    created: isNum(data.created) ? data.created : 0,
    lessons: list(data.lessons, readLesson),
    items: list(data.items, readItem),
    activity: list(data.activity, readActivity),
    days: list(data.days, readDay),
    cards: list(data.cards, readCard),
    cardLog: list(data.cardLog, readCardLog),
    decks: list(data.decks, readDeck),
    deletedDecks: record(data.deletedDecks, (v) => (isNum(v) ? v : undefined)),
    jump,
    mastered: record(data.mastered, (v) => (isNum(v) ? v : undefined)),
    marks: record(data.marks, readMark),
    pinyin: readStages(data.pinyin),
    tones: readStages(data.tones),
    toneConfusions: record(data.toneConfusions, (v) => (isNum(v) && v >= 0 ? v : undefined)),
    bausteinWeak: record(data.bausteinWeak, (v) => (isNum(v) && v > 0 && v <= WEAK_MAX ? v : undefined)),
    momoSeen: Array.isArray(data.momoSeen) ? data.momoSeen.filter(isStr) : [],
    settings: readStampedSettings(data.settings),
    zeichenSettings: readStampedZeichen(data.zeichenSettings),
    resetAt: optNum(data.resetAt),
  })
}

/** Dateiname, etwa „momozi2-lernstand-2026-12-07.json“ (Gerätezeit) */
export function lernstandFilename(now: Date, ext: 'json' | 'txt' = 'json'): string {
  const p = (n: number) => String(n).padStart(2, '0')
  return `momozi2-lernstand-${now.getFullYear()}-${p(now.getMonth() + 1)}-${p(now.getDate())}.${ext}`
}

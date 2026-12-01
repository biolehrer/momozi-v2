// Lernstand im Lernpfad: geschaffte Teile und abgeschlossene Lektionen, Lernkartei (wie sicher Wörter und Sätze
// sitzen) und Lernprotokoll – alles in IndexedDB (lib/db.ts). Die Rechenlogik steht in progress.ts und memory.ts.
// Dazu das Sprungziel: die Einheit, zu der man zuletzt vorgesprungen ist (lib/placement.ts), und beim Abschlusstest
// (lib/exam.ts) der angefangene Versuch und der Lesetext des letzten Versuchs, alles im Speicher „meta“.
// Prototyp: Der Lernstand darf bei größeren Umbauten verloren gehen.
import { partCount, type PathLesson, type PathNodeEntry } from './content'
import { db, getMeta, plain } from './db'
import type { ExamState } from './exam'
import { MOCK_XP, type MockSets, type MockState } from './mock-exam'
import { isDue, rememberRound, type ItemId, type MemoryItem } from './memory'
import { finishPart, partsDone, REVIEW_XP, type PartResult } from './progress'
import { learnedNow, refreshStreak } from './streak.svelte'
import type { Activity, LessonProgress } from './types'
import { INTRO_META, SESSION_META } from './zeichen/types'

let lessons = $state.raw(new Map<string, LessonProgress>())
let items = $state.raw(new Map<string, MemoryItem>())
let totalXp = $state(0)
let jump = $state<string | undefined>()

/** Sprung im Pfad, wie er gespeichert wird */
interface Jump {
  unit: string
  at: number
}

export const progress = {
  get lessons(): ReadonlyMap<string, LessonProgress> {
    return lessons
  },
  get items(): ReadonlyMap<string, MemoryItem> {
    return items
  },
  /** alle XP aus Lektionen und Wiederholungen */
  get xp(): number {
    return totalXp
  },
  /** Einheit, zu der man zuletzt vorgesprungen ist (fehlt: nie gesprungen); davor Übersprungenes bleibt offen */
  get jump(): string | undefined {
    return jump
  },
}

/** abgeschlossene Lektionen: alle Teile geschafft (Einträge aus der Zeit vor den Teilen gelten als abgeschlossen) */
export function doneLessons(): Set<string> {
  const done = new Set<string>()
  for (const l of lessons.values()) if (l.doneAt !== undefined) done.add(l.lessonId)
  return done
}

/** geschaffte Teile einer Lektion (eine abgeschlossene zählt ganz), etwa für lib/grammar.ts */
export function partsDoneOf(lesson: PathLesson): number {
  return partsDone(lessons.get(lesson.id), partCount(lesson))
}

export function dueCount(now = Date.now()): number {
  let n = 0
  for (const i of items.values()) if (isDue(i, now)) n++
  return n
}

export async function loadProgress() {
  const d = await db()
  const [ls, its, acts, j] = await Promise.all([d.getAll('lessons'), d.getAll('items'), d.getAll('activity'), getMeta<Jump>('jump')])
  lessons = new Map(ls.map((l) => [l.lessonId, l]))
  items = new Map(its.map((i) => [i.id, i]))
  totalXp = acts.reduce((n, a) => n + a.xp, 0)
  jump = typeof j?.unit === 'string' ? j.unit : undefined
}

/** Ergebnis einer Übungsrunde (lib/lesson/session.ts) */
export interface RoundResult {
  /** erster Versuch je Wort oder Satz */
  first: Record<ItemId, boolean>
  /** erster Versuch je Wort oder Satz und Übungsform (Session.forms; Schwächen in der Lernkartei) */
  forms?: Record<string, boolean>
  correct: number
  answered: number
}

async function save(r: RoundResult, activity: Omit<Activity, 'at' | 'correct' | 'total'>, lesson?: LessonProgress) {
  const now = Date.now()
  const changed = remembered(r.first, now, r.forms)
  const next = new Map(items)
  for (const item of changed) next.set(item.id, item)
  const d = await db()
  const tx = d.transaction(['lessons', 'items', 'activity'], 'readwrite')
  try {
    await Promise.all([
      ...changed.map((i) => tx.objectStore('items').put(i)),
      tx.objectStore('activity').add({ ...activity, at: now, correct: r.correct, total: r.answered }),
      ...(lesson ? [tx.objectStore('lessons').put(lesson)] : []),
      tx.done,
    ])
  } catch (e) {
    try {
      tx.abort()
    } catch {
      /* schon beendet */
    }
    throw e
  }
  items = next
  totalXp += activity.xp
  if (lesson) lessons = new Map(lessons).set(lesson.lessonId, lesson)
  await learnedNow()
}

/**
 * Runde zu einer Lektion abgeschlossen (ein Teil ab 0 oder die gemischte Runde „mix“): geschaffte Teile, XP,
 * Lernkartei, Tagesserie
 */
export async function finishLesson(lesson: PathLesson, part: number | 'mix', r: RoundResult): Promise<PartResult> {
  const res = finishPart(lessons.get(lesson.id), lesson, part, Date.now())
  await save(r, { kind: 'lektion', lessonId: lesson.id, xp: res.xp }, res.record)
  return res
}

/** Training, Geschichte oder Gespräch abgeschlossen: wie eine Lektion mit einem Teil (beim ersten Mal volle XP) */
export async function finishNode(node: PathNodeEntry, r: RoundResult): Promise<PartResult> {
  const res = finishPart(lessons.get(node.id), node, 0, Date.now())
  await save(r, { kind: 'lektion', lessonId: node.id, xp: res.xp }, res.record)
  return res
}

/** freie Wiederholung abgeschlossen */
export async function finishReview(r: RoundResult): Promise<{ xp: number }> {
  await save(r, { kind: 'wiederholung', xp: REVIEW_XP })
  return { xp: REVIEW_XP }
}

/** erster Versuch je Wort oder Satz (und je Übungsform) als Einträge der Lernkartei */
function remembered(first: Readonly<Record<ItemId, boolean>>, now: number, forms: Readonly<Record<string, boolean>> = {}): MemoryItem[] {
  return rememberRound((id) => items.get(id), first, forms, now)
}

/**
 * Zu einer späteren Einheit springen (lib/placement.ts): Ihr erster offener Schritt ist dann dran, alles davor bleibt
 * offen. Bringt keine XP, Übersprungenes zählt nicht als geschafft. `answers`: nach einem Einstufungstest die Antworten
 * zu dem, was man überspringt (skippedAnswers); sie kommen in die Lernkartei, was danebenging, also bald zur
 * Wiederholung.
 */
export async function jumpTo(unitId: string, answers: Readonly<Record<ItemId, boolean>> = {}) {
  const changed = remembered(answers, Date.now())
  const d = await db()
  const tx = d.transaction(['items', 'meta'], 'readwrite')
  try {
    await Promise.all([
      ...changed.map((i) => tx.objectStore('items').put(i)),
      tx.objectStore('meta').put({ unit: unitId, at: Date.now() } satisfies Jump, 'jump'),
      tx.done,
    ])
  } catch (e) {
    try {
      tx.abort()
    } catch {
      /* schon beendet */
    }
    throw e
  }
  if (changed.length) items = new Map([...items, ...changed.map((i) => [i.id, i] as const)])
  jump = unitId
}

/**
 * Einstufungstest abgeschlossen: XP und Tagesserie wie eine freie Wiederholung. In die Lernkartei kommen die Antworten
 * erst, wenn man danach springt (jumpTo); sonst kommt der Stoff mit den Lektionen.
 */
export async function finishPlacement(r: RoundResult): Promise<{ xp: number }> {
  await save({ ...r, first: {}, forms: {} }, { kind: 'einstufung', xp: REVIEW_XP })
  return { xp: REVIEW_XP }
}

/** Schlüssel im Speicher „meta“: angefangener Versuch eines Abschlusstests und Lesetext seines letzten Versuchs */
const EXAM_KEY = 'exam:'
const EXAM_LAST_KEY = 'exam-last:'
/** alle Schlüssel, die mit `prefix` beginnen */
const startingWith = (prefix: string) => IDBKeyRange.bound(prefix, `${prefix}\uffff`)

/** Abschlusstest `lessonId`: der gespeicherte Versuch (ungeprüft, lib/exam.ts resumable) und der letzte Lesetext */
export async function loadExam(lessonId: string): Promise<{ state: unknown; lastReading?: string }> {
  const [state, last] = await Promise.all([getMeta<unknown>(EXAM_KEY + lessonId), getMeta<unknown>(EXAM_LAST_KEY + lessonId)])
  return { state, ...(typeof last === 'string' ? { lastReading: last } : {}) }
}

/** angefangenen Versuch speichern (nach dem Start und nach jeder Antwort), damit man nach einer Pause weitermacht */
export async function saveExam(state: ExamState) {
  await (await db()).put('meta', plain(state), EXAM_KEY + state.lesson)
}

/** angefangenen Versuch verwerfen (neu anfangen) */
export async function dropExam(lessonId: string) {
  await (await db()).delete('meta', EXAM_KEY + lessonId)
}

/**
 * Abschlusstest abgegeben (lib/exam.ts, examResult): Bestanden ist die Testlektion geschafft, beim ersten Mal mit
 * LESSON_XP.test, danach mit der Hälfte; nicht bestanden gibt es XP wie für eine Wiederholung. Die Antworten zu Wörtern
 * und Sätzen (examAnswers) kommen in jedem Fall in die Lernkartei, Fehler also bald zur Wiederholung. Der Versuch wird
 * gelöscht, sein Lesetext gemerkt (beim nächsten Versuch kommt ein anderer).
 */
export async function finishExam(lesson: PathLesson, passed: boolean, r: RoundResult, reading?: string): Promise<{ xp: number; fresh: boolean }> {
  const res = passed ? finishPart(lessons.get(lesson.id), lesson, 0, Date.now()) : undefined
  const xp = res?.xp ?? REVIEW_XP
  await save(r, { kind: 'pruefung', lessonId: lesson.id, xp }, res?.record)
  const d = await db()
  const tx = d.transaction('meta', 'readwrite')
  await Promise.all([
    tx.store.delete(EXAM_KEY + lesson.id),
    ...(reading ? [tx.store.put(reading, EXAM_LAST_KEY + lesson.id)] : []),
    tx.done,
  ])
  return { xp, fresh: !!res?.fresh }
}

/** Schlüssel im Speicher „meta“: angefangener Probetest einer Stufe und die Aufgabensätze seines letzten Versuchs */
const MOCK_KEY = 'mock:'
const MOCK_LAST_KEY = 'mock-last:'

/** Probetest der Stufe `level`: der gespeicherte Versuch (ungeprüft, lib/mock-exam.ts resumeMock) und die letzten Sätze */
export async function loadMock(level: number): Promise<{ state: unknown; last?: Partial<MockSets> }> {
  const [state, last] = await Promise.all([getMeta<unknown>(MOCK_KEY + level), getMeta<unknown>(MOCK_LAST_KEY + level)])
  return { state, ...(last && typeof last === 'object' ? { last: last as Partial<MockSets> } : {}) }
}

/** angefangenen Probetest speichern (nach jeder Antwort, jedem Schritt und beim Unterbrechen) */
export async function saveMock(state: MockState) {
  await (await db()).put('meta', plain(state), MOCK_KEY + state.level)
}

/**
 * Probetest abgegeben: XP und Tagesserie wie eine Runde (MOCK_XP), im Protokoll als „probetest“. Die Aufgaben sind
 * eigene Sätze, nicht die des Lernpfads, und kommen darum nicht in die Lernkartei. Der Versuch wird gelöscht, seine
 * Aufgabensätze gemerkt (beim nächsten Versuch kommen nach Möglichkeit andere).
 */
export async function finishMock(state: MockState, correct: number, total: number): Promise<{ xp: number }> {
  await save({ first: {}, forms: {}, correct, answered: total }, { kind: 'probetest', xp: MOCK_XP })
  const d = await db()
  const tx = d.transaction('meta', 'readwrite')
  await Promise.all([tx.store.delete(MOCK_KEY + state.level), tx.store.put(plain(state.sets), MOCK_LAST_KEY + state.level), tx.done])
  return { xp: MOCK_XP }
}

/**
 * Lernstand löschen (Lektionen, Lernkartei, Protokoll, Tagesserie, Sprung, Abschlusstests, Probetests, unter „Zeichen üben“ die
 * Karten und die offene Runde); Einstellungen, eigene Decks und Markierungen bleiben
 */
export async function resetProgress() {
  const d = await db()
  const tx = d.transaction(['lessons', 'items', 'activity', 'days', 'cards', 'cardLog', 'meta'], 'readwrite')
  await Promise.all([
    tx.objectStore('lessons').clear(),
    tx.objectStore('items').clear(),
    tx.objectStore('activity').clear(),
    tx.objectStore('days').clear(),
    tx.objectStore('cards').clear(),
    tx.objectStore('cardLog').clear(),
    tx.objectStore('meta').delete('jump'),
    tx.objectStore('meta').delete(SESSION_META),
    tx.objectStore('meta').delete(INTRO_META),
    tx.objectStore('meta').delete(startingWith(EXAM_KEY)),
    tx.objectStore('meta').delete(startingWith(EXAM_LAST_KEY)),
    tx.objectStore('meta').delete(startingWith(MOCK_KEY)),
    tx.objectStore('meta').delete(startingWith(MOCK_LAST_KEY)),
    tx.done,
  ])
  lessons = new Map()
  items = new Map()
  totalXp = 0
  jump = undefined
  await refreshStreak()
}

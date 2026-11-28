// Lernstand im Lernpfad: abgeschlossene Lektionen, Lernkartei (wie sicher Wörter und Sätze sitzen) und
// Lernprotokoll – alles in IndexedDB (lib/db.ts). Die Rechenlogik steht in progress.ts und memory.ts.
// Prototyp: Der Lernstand darf bei größeren Umbauten verloren gehen.
import type { PathLesson } from './content'
import { db } from './db'
import { isDue, rememberResult, type ItemId, type MemoryItem } from './memory'
import { lessonXp, REVIEW_XP } from './progress'
import { learnedNow, refreshStreak } from './streak.svelte'
import type { Activity, LessonProgress } from './types'

let lessons = $state.raw(new Map<string, LessonProgress>())
let items = $state.raw(new Map<string, MemoryItem>())
let totalXp = $state(0)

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
}

export function doneLessons(): Set<string> {
  return new Set(lessons.keys())
}

export function dueCount(now = Date.now()): number {
  let n = 0
  for (const i of items.values()) if (isDue(i, now)) n++
  return n
}

export async function loadProgress() {
  const d = await db()
  const [ls, its, acts] = await Promise.all([d.getAll('lessons'), d.getAll('items'), d.getAll('activity')])
  lessons = new Map(ls.map((l) => [l.lessonId, l]))
  items = new Map(its.map((i) => [i.id, i]))
  totalXp = acts.reduce((n, a) => n + a.xp, 0)
}

/** Ergebnis einer Übungsrunde (lib/lesson/session.ts) */
export interface RoundResult {
  /** erster Versuch je Wort oder Satz */
  first: Record<ItemId, boolean>
  correct: number
  answered: number
}

async function save(r: RoundResult, activity: Omit<Activity, 'at' | 'correct' | 'total'>, lesson?: LessonProgress) {
  const now = Date.now()
  const next = new Map(items)
  const changed: MemoryItem[] = []
  for (const [id, ok] of Object.entries(r.first)) {
    const item = rememberResult(items.get(id), id, ok, now)
    next.set(id, item)
    changed.push(item)
  }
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

/** Lektion abgeschlossen: XP, Lernkartei, Tagesserie */
export async function finishLesson(lesson: PathLesson, r: RoundResult): Promise<{ xp: number; firstTime: boolean }> {
  const now = Date.now()
  const prev = lessons.get(lesson.id)
  const xp = lessonXp(lesson.kind, !!prev)
  const record: LessonProgress = prev
    ? { ...prev, xp: prev.xp + xp, lastAt: now, count: prev.count + 1 }
    : { lessonId: lesson.id, level: lesson.level, xp, doneAt: now, lastAt: now, count: 1 }
  await save(r, { kind: 'lektion', lessonId: lesson.id, xp }, record)
  return { xp, firstTime: !prev }
}

/** freie Wiederholung abgeschlossen */
export async function finishReview(r: RoundResult): Promise<{ xp: number }> {
  await save(r, { kind: 'wiederholung', xp: REVIEW_XP })
  return { xp: REVIEW_XP }
}

/** Lernstand löschen (Lektionen, Lernkartei, Protokoll, Tagesserie); Einstellungen bleiben */
export async function resetProgress() {
  const d = await db()
  const tx = d.transaction(['lessons', 'items', 'activity', 'days'], 'readwrite')
  await Promise.all([
    tx.objectStore('lessons').clear(),
    tx.objectStore('items').clear(),
    tx.objectStore('activity').clear(),
    tx.objectStore('days').clear(),
    tx.done,
  ])
  lessons = new Map()
  items = new Map()
  totalXp = 0
  await refreshStreak()
}

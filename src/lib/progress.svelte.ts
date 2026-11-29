// Lernstand im Lernpfad: geschaffte Teile und abgeschlossene Lektionen, Lernkartei (wie sicher Wörter und Sätze
// sitzen) und Lernprotokoll – alles in IndexedDB (lib/db.ts). Die Rechenlogik steht in progress.ts und memory.ts.
// Prototyp: Der Lernstand darf bei größeren Umbauten verloren gehen.
import type { PathLesson, PathNodeEntry } from './content'
import { db } from './db'
import { isDue, rememberResult, type ItemId, type MemoryItem } from './memory'
import { finishPart, REVIEW_XP, type PartResult } from './progress'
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

/** abgeschlossene Lektionen: alle Teile geschafft (Einträge aus der Zeit vor den Teilen gelten als abgeschlossen) */
export function doneLessons(): Set<string> {
  const done = new Set<string>()
  for (const l of lessons.values()) if (l.doneAt !== undefined) done.add(l.lessonId)
  return done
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

// Lernstand im Lernpfad: geschaffte Teile und abgeschlossene Lektionen, Lernkartei (wie sicher Wörter und Sätze
// sitzen) und Lernprotokoll – alles in IndexedDB (lib/db.ts). Die Rechenlogik steht in progress.ts und memory.ts.
// Dazu das Sprungziel: die Einheit, zu der man zuletzt vorgesprungen ist (lib/path/placement.ts), und beim Abschlusstest
// (lib/exam.ts) der angefangene Versuch und die Aufgabensätze des letzten Versuchs, alles im Speicher „meta“.
// Der Lernstand hängt an den IDs der Lektionen, Knoten, Wörter und Sätze; sie bleiben darum stabil.
import { partCount, type PathLesson, type PathNodeEntry } from './content'
import { db, getMeta, plain } from './db'
import type { ExamSets, ExamState } from './exam'
import { MASTERY_XP, readMastered } from './path/mastery'
import { assumeKnown, rememberRound, type ItemId, type MemoryItem } from './memory'
import { finishPart, partsDone, REVIEW_XP, type PartResult } from './progress'
import { learnedNow, refreshStreak } from './streak.svelte'
import type { Activity, LessonProgress } from './types'
import { RESET_META } from './sync/stamps'
import { INTRO_META, SESSION_META } from './zeichen/types'

let lessons = $state.raw(new Map<string, LessonProgress>())
let items = $state.raw(new Map<string, MemoryItem>())
let totalXp = $state(0)
let jump = $state<string | undefined>()
/** Zeitpunkt des letzten Sprungs (Momos Station, progress.ts momoIndex) */
let jumpAt = $state<number | undefined>()
/** gemeisterte Rollen (lib/path/mastery.ts): Einheit → Zeitpunkt, im Speicher „meta“ unter MASTERED_META */
let mastered = $state.raw(new Map<string, number>())
export const MASTERED_META = 'mastered'
/** Sprung im Pfad, im Speicher „meta“ */
export const JUMP_META = 'jump'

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
  /** wann man zuletzt vorgesprungen ist (fehlt: nie) */
  get jumpAt(): number | undefined {
    return jumpAt
  },
  /** gemeisterte Rollen (Meisterprüfung bestanden): Einheit → Zeitpunkt */
  get mastered(): ReadonlyMap<string, number> {
    return mastered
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

export async function loadProgress() {
  const d = await db()
  const [ls, its, acts, j, m] = await Promise.all([
    d.getAll('lessons'),
    d.getAll('items'),
    d.getAll('activity'),
    getMeta<Jump>(JUMP_META),
    getMeta<unknown>(MASTERED_META),
  ])
  lessons = new Map(ls.map((l) => [l.lessonId, l]))
  items = new Map(its.map((i) => [i.id, i]))
  totalXp = acts.reduce((n, a) => n + a.xp, 0)
  jump = typeof j?.unit === 'string' ? j.unit : undefined
  jumpAt = jump && typeof j?.at === 'number' ? j.at : undefined
  mastered = readMastered(m)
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

/**
 * Freiwilligen Knoten gelesen (Aussprache): nur als geschafft merken. Ohne XP, Lernkartei und Eintrag für die
 * Tagesserie, denn geübt wird darin nichts.
 */
export async function markNodeRead(node: PathNodeEntry): Promise<void> {
  if (lessons.get(node.id)?.doneAt !== undefined) return
  const res = finishPart(lessons.get(node.id), node, 0, Date.now())
  const d = await db()
  await d.put('lessons', res.record)
  lessons = new Map(lessons).set(node.id, res.record)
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
 * Zu einer späteren Einheit springen (lib/path/placement.ts): Ihr erster offener Schritt ist dann dran, alles davor bleibt
 * offen. Bringt keine XP, Übersprungenes zählt nicht als geschafft. `answers`: nach einem Einstufungstest die Antworten
 * zu dem, was man überspringt (skippedAnswers); sie kommen in die Lernkartei, was danebenging, also bald zur
 * Wiederholung. `words`: alle übersprungenen Wörter (skippedWords); die übrigen davon kommen als vermutlich bekannt
 * dazu (assumeKnown), nach und nach fällig, damit „Wiederholen“ den übersprungenen Stoff aufgreift.
 */
export async function jumpTo(unitId: string, answers: Readonly<Record<ItemId, boolean>> = {}, words: readonly ItemId[] = []) {
  const now = Date.now()
  const answered = remembered(answers, now)
  const known = new Set(answered.map((i) => i.id))
  const changed = [...answered, ...assumeKnown(words, (id) => items.has(id) || known.has(id), now)]
  const d = await db()
  const tx = d.transaction(['items', 'meta'], 'readwrite')
  try {
    await Promise.all([
      ...changed.map((i) => tx.objectStore('items').put(i)),
      tx.objectStore('meta').put({ unit: unitId, at: now } satisfies Jump, JUMP_META),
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
  jumpAt = now
}

/**
 * Einstufungstest abgeschlossen: XP und Tagesserie wie eine freie Wiederholung. In die Lernkartei kommen die Antworten
 * erst, wenn man danach springt (jumpTo); sonst kommt der Stoff mit den Lektionen.
 */
export async function finishPlacement(r: RoundResult): Promise<{ xp: number }> {
  await save({ ...r, first: {}, forms: {} }, { kind: 'einstufung', xp: REVIEW_XP })
  return { xp: REVIEW_XP }
}

/**
 * Meisterprüfung der Einheit `unitId` beendet (lib/path/mastery.ts): Antworten in die Lernkartei wie bei jeder Runde, was
 * danebenging, kommt also bald wieder. Bestanden ist die Rolle gemeistert (beim ersten Mal MASTERY_XP), sonst XP wie
 * für eine Wiederholung.
 */
export async function finishMastery(unitId: string, r: RoundResult, passed: boolean): Promise<{ xp: number; fresh: boolean }> {
  const fresh = passed && !mastered.has(unitId)
  const xp = fresh ? MASTERY_XP : REVIEW_XP
  await save(r, { kind: 'meisterung', xp })
  if (fresh) {
    const next = new Map(mastered).set(unitId, Date.now())
    await (await db()).put('meta', Object.fromEntries(next), MASTERED_META)
    mastered = next
  }
  return { xp, fresh }
}

/** Schlüssel im Speicher „meta“: angefangener Versuch eines Abschlusstests und die Aufgabensätze seines letzten Versuchs */
const EXAM_KEY = 'exam:'
const EXAM_LAST_KEY = 'exam-last:'
/** Aufgabensätze des Versuchs vor dem letzten (ab HSK 5 drei Sätze je Block: Der dritte Versuch meidet beide) */
const EXAM_BEFORE_KEY = 'exam-before:'
/** alle Schlüssel, die mit `prefix` beginnen */
const startingWith = (prefix: string) => IDBKeyRange.bound(prefix, `${prefix}\uffff`)

/** Abschlusstest `lessonId`: der gespeicherte Versuch (ungeprüft, lib/exam.ts resumeExam) und die letzten Aufgabensätze */
export async function loadExam(lessonId: string): Promise<{ state: unknown; last?: Partial<ExamSets>; before?: Partial<ExamSets> }> {
  const [state, last, before] = await Promise.all([
    getMeta<unknown>(EXAM_KEY + lessonId),
    getMeta<unknown>(EXAM_LAST_KEY + lessonId),
    getMeta<unknown>(EXAM_BEFORE_KEY + lessonId),
  ])
  const sets = (x: unknown) => (x && typeof x === 'object' ? (x as Partial<ExamSets>) : undefined)
  return { state, ...(sets(last) ? { last: sets(last) } : {}), ...(sets(before) ? { before: sets(before) } : {}) }
}

/** angefangenen Versuch speichern (nach jeder Antwort, jedem Schritt und beim Unterbrechen) */
export async function saveExam(state: ExamState) {
  await (await db()).put('meta', plain(state), EXAM_KEY + state.lesson)
}

/**
 * Abschlusstest abgegeben (lib/exam.ts, examResult): Bestanden ist die Testlektion geschafft, beim ersten Mal mit
 * LESSON_XP.test, danach mit der Hälfte; nicht bestanden gibt es XP wie für eine Wiederholung. Die Aufgaben sind eigene
 * Sätze im Prüfungsformat, nicht die des Lernpfads, und kommen darum nicht in die Lernkartei. Der Versuch wird
 * gelöscht, seine Aufgabensätze gemerkt, die des Versuchs davor ebenso (beim nächsten Versuch kommen nach Möglichkeit
 * andere als in beiden).
 */
export async function finishExam(
  lesson: PathLesson,
  state: ExamState,
  passed: boolean,
  correct: number,
  total: number,
): Promise<{ xp: number; fresh: boolean }> {
  const res = passed ? finishPart(lessons.get(lesson.id), lesson, 0, Date.now()) : undefined
  const xp = res?.xp ?? REVIEW_XP
  await save({ first: {}, forms: {}, correct, answered: total }, { kind: 'pruefung', lessonId: lesson.id, xp }, res?.record)
  const d = await db()
  const tx = d.transaction('meta', 'readwrite')
  const before = await tx.store.get(EXAM_LAST_KEY + lesson.id)
  await Promise.all([
    tx.store.delete(EXAM_KEY + lesson.id),
    tx.store.put(plain(state.sets), EXAM_LAST_KEY + lesson.id),
    before ? tx.store.put(before, EXAM_BEFORE_KEY + lesson.id) : tx.store.delete(EXAM_BEFORE_KEY + lesson.id),
    tx.done,
  ])
  return { xp, fresh: !!res?.fresh }
}

/**
 * Lernstand löschen (Lektionen, Lernkartei, Protokoll, Tagesserie, Sprung, gemeisterte Rollen, Abschlusstests, unter „Zeichen üben“ die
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
    tx.objectStore('meta').delete(JUMP_META),
    tx.objectStore('meta').delete(MASTERED_META),
    tx.objectStore('meta').delete(SESSION_META),
    tx.objectStore('meta').delete(INTRO_META),
    tx.objectStore('meta').delete(startingWith(EXAM_KEY)),
    tx.objectStore('meta').delete(startingWith(EXAM_LAST_KEY)),
    tx.objectStore('meta').delete(startingWith(EXAM_BEFORE_KEY)),
    // für den Abgleich: Älteres gilt auch auf dem anderen Gerät als gelöscht (lib/sync/merge.ts, afterReset)
    tx.objectStore('meta').put(Date.now(), RESET_META),
    tx.done,
  ])
  lessons = new Map()
  items = new Map()
  totalXp = 0
  jump = undefined
  jumpAt = undefined
  mastered = new Map()
  await refreshStreak()
}

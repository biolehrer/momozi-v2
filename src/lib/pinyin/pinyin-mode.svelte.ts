// Pinyin-Stufe anwenden: Einstellung, geschaffte Lektionen und Lernkartei zusammenführen (Rechenlogik in
// pinyin-mode.ts). Aufrufe in $derived oder im Markup verfolgen alle drei, sodass ein Wechsel der Stufe sofort wirkt.
// `level`: HSK-Stufe des Inhalts (Lektion, Training, Text); ab STRICT_LEVEL greift „Automatisch“ strenger. Ohne Stufe
// (Zeichen üben, Sprech-Versuch) gilt die Regel wie bis HSK 2.
import { course, type Course } from '../course.svelte'
import { partsOf, newWordsOf } from '../content'
import { newReadings, type NewReading } from './new-reading'
import { baseKey } from '../word-forms'
import {
  AUTO_AFTER_LESSONS,
  autoStatus,
  autoStatusShort,
  pinyinShow,
  secureWordCount,
  STRICT_LEVEL,
  type PinyinMode,
  type PinyinShow,
  type StrictContext,
} from './pinyin-mode'
import { doneLessons, partsDoneOf, progress } from '../progress.svelte'
import { currentLevel } from '../progress'
import { unitStart } from '../path/placement'
import { app, saveSettings } from '../state.svelte'

/** geschaffte neue Lektionen im Pfad (alle Teile) */
export function newLessonsDone(): number {
  const path = course.data?.path ?? []
  const done = doneLessons()
  let n = 0
  for (const l of path) if (l.kind === 'neu' && done.has(l.id)) n++
  return n
}

/**
 * höchste HSK-Stufe, in der man schon einen Teil einer neuen Lektion geschafft hat (0: noch keinen). Ein Teil genügt:
 * Wer in HSK 5 den ersten Teil gelernt hat, wiederholt danach mit der Pinyin-Regel von HSK 5, nicht mit Pinyin überall.
 */
export function startedLevel(): number {
  let max = 0
  for (const l of course.data?.path ?? []) if (l.kind === 'neu' && l.level > max && partsDoneOf(l) > 0) max = l.level
  return max
}

/** Stufe der freien Wiederholung: Sie mischt alles, was man gelernt hat, und folgt der Stufe, die man begonnen hat */
export const reviewLevel = startedLevel

/** je Kurs einmal gebaut: Lektion, die einen Namen einführt, und neue Lesungen */
const lookups = new WeakMap<
  Course,
  { nameLesson: Map<string, { id: string; level: number }>; readings: (key: string) => NewReading[]; newReading: (key: string) => boolean }
>()
function lookupsOf(d: Course) {
  let l = lookups.get(d)
  if (!l) {
    const nameLesson = new Map<string, { id: string; level: number }>()
    for (const lesson of d.path)
      for (const part of partsOf(lesson)) for (const k of newWordsOf(part)) if (d.names?.has(k) && !nameLesson.has(k)) nameLesson.set(k, { id: lesson.id, level: lesson.level })
    const find = newReadings(d.words, (k) => d.wordLevel.get(k), (k) => d.wordOrder.get(k))
    l = { nameLesson, readings: find, newReading: (k) => find(k).length > 0 }
    lookups.set(d, l)
  }
  return l
}

/** Neue Lesungen bekannter Zeichen in einem Wort (Hinweis auf der Karte „Neues Wort“) */
export function newReadingsOf(key: string): NewReading[] {
  const d = course.data
  return d ? lookupsOf(d).readings(baseKey(d.words, key)) : []
}

/** Angaben für die strengere Regel, wenn der Inhalt ab STRICT_LEVEL ist */
function strictContext(level: number | undefined): StrictContext | undefined {
  const d = course.data
  if (!d || level === undefined || level < STRICT_LEVEL) return undefined
  const { nameLesson, newReading } = lookupsOf(d)
  const done = doneLessons()
  return {
    base: (k) => baseKey(d.words, k),
    wordLevel: (k) => d.wordLevel.get(k),
    names: d.names ?? new Set(),
    // Namen aus HSK 1 und 2 (die vier Figuren, Städte wie 柏林) gelten als bekannt wie die Wörter dort
    introduced: (k) => {
      const lesson = nameLesson.get(k)
      return !!lesson && (lesson.level < STRICT_LEVEL || done.has(lesson.id))
    },
    newReading,
  }
}

/** Gilt für Inhalte dieser Stufe die strengere Regel? (nur unter „Automatisch“ von Bedeutung) */
export const isStrict = (level: number | undefined) => level !== undefined && level >= STRICT_LEVEL

/**
 * Pinyin über den Wörtern in Übungen und Texten; `missed`: Wörter mit Fehler in der laufenden Runde, `level`: HSK-Stufe
 * des Inhalts
 */
export function currentPinyin(missed?: ReadonlySet<string>, level?: number): PinyinShow {
  return pinyinShow({
    mode: app.settings.pinyin,
    lessonsDone: newLessonsDone(),
    item: (id) => progress.items.get(id),
    missed,
    strict: app.settings.pinyin === 'automatisch' ? strictContext(level) : undefined,
  })
}

/**
 * Stand von „Automatisch“ als kurzer Satz (Optionen). Lernt man gerade ab HSK 3 (nächste Lektion im Pfad, auch gleich
 * nach einem Sprung dorthin), gilt die strengere Regel wie in den Lektionen.
 */
export function currentAutoStatus(): string {
  const done = newLessonsDone()
  const path = course.data?.path ?? []
  // die nächste Lektion im Pfad oder, wenn man schon weiter vorn gelernt hat (alle Lektionen freigeschaltet), jene Stufe
  const level = Math.max(currentLevel(path, doneLessons(), Math.max(0, unitStart(path, progress.jump))), startedLevel())
  return autoStatus(done, done < AUTO_AFTER_LESSONS ? 0 : secureWordCount(progress.items.values()), isStrict(level))
}

/** Stand von „Automatisch“ in wenigen Worten (Zahnrad-Fenster); `level`: HSK-Stufe des Inhalts */
export function currentAutoStatusShort(level?: number): string {
  const done = newLessonsDone()
  return autoStatusShort(done, done < AUTO_AFTER_LESSONS ? 0 : secureWordCount(progress.items.values()), isStrict(level))
}

export async function setPinyinMode(mode: PinyinMode) {
  if (app.settings.pinyin === mode) return
  app.settings.pinyin = mode
  await saveSettings()
}

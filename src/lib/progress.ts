// Fortschritt im Lernpfad: welche Lektion dran ist, XP und Stand je HSK-Stufe. Bewusst schlicht: XP gibt es pro
// Lektion, die Stufe füllt sich mit den abgeschlossenen Lektionen. Reine Rechenlogik (Speicher: progress.svelte.ts).
import type { LessonKind, PathLesson } from './content.ts'

/** done: abgeschlossen · current: als Nächstes dran · open: frei (Testmodus) · locked: noch gesperrt */
export type LessonState = 'done' | 'current' | 'open' | 'locked'

/** XP beim ersten Abschluss einer Lektion */
export const LESSON_XP: Readonly<Record<LessonKind, number>> = { neu: 10, wiederholung: 10, test: 20 }
/** XP für eine freie Wiederholung im Pfad */
export const REVIEW_XP = 5

/** Lektion noch einmal gemacht: halbe XP (zählt zur Gesamtzahl, nicht zur Stufe) */
export function lessonXp(kind: LessonKind, repeat: boolean): number {
  const xp = LESSON_XP[kind]
  return repeat ? Math.ceil(xp / 2) : xp
}

/**
 * Zustand jeder Lektion (gleiche Reihenfolge wie der Pfad): Die erste nicht abgeschlossene ist dran, alles danach
 * ist gesperrt – außer im Testmodus (`unlockAll`), dann ist jede Lektion frei.
 */
export function lessonStates(path: readonly PathLesson[], done: ReadonlySet<string>, unlockAll = false): LessonState[] {
  const current = path.findIndex((l) => !done.has(l.id))
  return path.map((l, i) => {
    if (done.has(l.id)) return 'done'
    if (i === current) return 'current'
    return unlockAll ? 'open' : 'locked'
  })
}

export interface LevelSummary {
  level: number
  /** Lektionen der Stufe im Pfad (nur geprüfte) */
  lessons: number
  done: number
  /** XP aus ersten Abschlüssen in dieser Stufe */
  xp: number
  /** XP, wenn alle Lektionen der Stufe abgeschlossen sind */
  maxXp: number
}

/** Stand je HSK-Stufe; Stufen ohne Lektionen erscheinen mit 0 Lektionen */
export function levelSummaries(path: readonly PathLesson[], done: ReadonlySet<string>, levels: readonly number[]): LevelSummary[] {
  return levels.map((level) => {
    const inLevel = path.filter((l) => l.level === level)
    const finished = inLevel.filter((l) => done.has(l.id))
    return {
      level,
      lessons: inLevel.length,
      done: finished.length,
      xp: finished.reduce((n, l) => n + LESSON_XP[l.kind], 0),
      maxXp: inLevel.reduce((n, l) => n + LESSON_XP[l.kind], 0),
    }
  })
}

/** Stufe, in der man gerade lernt: die der nächsten Lektion, sonst die der letzten */
export function currentLevel(path: readonly PathLesson[], done: ReadonlySet<string>): number {
  return (path.find((l) => !done.has(l.id)) ?? path[path.length - 1])?.level ?? 1
}

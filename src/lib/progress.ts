// Fortschritt im Lernpfad: welche Lektion dran ist, XP und Stand je HSK-Stufe. Bewusst schlicht: XP gibt es pro
// geschafftem Teil einer Lektion und pro Training, Geschichte, Gespräch oder Zeichen-Knoten, die Stufe füllt sich damit. Reine Rechenlogik
// (Speicher: progress.svelte.ts).
import { partCount, type LessonKind, type PathLesson, type PathNodeEntry, type StepNodeKind } from './content.ts'
import type { LessonProgress } from './types.ts'

/** done: abgeschlossen · current: als Nächstes dran · open: frei (Testmodus) · locked: noch gesperrt */
export type LessonState = 'done' | 'current' | 'open' | 'locked'
/** wie LessonState; soon: Knoten, den es noch nicht gibt (Podcast ohne Aufnahme) */
export type StepState = LessonState | 'soon'

/**
 * XP, wenn ein Teil einer Lektion zum ersten Mal geschafft ist (eine Lektion ohne Teile ist ein Teil), ebenso für
 * Training, Geschichte, Gespräch, Podcast und Zeichen-Knoten. Der Abschlusstest einer Stufe (lib/exam.ts) bringt sie, wenn er bestanden
 * ist.
 */
export const LESSON_XP: Readonly<Record<LessonKind | StepNodeKind, number>> = {
  neu: 10,
  wiederholung: 10,
  test: 100,
  training: 10,
  geschichte: 10,
  gespraech: 10,
  podcast: 10,
  zeichen: 10,
  // freiwillig, ohne XP (zählt nicht zum Stand der Stufe)
  aussprache: 0,
}
/** XP für eine freie Wiederholung im Pfad */
export const REVIEW_XP = 5

/** Teil oder Lektion noch einmal gemacht: halbe XP (zählt zur Gesamtzahl, nicht zur Stufe) */
export function lessonXp(kind: LessonKind | StepNodeKind, repeat: boolean): number {
  const xp = LESSON_XP[kind]
  return repeat ? Math.ceil(xp / 2) : xp
}

/**
 * Geschaffte Teile einer Lektion mit `total` Teilen. Eine abgeschlossene Lektion zählt ganz, auch ein Eintrag aus der
 * Zeit vor den Teilen oder einer, nach dem die Lektion mehr Teile bekommen hat.
 */
export function partsDone(p: Pick<LessonProgress, 'parts' | 'doneAt'> | undefined, total: number): number {
  if (!p) return 0
  if (p.doneAt !== undefined) return total
  return Math.min(p.parts ?? 0, total)
}

/** Ergebnis einer Runde zu einer Lektion für den Lernstand */
export interface PartResult {
  /** neuer Eintrag der Lektion */
  record: LessonProgress
  xp: number
  /** der nächste offene Teil, zum ersten Mal geschafft (sonst eine Wiederholung) */
  fresh: boolean
  /** geschaffte Teile danach */
  done: number
  total: number
  /** alle Teile geschafft */
  complete: boolean
}

/**
 * Runde zu einer Lektion abgeschlossen: `part` ist der geübte Teil (ab 0) oder „mix“ für die gemischte Runde. Neu
 * geschafft ist nur der nächste offene Teil (volle XP); alles andere zählt als Wiederholung (halbe XP). Training,
 * Geschichte, Gespräch und Podcast zählen wie eine Lektion mit einem Teil.
 */
export function finishPart(
  prev: LessonProgress | undefined,
  lesson: Pick<PathLesson, 'id' | 'level' | 'parts'> & { kind: LessonKind | StepNodeKind },
  part: number | 'mix',
  now: number,
): PartResult {
  const total = partCount(lesson)
  const before = partsDone(prev, total)
  const fresh = part === before && before < total
  const done = fresh ? before + 1 : before
  const complete = done >= total
  const xp = lessonXp(lesson.kind, !fresh)
  const doneAt = prev?.doneAt ?? (complete ? now : undefined)
  const record: LessonProgress = {
    lessonId: lesson.id,
    level: lesson.level,
    xp: (prev?.xp ?? 0) + xp,
    parts: done,
    ...(doneAt !== undefined ? { doneAt } : {}),
    lastAt: now,
    count: (prev?.count ?? 0) + 1,
  }
  return { record, xp, fresh, done, total, complete }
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

/**
 * Zustand jedes Schritts im Pfad (Lektionen und Knoten in Pfad-Reihenfolge). Dran ist der erste offene Schritt hinter
 * dem letzten geschafften; davor Ausgelassenes bleibt frei (etwa ein Training, das es beim Lernen noch nicht gab).
 * Ebenso nach einem Sprung (`start`: Stelle des ersten Schritts der Einheit, zu der man vorgesprungen ist,
 * placement.ts): Alles davor bleibt frei, dran ist der erste offene Schritt ab dort. Alles danach ist gesperrt, außer im
 * Testmodus (`unlockAll`). Knoten, die es noch nicht gibt (`soon`), halten nichts auf, freiwillige (`optional`,
 * „Aussprache“) sind immer offen oder geschafft und nie als Nächstes dran.
 */
export function stepStates(
  steps: readonly { id: string; soon?: boolean; optional?: boolean }[],
  done: ReadonlySet<string>,
  unlockAll = false,
  start = -1,
): StepState[] {
  let last = start - 1
  steps.forEach((s, i) => {
    if (done.has(s.id) && !s.optional) last = Math.max(last, i)
  })
  const current = steps.findIndex((s, i) => i > last && !s.soon && !s.optional && !done.has(s.id))
  return steps.map((s, i) => {
    if (s.soon) return 'soon'
    if (done.has(s.id)) return 'done'
    // freiwillig: immer offen, nie als Nächstes dran
    if (s.optional) return 'open'
    if (i === current) return 'current'
    return i <= last || unlockAll ? 'open' : 'locked'
  })
}

export interface LevelSummary {
  level: number
  /** Lektionen der Stufe im Pfad (nur geprüfte) */
  lessons: number
  /** abgeschlossene Lektionen (alle Teile) */
  done: number
  /** XP aus erstmals geschafften Teilen, Trainings, Geschichten und Gesprächen in dieser Stufe */
  xp: number
  /** XP, wenn alle Teile aller Lektionen und alle Knoten der Stufe geschafft sind */
  maxXp: number
}

/**
 * Stand je HSK-Stufe aus dem Lernstand je Lektion und Knoten; Stufen ohne Lektionen erscheinen mit 0 Lektionen.
 * Knoten, die es noch nicht gibt (`soon`), und freiwillige (`optional`) zählen nicht.
 */
export function levelSummaries(
  path: readonly PathLesson[],
  records: ReadonlyMap<string, Pick<LessonProgress, 'parts' | 'doneAt'>>,
  levels: readonly number[],
  nodes: readonly PathNodeEntry[] = [],
): LevelSummary[] {
  return levels.map((level) => {
    const inLevel = path.filter((l) => l.level === level)
    const done = (l: PathLesson) => partsDone(records.get(l.id), partCount(l))
    const nodesIn = nodes.filter((n) => n.level === level && !n.soon && !n.optional)
    const nodeDone = (n: PathNodeEntry) => records.get(n.id)?.doneAt !== undefined
    return {
      level,
      lessons: inLevel.length,
      done: inLevel.filter((l) => done(l) >= partCount(l)).length,
      xp: inLevel.reduce((n, l) => n + done(l) * LESSON_XP[l.kind], 0) + nodesIn.reduce((n, x) => n + (nodeDone(x) ? LESSON_XP[x.kind] : 0), 0),
      maxXp: inLevel.reduce((n, l) => n + partCount(l) * LESSON_XP[l.kind], 0) + nodesIn.reduce((n, x) => n + LESSON_XP[x.kind], 0),
    }
  })
}

/**
 * Stelle der nächsten offenen Lektion im Pfad (ab `from`, nach einem Sprung die erste Lektion der Zieleinheit); alle
 * geschafft: Länge des Pfads
 */
/** so viele neue Lektionen lang stellt Momo sich beim ersten Öffnen noch vor (Hinweis `hallo`) */
export const BEGINNER_LESSONS = 3

/** Anfangszeit: noch keine BEGINNER_LESSONS neuen Lektionen geschafft (Momo stellt sich vor) */
export function beginnerPhase(path: readonly Pick<PathLesson, 'id' | 'kind'>[], done: ReadonlySet<string>): boolean {
  let n = 0
  for (const l of path) if (l.kind === 'neu' && done.has(l.id)) n++
  return n < BEGINNER_LESSONS
}

export function nextLesson(path: readonly PathLesson[], done: ReadonlySet<string>, from = 0): number {
  const i = path.findIndex((l, k) => k >= from && !done.has(l.id))
  return i < 0 ? path.length : i
}

/** Stufe, in der man gerade lernt: die der nächsten Lektion (ab `from`, siehe nextLesson), sonst die der letzten */
export function currentLevel(path: readonly PathLesson[], done: ReadonlySet<string>, from = 0): number {
  return (path[nextLesson(path, done, from)] ?? path[path.length - 1])?.level ?? 1
}

/** Einheit für den eigenen Abschluss-Bildschirm */
export interface UnitDone {
  /** Unit.id, etwa für „Das kannst du jetzt“ (lib/recap.ts) */
  id: string
  level: number
  number: number
  title: string
  icon?: string
}

/** Schritt im Pfad, so weit es für den Abschluss seiner Einheit zählt */
interface UnitStep {
  id: string
  kind: string
  unitId: string
  level: number
  unitNumber: number
  unitTitle: string
  unitIcon?: string
  soon?: boolean
  optional?: boolean
}

/**
 * Zählt der Schritt dafür, dass seine Einheit geschafft ist? Nicht: „kommt später“, freiwillige Schritte (Aussprache)
 * und der Abschlusstest der Stufe. Er steht zwar in ihrer letzten Einheit, hat aber seinen eigenen Abschluss; die
 * Einheit ist mit ihrer letzten Lektion geschafft.
 */
const countsForUnit = (s: UnitStep) => !s.soon && !s.optional && s.kind !== 'test'

/**
 * Ist mit dem gerade erstmals ganz geschafften Schritt `id` seine Einheit fertig (alle Schritte geschafft, die dafür
 * zählen)? Dann die Einheit, sonst null. Weil der Schritt vorher offen war, war es die Einheit auch: Der Abschluss
 * der Einheit kommt so genau einmal.
 */
export function unitJustDone(steps: readonly UnitStep[], done: ReadonlySet<string>, id: string): UnitDone | null {
  const step = steps.find((s) => s.id === id)
  if (!step || !countsForUnit(step) || !done.has(id)) return null
  const unit = steps.filter((s) => s.level === step.level && s.unitId === step.unitId && countsForUnit(s))
  if (!unit.every((s) => done.has(s.id))) return null
  return {
    id: step.unitId,
    level: step.level,
    number: step.unitNumber,
    title: step.unitTitle,
    ...(step.unitIcon ? { icon: step.unitIcon } : {}),
  }
}

/** Geschaffte Einheiten (Unit.id): alle Schritte geschafft, die dafür zählen (wie bei unitJustDone) – ihre Siegel */
export function unitsDone(steps: readonly UnitStep[], done: ReadonlySet<string>): Set<string> {
  const open = new Set<string>()
  const seen = new Set<string>()
  for (const s of steps) {
    if (!countsForUnit(s)) continue
    seen.add(s.unitId)
    if (!done.has(s.id)) open.add(s.unitId)
  }
  return new Set([...seen].filter((u) => !open.has(u)))
}

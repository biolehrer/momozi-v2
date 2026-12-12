// Vorspringen im Lernpfad: Zu einer späteren, noch gesperrten Einheit springt man direkt („Ich weiß, was ich tue“) oder
// über einen kurzen, freiwilligen Einstufungstest zu dem, was man überspringt. Übersprungenes bleibt offen und lässt
// sich jederzeit nachholen (stepStates in progress.ts); es bringt keine XP und zählt nicht als geschafft.
// Der Test fragt je übersprungener Einheit ein paar Wörter und Sätze ab (setup.ts, planForPlacement), Einheit für
// Einheit, ohne Wiederholung nach Fehlern. Bestanden ab PLACEMENT_PASS; sonst empfiehlt er die erste Einheit, in der zu
// viel fehlte, und man kann trotzdem springen.
// Reine Rechenlogik ohne Svelte-Zustand (Ablauf: Path.svelte und Lesson.svelte, Speicher: progress.svelte.ts).
import { isNodeStep, newWordsOf, type PathLesson, type PathStep } from '../content.ts'
import { wordItem, type ItemId } from '../memory.ts'

/** Aufgaben im Einstufungstest höchstens (etwa 5 Minuten) */
export const PLACEMENT_TASKS = 20
/** Aufgaben je übersprungener Einheit höchstens (bei wenigen Einheiten: ein Patzer je Einheit ist erlaubt) … */
export const PLACEMENT_PER_UNIT = 6
/** … und mindestens */
export const PLACEMENT_MIN_PER_UNIT = 2
/** bestanden ab diesem Anteil beim ersten Versuch, wie beim Abschlusstest */
export const PLACEMENT_PASS = 0.8

/** Aufgaben je Einheit, wenn `units` Einheiten übersprungen werden: zusammen höchstens etwa PLACEMENT_TASKS */
export function tasksPerUnit(units: number): number {
  return Math.max(PLACEMENT_MIN_PER_UNIT, Math.min(PLACEMENT_PER_UNIT, Math.floor(PLACEMENT_TASKS / Math.max(1, units))))
}

/** Einheit, die ein Sprung überspringt, mit ihren noch offenen Lektionen */
export interface SkippedUnit {
  id: string
  /** Nummer der Einheit in ihrer HSK-Stufe */
  number: number
  level: number
  title: string
  lessons: PathLesson[]
}

/** Einheit mit Nummer und Stufe, wie sie in Texten zum Sprung steht */
type UnitName = Pick<SkippedUnit, 'number' | 'level'>

/**
 * Name einer Einheit in Texten zum Sprung: „Einheit 3“, aus einer anderen Stufe als `here` (der, in der man gerade
 * lernt) mit Stufe davor, „HSK 2, Einheit 1“. Die Nummern beginnen in jeder Stufe neu.
 */
export function unitLabel(u: UnitName, here: number): string {
  return u.level === here ? `Einheit ${u.number}` : `HSK ${u.level}, Einheit ${u.number}`
}

/**
 * Was ein Sprung überspringt, für „Du überspringst … aus …“: „Einheit 1“, „Einheit 1 und 2“, „Einheit 1 bis 4“; über
 * Stufen hinweg je Stufe mit ihrem Namen, „HSK 1, Einheit 3 bis 8, und HSK 2, Einheit 1“
 */
export function skippedRange(units: readonly UnitName[], here: number): string {
  const groups: UnitName[][] = []
  for (const u of units) {
    const last = groups[groups.length - 1]
    if (last && last[0].level === u.level) last.push(u)
    else groups.push([u])
  }
  const range = (g: UnitName[]) => {
    const [a, b] = [g[0].number, g[g.length - 1].number]
    return g.length > 2 ? `Einheit ${a} bis ${b}` : g.length === 2 ? `Einheit ${a} und ${b}` : `Einheit ${a}`
  }
  if (groups.length === 1 && groups[0][0].level === here) return range(groups[0])
  const named = groups.map((g) => `HSK ${g[0].level}, ${range(g)}`)
  return named.length > 1 ? `${named.slice(0, -1).join(', ')}, und ${named[named.length - 1]}` : named[0] ?? ''
}

/** Stelle des ersten Schritts einer Einheit im Pfad (-1: gibt es nicht) */
export function unitStart(steps: readonly Pick<PathStep, 'unitId'>[], unitId: string | undefined): number {
  return unitId ? steps.findIndex((s) => s.unitId === unitId) : -1
}

/**
 * Was ein Sprung von Schritt `from` (dem nächsten offenen) zur Einheit `target` überspringt: je Einheit ihre noch
 * offenen Lektionen in Pfad-Reihenfolge. Einheiten ohne offene Lektion fallen weg (dort gibt es nichts abzufragen).
 */
export function skippedUnits(steps: readonly PathStep[], done: ReadonlySet<string>, from: number, target: string): SkippedUnit[] {
  const end = unitStart(steps, target)
  if (from < 0 || end <= from) return []
  const units: SkippedUnit[] = []
  for (const s of steps.slice(from, end)) {
    if (isNodeStep(s) || done.has(s.id)) continue
    const last = units[units.length - 1]
    if (last?.id === s.unitId) last.lessons.push(s)
    else units.push({ id: s.unitId, number: s.unitNumber, level: s.level, title: s.unitTitle, lessons: [s] })
  }
  return units
}

/** so viele von `total` müssen richtig sein: PLACEMENT_PASS, aufgerundet (ganzzahlig: 12 von 15 sind genau 80 %) */
export function needed(total: number): number {
  return Math.ceil(PLACEMENT_PASS * total - 1e-9)
}

/** mindestens PLACEMENT_PASS von `total` richtig */
export function enough(correct: number, total: number): boolean {
  return correct >= needed(total)
}

export interface PlacementUnitResult {
  id: string
  number: number
  level: number
  title: string
  correct: number
  total: number
}

export interface PlacementResult {
  correct: number
  total: number
  passed: boolean
  units: PlacementUnitResult[]
  /** nicht bestanden: die erste Einheit, in der zu viel fehlte; dort weiterlernen wird empfohlen */
  suggest?: string
}

/**
 * Auswertung des Einstufungstests: `first` ist der erste Versuch je Wort oder Satz (session.ts), `unitOf` sagt, aus
 * welcher Einheit es abgefragt wurde. Bestanden ab PLACEMENT_PASS aller Aufgaben.
 */
export function placementResult(
  first: Readonly<Record<ItemId, boolean>>,
  unitOf: ReadonlyMap<ItemId, string>,
  units: readonly Pick<SkippedUnit, 'id' | 'number' | 'level' | 'title'>[],
): PlacementResult {
  const rows: PlacementUnitResult[] = units.map((u) => ({ id: u.id, number: u.number, level: u.level, title: u.title, correct: 0, total: 0 }))
  for (const [item, unit] of unitOf) {
    const row = rows.find((r) => r.id === unit)
    if (!row) continue
    row.total++
    if (first[item] === true) row.correct++
  }
  const asked = rows.filter((r) => r.total)
  const correct = asked.reduce((n, r) => n + r.correct, 0)
  const total = asked.reduce((n, r) => n + r.total, 0)
  const passed = total > 0 && enough(correct, total)
  const weak = passed ? undefined : asked.find((r) => !enough(r.correct, r.total))
  return { correct, total, passed, units: asked, ...(weak ? { suggest: weak.id } : {}) }
}

/**
 * Antworten aus den Einheiten vor `target`, die ein Sprung dorthin überspringt (alle, wenn `target` hinter den
 * abgefragten Einheiten liegt): Sie kommen beim Sprung in die Lernkartei. Ab `target` lernt man ohnehin mit den Lektionen.
 */
export function skippedAnswers(
  first: Readonly<Record<ItemId, boolean>>,
  unitOf: ReadonlyMap<ItemId, string>,
  units: readonly Pick<SkippedUnit, 'id'>[],
  target: string,
): Record<ItemId, boolean> {
  const stop = units.findIndex((u) => u.id === target)
  const skipped = new Set((stop < 0 ? units : units.slice(0, stop)).map((u) => u.id))
  return Object.fromEntries(Object.entries(first).filter(([id]) => skipped.has(unitOf.get(id) ?? '')))
}

/**
 * Wörter der Lektionen, die ein Sprung zu `target` überspringt, in Pfad-Reihenfolge (ohne Einheiten ab `target`). Sie kommen
 * als vermutlich bekannt in die Lernkartei (assumeKnown in memory.ts), damit „Wiederholen“ sie nach und nach abfragt.
 */
export function skippedWords(units: readonly Pick<SkippedUnit, 'id' | 'lessons'>[], target: string): ItemId[] {
  const stop = units.findIndex((u) => u.id === target)
  return (stop < 0 ? units : units.slice(0, stop)).flatMap((u) => u.lessons.flatMap((l) => newWordsOf(l).map(wordItem)))
}

/** Geschätzte Minuten für einen Einstufungstest mit so vielen Aufgaben (etwa 12 Sekunden je Aufgabe) */
export function placementMinutes(tasks: number): number {
  return Math.max(1, Math.round((tasks * 12) / 60))
}

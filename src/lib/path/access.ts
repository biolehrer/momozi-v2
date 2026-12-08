// Gesperrte Schritte bleiben gesperrt, auch über eine Adresse: Wer #/lektion?id=… einer späteren Lektion aufruft (Link,
// Lesezeichen, Verlauf), sieht einen Hinweis statt der Runde. Sonst ließe sich eine Lektion schaffen, bevor sie frei ist,
// und weil frontIndex (progress.ts) alles bis zum letzten geschafften Schritt freigibt, wäre damit der ganze Pfad
// davor offen wie im Testmodus. Reine Rechenlogik ohne Svelte-Zustand.
import type { LessonState } from '../progress.ts'

/** Was eine Adresse im Lernpfad öffnet: einen Schritt, das Training einer Einheit oder die Meisterprüfung einer Rolle */
export type RouteTarget = { kind: 'step' | 'unit' | 'mastery'; id: string }

/** Seiten, die einen Schritt des Pfads öffnen (stepPath in content.ts) */
const STEP_PAGES = new Set(['/lektion', '/geschichte', '/gespraech', '/podcast', '/pruefung', '/zeichen/pfad'])

/** Ziel einer Adresse im Lernpfad; null für alles andere (Wiederholen, Üben, Optionen …) */
export function routeTarget(path: string, query: URLSearchParams): RouteTarget | null {
  const id = query.get('id')
  if (STEP_PAGES.has(path) && id) return { kind: 'step', id }
  const unit = query.get('einheit')
  if (path === '/lektion' && unit) return { kind: 'unit', id: unit }
  if (path === '/meistern' && unit) return { kind: 'mastery', id: unit }
  return null
}

/**
 * Ist das Ziel gerade gesperrt? Ein Schritt nach seinem Zustand im Pfad (`states`, aus stepStates in derselben
 * Reihenfolge wie `steps`), das Training einer Einheit, solange ihr erster Schritt gesperrt ist, die Meisterprüfung,
 * solange `canMaster` sie nicht erlaubt. Unbekanntes ist nicht gesperrt: Diese Seiten sagen selbst, dass es das nicht
 * (mehr) gibt.
 */
export function targetLocked(
  target: RouteTarget,
  steps: readonly { id: string; unitId: string }[],
  states: readonly LessonState[],
  canMaster: (unitId: string) => boolean,
): boolean {
  if (target.kind === 'mastery') return steps.some((s) => s.unitId === target.id) && !canMaster(target.id)
  const i = target.kind === 'step' ? steps.findIndex((s) => s.id === target.id) : steps.findIndex((s) => s.unitId === target.id)
  return i >= 0 && states[i] === 'locked'
}

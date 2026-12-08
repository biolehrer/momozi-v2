// Meisterprüfung einer Rolle (Wunsch des Nutzers vom 6.12.2026): Statt einer Auszeichnung je Lektion gibt es je
// Einheit eine freiwillige, lange und harte Prüfung über alles, was die Rolle gebracht hat. Sie wird mit dem Test der
// Einheit frei (die Rolle trägt ihr Siegel) und steht nur unauffällig im Fenster „Alle Rollen“ (views/Path.svelte), damit
// der Blick auf der nächsten Rolle bleibt. Schwer ist sie, weil die Hilfen fehlen: kein Pinyin, keine Vorstellung, jede
// Aufnahme höchstens MASTERY_LISTENS-mal, vor allem selbst bauen, schreiben und hören (planMastery in lesson/plan.ts),
// und Fehler kommen nicht noch einmal. Mit dem (MASTERY_MAX_ERRORS + 1)-ten Fehler ist sie vorbei; durchfallen kostet
// nichts, die Fehler kommen in die Lernkartei. Bestanden wird die Rolle farbig (Blau-Grün-Malerei statt Tusche), im
// Pfad und als kleines Bild in „Alle Rollen“. Kein Stempel, keine Rangliste.
// Reine Rechenlogik ohne Svelte-Zustand.

/** so viele Aufgaben hat eine Meisterprüfung (weniger, wenn die Einheit nicht so viel hergibt) */
export const MASTERY_SIZE = 40
/** davon etwa so viele zu Wörtern, der Rest zu Sätzen */
export const MASTERY_WORDS = 14
/** so viele Fehler sind erlaubt; einer mehr, und sie ist nicht bestanden */
export const MASTERY_MAX_ERRORS = 3
/** so oft lässt sich eine Aufnahme in einer Aufgabe hören (das automatische Abspielen zählt mit) */
export const MASTERY_LISTENS = 2
/** so viele Aufgaben werden höchstens zu „Zeichen tippen“ */
export const MASTERY_TYPING = 4
/** XP: bestanden beim ersten Mal, sonst wie eine Wiederholung (REVIEW_XP) */
export const MASTERY_XP = 30

/** bisherige Fehler einer laufenden Prüfung (jede Antwort zählt einmal, Fehler kommen nicht noch einmal) */
export function masteryErrors(s: { correct: number; answered: number }): number {
  return Math.max(0, s.answered - s.correct)
}

/** vorbei, weil zu viele Fehler: dann endet die Prüfung gleich */
export function masteryFailed(s: { correct: number; answered: number }): boolean {
  return masteryErrors(s) > MASTERY_MAX_ERRORS
}

/** Lässt sich die Rolle gerade meistern? Mit ihrem Siegel (Test geschafft), im Testmodus („Alle Lektionen“) immer */
export function canMaster(unitId: string, sealed: ReadonlySet<string>, unlockAll = false): boolean {
  return unlockAll || sealed.has(unitId)
}

/** gemeisterte Rollen, wie sie im Speicher stehen: Einheit → Zeitpunkt; Ungültiges fällt weg */
export function readMastered(raw: unknown): Map<string, number> {
  const out = new Map<string, number>()
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return out
  for (const [id, at] of Object.entries(raw)) if (typeof at === 'number' && Number.isFinite(at)) out.set(id, at)
  return out
}

// Tempo der Strichfolge auf der Karte „Neues Wort“ (components/lesson/IntroHanzi.svelte): Das Wort schreibt sich einmal
// selbst, Zeichen nach Zeichen, zusammen etwa 1,5 s (bei drei und mehr Zeichen je Zeichen mindestens 0,6 s, sonst wird es
// zum Flackern). Antippen eines Zeichens spielt es ruhig noch einmal ab (REPLAY), zum Mitschauen.
// Hanzi Writer braucht für einen Strich (Länge + 600) / (3 · speed) ms, die Länge in seinen Einheiten ist im Mittel
// etwa 400; zwischen zwei Strichen wartet er `delay` ms. Reine Rechenlogik.

/** so lange baut sich das ganze Wort auf (ms) */
export const WORD_MS = 1500
/** so lange mindestens je Zeichen (ms) */
export const MIN_CHAR_MS = 600
/** Pause zwischen zwei Strichen beim ersten Aufbau (ms) */
export const STROKE_GAP_MS = 30
/** mittlere Strichlänge in Einheiten von Hanzi Writer */
const MEAN_LENGTH = 400

export interface StrokePace {
  /** strokeAnimationSpeed */
  speed: number
  /** delayBetweenStrokes in ms */
  delay: number
}

/** ruhiges Tempo beim erneuten Abspielen durch Antippen */
export const REPLAY: StrokePace = { speed: 1.2, delay: 220 }

/** Zeit je Zeichen beim ersten Aufbau eines Wortes mit `chars` Zeichen (ms) */
export function charBudget(chars: number): number {
  return Math.max(MIN_CHAR_MS, WORD_MS / Math.max(1, chars))
}

/** Tempo, mit dem ein Zeichen mit `strokes` Strichen in `budget` ms steht (zwischen 1,5- und 12-fach) */
export function strokePace(strokes: number, budget: number): StrokePace {
  const n = Math.max(1, strokes)
  const drawing = Math.max(budget * 0.4, budget - (n - 1) * STROKE_GAP_MS)
  const speed = (n * (MEAN_LENGTH + 600)) / (3 * drawing)
  return { speed: Math.min(12, Math.max(1.5, Math.round(speed * 100) / 100)), delay: STROKE_GAP_MS }
}

/** ungefähre Dauer in ms (zum Prüfen der Rechnung) */
export function paceMs(strokes: number, pace: StrokePace): number {
  const n = Math.max(1, strokes)
  return (n * (MEAN_LENGTH + 600)) / (3 * pace.speed) + (n - 1) * pace.delay
}

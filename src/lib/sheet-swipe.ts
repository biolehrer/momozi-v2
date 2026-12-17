// Fenster per Wischen schließen (components/Popup.svelte): Man zieht das Fenster in irgendeine Richtung, es folgt dem
// Finger und wird dabei etwas kleiner (wie Karten in iOS). Lässt man los, schließt es, wenn es weit genug oder zuletzt
// schnell genug weg ging; sonst gleitet es zurück. Es zählt die Geschwindigkeit am Ende des Zugs (wie schnell der
// Finger beim Loslassen war), nicht der Durchschnitt: Wer langsam zieht und dann schnipst, schließt; wer schnell anzieht
// und dann stehen bleibt oder zurückschiebt, nicht. Ziehen geht an der Kopfzeile in jede Richtung, im Inhalt seitlich
// immer, nach unten nur, wenn er ganz oben steht, und nach oben nur, wenn er ganz unten steht (sonst scrollt der Finger
// den Inhalt, wie bei Fenstern in iOS). Nur nach unten zu ziehen fand man zu wenig naheliegend.
// Reine Rechenlogik.

/** so weit (px) gezogen, schließt das Fenster auch langsam */
export const CLOSE_DISTANCE = 90
/** so schnell (px/ms) beim Loslassen weg vom Ausgangspunkt, genügt schon ein kurzer Weg … */
export const CLOSE_SPEED = 0.5
/** … von mindestens so viel (px), damit ein Antippen mit kleinem Zucken nicht schließt */
export const FLICK_MIN = 24
/** so viel kleiner wird das Fenster höchstens, während es gezogen wird */
export const SHRINK_MAX = 0.12
/** Geschwindigkeit beim Loslassen: aus den Bewegungen der letzten so vielen ms */
export const VELOCITY_WINDOW = 90

export interface Sample {
  y: number
  t: number
}

/** Geschwindigkeit (px/ms, nach unten positiv) am Ende des Zugs: aus den Punkten der letzten VELOCITY_WINDOW ms */
export function endVelocity(samples: readonly Sample[]): number {
  if (samples.length < 2) return 0
  const last = samples[samples.length - 1]
  let first = samples[samples.length - 2]
  for (let i = samples.length - 2; i >= 0 && last.t - samples[i].t <= VELOCITY_WINDOW; i--) first = samples[i]
  const dt = last.t - first.t
  return dt > 0 ? (last.y - first.y) / dt : 0
}

/** Größe des gezogenen Fensters: wird mit dem Weg (px) etwas kleiner */
export function dragScale(distance: number): number {
  return 1 - Math.min(SHRINK_MAX, distance / 1500)
}

/**
 * schließt das Fenster beim Loslassen? `dx`, `dy`: gezogen (px), `vx`, `vy`: Geschwindigkeit beim Loslassen (px/ms).
 * Es zählt die Geschwindigkeit in Zugrichtung: weg vom Ausgangspunkt schließt, zurück nicht.
 */
export function dragCloses(dx: number, dy: number, vx: number, vy: number): boolean {
  const d = Math.hypot(dx, dy)
  if (d === 0) return false
  const away = (vx * dx + vy * dy) / d
  if (away < -0.2) return false
  if (d >= CLOSE_DISTANCE) return true
  return d >= FLICK_MIN && away >= CLOSE_SPEED
}

/** Abdunkelung des Hintergrunds beim Ziehen: wird mit dem Weg heller, ganz weg bei dreifacher Schließdistanz */
export function backdropFade(distance: number): number {
  return Math.min(1, Math.max(0, 1 - distance / (3 * CLOSE_DISTANCE)))
}

/**
 * Wird aus der ersten Bewegung eines Fingers ein Ziehen des Fensters? An der Kopfzeile in jede Richtung; im Inhalt
 * seitlich immer (außer in einem Bereich, der selbst seitlich scrollt), nach unten nur, wenn er ganz oben steht, nach
 * oben nur, wenn er ganz unten steht. Entschieden wird gleich bei der ersten Bewegung, weil der Browser danach schon
 * scrollt und sich nicht mehr aufhalten lässt.
 */
export function dragStarts(
  dx: number,
  dy: number,
  at: { head: boolean; top: boolean; bottom: boolean; scrollsSideways: boolean },
): boolean {
  if (dx === 0 && dy === 0) return false
  if (at.head) return true
  if (Math.abs(dx) > Math.abs(dy)) return !at.scrollsSideways
  return dy > 0 ? at.top : at.bottom
}

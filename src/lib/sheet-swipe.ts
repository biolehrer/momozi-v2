// Fenster von unten per Wischen schließen (components/Popup.svelte, am Handy): Man zieht das Fenster nach unten, es
// folgt dem Finger. Lässt man los, schließt es, wenn es weit genug oder zuletzt schnell genug nach unten ging; sonst
// gleitet es zurück. Es zählt die Geschwindigkeit am Ende des Zugs (wie schnell der Finger beim Loslassen war), nicht
// der Durchschnitt: Wer langsam zieht und dann schnipst, schließt; wer schnell anzieht und dann stehen bleibt, nicht.
// Nach oben gibt das Fenster ein Stück nach wie ein Gummiband statt hart anzuschlagen. Ziehen geht am Griff, an der
// Kopfzeile und überall im Fenster, solange sein Inhalt ganz oben steht (sonst scrollt der Finger erst den Inhalt
// zurück, wie bei Fenstern in iOS). Am iPhone war zuerst nur der schmale Streifen oben ziehbar, das fand man nicht.
// Reine Rechenlogik.

/** so weit (px) nach unten gezogen, schließt das Fenster auch langsam */
export const CLOSE_DISTANCE = 90
/** so schnell (px/ms) beim Loslassen nach unten, genügt schon ein kurzer Weg … */
export const CLOSE_SPEED = 0.5
/** … von mindestens so viel (px), damit ein Antippen mit kleinem Zucken nicht schließt */
export const FLICK_MIN = 24
/** Gummiband nach oben: höchstens so weit (px) */
export const STRETCH_MAX = 36
/** Geschwindigkeit beim Loslassen: aus den Bewegungen der letzten so vielen ms */
export const VELOCITY_WINDOW = 90

/** wie weit das Fenster dem Finger folgt: nach unten ganz, nach oben gedämpft und begrenzt */
export function sheetOffset(startY: number, y: number): number {
  const d = y - startY
  if (d >= 0) return d
  return (STRETCH_MAX * d) / (-d + STRETCH_MAX * 1.6)
}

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

/** schließt das Fenster beim Loslassen? `dy`: gezogen (px), `v`: Geschwindigkeit beim Loslassen (px/ms) */
export function sheetCloses(dy: number, v: number): boolean {
  if (v < -0.2) return false
  if (dy >= CLOSE_DISTANCE) return true
  return dy >= FLICK_MIN && v >= CLOSE_SPEED
}

/** Abdunkelung des Hintergrunds beim Ziehen: wird mit dem Weg heller, ganz weg bei dreifacher Schließdistanz */
export function backdropFade(dy: number): number {
  return Math.min(1, Math.max(0, 1 - dy / (3 * CLOSE_DISTANCE)))
}

/**
 * Wird aus der ersten Bewegung eines Fingers ein Ziehen des Fensters? Nur mehr senkrecht als waagrecht; an der
 * Kopfzeile in beide Richtungen (nach oben dann als Gummiband), im Inhalt nur nach unten und nur, wenn er ganz oben
 * steht. Entschieden wird gleich bei der ersten Bewegung, weil der Browser danach schon scrollt und sich nicht mehr
 * aufhalten lässt.
 */
export function dragStarts(dx: number, dy: number, inHead: boolean, contentAtTop: boolean): boolean {
  if (dy === 0 || Math.abs(dx) > Math.abs(dy)) return false
  if (inHead) return true
  return dy > 0 && contentAtTop
}

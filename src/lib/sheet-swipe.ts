// Fenster von unten per Wischen schließen (components/Popup.svelte, am Handy): Man zieht das Fenster nach unten, es
// folgt dem Finger. Lässt man los, schließt es, wenn es weit genug oder schnell genug nach unten gezogen war; sonst
// gleitet es zurück. Nach oben folgt es nicht. Ziehen geht am Griff, an der Kopfzeile und überall im Fenster, solange
// sein Inhalt ganz oben steht (sonst scrollt der Finger erst den Inhalt zurück, wie bei Fenstern in iOS). Am iPhone war
// zuerst nur der schmale Streifen oben ziehbar, das fand man nicht (1.12.2026). Reine Rechenlogik.

/** so weit (px) nach unten gezogen, schließt das Fenster auch langsam */
export const CLOSE_DISTANCE = 90
/** so schnell (px/ms) nach unten gewischt, genügt schon ein kurzer Weg … */
export const CLOSE_SPEED = 0.5
/** … von mindestens so viel (px), damit ein Antippen mit kleinem Zucken nicht schließt */
export const FLICK_MIN = 24

/** wie weit das Fenster dem Finger folgt: nur nach unten */
export function sheetOffset(startY: number, y: number): number {
  return Math.max(0, y - startY)
}

/** schließt das Fenster beim Loslassen? `dy`: gezogen (px), `ms`: Dauer des Zugs */
export function sheetCloses(dy: number, ms: number): boolean {
  if (dy >= CLOSE_DISTANCE) return true
  return dy >= FLICK_MIN && dy / Math.max(ms, 1) >= CLOSE_SPEED
}

/** Abdunkelung des Hintergrunds beim Ziehen: wird mit dem Weg heller, ganz weg bei dreifacher Schließdistanz */
export function backdropFade(dy: number): number {
  return Math.max(0, 1 - dy / (3 * CLOSE_DISTANCE))
}

/**
 * Wird aus der ersten Bewegung eines Fingers ein Ziehen des Fensters? Nur nach unten (mehr senkrecht als waagrecht),
 * und im Inhalt nur, wenn er ganz oben steht. Entschieden wird gleich bei der ersten Bewegung, weil der Browser danach
 * schon scrollt und sich nicht mehr aufhalten lässt.
 */
export function dragStarts(dx: number, dy: number, inHead: boolean, contentAtTop: boolean): boolean {
  if (dy <= 0 || Math.abs(dx) > dy) return false
  return inHead || contentAtTop
}

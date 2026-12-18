// Apple Pencil beim Antippen: Safari meldet jede feinste Bewegung des Stifts als touchmove. Hält ein Handler diese
// Bewegung an (preventDefault, damit die Seite nicht scrollt oder ein Fenster dem Stift folgt), löst Safari danach
// keinen Klick aus: Der Knopf zeigt den Druck, tut aber nichts. Bewegungen des Stifts bis TAP_SLOP gelten darum noch
// als Antippen. Für Finger bleibt es beim Anhalten ab der ersten Bewegung, sonst beginnt der Browser zu scrollen
// (lib/hold-page.ts).

/** So weit (px) darf der Stift beim Antippen wandern */
export const TAP_SLOP = 10

type Point = { clientX: number; clientY: number }

/** Berührt hier der Apple Pencil? (Safari: Touch.touchType „stylus“) */
export function isStylus(t: Point): boolean {
  return (t as Point & { touchType?: string }).touchType === 'stylus'
}

/** Noch ein Antippen mit dem Stift: höchstens TAP_SLOP von dort, wo er aufgesetzt hat */
export function stylusTap(t: Point, start: { x: number; y: number } | null): boolean {
  return !!start && isStylus(t) && Math.hypot(t.clientX - start.x, t.clientY - start.y) <= TAP_SLOP
}

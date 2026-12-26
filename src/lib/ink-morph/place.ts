// Wo das Rechenraster über dem Kästchen eines Zeichens liegt und wie die Strichdaten hineinkommen. Reine Rechnung.
import type { Box, Fit } from '../ink-fit'
import type { Matrix } from './raster'

/** Rechengröße (Pixel je Seite); alle Werte der Rechnung sind darauf abgestimmt */
export const GRID = 256
/** Schriftgröße als Anteil der Rasterseite (wie bei der Abstimmung) */
export const FONT_SHARE = 0.86

/** Quadrat im Kästchen (px): links oben x0, y0, Seite L */
export interface Place {
  x0: number
  y0: number
  L: number
}

/** Raster um die Mitte der gedruckten Tinte, Seite nach der Schriftgröße */
export function placeGrid(ink: Box, fontPx: number): Place {
  const L = fontPx / FONT_SHARE
  return { x0: (ink.x0 + ink.x1) / 2 - L / 2, y0: (ink.y0 + ink.y1) / 2 - L / 2, L }
}

/**
 * Abbildung der Strichdaten (1024er-Raster, y nach oben, Oberkante 900) ins Rechenraster, so wie Hanzi Writer das
 * Zeichen in einem Kästchen der Größe `size` ohne Rand zeichnet und die Karte es mit `fit` über das gedruckte legt.
 */
export function strokeMatrix(fit: Fit, size: number, place: Place, S = GRID): Matrix {
  const q = S / place.L
  const u = (fit.k * size) / 1024
  return [u * q, 0, 0, -u * q, (fit.tx - place.x0) * q, (fit.ty + u * 900 - place.y0) * q]
}

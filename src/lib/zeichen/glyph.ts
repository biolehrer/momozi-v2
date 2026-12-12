// Ausschnitt für einen gezeichneten Baustein (components/zeichen/BausteinGlyph.svelte): Die Strichdaten liegen in einem
// Feld von 1024 × 1024 mit der Grundlinie bei y = 900 und nach oben zählendem y (Hanzi Writer). Ein Baustein steht dort
// an seiner Stelle im Zeichen (氵 links, 艹 oben); für eine Kachel wird er auf seinen Umriss zugeschnitten.
// Ohne Svelte-Zustand (Tests: glyph.test.ts).

/** ganze Fläche, Baustein an seiner Stelle */
export const FULL_BOX = '0 0 1024 1024'
/** so wird ein Pfad der Strichdaten in SVG-Koordinaten gesetzt */
export const STROKE_TRANSFORM = 'translate(0, 900) scale(1, -1)'

/**
 * Quadratischer Ausschnitt um alle Striche (viewBox), mit Rand `pad` (Anteil der Seite). Grob über die Stützpunkte der
 * Pfade (auch Kontrollpunkte); das reicht, weil die Kurven der Strichdaten eng an ihren Punkten liegen. `square: false`:
 * eng um die Striche, so hoch und breit wie sie (Rand je Seite `pad` der längeren Seite), etwa um ein halbes Kästchen
 * zu füllen.
 */
export function cropBox(strokes: readonly string[], pad = 0.08, square = true): string {
  let x0 = Infinity
  let y0 = Infinity
  let x1 = -Infinity
  let y1 = -Infinity
  for (const d of strokes) {
    const nums = d.match(/-?\d+(?:\.\d+)?/g)?.map(Number) ?? []
    for (let i = 0; i + 1 < nums.length; i += 2) {
      const x = nums[i]
      const y = 900 - nums[i + 1]
      x0 = Math.min(x0, x)
      x1 = Math.max(x1, x)
      y0 = Math.min(y0, y)
      y1 = Math.max(y1, y)
    }
  }
  if (!isFinite(x0)) return FULL_BOX
  const r = (n: number) => Math.round(n)
  if (!square) {
    const m = Math.max(x1 - x0, y1 - y0) * pad
    return `${r(x0 - m)} ${r(y0 - m)} ${r(x1 - x0 + 2 * m)} ${r(y1 - y0 + 2 * m)}`
  }
  const side = Math.max(x1 - x0, y1 - y0) * (1 + 2 * pad)
  const cx = (x0 + x1) / 2
  const cy = (y0 + y1) / 2
  return `${r(cx - side / 2)} ${r(cy - side / 2)} ${r(side)} ${r(side)}`
}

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
 * Pfade (auch Kontrollpunkte); das reicht, weil die Kurven der Strichdaten eng an ihren Punkten liegen.
 */
export function cropBox(strokes: readonly string[], pad = 0.08): string {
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
  const side = Math.max(x1 - x0, y1 - y0) * (1 + 2 * pad)
  const cx = (x0 + x1) / 2
  const cy = (y0 + y1) / 2
  const r = (n: number) => Math.round(n)
  return `${r(cx - side / 2)} ${r(cy - side / 2)} ${r(side)} ${r(side)}`
}

// Strichdaten für Bausteine, die hanzi-writer-data nicht als eigenes Zeichen hat: aus einem Zeichen, in dem der
// Baustein das Radikal ist (radStrokes markiert dort seine Striche). ⻊ fehlt in den Daten und in manchen Schriften
// (Kästchen auf iPhone und iPad); die ersten sieben Striche von 跑 sind genau ⻊. Liefert vite.config.ts unter
// ./strokes/<hex>.json aus, wie die übrigen Strichdaten. Ohne Dateizugriff und ohne Svelte-Zustand.

/** Baustein → Zeichen, dessen Radikal-Striche ihn bilden */
export const DERIVED_STROKES: Readonly<Record<string, string>> = { '⻊': '跑' }

interface StrokeData {
  strokes: string[]
  medians: number[][][]
  radStrokes?: number[]
}

/** Nur die Striche des Radikals, in der Reihenfolge und an der Stelle, die sie im Zeichen haben */
export function radicalStrokes(source: StrokeData): StrokeData {
  const idx = source.radStrokes ?? []
  if (!idx.length) throw new Error('Zeichen ohne markiertes Radikal')
  return { strokes: idx.map((i) => source.strokes[i]), medians: idx.map((i) => source.medians[i]) }
}

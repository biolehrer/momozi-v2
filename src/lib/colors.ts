// Farben der Einheiten: Klasse .hue-1 bis .hue-8 (app.css), ab Einheit 9 wieder von vorn. Mit .tint wird die Farbe
// zum Akzent: im Lernpfad für Abschnitt, Knoten und Weg, beim Üben (Lektion, Training, Geschichte, Gespräch) für
// Knöpfe, Balken und Auswahl.
export const UNIT_HUES = 8

/**
 * Farbfolge je Stufe: Jede Stufe hat ihre eigene, damit ein Stufenwechsel auch farblich einer ist. Nie zweimal dieselbe
 * Farbe nacheinander, auch nicht über die Stufengrenze und nicht beim Wiederbeginn nach Einheit 8, und ähnliche Farben
 * (die beiden Grün 3 und 7, die beiden Blau 5 und 8, Rot 4 und Rosa 6) stehen nie nebeneinander. Prüft colors.test.ts.
 */
export const LEVEL_HUES = [
  [1, 2, 3, 4, 5, 6, 7, 8],
  [3, 6, 8, 2, 7, 4, 1, 5],
  [2, 6, 3, 8, 4, 7, 1, 5],
  [4, 1, 7, 5, 2, 8, 6, 3],
  [6, 3, 5, 1, 8, 2, 4, 7],
  [5, 2, 4, 1, 3, 6, 8, 7],
]

/** Nummer der Farbe (1–8) einer Einheit (Nummer innerhalb der Stufe, ab 1) in ihrer HSK-Stufe */
export function unitHueIndex(unitNumber: number, level: number): number {
  const order = LEVEL_HUES[(Math.max(1, Math.floor(level)) - 1) % LEVEL_HUES.length]
  return order[(Math.max(1, Math.floor(unitNumber)) - 1) % UNIT_HUES]
}

/** Klasse für die Farbe einer Einheit (Nummer innerhalb der Stufe, ab 1) in ihrer HSK-Stufe */
export function unitHue(unitNumber: number, level: number): string {
  return `hue-${unitHueIndex(unitNumber, level)}`
}

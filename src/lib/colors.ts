// Farben der Einheiten: Klasse .hue-1 bis .hue-8 (app.css), ab Einheit 9 wieder von vorn. Mit .tint wird die Farbe
// zum Akzent: im Lernpfad für Abschnitt, Knoten und Weg, beim Üben (Lektion, Training, Geschichte, Gespräch) für
// Knöpfe, Balken und Auswahl.
export const UNIT_HUES = 8

/** Klasse für die Farbe einer Einheit (Nummer innerhalb der Stufe, ab 1) */
export function unitHue(unitNumber: number): string {
  return `hue-${((Math.max(1, Math.floor(unitNumber)) - 1) % UNIT_HUES) + 1}`
}

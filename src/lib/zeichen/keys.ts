// Tastenkürzel unter „Zeichen üben“ (aus Momozì; PC/Mac, iPad mit Tastatur):
//   Leertaste/Enter  Hauptaktion (Aufdecken, Lösung zeigen, Weiter, im Lernpfad die gemessene Bewertung)
//   1–4              Nochmal / Schwer / Gut / Leicht (im Zeichen-Knoten des Lernpfads und in der Wiederholung nach
//                    „Nochmal“ 1 / 2: Nochmal / Gewusst)
//   1–5              Töne (5 oder 0 = neutral), solange die Töne noch nicht alle angegeben sind
//   T                Tipp beim Schreiben (nächster Strich)
//   N                Neu zeichnen (noch einmal aus dem Kopf, zählt nicht für die Bewertung)
//   U / →            Zeichenmodus: Umriss an/aus, Wort überspringen
//   M                Wort markieren (⚑)
//   Z / ⌫            letzten Schritt rückgängig machen
//   P                Aussprache abspielen
//   Esc              Üben beenden

/**
 * Gedrückte Taste als Kürzel – null beim Tippen in Feldern, mit Cmd/Strg/Alt, bei gehaltener Taste und solange ein
 * Fenster (Popup.svelte) offen ist: Dort bewertet 1–4 keine Karte und Esc schließt nur das Fenster.
 */
export function shortcut(e: KeyboardEvent): string | null {
  if (e.metaKey || e.ctrlKey || e.altKey || e.repeat) return null
  if (typeof document !== 'undefined' && document.querySelector('.popup[role="dialog"]')) return null
  const t = e.target
  if (t instanceof HTMLElement && (t.isContentEditable || ['INPUT', 'TEXTAREA', 'SELECT'].includes(t.tagName))) return null
  if (e.key === ' ') return 'Space'
  return e.key.length === 1 ? e.key.toLowerCase() : e.key
}

export function isPrimary(key: string): boolean {
  return key === 'Enter' || key === 'Space'
}

/**
 * Kürzel übernommen: Standardaktion verhindern und den Fokus von Tasten lösen –
 * sonst löst die Leertaste auf einer fokussierten Taste dieselbe Aktion ein zweites Mal aus.
 */
export function consume(e: KeyboardEvent) {
  e.preventDefault()
  const a = document.activeElement
  if (a instanceof HTMLElement && a !== document.body) a.blur()
}

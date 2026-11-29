// Aufnahmen der Audiodatenbank im Speicher des Geräts: Die App speichert jede gehörte Datei dauerhaft unter ihrer
// Adresse (Service Worker, CacheFirst; Offline-Vorrat). Das geht, weil die Datenbank ihre Dateien nach dem Inhalt
// benennt (name.<Prüfsumme>.mp3): Neu gesprochenes bekommt einen neuen Namen. Was der aktuelle Index nicht mehr nennt,
// sind alte Fassungen oder Dateien aus der Zeit vor diesen Namen; die räumt die App einmal je neuem Stand
// (audio.svelte.ts). Reine Rechenlogik ohne Svelte-Zustand.

/**
 * Gespeicherte Adressen aus der Datenbank (`base`, absolut), die der aktuelle Index nicht mehr nennt. `current`: alle
 * Adressen im Index (absolut, wie Request.url). Andere Adressen im Speicher (etwa die vorläufige Aussprache) bleiben.
 */
export function staleAudioUrls(cached: readonly string[], base: string, current: ReadonlySet<string>): string[] {
  return cached.filter((u) => u.startsWith(base) && !current.has(u))
}

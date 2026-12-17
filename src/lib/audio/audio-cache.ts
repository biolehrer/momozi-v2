// Aufnahmen der Audiodatenbank auf dem Gerät: Die App speichert jede gehörte Datei dauerhaft unter ihrer Adresse
// (Service Worker, CacheFirst; Offline-Vorrat). Das geht, weil die Datenbank ihre Dateien nach dem Inhalt benennt
// (name.<Prüfsumme>.mp3): Neu gesprochenes bekommt einen neuen Namen. Daraus folgt zweierlei:
// - Was der aktuelle Index nicht mehr nennt, sind alte Fassungen oder Dateien aus der Zeit vor diesen Namen; die räumt
//   die App einmal je neuem Stand (staleAudioUrls).
// - Ein Index im Speicher, der älter ist als die Datenbank, nennt Namen, die es nicht mehr gibt (404). Dann lädt die
//   App den Index neu und versucht die neue Adresse (loadLatest, throttled).
// Reine Rechenlogik ohne Svelte-Zustand; angewandt in audio.svelte.ts.

/**
 * Gespeicherte Aufnahmen, die der aktuelle Index nicht mehr nennt. `current`: alle Adressen im Index (absolut, wie
 * Request.url). Die App spielt nur noch Aufnahmen der Datenbank; was sonst im Speicher liegt (etwa Wörter der früheren
 * vorläufigen Aussprache aus Momozì), geht mit.
 */
export function staleAudioUrls(cached: readonly string[], current: ReadonlySet<string>): string[] {
  return cached.filter((u) => !current.has(u))
}

/** Datei der Datenbank fehlt auf dem Server (404): Der Index im Speicher ist älter als die Datenbank */
export class MissingAudio extends Error {}

/**
 * Aufnahme laden, deren Adresse `resolve` aus dem aktuellen Index liest. Fehlt die Datei (`load` wirft MissingAudio),
 * lädt `refresh` den Index neu, und die neue Adresse wird einmal versucht. Nennt der Index keine andere, bleibt es beim
 * Fehler.
 */
export async function loadLatest<T>(
  resolve: () => string | undefined,
  load: (url: string) => Promise<T>,
  refresh: () => Promise<void>,
): Promise<{ url: string; data: T }> {
  const url = resolve()
  if (!url) throw new Error('Keine Aufnahme')
  try {
    return { url, data: await load(url) }
  } catch (e) {
    if (!(e instanceof MissingAudio)) throw e
    await refresh()
    const fresh = resolve()
    if (!fresh || fresh === url) throw e
    return { url: fresh, data: await load(fresh) }
  }
}

/**
 * `refresh` gedrosselt: höchstens einmal je `everyMs`. Wer während des Neuladens kommt, wartet mit; wer gedrosselt
 * wird, bekommt sofort ein erfülltes Versprechen. Fehler beim Neuladen schluckt sie (dann gilt der bisherige Index).
 */
export function throttled(refresh: () => Promise<void>, everyMs: number, now: () => number = Date.now): () => Promise<void> {
  let running: Promise<void> | null = null
  let last = -Infinity
  return () => {
    if (!running && now() - last >= everyMs) {
      last = now()
      running = refresh()
        .catch(() => {})
        .finally(() => (running = null))
    }
    return running ?? Promise.resolve()
  }
}

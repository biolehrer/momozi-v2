// Offline-Vorrat (Logik aus Momozi): Aussprache der Wörter und Sätze, die als Nächstes drankommen, wird still im
// Hintergrund in denselben Zwischenspeicher gelegt, den auch der Service Worker nutzt (vite.config.ts,
// runtimeCaching). Im Lernpfad sind das die aktuelle und die nächste Lektion (App.svelte).
// Dazu die Seite „Speicher“ (views/Storage.svelte, Optionen → Speicher verwalten): belegten Platz je
// Zwischenspeicher messen, auf Wunsch alles einer HSK-Stufe für unterwegs laden (Ton und Strichfolgen), nur die Sätze
// einer Stufe wieder löschen und die Zwischenspeicher leeren. Rechenlogik dazu in lib/storage.ts.
import { DICT_URL } from './data'
import { isSentenceFileOf } from './storage'

/** Namen wie in vite.config.ts */
export const CACHE = { audio: 'm2-audio', audioIndex: 'm2-audio-index', dict: 'm2-dict', strokes: 'm2-strokes' } as const

export const offline = $state({
  running: false,
  /** was gerade lädt: null beim stillen Vorrat, sonst eine Zeile unter „Für unterwegs laden“ (etwa „hsk1“) */
  job: null as string | null,
  done: 0,
  total: 0,
  failed: 0,
  /** Ausgang des letzten Ladens auf Wunsch, für die Anzeige danach */
  last: null as { job: string; failed: number; stopped: boolean } | null,
})

function supported(): boolean {
  return typeof caches !== 'undefined'
}

/** Adresse so, wie sie als Request.url im Zwischenspeicher steht */
export function absoluteUrl(url: string): string {
  return new URL(url, location.href).href
}

/** Adressen aller Einträge eines Zwischenspeichers (ohne ihn anzulegen, wenn es ihn noch nicht gibt) */
export async function cachedUrls(name: string): Promise<Set<string>> {
  if (!supported() || !(await caches.has(name))) return new Set()
  const cache = await caches.open(name)
  return new Set((await cache.keys()).map((r) => r.url))
}

/** Dateien für einen Zwischenspeicher */
export interface CacheBatch {
  cache: string
  urls: string[]
}

let stopping = false
let current: Promise<void> | null = null
/** ein Laden auf Wunsch ist angefordert oder läuft */
let claimed = false

/** Fehlende Dateien laden, sechs zugleich; vorhandene werden übersprungen */
async function fill(batches: CacheBatch[], job: string | null) {
  offline.running = true
  offline.job = job
  offline.done = 0
  offline.total = 0
  offline.failed = 0
  stopping = false
  try {
    const jobs: { cache: Cache; url: string }[] = []
    for (const b of batches) {
      const cache = await caches.open(b.cache)
      const have = new Set((await cache.keys()).map((r) => r.url))
      for (const url of new Set(b.urls)) if (!have.has(absoluteUrl(url))) jobs.push({ cache, url })
    }
    offline.total = jobs.length
    let next = 0
    const worker = async () => {
      while (next < jobs.length && !stopping) {
        const { cache, url } = jobs[next++]
        try {
          await cache.add(url)
        } catch {
          // einzelne Datei fehlt oder die Verbindung bricht ab: überspringen
          offline.failed++
        }
        offline.done++
      }
    }
    await Promise.all(Array.from({ length: 6 }, worker))
    if (job) offline.last = { job, failed: offline.failed, stopped: stopping }
  } finally {
    offline.running = false
    offline.job = null
  }
}

function start(batches: CacheBatch[], job: string | null): Promise<void> {
  const run = fill(batches, job).finally(() => {
    if (current === run) current = null
  })
  current = run
  return run
}

/** Fehlende Aufnahmen still nachladen – nicht bei Datensparmodus oder offline, und nicht neben einem anderen Laden */
export async function warmUp(urls: string[]) {
  if (!supported() || current || claimed || !navigator.onLine) return
  if ((navigator as Navigator & { connection?: { saveData?: boolean } }).connection?.saveData) return
  await start([{ cache: CACHE.audio, urls }], null)
}

/**
 * Auf Wunsch laden („Für unterwegs laden“), auch im Datensparmodus. Ein stiller Vorrat hält dafür an; läuft schon ein
 * Laden auf Wunsch, bleibt es bei diesem.
 */
export async function loadForOffline(job: string, batches: CacheBatch[]) {
  if (!supported() || claimed) return
  claimed = true
  try {
    if (current) {
      stopping = true
      await current
    }
    await start(batches, job)
  } finally {
    claimed = false
  }
}

/** Laden anhalten: Was schon da ist, bleibt */
export function stopLoading() {
  if (current) stopping = true
}

let timer: ReturnType<typeof setTimeout> | undefined

/** Vorladen etwas verzögert starten (nach dem App-Start bzw. wenn sich die nächste Lektion ändert) */
export function scheduleWarmUp(urls: () => string[], delay = 4000) {
  clearTimeout(timer)
  timer = setTimeout(() => void warmUp(urls()), delay)
}

export async function dictCached(): Promise<boolean> {
  if (!supported()) return false
  return !!(await (await caches.open(CACHE.dict)).match(DICT_URL))
}

export async function cacheDictionary() {
  await (await caches.open(CACHE.dict)).add(DICT_URL)
}

/** belegter Platz je Zwischenspeicher in Bytes, dazu die Zahl der Dateien */
export interface StorageUse {
  /** Aussprache: Aufnahmen und Index der Audiodatenbank */
  audio: number
  audioFiles: number
  /** Wörterbuch (nur nach „Auch im Wörterbuch suchen“) */
  dict: number
  /** Strichfolgen unter „Zeichen üben“ */
  strokes: number
  strokeFiles: number
  /** die App selbst mit Lerninhalten und Wortlisten (Precache des Service Workers) */
  app: number
}

/** Größe einer gespeicherten Antwort: aus Content-Length, bei gepackt übertragenen Dateien aus dem Inhalt */
async function responseBytes(r: Response): Promise<number> {
  const n = Number(r.headers.get('content-length'))
  if (n > 0 && !r.headers.has('content-encoding')) return n
  try {
    return (await r.blob()).size
  } catch {
    return 0
  }
}

async function cacheUse(name: string): Promise<{ bytes: number; files: number }> {
  if (!(await caches.has(name))) return { bytes: 0, files: 0 }
  const responses = await (await caches.open(name)).matchAll()
  let bytes = 0
  for (const r of responses) bytes += await responseBytes(r)
  return { bytes, files: responses.length }
}

/** Platz messen, den die App in ihren Zwischenspeichern belegt (nicht den Lernstand in der Datenbank) */
export async function measureStorage(): Promise<StorageUse | null> {
  if (!supported()) return null
  // Der Speicher gehört zur Adresse (biolehrer.github.io), die sich Apps teilen: nur die eigenen Zwischenspeicher
  // zählen, beim Precache den mit dem Ordner dieser App im Namen (workbox-precache-v2-<Ordner>)
  const scope = absoluteUrl(import.meta.env.BASE_URL)
  const precache = (await caches.keys()).filter((n) => n.startsWith('workbox-precache') && n.endsWith(scope))
  const [audio, index, dict, strokes, ...app] = await Promise.all(
    [CACHE.audio, CACHE.audioIndex, CACHE.dict, CACHE.strokes, ...precache].map(cacheUse),
  )
  return {
    audio: audio.bytes + index.bytes,
    audioFiles: audio.files,
    dict: dict.bytes,
    strokes: strokes.bytes,
    strokeFiles: strokes.files,
    app: app.reduce((sum, c) => sum + c.bytes, 0),
  }
}

/** Satzaufnahmen mit diesen IDs im Zwischenspeicher (jede Stimme, jede Fassung): Platz und Zahl der Dateien */
export async function sentenceAudioUse(ids: ReadonlySet<string>): Promise<{ bytes: number; files: number }> {
  if (!supported() || !ids.size || !(await caches.has(CACHE.audio))) return { bytes: 0, files: 0 }
  const cache = await caches.open(CACHE.audio)
  let bytes = 0
  let files = 0
  for (const req of await cache.keys()) {
    if (!isSentenceFileOf(req.url, ids)) continue
    const r = await cache.match(req)
    if (r) bytes += await responseBytes(r)
    files++
  }
  return { bytes, files }
}

/**
 * Satzaufnahmen mit diesen IDs löschen (Sätze, Gespräche und Podcasts einer Stufe), Wörter und alles andere bleiben;
 * ein laufendes Laden hält vorher an. Liefert die Zahl der gelöschten Dateien.
 */
export async function removeSentenceAudio(ids: ReadonlySet<string>): Promise<number> {
  if (!supported() || !ids.size || !(await caches.has(CACHE.audio))) return 0
  stopLoading()
  if (current) await current
  const cache = await caches.open(CACHE.audio)
  let n = 0
  for (const req of await cache.keys()) if (isSentenceFileOf(req.url, ids) && (await cache.delete(req))) n++
  return n
}

/** Speichert der Browser dauerhaft (räumt bei knappem Platz nichts)? null: weiß er nicht zu sagen */
export async function storagePersisted(): Promise<boolean | null> {
  try {
    return (await navigator.storage?.persisted?.()) ?? null
  } catch {
    return null
  }
}

/**
 * Zwischenspeicher leeren: gespeicherten Ton samt Index der Audiodatenbank, Wörterbuch und Strichfolgen. Die App selbst
 * (Precache) und der Lernstand bleiben; ein laufendes Laden hält vorher an.
 */
export async function clearCaches() {
  if (!supported()) return
  stopLoading()
  if (current) await current
  await Promise.all([CACHE.audio, CACHE.audioIndex, CACHE.dict, CACHE.strokes].map((n) => caches.delete(n)))
}

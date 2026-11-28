// Offline-Vorrat (Logik aus Momozi): Aussprache der Wörter, die als Nächstes drankommen, wird still im Hintergrund
// in denselben Zwischenspeicher gelegt, den auch der Service Worker nutzt (vite.config.ts, runtimeCaching).
// Im Lernpfad sind das die aktuelle und die nächste Lektion bzw. HSK-Stufe; welche genau, legt der Lernpfad fest.
import { AUDIO_BASE, audioFor } from './audio.svelte'
import { DICT_URL } from './data'
import type { Word } from './types'

/** Namen wie in vite.config.ts */
export const CACHE = { audio: 'm2-audio', dict: 'm2-dict' } as const

export const offline = $state({ running: false, done: 0, total: 0 })

function supported(): boolean {
  return typeof caches !== 'undefined'
}

function audioUrls(words: Word[]): string[] {
  const out = new Set<string>()
  for (const w of words) {
    const a = audioFor(w)
    if (a) out.add(`${AUDIO_BASE}${a.f}`)
  }
  return [...out]
}

async function missing(cache: Cache, urls: string[]): Promise<string[]> {
  const out: string[] = []
  for (const u of urls) if (!(await cache.match(u))) out.push(u)
  return out
}

export async function offlineStatus(words: Word[]): Promise<{ have: number; total: number; dict: boolean }> {
  if (!supported()) return { have: 0, total: 0, dict: false }
  const urls = audioUrls(words)
  const miss = await missing(await caches.open(CACHE.audio), urls)
  return { have: urls.length - miss.length, total: urls.length, dict: await dictCached() }
}

/** Fehlende Aufnahmen nachladen – vorhandene werden übersprungen; nicht bei Datensparmodus oder offline */
export async function warmUp(words: Word[]) {
  if (!supported() || offline.running || !navigator.onLine) return
  if ((navigator as Navigator & { connection?: { saveData?: boolean } }).connection?.saveData) return
  offline.running = true
  try {
    const cache = await caches.open(CACHE.audio)
    const jobs = await missing(cache, audioUrls(words))
    offline.total = jobs.length
    offline.done = 0
    let next = 0
    const worker = async () => {
      while (next < jobs.length) {
        const url = jobs[next++]
        try {
          await cache.add(url)
        } catch {
          /* einzelne Datei fehlt – überspringen */
        }
        offline.done++
      }
    }
    await Promise.all(Array.from({ length: 6 }, worker))
  } finally {
    offline.running = false
  }
}

let timer: ReturnType<typeof setTimeout> | undefined

/** Vorladen etwas verzögert starten (nach dem App-Start bzw. wenn sich die nächste Lektion ändert) */
export function scheduleWarmUp(words: () => Promise<Word[]>, delay = 4000) {
  clearTimeout(timer)
  timer = setTimeout(async () => void warmUp(await words()), delay)
}

export async function dictCached(): Promise<boolean> {
  if (!supported()) return false
  return !!(await (await caches.open(CACHE.dict)).match(DICT_URL))
}

export async function cacheDictionary() {
  await (await caches.open(CACHE.dict)).add(DICT_URL)
}

export async function storageUsageMB(): Promise<number | null> {
  const est = await navigator.storage?.estimate?.()
  return est?.usage ? Math.round((est.usage / 1e6) * 10) / 10 : null
}

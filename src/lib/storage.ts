// Seite „Speicher“ (views/Storage.svelte, Optionen → Speicher verwalten): wie viel die App auf dem Gerät belegt und
// was sich je HSK-Stufe für unterwegs laden lässt. Vor dem Laden schätzt die App die Größe der Aufnahmen aus ihren
// Dauern im Index der Audiodatenbank: MP3 mit 64 kbit/s sind 8 Bytes je Millisekunde, dazu ein fester Anteil je Datei.
// Für Wörter gemessen am 30.11.2026 an allen 5174 Wort-Aufnahmen: Größe = 8 · d + 5822 Bytes, ohne Abweichung (`d`
// zählt die Stille an den Rändern nicht mit). Bei Sätzen ist `d` die Länge der ganzen Datei.
// Reine Rechenlogik ohne Svelte-Zustand; Zwischenspeicher und Laden in lib/offline.svelte.ts.

/** Bytes je Millisekunde Ton: MP3 mit 64 kbit/s */
export const AUDIO_BYTES_PER_MS = 8
/** fester Anteil je Wort-Aufnahme: Stille an den Rändern, die `d` im Index nicht mitzählt */
export const WORD_FILE_EXTRA = 5822
/** fester Anteil je Satz-Aufnahme */
export const SENTENCE_FILE_EXTRA = 400
/** ohne Dauer im Index (etwa die vorläufige Aussprache aus Momozì): Durchschnitt der Wort-Aufnahmen */
export const WORD_FILE_AVG = 14_400
/** ohne Dauer im Index: ein Satz aus HSK 1 dauert etwa drei Sekunden */
export const SENTENCE_FILE_AVG = 24_000
/** Strichdaten eines Zeichens (hanzi-writer-data) im Schnitt */
export const STROKE_FILE_AVG = 3_400

const usable = (d: number | undefined): d is number => typeof d === 'number' && Number.isFinite(d) && d > 0

/** geschätzte Größe einer Wort- oder Silben-Aufnahme aus ihrer Dauer im Index (ms) */
export function wordFileBytes(d?: number): number {
  return usable(d) ? Math.round(AUDIO_BYTES_PER_MS * d) + WORD_FILE_EXTRA : WORD_FILE_AVG
}

/** geschätzte Größe einer Satz-Aufnahme aus ihrer Dauer im Index (ms) */
export function sentenceFileBytes(d?: number): number {
  return usable(d) ? Math.round(AUDIO_BYTES_PER_MS * d) + SENTENCE_FILE_EXTRA : SENTENCE_FILE_AVG
}

/** eine Zahl mit höchstens einer Nachkommastelle in deutscher Schreibweise, ohne „,0“ */
function decimal(x: number): string {
  return (Math.round(x * 10) / 10).toString().replace('.', ',')
}

/** geschütztes Leerzeichen zwischen Zahl und Einheit, damit „7,6 MB“ nicht umbricht */
export const NBSP = '\u00a0'

/**
 * Größe in deutscher Schreibweise, Kilo, Mega und Giga in Tausendern wie bei iOS und Android: „450 KB“, „4,3 MB“,
 * „23 MB“, „1,2 GB“. Unter 10 MB mit einer Nachkommastelle, darüber gerundet.
 */
export function formatBytes(bytes: number): string {
  if (!(bytes > 0)) return `0${NBSP}KB`
  if (bytes < 999_500) return `${Math.max(1, Math.round(bytes / 1e3))}${NBSP}KB`
  if (bytes < 9_950_000) return `${decimal(bytes / 1e6)}${NBSP}MB`
  if (bytes < 999_500_000) return `${Math.round(bytes / 1e6)}${NBSP}MB`
  return `${decimal(bytes / 1e9)}${NBSP}GB`
}

/** Zeichen der Wörter (Wortschlüssel „我们|wo3 men5“), jedes einmal, in der Reihenfolge des ersten Auftretens */
export function hanziOfWords(keys: Iterable<string>): string[] {
  const out = new Set<string>()
  for (const k of keys) for (const ch of k.split('|')[0]) if (/\p{Script=Han}/u.test(ch)) out.add(ch)
  return [...out]
}

/** was die App zum Lernen einer HSK-Stufe braucht */
export interface LevelContent {
  /** Wortschlüssel: die HSK-Liste der Stufe und die übrigen neuen Wörter ihrer Lektionen (vorgezogen, Namen) */
  words: string[]
  /** Satz-IDs der Stufe (content/hskN/sentences.json) */
  sentences: string[]
  /** Hat die Stufe Lektionen? Sonst braucht man ihre Wörter nur unter „Zeichen üben“. */
  lessons: boolean
}

export function levelContent(
  level: number,
  course: {
    readonly levelWords: ReadonlyMap<number, readonly string[]>
    readonly levelSentences: ReadonlyMap<number, readonly string[]>
    readonly path: readonly { readonly level: number; readonly words: readonly string[]; readonly extra?: readonly string[] }[]
  },
): LevelContent {
  const words = new Set(course.levelWords.get(level) ?? [])
  const lessons = course.path.filter((l) => l.level === level)
  for (const l of lessons) for (const k of [...l.words, ...(l.extra ?? [])]) words.add(k)
  return { words: [...words], sentences: [...(course.levelSentences.get(level) ?? [])], lessons: lessons.length > 0 }
}

/**
 * Gehört die Adresse zu einer Satzaufnahme mit einer dieser IDs (Lernsätze, Zeilen von Gesprächen und Podcasts)?
 * Satzaufnahmen heißen in der Audiodatenbank `<Ordner>/<ID>.<Hash>.mp3`, in jeder Stimme (hsk1/s, hsk1/sm) und jeder
 * Fassung; so trifft es auch ältere Fassungen, die nach einer neuen Aufnahme noch im Zwischenspeicher liegen.
 * Wort- und Silbenaufnahmen beginnen mit Zeichencodes (4e00_yi1…), nie mit einer Satz-ID.
 */
export function isSentenceFileOf(url: string, ids: ReadonlySet<string>): boolean {
  const name = url.slice(url.lastIndexOf('/') + 1)
  const dot = name.indexOf('.')
  return dot > 0 && ids.has(name.slice(0, dot))
}

/**
 * IDs mit eigener Satzaufnahme in einer Stufe: ihre Sätze (mit Abwandlungen), die Zeilen ihrer Texte (auch die zweite
 * passende Antwort im Rollenspiel) und die Zeilen ihres Abschlusstests, also alles mit `id` und `spoken`. Das nimmt
 * „Sätze einer Stufe löschen“ auf der Seite „Speicher“ vom Gerät; Wörter bleiben, spätere Stufen brauchen sie.
 */
export function levelRecordingIds(sentences: readonly string[], texts: readonly unknown[], exam: unknown): Set<string> {
  const out = new Set(sentences)
  const walk = (x: unknown) => {
    if (Array.isArray(x)) x.forEach(walk)
    else if (x && typeof x === 'object') {
      const o = x as Record<string, unknown>
      if (typeof o.id === 'string' && typeof o.spoken === 'string') out.add(o.id)
      Object.values(o).forEach(walk)
    }
  }
  walk(texts)
  walk(exam)
  return out
}

/** eine Datei zum Laden: Adresse (absolut, wie Request.url im Zwischenspeicher) und geschätzte Größe */
export interface OfflineFile {
  url: string
  bytes: number
}

export interface OfflineShare {
  /** geschätzte Größe aller Dateien */
  totalBytes: number
  /** geschätzte Größe der Dateien, die noch fehlen */
  missingBytes: number
  /** Adressen der fehlenden Dateien */
  missing: string[]
  /** Anteil auf dem Gerät nach Größe, 0 bis 1 */
  share: number
}

/** Wie viel davon liegt schon auf dem Gerät? Doppelte Adressen zählen einmal. */
export function offlineShare(files: readonly OfflineFile[], cached: ReadonlySet<string>): OfflineShare {
  const seen = new Set<string>()
  let totalBytes = 0
  let missingBytes = 0
  const missing: string[] = []
  for (const f of files) {
    if (seen.has(f.url)) continue
    seen.add(f.url)
    totalBytes += f.bytes
    if (!cached.has(f.url)) {
      missingBytes += f.bytes
      missing.push(f.url)
    }
  }
  return { totalBytes, missingBytes, missing, share: totalBytes ? (totalBytes - missingBytes) / totalBytes : 1 }
}

/**
 * Anteil als ganze Prozent für die Anzeige: Ein Anfang zeigt mindestens 1 %, und 100 % nur, wenn wirklich nichts
 * fehlt.
 */
export function sharePercent(share: number, complete: boolean): number {
  if (complete) return 100
  if (!(share > 0)) return 0
  return Math.min(99, Math.max(1, Math.floor(share * 100)))
}

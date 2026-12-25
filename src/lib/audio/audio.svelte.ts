// Aussprache aus der eigenen Audiodatenbank (einheitliche KI-Stimme, entsteht getrennt vom Code-Repo).
// Wiedergabe-Logik aus Momozi übernommen: Web Audio, nach der ersten Berührung „entsperrt“ (iOS), AudioContext
// wird beim Verlassen der App geschlossen und beim nächsten Antippen frisch angelegt, Lautheit angeglichen.
//
// Ablage: AUDIO_BASE/index.json + AUDIO_BASE/<Datei>. Standard ist die Audiodatenbank im Repo biolehrer/momozi-audio
// (GitHub Pages, dieselbe Origin wie die App); VITE_AUDIO_BASE ändert das beim Build. Format von index.json: AudioIndex
// unten und README, Abschnitt „Audio“. Fehlt der Index, läuft die App ohne diese Aussprache weiter.
// Die Datenbank benennt Dateien nach ihrem Inhalt; die App speichert gehörte Dateien dauerhaft (Offline-Modus), lädt
// den Index beim Start und nach längerer Pause neu und räumt je neuem Stand, was der Index nicht mehr nennt
// (audio-cache.ts).
//
// Sätze ohne eigene Aufnahme setzt die App aus den Wort-Aufnahmen zusammen. Die Datenbank enthält alle Wörter der
// HSK-Listen; die frühere vorläufige Aussprache aus Momozì (gemischte Quellen) ist darum weggefallen.
//
// Stimme: Bietet die Datenbank eine Variante an (`variants`, bisher die Männerstimme „m“), spielt die App Wörter und,
// sobald die Variante sie abdeckt, Lernsätze und die Silbentabelle in der gewählten Stimme (Einstellung `voice`,
// lib/audio/audio-voice.ts). Den Index der Variante lädt sie nur, wenn sie gewählt ist; was darin fehlt, spricht die
// Hauptstimme. Zeilen mit Sprecher (Gespräche, Podcasts) behalten die Stimmen ihrer Rollen.
import { isFocus, whenSettled } from '../page-motion'
import { envelope, LEVEL_RATE, levelAt, type LevelTrack } from './voice-level'
import { stretch } from './time-stretch'
import { lineGap, loudness, speechSpan } from './dialogue-audio'
import { renderSfx, type Playing, type Sfx } from './sfx'
import { loadLatest, MissingAudio, staleAudioUrls, throttled } from './audio-cache'
import {
  composeInVariant,
  covers,
  pickEntry,
  pickWordEntry,
  pickSentenceEntry,
  pruneStamp,
  sampleOf,
  variantCurrent,
  wordVariant,
  type VariantArea,
  type VariantIndex,
  type VoiceSample,
  type VoiceVariant,
  type WordVoice,
} from './audio-voice'
import type { Sentence } from '../content'
import { syllableFilesFromWords } from '../pinyin/pinyin-course'
import { plainSyllableKey, type SyllableQuality } from '../pinyin/pinyin-table'
import { sentenceFileBytes, wordFileBytes, type OfflineFile } from '../storage'
import { CACHE } from '../offline.svelte'
import { countListen } from './listen-limit.svelte'

export const AUDIO_BASE: string = import.meta.env.VITE_AUDIO_BASE ?? 'https://biolehrer.github.io/momozi-audio/'

export interface AudioEntry {
  /** Dateiname relativ zu AUDIO_BASE */
  f: string
  /** Stimme, falls abweichend von der Hauptstimme (Schlüssel in `voices`) */
  v?: string
  /** Dauer in ms */
  d?: number
}

export interface SentenceAudio {
  f: string
  /** genau der `spoken`-Text, aus dem die Datei erzeugt wurde – passt er nicht mehr zum Satz, gilt sie als veraltet */
  p: string
  d?: number
  /** Wortzeiten in ms, ein Paar je Wort des Satzes */
  t?: [number, number][]
  /** Stimme, falls abweichend von der Hauptstimme (Gespräche: Männerzeilen) */
  v?: string
}

export interface Voice {
  name: string
  model: string
  license: string
  url?: string
}

export interface AudioIndex {
  /** Version der Audiodatenbank – ändert sich bei jedem neuen Lauf */
  version: string
  /** Hauptstimme, Modell und Lizenz für die Lizenzseite */
  voice: Voice
  voices?: Record<string, Voice>
  /** wordKey -> Datei */
  words: Record<string, AudioEntry>
  /** Satz-ID -> Datei */
  sentences?: Record<string, SentenceAudio>
  /**
   * Silben der Pinyin-Tabelle mit Ton („ma1“, „lv3“, „ju2“; lib/pinyin/pinyin-table.ts) -> Datei. Gibt es die Silbe schon als
   * Einsilber, zeigt der Eintrag auf dessen Datei und nennt das Wort in `w`; sonst sagt `q`, wie sicher die Aufnahme
   * erkannt wurde.
   */
  syllables?: Record<string, SyllableAudio>
  /** weitere Stimmen mit eigenem Index, etwa „m“ (Männerstimme; lib/audio/audio-voice.ts) */
  variants?: Record<string, VoiceVariant>
  /** Hörprobe der Hauptstimme: ein kurzer Satz beim Umschalten der Stimme (lib/audio/audio-voice.ts) */
  sample?: VoiceSample
}

export interface SyllableAudio extends AudioEntry {
  /** Einsilber, dessen Aufnahme die Silbe nutzt („我|wo3“) */
  w?: string
  /** Prüfung einer neu gebauten Silbe: Silbe und Ton erkannt, nur die Silbe erkannt oder nur nach Tonmaß ausgewählt */
  q?: 'ton' | 'silbe' | 'nur_tonmass'
}

export const audio = $state({
  /** Indizes geladen (oder endgültig nicht erreichbar) */
  ready: false,
  /** Wortschlüssel des gerade gespielten Wortes oder "s:<Satz-ID>" beim Satz */
  playing: null as string | null,
  /** beim Satz: Index des Wortes, das gerade zu hören ist */
  activeWord: -1,
  /**
   * beim Wort oder bei der Silbe: wann ab jetzt die Stimme zu hören ist und wie lange (s, ohne Stille am Rand; Töne:
   * Punkt auf der Tonkurve, components/tones/ToneContour.svelte). Jedes Abspielen bringt ein neues Objekt.
   */
  span: null as { delay: number; dur: number } | null,
  /** beim Hörtext (playLines): wie lange jede gespielte Zeile dauert (s), in derselben Reihenfolge wie activeWord */
  lines: null as number[] | null,
  /**
   * zählt hoch, sobald ein Index (neu) geladen ist: Anzeigen, die von ihm abhängen (graue Knöpfe), rechnen dann neu.
   * Die Abfragen unten lesen ihn mit; automatisches Abspielen darum nicht in einem $effect, sondern in onMount.
   */
  stamp: 0,
})

// große, unveränderliche Daten bewusst außerhalb von $state (keine tiefen Proxys)
let index: AudioIndex | null = null
/** gewählte Stimme (Einstellung `voice`) und der dazu geladene Index der Variante mit dem `scope`, der zu ihm gehört */
let wordVoice: WordVoice = 'f'
let variant: { file: string; version: string; scope?: string; idx: VariantIndex } | null = null

/** Index der gewählten Variante, wenn sie den Bereich abdeckt; mit der Hauptstimme nie */
function variantFor(area: VariantArea): VariantIndex | undefined {
  return wordVoice !== 'f' && variant && covers(variant.scope, area) ? variant.idx : undefined
}

export function audioIndex(): AudioIndex | null {
  void audio.stamp
  return index
}

/** geladener Index der gewählten Variante (Männerstimme), sonst null */
export function variantIndex(): VariantIndex | null {
  void audio.stamp
  return wordVoice !== 'f' ? (variant?.idx ?? null) : null
}

/** Bietet die Datenbank die Stimme für Wörter an? Die Hauptstimme gibt es, sobald der Index da ist */
export function offersVoice(voice: WordVoice): boolean {
  void audio.stamp
  if (!index) return false
  return voice === 'f' || !!wordVariant(index.variants, voice)
}

let ctx: AudioContext | null = null
let current: AudioBufferSourceNode | null = null
/** alle Quellen der laufenden Wiedergabe (beim Satz mehrere) */
let sources: AudioBufferSourceNode[] = []
let raf = 0
/** dekodierte Aufnahmen – gelten für jeden AudioContext; die zuletzt gebrauchten MAX_BUFFERS bleiben im Speicher */
const buffers = new Map<string, Promise<AudioBuffer>>()
const MAX_BUFFERS = 60
const gains = new Map<string, number>()
/** Satzaufnahmen: Bereich, in dem gesprochen wird, und Verstärkung nach Lautheit (lib/audio/dialogue-audio.ts) */
const spans = new WeakMap<AudioBuffer, [number, number]>()
const lineGains = new Map<string, number>()
/** Pegel je Aufnahme für die Anzeige, wer spricht (lib/audio/voice-level.ts); einmal berechnet, solange die Aufnahme lebt */
const levels = new WeakMap<AudioBuffer, Float32Array>()
/**
 * Satzaufnahmen im Tempo des Podcasts (lib/audio/time-stretch.ts): je Aufnahme und Tempo einmal gedehnt, vom Anfang
 * der Datei bis zum Ende des Gesprochenen, solange die Aufnahme lebt
 */
const slowed = new WeakMap<AudioBuffer, Map<number, AudioBuffer>>()
/** beim Hörtext: die geplanten Zeilen mit ihrem Pegel, für speechLevel */
let track: { c: AudioContext; lines: LevelTrack[] } | null = null
const trims = new Map<string, [number, number]>()

/** Lautheit angleichen: Aufnahmen verschiedener Quellen sind unterschiedlich laut */
const TARGET_RMS = 0.09
const PEAK_LIMIT = 0.95
/**
 * Satzaufnahmen gleichen wir nach der Lautheit an, wie das Ohr sie hört (LUFS), nicht nach dem Mittelwert: Sonst klingt
 * die Männerstimme neben der Frauenstimme leiser. -20 LUFS entspricht im Mittel der früheren Angleichung.
 */
const TARGET_LUFS = -20
/** Pause zwischen Wörtern, wenn ein Satz aus Wort-Aufnahmen zusammengesetzt wird */
const WORD_GAP = 0.07

const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms))

function gainFor(url: string, buffer: AudioBuffer): number {
  let g = gains.get(url)
  if (g === undefined) {
    const d = buffer.getChannelData(0)
    let sum = 0
    let peak = 0
    for (let i = 0; i < d.length; i++) {
      const v = d[i]
      sum += v * v
      const a = Math.abs(v)
      if (a > peak) peak = a
    }
    const rms = Math.sqrt(sum / Math.max(1, d.length)) || 1
    g = Math.min(TARGET_RMS / rms, PEAK_LIMIT / (peak || 1))
    gains.set(url, g)
  }
  return g
}

/** Bereich einer Satzaufnahme, in dem gesprochen wird (s), ohne die Stille am Ende der Datei */
function spanOf(buffer: AudioBuffer): [number, number] {
  let span = spans.get(buffer)
  if (!span) {
    span = speechSpan(buffer.getChannelData(0), buffer.sampleRate)
    spans.set(buffer, span)
  }
  return span
}

/** Verstärkung einer Satzaufnahme: Gesprochenes auf TARGET_LUFS, Spitzen höchstens PEAK_LIMIT */
function lineGainFor(url: string, buffer: AudioBuffer): number {
  let g = lineGains.get(url)
  if (g === undefined) {
    const d = buffer.getChannelData(0)
    const l = loudness(d, buffer.sampleRate, ...spanOf(buffer))
    let peak = 0
    for (let i = 0; i < d.length; i++) peak = Math.max(peak, Math.abs(d[i]))
    g = Number.isFinite(l) ? Math.min(10 ** ((TARGET_LUFS - l) / 20), PEAK_LIMIT / (peak || 1)) : gainFor(url, buffer)
    lineGains.set(url, g)
  }
  return g
}

/**
 * Satzaufnahme im Tempo `rate` bei gleicher Tonhöhe (lib/audio/time-stretch.ts), vom Anfang der Datei bis zum Ende des
 * Gesprochenen; alle Zeiten darin sind die der Vorlage geteilt durch `rate`. Bei 1 die Aufnahme selbst.
 */
function atRate(c: BaseAudioContext, buffer: AudioBuffer, rate: number): AudioBuffer {
  if (rate === 1) return buffer
  let byRate = slowed.get(buffer)
  if (!byRate) slowed.set(buffer, (byRate = new Map()))
  let out = byRate.get(rate)
  if (!out) {
    const end = Math.ceil(spanOf(buffer)[1] * buffer.sampleRate)
    const data = stretch(buffer.getChannelData(0).subarray(0, end), buffer.sampleRate, rate)
    out = c.createBuffer(1, data.length, buffer.sampleRate)
    out.copyToChannel(data, 0)
    byRate.set(rate, out)
  }
  return out
}

/**
 * Hörbarer Bereich einer Aufnahme (Sekunden) – nur zum Zusammensetzen von Sätzen, damit zwischen den Wörtern nicht
 * das Raumrauschen der Einzelaufnahmen steht. Großzügige Ränder, damit leise Anlaute (s, sh, f, h) erhalten bleiben.
 * Einzelne Wörter spielen immer vollständig ab Sample 0.
 */
function trimFor(url: string, buffer: AudioBuffer): [number, number] {
  let t = trims.get(url)
  if (!t) {
    const d = buffer.getChannelData(0)
    const frame = Math.max(1, Math.round(buffer.sampleRate * 0.01))
    const rms: number[] = []
    for (let i = 0; i < d.length; i += frame) {
      let sum = 0
      const end = Math.min(d.length, i + frame)
      for (let j = i; j < end; j++) sum += d[j] * d[j]
      rms.push(Math.sqrt(sum / (end - i)))
    }
    const max = Math.max(...rms, 0)
    const threshold = max * 0.08
    const first = rms.findIndex((r) => r > threshold)
    let last = rms.length - 1
    while (last > 0 && rms[last] <= threshold) last--
    t =
      first < 0
        ? [0, buffer.duration]
        : [Math.max(0, first * 0.01 - 0.05), Math.min(buffer.duration, (last + 1) * 0.01 + 0.08)]
    trims.set(url, t)
  }
  return t
}

async function fetchJson<T>(url: string, init?: RequestInit): Promise<T | null> {
  try {
    const res = await fetch(url, init)
    return res.ok ? ((await res.json()) as T) : null
  } catch {
    return null
  }
}

/** Zeitpunkt des letzten Ladens; nach REFRESH_AFTER im Hintergrund lädt die App den Index beim Zurückkommen neu */
let loadedAt = 0
const REFRESH_AFTER = 10 * 60 * 1000

export async function loadAudioIndex() {
  await refreshIndex()
  audio.ready = true
  audio.stamp++
  retryMissingIndex()
}

/** Index der Datenbank (neu) laden; ein fehlgeschlagenes Nachladen (etwa offline) behält den bisherigen Stand */
async function refreshIndex() {
  // am HTTP-Cache vorbei (GitHub Pages hält Dateien 10 Minuten), damit ein neuer Stand sofort gilt; meist ist das nur
  // eine kurze Rückfrage beim Server (304)
  const main = await fetchJson<AudioIndex>(`${AUDIO_BASE}index.json`, { cache: 'no-cache' })
  loadedAt = Date.now()
  if (!main) return
  index = main
  audio.stamp++
  await refreshVariant()
  void pruneAudioCache(main)
}

/** läuft gerade: Laden des Index einer Variante (Datei und Stand), damit es nicht doppelt startet */
let variantJob: { key: string; run: Promise<void> } | null = null

/**
 * Index der gewählten Variante laden, wenn er fehlt oder index.json einen neuen Stand nennt. Mit der Hauptstimme oder
 * ohne Angebot der Datenbank fällt er weg. Schlägt das Laden fehl (etwa offline beim ersten Mal), bleibt ein älterer
 * Stand, sonst spricht die Hauptstimme, bis der nächste Index geladen wird.
 */
function refreshVariant(): Promise<void> {
  const want = wordVariant(index?.variants, wordVoice)
  if (!want) {
    if (variant) {
      variant = null
      audio.stamp++
    }
    return Promise.resolve()
  }
  if (variantCurrent(want, variant)) return Promise.resolve()
  const key = `${want.index}@${want.version}`
  if (variantJob?.key === key) return variantJob.run
  const run = (async () => {
    const idx = await fetchJson<VariantIndex>(`${AUDIO_BASE}${want.index}`, { cache: 'no-cache' })
    // inzwischen eine andere Stimme gewählt: nicht übernehmen
    if (!idx?.words || wordVariant(index?.variants, wordVoice)?.index !== want.index) return
    variant = { file: want.index, version: want.version, scope: want.scope, idx }
    audio.stamp++
  })().finally(() => {
    if (variantJob?.run === run) variantJob = null
  })
  variantJob = { key, run }
  return run
}

/**
 * Stimme der Aussprache wählen (beim Start aus den Einstellungen, danach aus Optionen und Zahnrad). Gilt sofort; für
 * eine Variante endet das Versprechen, sobald ihr Index geladen ist (oder das Laden fehlschlug).
 */
export async function setWordVoice(voice: WordVoice): Promise<void> {
  if (voice !== wordVoice) {
    wordVoice = voice
    audio.stamp++
  }
  if (index) await refreshVariant()
}

/** Index beim Start nicht bekommen (etwa kurz nicht erreichbar): nach 5, 20 und 60 Sekunden noch einmal versuchen */
const RETRY_AFTER = [5_000, 20_000, 60_000]

function retryMissingIndex(attempt = 0) {
  if (index || attempt >= RETRY_AFTER.length) return
  setTimeout(async () => {
    if (index) return
    await refreshIndex()
    retryMissingIndex(attempt + 1)
  }, RETRY_AFTER[attempt])
}

/** nach einer fehlenden Datei (404) den Index neu laden: höchstens einmal pro Minute */
const refreshAfterMiss = throttled(() => refreshIndex(), 60 * 1000)

/**
 * Aufnahme laden, deren Adresse `resolve` aus dem aktuellen Index liest; fehlt die Datei der Datenbank (etwa weil sie
 * inzwischen neu gesprochen ist und anders heißt), mit neu geladenem Index noch einmal (audio-cache.ts)
 */
function latest(resolve: () => string | undefined): Promise<{ url: string; data: AudioBuffer }> {
  return loadLatest(resolve, load, refreshAfterMiss)
}

/** Stand der Datenbank, zu dem der Speicher zuletzt aufgeräumt wurde */
const PRUNED_KEY = 'm2-audio-pruned'

/**
 * Einmal je neuem Stand der Datenbank (und der gewählten Variante): gespeicherte Aufnahmen entfernen, die der Index
 * nicht mehr nennt. Ist eine Variante gewählt, zählen ihre Aufnahmen mit, und aufgeräumt wird erst, wenn ihr Index
 * geladen ist; sonst gingen ihre gespeicherten Aufnahmen verloren. Zurück bei der Hauptstimme fallen gespeicherte Aufnahmen der
 * Variante spätestens beim nächsten neuen Stand weg, meist schon beim nächsten Start (wenn zuletzt mit ihr aufgeräumt
 * wurde, siehe pruneStamp).
 */
async function pruneAudioCache(idx: AudioIndex) {
  if (typeof caches === 'undefined') return
  const want = wordVariant(idx.variants, wordVoice)
  const kept = want && variant?.file === want.index ? variant : null
  if (want && !kept) return
  const stamp = pruneStamp(idx.version, kept ?? undefined)
  try {
    if (localStorage.getItem(PRUNED_KEY) === stamp) return
  } catch {
    /* ohne localStorage: jedes Mal prüfen */
  }
  try {
    const base = new URL(AUDIO_BASE, location.href).href
    const files = [
      ...Object.values(idx.words),
      ...Object.values(idx.sentences ?? {}),
      ...Object.values(idx.syllables ?? {}),
      ...Object.values(kept?.idx.words ?? {}),
      ...Object.values(kept?.idx.sentences ?? {}),
      ...Object.values(kept?.idx.syllables ?? {}),
      ...[idx.sample, kept?.idx.sample].filter((s): s is VoiceSample => !!s?.f),
    ]
    const current = new Set(files.map((e) => new URL(e.f, base).href))
    const cache = await caches.open(CACHE.audio)
    const cached = (await cache.keys()).map((r) => r.url)
    await Promise.all(staleAudioUrls(cached, current).map((u) => cache.delete(u)))
    localStorage.setItem(PRUNED_KEY, stamp)
  } catch {
    /* Aufräumen ist nur Ordnung: beim nächsten Start noch einmal */
  }
}

/** Eintrag eines Wortes in der gewählten Stimme; `main`: immer die Hauptstimme (für zusammengesetzte Sätze) */
function wordEntry(key: string, main = false): AudioEntry | undefined {
  return pickWordEntry(key, index?.words, main ? undefined : variantFor('words')?.words)
}

/**
 * Adresse der Aufnahme eines Wortes in der gewählten Stimme. `main`: in der Hauptstimme, etwa für Sätze, die die App
 * aus Wörtern zusammensetzt.
 */
export function wordAudioUrl(key: string, main = false): string | undefined {
  void audio.stamp
  const e = wordEntry(key, main)
  return e ? `${AUDIO_BASE}${e.f}` : undefined
}

export const hasWordAudio = (key: string) => !!wordAudioUrl(key)

/**
 * Datei eines Wortes in der Audiodatenbank (relativ zu AUDIO_BASE), wie wordAudioUrl in der gewählten Stimme oder mit
 * `main` in der Hauptstimme. Für Übungen, die nur die Datei brauchen (Tonpaare, lib/tones/tone-pairs.ts).
 */
export function wordAudioFile(key: string, main = false): string | undefined {
  void audio.stamp
  return wordEntry(key, main)?.f
}

/** Einsilber je Silbe mit Ton, je Stand des Index einmal gebaut (Ersatz für fehlende Einträge in `syllables`) */
const singleSyllables = new WeakMap<AudioIndex, Map<string, string>>()

/** Eintrag einer Silbe in `syllables`: in der gewählten Stimme, sobald ihre Variante die Silbentabelle abdeckt */
function syllableEntry(key: string): SyllableAudio | undefined {
  return pickEntry(key, index?.syllables, variantFor('syllables')?.syllables)
}

/**
 * Adresse der Aufnahme einer Silbe mit Ton („ba1“, „lv4“; Pinyin üben): eigener Abschnitt `syllables` der Datenbank
 * (in der gewählten Stimme, sobald ihre Variante ihn hat), sonst ein Einsilber aus den Wörtern der Hauptstimme. Nur die
 * eigene Datenbank, damit alle Silben mit derselben Stimme klingen; aus Einsilbern einer Variante baut die App darum
 * keine Silben, sonst klänge die Tabelle halb in der einen, halb in der anderen Stimme.
 */
export function syllableAudioUrl(key: string): string | undefined {
  void audio.stamp
  if (!index) return undefined
  const e = syllableEntry(key)
  if (e) return `${AUDIO_BASE}${e.f}`
  let words = singleSyllables.get(index)
  if (!words) singleSyllables.set(index, (words = syllableFilesFromWords(index.words)))
  const f = words.get(key)
  return f ? `${AUDIO_BASE}${f}` : undefined
}

export const hasSyllableAudio = (key: string) => !!syllableAudioUrl(key)

/**
 * Wie sicher die Aufnahme einer Silbe mit Ton ist (lib/pinyin/pinyin-table.ts, SyllableQuality). Neu gebaute Silben ohne
 * Prüfangabe gelten als „Silbe erkannt“.
 */
export function syllableQuality(key: string): SyllableQuality | undefined {
  void audio.stamp
  if (!index) return undefined
  const e = syllableEntry(key)
  if (e) return e.w ? 'wort' : e.q === 'ton' ? 'ton' : e.q === 'nur_tonmass' ? 'tonmass' : 'silbe'
  return hasSyllableAudio(key) ? 'wort' : undefined
}

/** ob die Aufnahme einer Silbe mit Ton in der Hauptstimme des geladenen Index steht (ohne `v`) */
function syllableInMainVoice(key: string): boolean {
  const e = syllableEntry(key)
  return e ? !e.v : hasSyllableAudio(key)
}

/** die eine Aufnahme, die die Silbentabelle für eine Silbe ohne Ton spielt („ma“ → meist „ma1“, Hauptstimme zuerst) */
export const plainSyllable = (syllable: string) => plainSyllableKey(syllable, syllableQuality, syllableInMainVoice)

/**
 * Satz oder Zeile eines Texts, wie die Abfragen hier sie brauchen. `who`: Zeile mit Sprecher (Gespräch, Podcast); sie
 * behält die Stimme ihrer Rolle, auch wenn eine andere Stimme gewählt ist.
 */
export type SentenceRef = Pick<Sentence, 'id' | 'spoken'> & { who?: string }
type SentenceWithWords = SentenceRef & Pick<Sentence, 'words'>

/** eigene Satzaufnahme, solange sie zum aktuellen Satz passt */
export function sentenceAudioUrl(s: SentenceRef): string | undefined {
  const f = sentenceFile(s)
  return f ? `${AUDIO_BASE}${f.f}` : undefined
}

/** Aufnahme des Satzes in der gewählten Stimme, sobald ihre Variante Sätze abdeckt, sonst in der Hauptstimme */
function sentenceFile(s: SentenceRef): SentenceAudio | undefined {
  void audio.stamp
  return pickSentenceEntry(s, index?.sentences, variantFor('sentences')?.sentences)
}

/**
 * Wörter eines Satzes ohne eigene Aufnahme in der Hauptstimme zusammensetzen? Nein nur, wenn die gewählte Stimme alle
 * hat (composeInVariant, lib/audio/audio-voice.ts).
 */
function composeMain(s: SentenceWithWords): boolean {
  return !composeInVariant(s, variantFor('words')?.words)
}

/** Lässt sich der Satz vorspielen? Eigene Aufnahme oder alle Wörter einzeln */
export function canPlaySentence(s: SentenceWithWords): boolean {
  if (sentenceFile(s)) return true
  const main = composeMain(s)
  return s.words.every((k) => !!wordAudioUrl(k, main))
}

/** Adressen aller Aufnahmen, die für Wörter und Sätze gebraucht werden (Offline-Vorrat) */
export function audioUrls(keys: Iterable<string>, sentences: Iterable<SentenceRef> = []): string[] {
  return audioFiles(keys, sentences).map((f) => f.url)
}

/**
 * Aufnahmen für Wörter, Sätze und Silben der Pinyin-Tabelle mit geschätzter Größe (lib/storage.ts), jede Adresse
 * einmal: für den Offline-Vorrat und „Für unterwegs laden“ in den Optionen
 */
export function audioFiles(keys: Iterable<string>, sentences: Iterable<SentenceRef> = [], syllables: Iterable<string> = []): OfflineFile[] {
  void audio.stamp
  const out = new Map<string, number>()
  for (const k of keys) {
    const e = wordEntry(k)
    if (e) out.set(`${AUDIO_BASE}${e.f}`, wordFileBytes(e.d))
    else {
      const u = wordAudioUrl(k)
      if (u) out.set(u, wordFileBytes())
    }
  }
  for (const s of sentences) {
    const f = sentenceFile(s)
    if (f) out.set(`${AUDIO_BASE}${f.f}`, sentenceFileBytes(f.d))
  }
  for (const k of syllables) {
    const u = syllableAudioUrl(k)
    if (u && !out.has(u)) out.set(u, wordFileBytes(syllableEntry(k)?.d))
  }
  return [...out].map(([url, bytes]) => ({ url, bytes }))
}

function context(): AudioContext | null {
  if (!ctx || ctx.state === 'closed') {
    const AC = window.AudioContext ?? (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext
    if (!AC) return null
    // auch beim Vorladen (load legt den Kontext zum Dekodieren an): die Art steht, bevor es ihn gibt
    if (!capturing) setAudioSession(idle())
    ctx = new AC()
  }
  return ctx
}

/** AudioContext verwerfen – der nächste entsteht frisch, wie nach einem Neustart der App */
function dropContext() {
  stopAudio()
  const old = ctx
  ctx = null
  if (old && old.state !== 'closed') old.close().catch(() => {})
}

/**
 * Wiedergabe startklar machen. Wirkt auf iOS nur aus einer Berührung oder Taste heraus – darum bei jeder
 * Berührung (initAudio) und beim Antippen des Lautsprechers.
 */
function prepare(): AudioContext | null {
  // Art der Sitzung vor dem Entsperren setzen: iOS legt sie fest, sobald der AudioContext läuft
  if (!capturing) setAudioSession(idle())
  // nach einer Unterbrechung durch das System hängen geblieben (Safari: „interrupted“): frisch anlegen
  if (ctx?.state === 'interrupted') dropContext()
  const c = context()
  if (c?.state === 'suspended') c.resume().catch(() => {})
  return c
}

/** Mikrofon offen (Versuch „Sprechen“, speech/mic.svelte.ts): Audio-Sitzung dann nicht auf reine Wiedergabe stellen */
let capturing = false
export function setCapturing(on: boolean) {
  capturing = on
}

/**
 * Art der Audio-Sitzung außerhalb von Aufnahmen (Audio Session API, Safari ab 16.4). „ambient“ spielt neben Musik
 * aus anderen Apps, statt sie anzuhalten: Mit „playback“ hielt iOS sie bei jedem Klang an und setzte sie nicht fort.
 * Nicht jede iOS-Version hält sich daran; darum läuft der AudioContext außerdem nur, wo die App wirklich spricht
 * (initAudio). Leiser stellen („ducking“) kann eine Webseite die andere App auf iOS nicht, WebKit bietet dafür keine
 * Art an. Preis: Bei Stummschalter oder Stumm-Modus bleibt die App still, wie Spiele.
 */
export const IDLE_SESSION = 'ambient'

/**
 * Wo Hören der Kern ist und von selbst weiterläuft (Hörteil des Abschlusstests), gilt „playback“: Dann klingt die App
 * auch bei Stummschalter, und Musik anderer Apps hält dort an. Sonst IDLE_SESSION.
 */
let loud = false
const idle = () => (loud ? 'playback' : IDLE_SESSION)

/** Hörteil des Abschlusstests betreten (true) oder verlassen (false) */
export function setLoudPlayback(on: boolean) {
  loud = on
  if (!capturing) setAudioSession(idle())
}

/** Art der Sitzung außerhalb von Aufnahmen, wie sie gerade gilt (setLoudPlayback) */
export function restoreAudioSession() {
  setAudioSession(idle())
}

export function setAudioSession(type: typeof IDLE_SESSION | 'playback' | 'play-and-record') {
  const session = (navigator as Navigator & { audioSession?: { type: string } }).audioSession
  if (!session || session.type === type) return
  try {
    session.type = type
  } catch {
    /* ältere Safari-Versionen */
  }
}

/** Bei einer Berührung aufrufen: entsperrt die Wiedergabe (iOS/Safari) */
export function unlockAudio() {
  prepare()
}

/** Seite, auf der die App von selbst spricht (Übungsrunden, Lektionen, Geschichten …: die Vollbild-Seiten) */
const onAudioPage = () => isFocus((location.hash.replace(/^#/, '') || '/').split('?')[0])

/** Berührung: nur auf Übungsseiten entsperren (dazu unlockAudio) */
function touched() {
  if (onAudioPage()) unlockAudio()
}

/**
 * einmal beim Start: auf Übungsseiten bei jeder Berührung entsperren, beim Verlassen der App den AudioContext schließen.
 * Sonst nicht: Schon ein laufender AudioContext hält auf iOS die Musik anderer Apps an, auch wenn nichts klingt, und
 * das Antippen von Knöpfen oder Wischen in der Menüleiste soll sie weiterlaufen lassen. Lautsprecher-Knöpfe und Klänge
 * außerhalb der Übungen entsperren beim Abspielen selbst (prepare, aus dem Antippen heraus).
 */
export function initAudio() {
  // Art der Sitzung gleich beim Start, vor jedem AudioContext
  setAudioSession(idle())
  // pointerup: auf Touch-Geräten gilt erst das Loslassen als Geste, die Ton freigibt. Zweimal hören: vorab (capture),
  // falls ein Knopf das Ereignis anhält, und danach, wenn das Antippen gerade eine Übungsseite geöffnet hat (go setzt
  // die Adresse sofort), damit deren erstes Wort von selbst klingen darf
  for (const type of ['pointerdown', 'pointerup', 'click', 'keydown'] as const) {
    window.addEventListener(type, touched, { capture: true, passive: true })
    window.addEventListener(type, touched, { passive: true })
  }
  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState === 'hidden') dropContext()
    // nach längerer Pause neue Aufnahmen übernehmen, ohne dass die App neu starten muss
    else if (audio.ready && (!index || Date.now() - loadedAt > REFRESH_AFTER)) void refreshIndex()
  })
  window.addEventListener('pagehide', dropContext)
}

function load(url: string): Promise<AudioBuffer> {
  let p = buffers.get(url)
  if (p) {
    // zuletzt gebraucht: ans Ende der Reihe (siehe MAX_BUFFERS)
    buffers.delete(url)
  } else {
    const loading = fetch(url)
      .then((r) => {
        if (r.status === 404 && url.startsWith(AUDIO_BASE)) throw new MissingAudio(`Audio fehlt: ${url}`)
        if (!r.ok) throw new Error(`Audio fehlt: ${url}`)
        return r.arrayBuffer()
      })
      .then((data) => {
        const c = context()
        if (!c) throw new Error('Kein Web Audio')
        return c.decodeAudioData(data)
      })
    loading.catch(() => {
      if (buffers.get(url) === loading) buffers.delete(url)
    })
    p = loading
  }
  buffers.set(url, p)
  for (const key of buffers.keys()) {
    if (buffers.size <= MAX_BUFFERS) break
    buffers.delete(key)
  }
  return p
}

/**
 * Aufnahmen vorab laden und dekodieren (nächste Übungen), damit sie beim Erscheinen sofort abspielen; `main`: in der
 * Hauptstimme (Wörter eines zusammengesetzten Satzes)
 */
// Vorladen wartet, bis ein laufender Seitenwechsel durch ist (lib/page-motion.ts), damit die Seiten flüssig gleiten
export function preloadKeys(keys: Iterable<string>, main = false) {
  const list = [...keys]
  whenSettled(() => loadKeys(list, main))
}

function loadKeys(keys: readonly string[], main: boolean) {
  for (const k of keys) {
    if (wordAudioUrl(k, main)) latest(() => wordAudioUrl(k, main)).then(({ url, data }) => gainFor(url, data), () => {})
  }
}

export function preloadSyllables(keys: Iterable<string>) {
  const list = [...keys]
  whenSettled(() => {
    for (const k of list) {
      if (syllableAudioUrl(k)) latest(() => syllableAudioUrl(k)).then(({ url, data }) => gainFor(url, data), () => {})
    }
  })
}

export function preloadSentence(s: SentenceWithWords) {
  if (sentenceFile(s)) whenSettled(() => void latest(() => sentenceAudioUrl(s)).then(({ url, data }) => lineGainFor(url, data), () => {}))
  else preloadKeys(s.words, composeMain(s))
}

export function stopAudio() {
  cancelAnimationFrame(raf)
  for (const src of sources) {
    src.onended = null
    try {
      src.stop()
    } catch {
      /* schon beendet */
    }
  }
  sources = []
  current = null
  audio.playing = null
  audio.activeWord = -1
  audio.span = null
  audio.lines = null
  track = null
}

/** Kontext bereit machen; auf iOS nach dem Entsperren kurz warten – sonst nicht so tun, als liefe es */
async function running(c: AudioContext): Promise<boolean> {
  if (c.state !== 'running') await Promise.race([c.resume(), sleep(400)]).catch(() => {})
  return c === ctx && c.state === 'running'
}

/**
 * Wiedergabe beobachten: Ende melden, beim Satz das gesprochene Wort mitführen. Rückfall, falls die Wiedergabe nie
 * endet: Taste nicht weiter leuchten lassen. Stand die Uhr des Kontexts dabei still, obwohl er „läuft“, ist er stumm
 * hängen geblieben – verwerfen, das nächste Antippen legt einen frischen an (wie ein Neustart der App).
 */
function watch(c: AudioContext, last: AudioBufferSourceNode, startAt: number, endAt: number, starts?: number[]) {
  current = last
  const finish = () => {
    if (current !== last) return
    cancelAnimationFrame(raf)
    current = null
    sources = []
    audio.playing = null
    audio.activeWord = -1
    audio.span = null
    audio.lines = null
    track = null
  }
  last.onended = finish
  if (starts) {
    const tick = () => {
      if (current !== last) return
      const now = c.currentTime
      let i = -1
      while (i + 1 < starts.length && now >= starts[i + 1]) i++
      if (audio.activeWord !== i) audio.activeWord = i
      raf = requestAnimationFrame(tick)
    }
    raf = requestAnimationFrame(tick)
  }
  setTimeout(
    () => {
      if (current !== last) return
      if (ctx === c && c.currentTime - startAt < 0.2) dropContext()
      else finish()
    },
    (endAt - c.currentTime + 2) * 1000,
  )
}

function source(c: AudioContext, url: string, buffer: AudioBuffer, level = gainFor(url, buffer)): AudioBufferSourceNode {
  const src = c.createBufferSource()
  src.buffer = buffer
  const gain = c.createGain()
  gain.gain.value = level
  src.connect(gain).connect(c.destination)
  return src
}

/** Ein Wort abspielen (Schlüssel wie wordKey); `main`: in der Hauptstimme, auch wenn eine andere gewählt ist */
export function playKey(key: string, main = false) {
  return playOne(key, () => wordAudioUrl(key, main))
}

/** Eine Silbe mit Ton abspielen („ba1“); `audio.playing` ist dabei „p:ba1“ */
export function playSyllable(key: string) {
  return playOne(`p:${key}`, () => syllableAudioUrl(key))
}

/** Ende des letzten Klangs (richtig, falsch, lib/audio/sfx.ts mit `hold`) auf der Uhr seines AudioContext: Die Aussprache danach wartet es ab */
let cue: { c: AudioContext; end: number } | null = null

/**
 * Klang der App (lib/audio/sfx.ts: richtig, falsch, Schriftrolle, Siegel) sofort abspielen, unabhängig von der laufenden
 * Aussprache (stopAudio hält ihn nicht an). Eine Aussprache danach beginnt erst nach `hold`, der leise Nachklang läuft
 * darunter aus. Wirkt nur aus einer Berührung heraus, wie alles hier. Gibt eine Handhabe zum raschen Ausblenden zurück.
 * `delay` (s): später beginnen, passend zu einer Bewegung (Siegel trifft auf).
 */
export function playSfx(sfx: Sfx, delay = 0): Playing | null {
  const c = prepare()
  if (!c || c.state === 'closed') return null
  try {
    const t0 = c.currentTime + 0.01 + delay
    const playing = renderSfx(c, c.destination, sfx, t0)
    if (sfx.hold > 0) cue = { c, end: t0 + sfx.hold }
    return playing
  } catch {
    return null // ohne Klang weiter
  }
}

/** frühester Beginn einer Aufnahme: nicht in einen gerade spielenden Klang hinein */
const startTime = (c: AudioContext, lead = 0) => Math.max(c.currentTime + lead, cue?.c === c ? cue.end : 0)

/** eine einzelne Aufnahme abspielen; `playing` steht solange in audio.playing */
async function playOne(playing: string, resolve: () => string | undefined) {
  if (!resolve() || !countListen(playing)) return
  const c = prepare()
  if (!c) return
  try {
    const { url, data: buffer } = await latest(resolve)
    if (!(await running(c))) return
    stopAudio()
    const src = source(c, url, buffer)
    const t = startTime(c)
    const [from, to] = trimFor(url, buffer)
    sources = [src]
    audio.playing = playing
    audio.span = { delay: t - c.currentTime + from, dur: to - from }
    src.start(t)
    watch(c, src, t, t + buffer.duration)
  } catch {
    audio.playing = null
  }
}

/** Wort, das als Hörprobe spielt, solange die Datenbank für die gewählte Stimme keinen Satz (`sample`) hat */
const SAMPLE_WORD = '你好|ni3 hao3'

/**
 * Hörprobe der gewählten Stimme (Optionen → Aussprache, beim Umschalten): ein kurzer Satz aus ihrem eigenen Index
 * (`sample`, lib/audio/audio-voice.ts), solange er fehlt das Wort 你好 in dieser Stimme
 */
export function playVoiceSample() {
  return playOne('probe', () => {
    const s = sampleOf(wordVoice, index, wordVoice === 'f' ? null : variant?.idx)
    return s ? `${AUDIO_BASE}${s.f}` : wordAudioUrl(SAMPLE_WORD)
  })
}

/**
 * Satz abspielen: eigene Aufnahme, wenn sie zum Satz passt – sonst aus den Wort-Aufnahmen zusammengesetzt
 * (lückenlos auf der Uhr des AudioContext geplant, mit kurzer, gleichmäßiger Pause), ganz in einer Stimme, damit ein
 * Satz nicht zwei Stimmen mischt (composeMain). `audio.activeWord` zeigt das Wort, das gerade zu hören ist.
 * `rate`: Tempo des Podcasts (lib/audio/time-stretch.ts), nur für eigene Aufnahmen; Zusammengesetztes spielt normal.
 */
export async function playSentence(s: SentenceWithWords, rate = 1) {
  if (!canPlaySentence(s) || !countListen(`s:${s.id}`)) return
  const c = prepare()
  if (!c) return
  const playing = `s:${s.id}`
  try {
    if (sentenceFile(s)) {
      const { url, data: buffer } = await latest(() => sentenceAudioUrl(s))
      // Wortzeiten aus dem Eintrag, der zur geladenen Datei gehört (der Index kann inzwischen neu sein)
      const times = sentenceAudioUrl(s) === url ? sentenceFile(s)?.t : undefined
      if (!(await running(c))) return
      const played = atRate(c, buffer, rate)
      stopAudio()
      const src = source(c, url, played, lineGainFor(url, buffer))
      const t = startTime(c, 0.02)
      // ab dem Anfang der Datei (die Wortzeiten zählen von dort), aber ohne die Stille am Ende
      const end = spanOf(buffer)[1] / rate
      sources = [src]
      audio.playing = playing
      src.start(t, 0, end)
      watch(c, src, t, t + end, times?.map(([start]) => t + start / 1000 / rate))
      return
    }
    const main = composeMain(s)
    const loaded = await Promise.all(s.words.map((k) => latest(() => wordAudioUrl(k, main))))
    if (!(await running(c))) return
    stopAudio()
    const t0 = startTime(c, 0.05)
    let t = t0
    const starts: number[] = []
    loaded.forEach(({ url, data: buffer }) => {
      const [from, to] = trimFor(url, buffer)
      const src = source(c, url, buffer)
      src.start(t, from, to - from)
      starts.push(t)
      sources.push(src)
      t += to - from + WORD_GAP
    })
    audio.playing = playing
    watch(c, sources[sources.length - 1], t0, t, starts)
  } catch {
    audio.playing = null
  }
}

function levelOf(buffer: AudioBuffer): Float32Array {
  let env = levels.get(buffer)
  if (!env) {
    env = envelope(buffer.getChannelData(0), buffer.sampleRate)
    levels.set(buffer, env)
  }
  return env
}

/**
 * Wie laut der Hörtext gerade ist (0 still bis 1 laut), für den Ring um den Kopf, wer spricht. Zum Ablesen in jedem
 * Bild (requestAnimationFrame), kein Zustand: Die Uhr des Kontexts läuft der Ausgabe um ihre Verzögerung voraus.
 */
export function speechLevel(): number {
  if (!track || track.c !== ctx) return 0
  const c = track.c
  return levelAt(track.lines, c.currentTime - (c.outputLatency || 0))
}

/**
 * Zeilen eines Hörtexts (Podcast) am Stück abspielen, jede mit ihrer eigenen Aufnahme in der Stimme ihres Sprechers,
 * lückenlos auf der Uhr des AudioContext geplant: nur das Gesprochene jeder Aufnahme, dazwischen eine Pause wie im
 * Gespräch (lineGap: beim Sprecherwechsel etwas länger), alle Stimmen gleich laut (lineGainFor). Zeilen ohne eigene Aufnahme fallen weg
 * (zusammengesetzt wird hier nichts, damit die Stimmen zu den Sprechern passen). Solange es läuft, steht `pod:<name>` in
 * `audio.playing` und `audio.activeWord` zeigt, die wievielte der gespielten Zeilen gerade zu hören ist.
 * `rate`: Tempo (lib/audio/time-stretch.ts); langsamer werden auch die Pausen etwas länger.
 */
export async function playLines(name: string, lines: readonly SentenceRef[], rate = 1) {
  const voiced = lines.filter((l) => sentenceFile(l))
  if (!voiced.length) return
  const c = prepare()
  if (!c) return
  try {
    const loaded = await Promise.all(voiced.map((l) => latest(() => sentenceAudioUrl(l))))
    if (!(await running(c))) return
    // was prepareLines noch nicht gedehnt hat, jetzt (vor dem Anhalten, damit das Bisherige so lange weiterläuft)
    const played = loaded.map(({ data }) => atRate(c, data, rate))
    stopAudio()
    const t0 = startTime(c, 0.05)
    let t = t0
    const starts: number[] = []
    const durations: number[] = []
    const lines: LevelTrack[] = []
    loaded.forEach(({ url, data: buffer }, i) => {
      if (i) t += lineGap(voiced[i - 1].who, voiced[i].who) / rate
      const [from, to] = spanOf(buffer).map((x) => x / rate)
      const src = source(c, url, played[i], lineGainFor(url, buffer))
      src.start(t, from, to - from)
      starts.push(t)
      durations.push(to - from)
      sources.push(src)
      const env = levelOf(played[i])
      lines.push({ start: t, env: env.subarray(Math.floor(from * LEVEL_RATE), Math.ceil(to * LEVEL_RATE)) })
      t += to - from
    })
    audio.playing = `pod:${name}`
    audio.lines = durations
    track = { c, lines }
    watch(c, sources[sources.length - 1], t0, t, starts)
  } catch {
    audio.playing = null
  }
}

/**
 * Zeilen eines Hörtexts schon vor dem Anhören laden und auf das Tempo `rate` bringen, eine nach der anderen mit Pausen
 * dazwischen, damit die Seite nicht stockt. So beginnt playLines gleich. Bei Tempo 1 nur laden.
 */
export async function prepareLines(lines: readonly SentenceRef[], rate = 1) {
  for (const l of lines) {
    if (!sentenceFile(l)) continue
    try {
      const { url, data } = await latest(() => sentenceAudioUrl(l))
      lineGainFor(url, data)
      const c = context()
      if (c && rate !== 1) atRate(c, data, rate)
    } catch {
      /* fehlt die Aufnahme, holt playLines es nach oder lässt die Zeile weg */
    }
    await sleep(0)
  }
}

// Eigene Decks mit Freunden teilen, ohne Server: Das ganze Deck steckt im Link (#/zeichen/geteilt?d=…). Der Link öffnet
// die App beim Empfänger mit einer Vorschau, „Deck übernehmen“ legt es als eigenes Deck an. Wer die App als
// Home-Bildschirm-App nutzt (iOS: eigener Speicher, Links öffnen Safari), fügt den Link unter Decks → „Deck einfügen“ ein.
//
// Inhalt: Format-Zeile, Name, dann je Wort eine Zeile „Zeichen⇥Pinyin“. Wörter aus dem Wörterbuch tragen ihre volle
// Bedeutung als dritte Spalte mit, damit der Empfänger unter gleichlautenden Einträgen denselben findet. Die Bedeutungen
// kommen beim Empfänger immer aus den eigenen Daten (geprüfte Wörter, sonst das Wörterbuch); ein Wort, das es dort nicht
// gibt, fällt weg. So kann ein Link keine erfundenen Bedeutungen in die App bringen.
// Gepackt mit deflate-raw (CompressionStream), dann Base64url; erstes Zeichen des Parameters: z gepackt, u ungepackt
// (für Browser ohne CompressionStream).
import { normalizeNumeric } from '../pinyin/pinyin.ts'
import { wordKey, type DictEntry, type Word } from '../types.ts'
import { wordFromDict } from './search.ts'

const FORMAT = 'MD1'
/** Obergrenzen beim Lesen eines Links: entpackte Größe, Wörter, Länge des Namens */
const MAX_BYTES = 1_000_000
const MAX_WORDS = 10_000
export const MAX_NAME = 60

export interface SharedDeck {
  name: string
  /** je Wort Zeichen und Pinyin; m nur bei Wörtern aus dem Wörterbuch */
  words: { s: string; n: string; m?: string }[]
}

/** Zeilenumbrüche und Tabs aus einem Feld nehmen (trennen sonst Zeilen und Spalten) */
const clean = (s: string) => s.replace(/[\t\r\n]+/g, ' ').trim()

export function deckText(name: string, words: readonly Word[], reviewed: (w: Word) => boolean): string {
  const lines = words.map((w) => {
    const cols = [clean(w.s), clean(w.n)]
    if (!reviewed(w)) cols.push(clean(w.x || w.m))
    return cols.join('\t')
  })
  return [FORMAT, clean(name).slice(0, MAX_NAME), ...lines].join('\n')
}

export function parseDeckText(text: string): SharedDeck | null {
  const [format, rawName, ...lines] = text.split('\n')
  if (format !== FORMAT || rawName === undefined || lines.length > MAX_WORDS) return null
  const words: SharedDeck['words'] = []
  for (const line of lines) {
    if (!line) continue
    const [s, n, m] = line.split('\t')
    if (!s || n === undefined || s.length > 40 || n.length > 200) return null
    words.push(m ? { s, n, m } : { s, n })
  }
  return { name: clean(rawName).slice(0, MAX_NAME) || 'Geteiltes Deck', words }
}

function toBase64url(bytes: Uint8Array): string {
  let bin = ''
  for (let i = 0; i < bytes.length; i += 0x8000) bin += String.fromCharCode(...bytes.subarray(i, i + 0x8000))
  return btoa(bin).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '')
}

function fromBase64url(s: string): Uint8Array | null {
  if (!/^[A-Za-z0-9_-]*$/.test(s)) return null
  try {
    const bin = atob(s.replace(/-/g, '+').replace(/_/g, '/'))
    return Uint8Array.from(bin, (c) => c.charCodeAt(0))
  } catch {
    return null
  }
}

const canPack = () => typeof CompressionStream !== 'undefined' && typeof DecompressionStream !== 'undefined'

async function pack(bytes: Uint8Array): Promise<Uint8Array> {
  const stream = new Blob([bytes as BlobPart]).stream().pipeThrough(new CompressionStream('deflate-raw'))
  return new Uint8Array(await new Response(stream).arrayBuffer())
}

/** Entpacken mit Obergrenze, damit ein manipulierter Link nicht den Speicher füllt */
async function unpack(bytes: Uint8Array): Promise<Uint8Array | null> {
  const reader = new Blob([bytes as BlobPart]).stream().pipeThrough(new DecompressionStream('deflate-raw')).getReader()
  const parts: Uint8Array[] = []
  let size = 0
  try {
    for (;;) {
      const { done, value } = await reader.read()
      if (done) break
      size += value.length
      if (size > MAX_BYTES) {
        await reader.cancel()
        return null
      }
      parts.push(value)
    }
  } catch {
    return null
  }
  const out = new Uint8Array(size)
  let at = 0
  for (const p of parts) {
    out.set(p, at)
    at += p.length
  }
  return out
}

/** Deck → Wert des Parameters d */
export async function encodeDeck(text: string): Promise<string> {
  const bytes = new TextEncoder().encode(text)
  return canPack() ? 'z' + toBase64url(await pack(bytes)) : 'u' + toBase64url(bytes)
}

/** Wert des Parameters d → Deck, oder null bei kaputtem oder fremdem Inhalt */
export async function decodeDeck(d: string): Promise<SharedDeck | null> {
  const raw = fromBase64url(d.slice(1))
  if (!raw) return null
  let bytes: Uint8Array | null = null
  if (d[0] === 'u') bytes = raw.length <= MAX_BYTES ? raw : null
  else if (d[0] === 'z' && canPack()) bytes = await unpack(raw)
  if (!bytes) return null
  try {
    return parseDeckText(new TextDecoder('utf-8', { fatal: true }).decode(bytes))
  } catch {
    return null
  }
}

export const SHARE_PATH = '/zeichen/geteilt'

/** Link für eine App-Adresse (Adresse ohne #) */
export function deckLink(appUrl: string, d: string): string {
  return `${appUrl.replace(/#.*$/, '')}#${SHARE_PATH}?d=${d}`
}

/** Den Parameter d aus eingefügtem Text holen: dem Link allein oder der ganzen weitergeleiteten Nachricht */
export function findShareParam(text: string): string | null {
  const m = /#\/zeichen\/geteilt\?(?:[^\s#]*&)?d=([zu][A-Za-z0-9_-]+)/.exec(text)
  return m ? m[1] : null
}

export interface ResolvedDeck {
  words: Word[]
  /** davon aus dem Wörterbuch (ungeprüft) */
  unreviewed: number
  /** Wörter, die es in den eigenen Daten nicht gibt (fallen weg) */
  missing: string[]
}

/** Wörter, die nicht unter den geprüften sind: braucht es das Wörterbuch? */
export function needsDict(deck: SharedDeck, reviewed: ReadonlyMap<string, Word>): boolean {
  return deck.words.some((w) => !reviewed.has(wordKey(w)))
}

/**
 * Wörter in den eigenen Daten nachschlagen: geprüfte über ihren Schlüssel, sonst im Wörterbuch (gleiche Zeichen und
 * Lesung, bei mehreren Einträgen der mit derselben Bedeutung). Doppelte fallen weg.
 */
export function resolveDeck(deck: SharedDeck, reviewed: ReadonlyMap<string, Word>, dict: readonly DictEntry[] | null): ResolvedDeck {
  let byKey: Map<string, DictEntry[]> | null = null
  if (dict) {
    byKey = new Map()
    for (const e of dict) {
      const k = `${e[0]}|${normalizeNumeric(e[1])}`
      const list = byKey.get(k)
      if (list) list.push(e)
      else byKey.set(k, [e])
    }
  }
  const words: Word[] = []
  const missing: string[] = []
  const seen = new Set<string>()
  let unreviewed = 0
  for (const w of deck.words) {
    const k = wordKey(w)
    if (seen.has(k)) continue
    seen.add(k)
    const known = reviewed.get(k)
    if (known) {
      words.push(known)
      continue
    }
    const candidates = byKey?.get(k)
    const e = candidates?.find((c) => c[2] === w.m) ?? candidates?.[0]
    if (e) {
      words.push(wordFromDict({ s: e[0], n: e[1], m: e[2] }))
      unreviewed++
    } else missing.push(w.s)
  }
  return { words, unreviewed, missing }
}

/** Name für das übernommene Deck: bei gleichem Namen mit Zähler („Kursstunde 3 (2)“) */
export function importName(name: string, taken: readonly string[]): string {
  if (!taken.includes(name)) return name
  for (let i = 2; ; i++) {
    const next = `${name} (${i})`
    if (!taken.includes(next)) return next
  }
}

/** Hat man genau dieses Deck schon (gleicher Name, gleiche Wörter)? */
export function sameDeck(a: { name: string; words: readonly Word[] }, b: { name: string; words: readonly Word[] }): boolean {
  if (a.name !== b.name || a.words.length !== b.words.length) return false
  const keys = new Set(a.words.map(wordKey))
  return b.words.every((w) => keys.has(wordKey(w)))
}

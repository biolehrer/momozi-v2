// Wortdaten laden. Herkunft: scripts/import-momozi.mjs übernimmt sie aus Momozi (siehe README). Geschärfte
// Bedeutungen für Wörter mit gleicher Übersetzung (content/hskN/word-meanings.json, lib/word-meanings.ts) kommen hier
// dazu, damit jede Ansicht dieselbe Bedeutung zeigt.
import { isReviewed } from './content'
import type { DictEntry, WordList, WordListInfo } from './types'
import { applyMeanings, type WordMeaningsFile } from './word-meanings'

/** geprüfte Schärfungen je HSK-Stufe */
const meaningFixes = new Map(
  Object.values(import.meta.glob<WordMeaningsFile>('/content/hsk*/word-meanings.json', { import: 'default', eager: true }))
    .filter((f) => isReviewed(f.reviewed))
    .map((f) => [f.level, f.meanings]),
)

const BASE = import.meta.env.BASE_URL
export const DICT_URL = `${BASE}data/dict.json`

async function json<T>(url: string): Promise<T> {
  const res = await fetch(url)
  if (!res.ok) throw new Error(`${url} konnte nicht geladen werden (${res.status})`)
  return (await res.json()) as T
}

export function loadWordIndex(): Promise<WordListInfo[]> {
  return json(`${BASE}data/words/index.json`)
}

const lists = new Map<string, Promise<WordList>>()

/** HSK-Wortliste (handgeprüft) */
export function loadWordList(id: string): Promise<WordList> {
  let p = lists.get(id)
  if (!p) {
    p = json<WordList>(`${BASE}data/words/${id}.json`).then((list) => ({ ...list, words: applyMeanings(list.words, meaningFixes.get(list.level)) }))
    lists.set(id, p)
    p.catch(() => lists.delete(id))
  }
  return p
}

let dict: Promise<DictEntry[]> | null = null

/** Wörterbuch (HanDeDict, ungeprüft) – groß, erst bei Bedarf laden */
export function loadDict(): Promise<DictEntry[]> {
  dict ??= json<DictEntry[]>(DICT_URL)
  dict.catch(() => (dict = null))
  return dict
}

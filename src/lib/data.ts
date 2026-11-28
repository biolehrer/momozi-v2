// Wortdaten laden. Herkunft: scripts/import-momozi.mjs übernimmt sie aus Momozi (siehe README).
import type { DictEntry, WordList, WordListInfo } from './types'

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
    p = json<WordList>(`${BASE}data/words/${id}.json`)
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

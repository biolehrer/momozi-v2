// mit Endung, damit auch Node (scripts/check-content.ts) die Datei direkt laden kann
import { normalizeNumeric } from './pinyin.ts'

/**
 * Ein Wort – gleiche Form wie in Momozi, damit sich der Bereich „Zeichen“ später ohne Umbau übernehmen lässt.
 * Felder: s = vereinfachte Zeichen, n = Pinyin in Zahlenschreibweise ("ni3 hao3"), m = deutsche Kurzbedeutung,
 * x = weitere Bedeutungen (Gruppen durch " / "), h = 1: weitere Bedeutungen von Hand nach Alltagsgebrauch sortiert,
 * a = weitere richtige Lesungen.
 */
export interface Word {
  s: string
  n: string
  m: string
  x?: string
  h?: 1
  a?: string[]
}

/** Eindeutiger Schlüssel eines Wortes (wie in Momozi) */
export function wordKey(w: Pick<Word, 's' | 'n'>): string {
  return `${w.s}|${w.n ? normalizeNumeric(w.n) : ''}`
}

/** Eine HSK-Wortliste aus public/data/words/ – Bedeutungen von Hand geprüft */
export interface WordList {
  id: string
  name: string
  level: number
  verified: true
  words: Word[]
}

export interface WordListInfo {
  id: string
  name: string
  level: number
  count: number
}

/**
 * Eintrag aus public/data/dict.json: [Zeichen, Pinyin, Bedeutung].
 * Direkt aus HanDeDict übernommen, NICHT von Hand geprüft und nicht nach Gebrauch gewichtet.
 * In der Oberfläche immer als „Wörterbuch (ungeprüft)“ kennzeichnen.
 */
export type DictEntry = [s: string, n: string, m: string]

export type Theme = 'auto' | 'light' | 'dark'

export interface Settings {
  theme: Theme
  /** Aussprache automatisch abspielen */
  autoplay: boolean
  /** Pinyin nach Ton einfärben */
  toneColors: boolean
}

/** Abgeschlossene Lektion im Lernpfad (Datenmodell der Lektionen folgt) */
export interface LessonProgress {
  lessonId: string
  /** HSK-Stufe der Lektion – XP zählen je Stufe */
  level: number
  xp: number
  doneAt: number
}

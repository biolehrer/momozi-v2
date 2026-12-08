// Pinyin-Stufe der Übungen und Texte: „Immer“, „Automatisch“ (Standard) oder „Aus“.
// „Automatisch“ lässt das Pinyin über Wörtern weg, die man sicher kann, gemessen an der Lernkartei (memory.ts,
// isSecure): je Wort und nachvollziehbar, nicht zufällig. Neue Wörter haben noch keinen sicheren Eintrag und zeigen es
// deshalb, nach einem Fehler kommt es zurück (in der laufenden Runde sofort), und bis die ersten Lektionen geschafft
// sind (AUTO_AFTER_LESSONS), steht es überall. Vorstellungen neuer Wörter und die Lösung nach einer Antwort zeigen es
// immer, Grammatikkarten in jeder Stufe außer „Aus“ (docs/lerninhalte.md, Abschnitt „Wie eine Lektion abläuft“).
// Reine Rechenlogik ohne Svelte-Zustand; angewendet in lib/pinyin/pinyin-mode.svelte.ts.
import { isSecure, wordItem, type MemoryItem } from '../memory.ts'

export type PinyinMode = 'immer' | 'automatisch' | 'aus'

export const PINYIN_MODES: readonly PinyinMode[] = ['immer', 'automatisch', 'aus']

/** „Automatisch“ zeigt das Pinyin über allen Wörtern, bis so viele neue Lektionen geschafft sind */
export const AUTO_AFTER_LESSONS = 3

/**
 * Pinyin über den Wörtern eines Satzes oder einer Übung: true über allen, false über keinem, sonst je Wort
 * (Schlüssel wie in den Wortlisten, „你好|ni3 hao3“).
 */
export type PinyinShow = boolean | ((key: string) => boolean)

export function showsPinyin(p: PinyinShow, key: string): boolean {
  return typeof p === 'function' ? p(key) : p
}

export interface PinyinState {
  mode: PinyinMode
  /** geschaffte neue Lektionen im Pfad */
  lessonsDone: number
  /** Eintrag der Lernkartei („w:<Schlüssel>“) */
  item: (id: string) => MemoryItem | undefined
  /** Wörter, die in der laufenden Runde beim ersten Versuch falsch waren: Ihr Pinyin ist gleich wieder da */
  missed?: ReadonlySet<string>
}

/** Pinyin über den Wörtern nach Stufe und Lernstand */
export function pinyinShow(s: PinyinState): PinyinShow {
  if (s.mode !== 'automatisch') return s.mode === 'immer'
  if (s.lessonsDone < AUTO_AFTER_LESSONS) return true
  return (key) => !!s.missed?.has(key) || !isSecure(s.item(wordItem(key)))
}

/**
 * Pinyin in der Abfrage „Schreiben“ unter „Zeichen üben“ (Bedeutung sehen, Zeichen schreiben), wo es neben der Bedeutung
 * als Hilfe steht: nach der Pinyin-Stufe, aber immer, wenn das Wort keine eigene Aufnahme hat – dann ist das Pinyin der
 * einzige Hinweis auf den Klang (sonst bliebe bei „Aus“ etwa für 二 und 两 nur „zwei“).
 */
export function writePromptPinyin(p: PinyinShow, key: string, hasAudio: boolean): boolean {
  return !hasAudio || showsPinyin(p, key)
}

/** Wörter, die in einer Runde beim ersten Versuch falsch waren (Session.first, Einträge „w:<Schlüssel>“) */
export function missedWords(first: Readonly<Record<string, boolean>>): Set<string> {
  const out = new Set<string>()
  for (const [id, ok] of Object.entries(first)) if (!ok && id.startsWith('w:')) out.add(id.slice(2))
  return out
}

/** Wie viele Wörter der Lernkartei sicher sind, also unter „Automatisch“ ohne Pinyin stehen */
export function secureWordCount(items: Iterable<MemoryItem>): number {
  let n = 0
  for (const i of items) if (i.id.startsWith('w:') && isSecure(i)) n++
  return n
}

/** Kurzer Stand von „Automatisch“ für die Optionen */
export function autoStatus(lessonsDone: number, secureWords: number): string {
  if (lessonsDone < AUTO_AFTER_LESSONS) {
    const left = AUTO_AFTER_LESSONS - lessonsDone
    return `Noch steht überall Pinyin. Nach ${left === 1 ? 'einer weiteren Lektion' : `${left} weiteren Lektionen`} fällt es bei sicheren Wörtern weg.`
  }
  if (!secureWords) return 'Noch ist kein Wort sicher.'
  return secureWords === 1 ? 'Gerade steht 1 Wort ohne Pinyin.' : `Gerade stehen ${secureWords} Wörter ohne Pinyin.`
}

/** Dasselbe knapp, für das Zahnrad-Fenster in Lektion und Leseansicht */
export function autoStatusShort(lessonsDone: number, secureWords: number): string {
  if (lessonsDone < AUTO_AFTER_LESSONS) return `Überall Pinyin, bis ${AUTO_AFTER_LESSONS} Lektionen geschafft sind`
  if (!secureWords) return 'Noch kein Wort sicher'
  return secureWords === 1 ? '1 Wort ohne Pinyin' : `${secureWords} Wörter ohne Pinyin`
}

/** Gespeicherte Stufe lesen. Früher gab es nur an und aus (showPinyin): an wird zu „Automatisch“, dem neuen Standard */
export function pinyinModeOf(saved: { pinyin?: unknown; showPinyin?: unknown } | undefined): PinyinMode {
  const p = saved?.pinyin
  if (typeof p === 'string' && (PINYIN_MODES as readonly string[]).includes(p)) return p as PinyinMode
  return saved?.showPinyin === false ? 'aus' : 'automatisch'
}

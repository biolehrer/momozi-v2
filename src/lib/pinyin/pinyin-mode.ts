// Pinyin-Stufe der Übungen und Texte: „Immer“, „Automatisch“ (Standard) oder „Aus“.
// „Automatisch“ lässt das Pinyin über Wörtern weg, die man sicher kann, gemessen an der Lernkartei (memory.ts,
// isSecure): je Wort und nachvollziehbar, nicht zufällig. Neue Wörter haben noch keinen sicheren Eintrag und zeigen es
// deshalb, nach einem Fehler kommt es zurück (in der laufenden Runde sofort), und bis die ersten Lektionen geschafft
// sind (AUTO_AFTER_LESSONS), steht es überall. Vorstellungen neuer Wörter und die Lösung nach einer Antwort zeigen es
// immer, Grammatikkarten in jeder Stufe außer „Aus“ (docs/lerninhalte.md, Abschnitt „Wie eine Lektion abläuft“).
//
// Ab HSK 3 greift „Automatisch“ strenger (strictShow), denn die Prüfung zeigt ab dort kein Pinyin mehr: über Wörtern aus
// HSK 1 und 2 keins, über neueren nur, bis man das Wort in einer späteren Runde einmal richtig hatte; Wörter mit einer
// neuen Lesung bekannter Zeichen (lib/pinyin/new-reading.ts) behalten es, bis sie sicher sind. Das gilt in Lektionen,
// Trainings, Texten und Grammatikkarten ab HSK 3 und in der freien Wiederholung, sobald man HSK 3 begonnen hat; HSK 1
// und 2 bleiben, wie sie sind, auch für Lernende in HSK 3. „Immer“ und „Aus“ ändern sich nicht.
// Reine Rechenlogik ohne Svelte-Zustand; angewendet in lib/pinyin/pinyin-mode.svelte.ts.
import { isSecure, runOf, wordItem, type MemoryItem } from '../memory.ts'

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
  /** für Inhalte ab STRICT_LEVEL: die strengere Regel (strictShow) */
  strict?: StrictContext
}

/** ab dieser HSK-Stufe greift „Automatisch“ strenger */
export const STRICT_LEVEL = 3

export interface StrictContext {
  /** Grundwort einer Form (看看 → 看, 帮个忙 → 帮忙), sonst der Schlüssel selbst */
  base: (key: string) => string
  /** HSK-Stufe je Wort; Zusatzwörter und Namen haben keine */
  wordLevel: (key: string) => number | undefined
  /** Personen- und Ortsnamen (werden nie als Wort abgefragt) */
  names: ReadonlySet<string>
  /** Name bekannt: eingeführt in HSK 1 oder 2, oder die Lektion, die ihn einführt, ist geschafft */
  introduced: (key: string) => boolean
  /** Wort mit neuer Lesung eines bekannten Zeichens (银行 háng, 音乐 yuè) */
  newReading: (key: string) => boolean
}

/**
 * Einmal richtig wiederholt: nach der Runde, in der das Wort neu war, in einer weiteren richtig, zuletzt ohne Fehler.
 * Übersprungene Wörter (Einstufung, seen 0) zählen erst nach einer richtigen Runde.
 */
export function reviewedOnce(item: MemoryItem | undefined): boolean {
  return !!item && item.seen >= 2 && runOf(item) >= 1
}

/** Pinyin über einem Wort nach der strengeren Regel ab HSK 3 (ohne Fehler in der laufenden Runde) */
export function strictShow(form: string, ctx: StrictContext, item: (id: string) => MemoryItem | undefined): boolean {
  const key = ctx.base(form)
  // Namen: die bekannten (die vier Figuren, alle aus HSK 1) ohne, neue wie 青岛, bis ihre Lektion geschafft ist
  if (ctx.names.has(key)) return !ctx.introduced(key)
  const level = ctx.wordLevel(key)
  if (level !== undefined && level < STRICT_LEVEL) return false
  const it = item(wordItem(key))
  return ctx.newReading(key) ? !isSecure(it) : !reviewedOnce(it)
}

/** Pinyin über den Wörtern nach Stufe und Lernstand */
export function pinyinShow(s: PinyinState): PinyinShow {
  if (s.mode !== 'automatisch') return s.mode === 'immer'
  const strict = s.strict
  if (strict) return (key) => !!s.missed?.has(key) || strictShow(key, strict, s.item)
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

/** ab dieser HSK-Stufe zeigen die Antworten bei „Was hörst du?“ vor der Antwort nur Zeichen */
export const HEAR_HANZI_LEVEL = 4

/**
 * Pinyin auf den Antworten bei „Was hörst du?“ vor der Antwort: Ab HSK 4 nur bei „Immer“, sonst würde Laut mit Umschrift
 * verglichen statt mit dem Schriftbild (die Prüfung zeigt ab HSK 3 kein Pinyin). Darunter wie beim gefragten Wort.
 */
export function hearOptionPinyin(p: PinyinShow, key: string, level: number | undefined): boolean {
  if (p === true) return true
  if (level !== undefined && level >= HEAR_HANZI_LEVEL) return false
  return showsPinyin(p, key)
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

/** Kurzer Stand von „Automatisch“ für die Optionen; `strict`: man lernt gerade ab HSK 3 (strengere Regel) */
export function autoStatus(lessonsDone: number, secureWords: number, strict = false): string {
  if (strict) return 'Ab HSK 3 strenger: Pinyin steht nur noch über neuen Wörtern, bis du sie einmal richtig wiederholt hast.'
  if (lessonsDone < AUTO_AFTER_LESSONS) {
    const left = AUTO_AFTER_LESSONS - lessonsDone
    return `Noch steht überall Pinyin. Nach ${left === 1 ? 'einer weiteren Lektion' : `${left} weiteren Lektionen`} fällt es bei sicheren Wörtern weg.`
  }
  if (!secureWords) return 'Noch ist kein Wort sicher.'
  return secureWords === 1 ? 'Gerade steht 1 Wort ohne Pinyin.' : `Gerade stehen ${secureWords} Wörter ohne Pinyin.`
}

/** Dasselbe knapp, für das Zahnrad-Fenster in Lektion und Leseansicht; `strict`: Inhalt ab HSK 3 */
export function autoStatusShort(lessonsDone: number, secureWords: number, strict = false): string {
  if (strict) return 'Ab HSK 3 strenger: Pinyin nur über neuen Wörtern'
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

// Zustand von „Zeichen üben“: Einstellungen (neue Wörter am Tag, Abfragearten, Lektionen oder Meine Decks), eigene
// Decks und die Wortquellen. Lädt erst beim ersten Öffnen des Bereichs (initZeichen), damit der Start der App nicht
// wartet. Die Regeln für die Einstellungen stehen in settings.ts.
//
// Decks:
//  - „Aus deinen Lektionen“ (LESSONS): die Wörter, deren Zeichen eine abgeschlossene Lektion schreiben lässt
//    (Feld `write` in content/hskN/lessons.json), in der Reihenfolge des Lernpfads; anfangs das, was „Üben starten“ übt
//  - HSK 1 bis 6: die geprüften Wortlisten (public/data/words/)
//  - „Markiert“ (FLAGGED): alle Wörter mit ⚑, übt alle Karten auf einmal, nur einzeln zu üben
//  - eigene Decks: Wörter aus der Suche (Lupe oben) oder einer eingefügten Vokabelliste; Wörter aus dem Wörterbuch
//    bleiben dort als „ungeprüft“ gekennzeichnet (isReviewedWord)
// HSK-Listen und eigene Decks kommen nur dran, wenn man sie selbst unter „Meine Decks“ einschaltet (activeDecks).
import { db, getMeta, setMeta } from '../db'
import { course } from '../course.svelte'
import { loadWordList } from '../data'
import { doneLessons, progress } from '../progress.svelte'
import { app } from '../state.svelte'
import { wordKey, type Word } from '../types'
import { flaggedWords, loadMarks } from './marks.svelte'
import { uniteWords } from './plan'
import { DEFAULT_ZEICHEN, FLAGGED, LESSONS, practiceDeckIds, readSettings } from './settings'
import { QUIZ_TYPES, type CustomDeck, type PracticeSource, type QuizType, type ZeichenSettings } from './types'

export { FLAGGED, LESSONS }

const SETTINGS_KEY = 'zeichen:settings'
const INIT_KEY = 'zeichen:init'

export const zeichen = $state({
  ready: false,
  settings: structuredClone(DEFAULT_ZEICHEN) as ZeichenSettings,
  decks: [] as CustomDeck[],
})

let loading: Promise<void> | null = null

/** einmal beim ersten Öffnen des Bereichs */
export function initZeichen(): Promise<void> {
  loading ??= load().catch((e) => {
    loading = null
    throw e
  })
  return loading
}

async function load() {
  const saved = await getMeta<Partial<ZeichenSettings>>(SETTINGS_KEY)
  let decks = await (await db()).getAll('decks')
  zeichen.settings = readSettings(saved, decks)
  if (saved && saved.source === undefined) await saveZeichenSettings()
  if (!(await getMeta(INIT_KEY))) {
    // beim allerersten Öffnen ein leeres eigenes Deck, in das die Suche Wörter legen kann (nicht eingeschaltet)
    if (!decks.length) {
      const d = createDeck('Mein Deck')
      await (await db()).put('decks', d)
      decks = [d]
    }
    await setMeta(INIT_KEY, true)
    await saveZeichenSettings()
  }
  zeichen.decks = decks.sort((a, b) => a.createdAt - b.createdAt)
  await loadMarks()
  zeichen.ready = true
}

export async function saveZeichenSettings() {
  await setMeta(SETTINGS_KEY, $state.snapshot(zeichen.settings))
}

/** Abfrageart an- oder ausschalten; die letzte eingeschaltete bleibt an */
export async function setQuizType(t: QuizType, on: boolean) {
  if (!on && QUIZ_TYPES.filter((x) => x !== t && zeichen.settings.types[x]).length === 0) return
  zeichen.settings.types[t] = on
  await saveZeichenSettings()
}

export async function setNewPerDay(n: number) {
  zeichen.settings.newPerDay = Math.min(50, Math.max(0, Math.round(n)))
  await saveZeichenSettings()
}

export function createDeck(name: string): CustomDeck {
  return {
    id: 'd' + Date.now().toString(36) + Math.random().toString(36).slice(2, 6),
    name,
    words: [],
    createdAt: Date.now(),
  }
}

export async function saveDeck(deck: CustomDeck) {
  const snap = $state.snapshot(deck) as CustomDeck
  await (await db()).put('decks', snap)
  const i = zeichen.decks.findIndex((d) => d.id === deck.id)
  if (i >= 0) zeichen.decks[i] = snap
  else zeichen.decks.push(snap)
}

export async function removeDeck(id: string) {
  await (await db()).delete('decks', id)
  zeichen.decks = zeichen.decks.filter((d) => d.id !== id)
  if (zeichen.settings.activeDecks.includes(id)) {
    zeichen.settings.activeDecks = zeichen.settings.activeDecks.filter((x) => x !== id)
    await saveZeichenSettings()
  }
}

/** Lektionen oder Meine Decks für „Üben starten“ */
export async function setSource(source: PracticeSource) {
  zeichen.settings.source = source
  await saveZeichenSettings()
}

/** Decks hinter „Üben starten“ */
export function practiceDecks(): string[] {
  return practiceDeckIds(zeichen.settings)
}

/** Unter „Meine Decks“ eingeschaltet? */
export function isActive(id: string): boolean {
  return zeichen.settings.activeDecks.includes(id)
}

/** Unter „Meine Decks“ ein- oder ausschalten (nur eigene Decks und HSK-Listen) */
export async function setActive(id: string, on: boolean) {
  if (id === LESSONS || id === FLAGGED) return
  const list = zeichen.settings.activeDecks.filter((x) => x !== id)
  if (on) list.push(id)
  zeichen.settings.activeDecks = list
  await saveZeichenSettings()
}

/** HSK-Wortlisten als Decks */
export function hskSets() {
  return app.wordLists
}

export function deckName(id: string): string {
  if (id === FLAGGED) return 'Markiert'
  if (id === LESSONS) return 'Aus deinen Lektionen'
  return zeichen.decks.find((d) => d.id === id)?.name ?? hskSets().find((s) => s.id === id)?.name ?? 'Deck'
}

/** Schreibwörter der abgeschlossenen Lektionen, in der Reihenfolge des Lernpfads */
export function lessonWords(): Word[] {
  void progress.lessons
  const data = course.data
  if (!data) return []
  const done = doneLessons()
  const out: Word[] = []
  const seen = new Set<string>()
  for (const l of data.path) {
    if (!done.has(l.id)) continue
    for (const k of l.write ?? []) {
      const w = data.words.get(k)
      if (!w || seen.has(k)) continue
      seen.add(k)
      out.push(w)
    }
  }
  return out
}

/**
 * Gespeichertes Wort in der aktuellen Fassung: Eigene Decks und Markierungen speichern eine Kopie des Worts, geprüfte
 * Wörter kommen aber immer aus den Wortlisten (eine Bedeutung kann sich mit einer Prüfung ändern). Wörter aus dem
 * Wörterbuch bleiben, wie sie gespeichert sind.
 */
export function current(w: Word): Word {
  return course.data?.words.get(wordKey(w)) ?? w
}

/** Wörter eines Decks (automatisch, HSK-Liste oder eigenes) */
export async function wordsOfDeck(id: string): Promise<Word[]> {
  if (id === FLAGGED) return flaggedWords().map(current)
  if (id === LESSONS) return lessonWords()
  const custom = zeichen.decks.find((d) => d.id === id)
  if (custom) return custom.words.map(current)
  if (hskSets().some((s) => s.id === id)) return (await loadWordList(id)).words
  return []
}

/** Alle Wörter der Decks ohne Doppelte */
export async function wordsOfDecks(ids: readonly string[]): Promise<Word[]> {
  return uniteWords(await Promise.all(ids.map(wordsOfDeck)))
}

/** Geprüftes Wort (HSK-Liste oder Zusatzwort)? Sonst stammt es aus dem Wörterbuch und ist ungeprüft. */
export function isReviewedWord(w: Word): boolean {
  return !!course.data?.words.has(wordKey(w))
}

// Zeichen üben (Tab „Üben“ → Zeichen üben): Datenformen, übernommen aus Momozì. Jede Abfrageart eines Wortes ist eine
// eigene Karte mit eigener Planung (FSRS, lib/zeichen/srs.ts). Der Lernstand hängt am Wort (wordKey), nicht am Deck.
import type { Card } from 'ts-fsrs'
import type { Word } from '../types.ts'
import type { Grade4 } from './scheduler.ts'

export type QuizType = 'write' | 'pinyin' | 'tone' | 'meaning'
export const QUIZ_TYPES: QuizType[] = ['write', 'pinyin', 'tone', 'meaning']
/**
 * Vorrang der Abfragearten eines Wortes beim Planen (plan.ts) und in der Runde (order.ts): Schreiben ist der Kern von
 * „Zeichen üben“ und wartet nie, Aussprache (Pinyin) weicht als Erstes. In dieser Reihenfolge kommen auch die
 * Abfragearten eines neuen Wortes an den Tagen nach dem Kennenlernen.
 */
export const QUIZ_PRIORITY: QuizType[] = ['write', 'meaning', 'tone', 'pinyin']
export const QUIZ_LABEL: Record<QuizType, string> = {
  write: 'Schreiben',
  pinyin: 'Pinyin',
  tone: 'Töne',
  meaning: 'Bedeutung',
}
export const QUIZ_HINT: Record<QuizType, string> = {
  write: 'Bedeutung und Pinyin sehen, Zeichen aus dem Gedächtnis schreiben',
  pinyin: 'Zeichen sehen, Aussprache erinnern',
  tone: 'Zeichen sehen, Ton jeder Silbe angeben',
  meaning: 'Zeichen sehen, deutsche Bedeutung erinnern',
}

/**
 * Meta-Einträge (IndexedDB „meta“) des Lernstands: die offene Runde und die heute eingeführten Wörter. „Lernstand
 * zurücksetzen“ löscht sie zusammen mit den Karten und dem Protokoll; Decks, Markierungen und Einstellungen bleiben.
 */
export const SESSION_META = 'zeichen:session'
export const INTRO_META = 'zeichen:intro'

/** Eigenes Deck: Wörter aus den HSK-Listen, den Zusatzwörtern oder dem Wörterbuch (dann ungeprüft) */
export interface CustomDeck {
  id: string
  name: string
  words: Word[]
  createdAt: number
  /** zuletzt geändert (fehlt bei Decks, die seit dem 7.12.2026 nicht geändert wurden); beim Zusammenführen gilt das neuere */
  updatedAt?: number
}

export interface CardRecord {
  /** `${wordKey}#${type}` */
  id: string
  wordKey: string
  type: QuizType
  fsrs: Card
  createdAt: number
  /** letzte Bewertung, die die Karte geplant hat (fehlt bei Karten, die seit dem 5.12.2026 nicht bewertet wurden) */
  grade?: Grade4
  /**
   * nur Schreiben: zuletzt fehlerfrei geschrieben und mit Gut oder Leicht bewertet. Dann kommen Töne und Pinyin des
   * Wortes später (plan.ts, CREDIT_RETENTION).
   */
  clean?: boolean
}

export interface CardLogRecord {
  cardId: string
  type: QuizType
  /** 1 Nochmal, 2 Schwer, 3 Gut, 4 Leicht (scheduler.ts; Einträge von vor dem 5.12.2026 kennen nur 1 und 3) */
  rating: number
  at: number
  /** Übung, die die Karte nicht neu geplant hat: Wiederholung nach „Nochmal“, zweites Schreiben im Zeichen-Knoten (order.ts, schedules) */
  practice?: true
}

/**
 * Was „Üben starten“ übt (Umschalter auf der Seite „Schreiben“): die Schreibwörter der abgeschlossenen Lektionen oder
 * die selbst eingeschalteten Decks („Meine Decks“)
 */
export type PracticeSource = 'lessons' | 'own'

export interface ZeichenSettings {
  /** neue Wörter am Tag (Lektionen und Meine Decks zusammen) */
  newPerDay: number
  /** Abfragearten, mindestens eine bleibt an */
  types: Record<QuizType, boolean>
  /** Lektionen oder Meine Decks */
  source: PracticeSource
  /** eingeschaltete Decks unter „Meine Decks“ (eigene Decks und HSK-Listen, nie die automatischen) */
  activeDecks: string[]
}

/**
 * `repeat`: Kopie nach „Nochmal“ (order.ts, requeue), zählt nicht als erster Versuch. `second`: das zweite Schreiben
 * eines neuen Wortes im Zeichen-Knoten des Lernpfads, fällt weg, wenn das erste fehlerfrei war (order.ts, dropSecond)
 */
export type SessionItem = { kind: 'learn'; word: Word } | { kind: 'quiz'; word: Word; type: QuizType; repeat?: boolean; second?: boolean }

export interface Session {
  date: string
  /** gesetzt, wenn nur ein einzelnes Deck geübt wird */
  deckId?: string
  /** sonst: woraus die Runde stammt (Lektionen oder Meine Decks) */
  source?: PracticeSource
  items: SessionItem[]
  index: number
  /** Fortschritt innerhalb eines Wortes beim Schreiben (gespeichert nach jedem Zeichen) */
  charIndex: number
  /** missed: Abfragen, die beim ersten Versuch danebengingen (für die Runde eines Zeichen-Knotens im Lernpfad) */
  stats: { good: number; again: number; learned: number; missed?: number }
  /**
   * als Portion geplant (PORTION in order.ts). Fehlt bei Runden von vor dem 15.12.2026, die alles Fällige auf einmal
   * brachten: Die setzt resumableSession nicht fort, die nächste Runde plant neu (bewertet ist alles schon).
   */
  portion?: true
}

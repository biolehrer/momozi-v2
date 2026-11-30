// Zeichen üben (Tab „Üben“ → Zeichen üben): Datenformen, übernommen aus Momozì. Jede Abfrageart eines Wortes ist eine
// eigene Karte mit eigener Planung (FSRS, lib/zeichen/srs.ts). Der Lernstand hängt am Wort (wordKey), nicht am Deck.
import type { Card } from 'ts-fsrs'
import type { Word } from '../types.ts'

export type QuizType = 'write' | 'pinyin' | 'tone' | 'meaning'
export const QUIZ_TYPES: QuizType[] = ['write', 'pinyin', 'tone', 'meaning']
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
}

export interface CardRecord {
  /** `${wordKey}#${type}` */
  id: string
  wordKey: string
  type: QuizType
  fsrs: Card
  createdAt: number
}

export interface CardLogRecord {
  cardId: string
  type: QuizType
  /** 1 = nochmal, 3 = gewusst */
  rating: number
  at: number
}

/**
 * Was „Üben starten“ übt (Umschalter auf der Seite „Zeichnen“): die Schreibwörter der abgeschlossenen Lektionen oder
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

/** `repeat`: Kopie nach „Nochmal“ (order.ts, requeue), zählt nicht als erster Versuch */
export type SessionItem = { kind: 'learn'; word: Word } | { kind: 'quiz'; word: Word; type: QuizType; repeat?: boolean }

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
}

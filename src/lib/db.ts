// Lokale Datenbank (IndexedDB). Alles bleibt auf dem Gerät, kein Konto; übertragen lässt es sich als Datei (lib/sync).
// Eigener Datenbankname: Momozi und Momozi 2 kommen sich auf derselben Seite nicht in die Quere.
// Prototyp-Phase: Der Lernstand darf bei größeren Umbauten verloren gehen (siehe README).
import { openDB, type DBSchema, type IDBPDatabase } from 'idb'
import type { MemoryItem } from './memory'
import type { Activity, LessonProgress } from './types'
import type { CardLogRecord, CardRecord, CustomDeck } from './zeichen/types'

export interface M2Schema extends DBSchema {
  /** abgeschlossene Lektionen */
  lessons: { key: string; value: LessonProgress; indexes: { byLevel: number } }
  /** Lerntage als „JJJJ-M-T“ (Gerätezeit) – daraus wird die Tagesserie berechnet */
  days: { key: string; value: { day: string; at: number } }
  meta: { key: string; value: unknown }
  /** Lernkartei: wie sicher Wörter und Sätze sitzen (lib/memory.ts) */
  items: { key: string; value: MemoryItem }
  /** Lernprotokoll */
  activity: { key: number; value: Activity }
  /** Zeichen üben: je Wort und Abfrageart eine Karte mit ihrer Planung (lib/zeichen/srs.ts) */
  cards: { key: string; value: CardRecord; indexes: { byWord: string } }
  /** Zeichen üben: jede Bewertung */
  cardLog: { key: number; value: CardLogRecord }
  /** Zeichen üben: eigene Decks */
  decks: { key: string; value: CustomDeck }
}

let dbPromise: Promise<IDBPDatabase<M2Schema>> | null = null

export function db(): Promise<IDBPDatabase<M2Schema>> {
  dbPromise ??= openDB<M2Schema>('momozi2', 3, {
    upgrade(d, oldVersion) {
      if (oldVersion < 1) {
        const lessons = d.createObjectStore('lessons', { keyPath: 'lessonId' })
        lessons.createIndex('byLevel', 'level')
        d.createObjectStore('days', { keyPath: 'day' })
        d.createObjectStore('meta')
      }
      if (oldVersion < 2) {
        d.createObjectStore('items', { keyPath: 'id' })
        d.createObjectStore('activity', { keyPath: 'id', autoIncrement: true })
      }
      if (oldVersion < 3) {
        const cards = d.createObjectStore('cards', { keyPath: 'id' })
        cards.createIndex('byWord', 'wordKey')
        d.createObjectStore('cardLog', { autoIncrement: true })
        d.createObjectStore('decks', { keyPath: 'id' })
      }
    },
  })
  return dbPromise
}

/** Kopie ohne Svelte-Proxies, damit IndexedDB sie speichern kann */
export function plain<T>(v: T): T {
  return JSON.parse(JSON.stringify(v)) as T
}

export async function getMeta<T>(key: string): Promise<T | undefined> {
  return (await (await db()).get('meta', key)) as T | undefined
}

export async function setMeta(key: string, value: unknown): Promise<void> {
  await (await db()).put('meta', plain(value), key)
}

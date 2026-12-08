// Lokale Datenbank (IndexedDB). Alles bleibt auf dem Gerät, kein Konto; übertragen lässt es sich als Datei (lib/sync).
// Eigener Datenbankname: Momozi und Momozi 2 kommen sich auf derselben Seite nicht in die Quere.
// Der Lernstand bleibt bei Updates erhalten: Eine neue Version der Datenbank ändert nur im upgrade-Zweig, Schritt für
// Schritt ab der Version, die das Gerät hat, und überführt vorhandene Daten, statt sie zu löschen.
// Ist die App in mehreren Fenstern offen (Tabs, installierte App im Hintergrund), wartet eine neue Version der Datenbank
// darauf, dass die alten Fenster ihre Verbindung schließen. Darum schließt jedes Fenster seine Verbindung, sobald ein
// anderes eine neuere braucht, und bittet ums Neuladen (dbState.wait „outdated“); wartet dieses Fenster selbst auf ein
// altes, das nicht schließt, sagt der Startbildschirm, dass ein anderes Fenster offen ist („blocked“).
import { openDB, type DBSchema, type IDBPDatabase } from 'idb'
import { dbState } from './db-state.svelte'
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

/** Version der Datenbank: Bei jeder Änderung am Aufbau um eins erhöhen und im upgrade-Zweig einen Schritt ergänzen */
export const DB_VERSION = 3

export function db(): Promise<IDBPDatabase<M2Schema>> {
  dbPromise ??= openDB<M2Schema>('momozi2', DB_VERSION, {
    // ein anderes Fenster mit älterer App hält die Datenbank offen: warten, bis es zu ist
    blocked() {
      dbState.wait = 'blocked'
    },
    // ein anderes Fenster braucht eine neuere Datenbank: Verbindung schließen, dieses Fenster muss neu laden
    blocking(_current, _next, event) {
      ;(event.target as IDBDatabase).close()
      dbState.wait = 'outdated'
    },
    // vom Browser geschlossen (etwa Speicher gelöscht): beim nächsten Zugriff neu öffnen
    terminated() {
      dbPromise = null
    },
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
  }).then((d) => {
    if (dbState.wait === 'blocked') dbState.wait = null
    return d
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

// Lokale Datenbank (IndexedDB). Alles bleibt auf dem Gerät – kein Konto, kein Sync.
// Eigener Datenbankname: Momozi und Momozi 2 kommen sich auf derselben Seite nicht in die Quere.
import { openDB, type DBSchema, type IDBPDatabase } from 'idb'
import type { LessonProgress } from './types'

interface M2Schema extends DBSchema {
  /** abgeschlossene Lektionen */
  lessons: { key: string; value: LessonProgress; indexes: { byLevel: number } }
  /** Lerntage als „JJJJ-M-T“ (Gerätezeit) – daraus wird die Tagesserie berechnet */
  days: { key: string; value: { day: string; at: number } }
  meta: { key: string; value: unknown }
}

let dbPromise: Promise<IDBPDatabase<M2Schema>> | null = null

export function db(): Promise<IDBPDatabase<M2Schema>> {
  dbPromise ??= openDB<M2Schema>('momozi2', 1, {
    upgrade(d) {
      const lessons = d.createObjectStore('lessons', { keyPath: 'lessonId' })
      lessons.createIndex('byLevel', 'level')
      d.createObjectStore('days', { keyPath: 'day' })
      d.createObjectStore('meta')
    },
  })
  return dbPromise
}

/** Kopie ohne Svelte-Proxies, damit IndexedDB sie speichern kann */
function plain<T>(v: T): T {
  return JSON.parse(JSON.stringify(v)) as T
}

export async function getMeta<T>(key: string): Promise<T | undefined> {
  return (await (await db()).get('meta', key)) as T | undefined
}

export async function setMeta(key: string, value: unknown): Promise<void> {
  await (await db()).put('meta', plain(value), key)
}

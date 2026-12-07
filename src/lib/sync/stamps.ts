// Zeitstempel für Einstellungen, die mit dem Lernstand wandern (lernstand.ts, SYNCED_SETTINGS und SYNCED_ZEICHEN): Beim
// Zusammenführen gilt je Einstellung die zuletzt geänderte. Gespeichert im Speicher „meta“ neben den Einstellungen.
import { db } from '../db'
import { same } from './merge'

/** Zeitstempel der Einstellungen (state.svelte.ts) und der Einstellungen unter „Zeichen üben“ (zeichen/state.svelte.ts) */
export const SETTINGS_AT_META = 'settings:at'
export const ZEICHEN_SETTINGS_AT_META = 'zeichen:settings:at'
/** zuletzt „Lernstand zurücksetzen“ (progress.svelte.ts, resetProgress): Älteres gilt dann auch auf dem anderen Gerät als gelöscht */
export const RESET_META = 'reset-at'
/** gelöschte eigene Decks: ID → Zeitpunkt (zeichen/state.svelte.ts, removeDeck) */
export const DELETED_DECKS_META = 'zeichen:deleted-decks'

/** welche der Schlüssel `keys` sich zwischen zwei gespeicherten Ständen geändert haben (vorher unbekannt: keiner) */
export function changedKeys<T extends object>(prev: T | undefined, next: T, keys: readonly (keyof T)[]): (keyof T)[] {
  if (!prev) return []
  return keys.filter((k) => !same(prev[k], next[k]))
}

/** geänderte Einstellungen mit dem jetzigen Zeitpunkt vermerken */
export async function stampChanges(metaKey: string, keys: readonly PropertyKey[], now = Date.now()): Promise<void> {
  if (!keys.length) return
  const d = await db()
  const tx = d.transaction('meta', 'readwrite')
  const old = ((await tx.store.get(metaKey)) ?? {}) as Record<string, number>
  await Promise.all([tx.store.put({ ...old, ...Object.fromEntries(keys.map((k) => [k, now])) }, metaKey), tx.done])
}

/** gelöschtes Deck vermerken, damit es beim Zusammenführen nicht vom anderen Gerät zurückkommt */
export async function noteDeletedDeck(id: string, now = Date.now()): Promise<void> {
  const d = await db()
  const tx = d.transaction('meta', 'readwrite')
  const old = ((await tx.store.get(DELETED_DECKS_META)) ?? {}) as Record<string, number>
  await Promise.all([tx.store.put({ ...old, [id]: now }, DELETED_DECKS_META), tx.done])
}

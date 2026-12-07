// Lernstand aus der Datenbank lesen und Zusammengeführtes hineinschreiben (Format in lernstand.ts, Regeln in merge.ts).
import { db } from '../db'
import { SEEN_KEY } from '../momo/momo.svelte'
import { PINYIN_STAGES_META } from '../pinyin-progress.svelte'
import { JUMP_META, MASTERED_META } from '../progress.svelte'
import { CONFUSIONS_KEY, TONE_STAGES_META } from '../tone-progress.svelte'
import { MARKS_META } from '../zeichen/marks.svelte'
import { SETTINGS_KEY as ZEICHEN_SETTINGS_META } from '../zeichen/state.svelte'
import {
  emptyLernstand,
  LERNSTAND_VERSION,
  parseLernstand,
  SYNCED_SETTINGS,
  SYNCED_ZEICHEN,
  type Lernstand,
} from './lernstand'
import { isEmptyChange, mergeLernstand, type LernstandChanges, type MergeSummary } from './merge'
import { DELETED_DECKS_META, SETTINGS_AT_META, ZEICHEN_SETTINGS_AT_META } from './stamps'

const isObj = (v: unknown): v is Record<string, unknown> => typeof v === 'object' && v !== null && !Array.isArray(v)

/** der ganze Lernstand dieses Geräts */
export async function readLernstand(now = Date.now()): Promise<Lernstand> {
  const d = await db()
  const tx = d.transaction(['lessons', 'items', 'activity', 'days', 'cards', 'cardLog', 'decks', 'meta'], 'readonly')
  const meta = tx.objectStore('meta')
  const [lessons, items, activity, days, cards, cardLog, decks, deleted, jump, mastered, marks, pinyin, tones, confusions, seen, settings, settingsAt, zeichen, zeichenAt] =
    await Promise.all([
      tx.objectStore('lessons').getAll(),
      tx.objectStore('items').getAll(),
      tx.objectStore('activity').getAll(),
      tx.objectStore('days').getAll(),
      tx.objectStore('cards').getAll(),
      tx.objectStore('cardLog').getAll(),
      tx.objectStore('decks').getAll(),
      meta.get(DELETED_DECKS_META),
      meta.get(JUMP_META),
      meta.get(MASTERED_META),
      meta.get(MARKS_META),
      meta.get(PINYIN_STAGES_META),
      meta.get(TONE_STAGES_META),
      meta.get(CONFUSIONS_KEY),
      meta.get(SEEN_KEY),
      meta.get('settings'),
      meta.get(SETTINGS_AT_META),
      meta.get(ZEICHEN_SETTINGS_META),
      meta.get(ZEICHEN_SETTINGS_AT_META),
    ])
  await tx.done
  // dieselben Prüfungen wie beim Einlesen: Was die Datei nicht tragen könnte, gehört auch nicht in den Vergleich
  return parseLernstand(
    JSON.stringify({
      ...emptyLernstand(now),
      version: LERNSTAND_VERSION,
      lessons,
      items,
      activity: activity.map(({ id: _id, ...a }) => a),
      days,
      cards,
      cardLog,
      decks,
      deletedDecks: deleted ?? {},
      jump,
      mastered: mastered ?? {},
      marks: marks ?? {},
      pinyin: pinyin ?? { stages: {} },
      tones: tones ?? { stages: {} },
      toneConfusions: confusions ?? {},
      momoSeen: seen ?? [],
      settings: { values: isObj(settings) ? pick(settings, SYNCED_SETTINGS) : {}, at: settingsAt ?? {} },
      zeichenSettings: { values: isObj(zeichen) ? pick(zeichen, SYNCED_ZEICHEN) : {}, at: zeichenAt ?? {} },
    }),
  )
}

function pick(o: Record<string, unknown>, keys: readonly string[]): Record<string, unknown> {
  return Object.fromEntries(keys.filter((k) => o[k] !== undefined).map((k) => [k, o[k]]))
}

/** Lernstand als Text für eine Datei */
export async function lernstandText(): Promise<string> {
  return JSON.stringify(await readLernstand())
}

/** Änderungen in einer Transaktion schreiben: Geht ein Schritt schief, bleibt alles, wie es war */
export async function applyChanges(c: LernstandChanges): Promise<void> {
  const d = await db()
  const tx = d.transaction(['lessons', 'items', 'activity', 'days', 'cards', 'cardLog', 'decks', 'meta'], 'readwrite')
  const meta = tx.objectStore('meta')
  try {
    const writes: Promise<unknown>[] = [
      ...c.lessons.map((x) => tx.objectStore('lessons').put(x)),
      ...c.items.map((x) => tx.objectStore('items').put(x)),
      ...c.activity.map((x) => tx.objectStore('activity').add(x)),
      ...c.days.map((x) => tx.objectStore('days').put(x)),
      ...c.cards.map((x) => tx.objectStore('cards').put(x)),
      ...c.cardLog.map((x) => tx.objectStore('cardLog').add(x)),
      ...c.decksPut.map((x) => tx.objectStore('decks').put(x)),
      ...c.decksDelete.map((id) => tx.objectStore('decks').delete(id)),
    ]
    const m = c.meta
    const put = (value: unknown, key: string) => writes.push(meta.put(value, key))
    if (m.deletedDecks) put(m.deletedDecks, DELETED_DECKS_META)
    if (m.jump) put(m.jump, JUMP_META)
    if (m.mastered) put(m.mastered, MASTERED_META)
    if (m.marks) put(m.marks, MARKS_META)
    if (m.pinyin) put(m.pinyin, PINYIN_STAGES_META)
    if (m.tones) put(m.tones, TONE_STAGES_META)
    if (m.toneConfusions) put(m.toneConfusions, CONFUSIONS_KEY)
    if (m.momoSeen) put(m.momoSeen, SEEN_KEY)
    // Einstellungen: nur die mitwandernden Werte über die gespeicherten legen, Geräte-Einstellungen bleiben
    if (m.settings) {
      const s = m.settings
      writes.push(meta.get('settings').then((old) => meta.put({ ...(isObj(old) ? old : {}), ...s.values }, 'settings')))
      put(s.at, SETTINGS_AT_META)
    }
    if (m.zeichenSettings) {
      const s = m.zeichenSettings
      writes.push(meta.get(ZEICHEN_SETTINGS_META).then((old) => meta.put({ ...(isObj(old) ? old : {}), ...s.values }, ZEICHEN_SETTINGS_META)))
      put(s.at, ZEICHEN_SETTINGS_AT_META)
    }
    await Promise.all([...writes, tx.done])
  } catch (e) {
    tx.done.catch(() => {}) // der Abbruch meldet sich hier als Fehler – erwartet
    try {
      tx.abort()
    } catch {
      /* schon beendet */
    }
    throw e
  }
}

/** Lernstand-Datei einlesen und mit dem Stand dieses Geräts zusammenführen; wirft LernstandError mit Meldung */
export async function importLernstand(text: string): Promise<{ summary: MergeSummary; changed: boolean }> {
  const incoming = parseLernstand(text)
  const local = await readLernstand()
  const { changes, summary } = mergeLernstand(local, incoming, { settings: SYNCED_SETTINGS, zeichen: SYNCED_ZEICHEN })
  if (isEmptyChange(changes)) return { summary, changed: false }
  await applyChanges(changes)
  return { summary, changed: true }
}

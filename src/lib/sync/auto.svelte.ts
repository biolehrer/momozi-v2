// Automatischer Abgleich des Lernstands zwischen zwei gekoppelten Geräten über den Abgleich-Dienst (sync-worker/).
//
// Einrichten (Seite views/BackupSync.svelte): Auf dem ersten Gerät einen Kopplungscode erzeugen, auf dem zweiten
// eintippen, auf beiden einmal das Zugangswort. Gemerkt wird das nur auf diesem Gerät (meta CONFIG_META, nicht im
// Lernstand). Danach gleicht die App still ab: beim Start, wenn sie wieder in den Vordergrund kommt oder in den
// Hintergrund geht, nach einer Übungsrunde (sobald man wieder auf einer ruhigen Seite ist), wenn das Netz zurückkommt,
// und alle paar Minuten, solange sie offen ist. Ablauf eines Abgleichs: engine.ts.
import { getMeta, setMeta } from '../db'
import { loadMomo } from '../momo/momo.svelte'
import { reloadPinyinProgress } from '../pinyin/pinyin-progress.svelte'
import { loadProgress } from '../progress.svelte'
import { route } from '../router.svelte'
import { reloadSettings } from '../state.svelte'
import { refreshStreak } from '../streak.svelte'
import { reloadToneProgress } from '../tones/tone-progress.svelte'
import { reloadZeichen } from '../zeichen/state.svelte'
import { reloadBausteinWeak } from '../zeichen/baustein-weak.svelte'
import { formatCode, newPairCode, normalizeCode, openText, pairKey, SealError, sealText, slotId } from './crypto'
import { syncOnce, type SyncMemo } from './engine'
import { LernstandError } from './lernstand'
import { summaryText } from './merge'
import { deleteSlot, getSlot, putSlot, RemoteError, SYNC_URL } from './remote'
import { applyChanges, readLernstand } from './store'

const CONFIG_META = 'sync:config'

interface SyncConfig {
  code: string
  password: string
  memo: SyncMemo
  lastAt?: number
}

export type SyncStatus = 'aus' | 'laeuft' | 'ok' | 'offline' | 'fehler'

export const sync = $state({
  /** gibt es einen Dienst (Adresse eingebaut)? */
  available: SYNC_URL !== '',
  configured: false,
  status: 'aus' as SyncStatus,
  /** letzter gelungener Abgleich (ms) */
  lastAt: undefined as number | undefined,
  /** Meldung zum letzten Abgleich: was dazukam oder was schiefging */
  message: '',
  /** Kopplungscode zum Anzeigen (Vierergruppen) */
  code: '',
  /** der Dienst hat das gemerkte Zugangswort abgewiesen (etwa weil es geändert wurde) */
  badPassword: false,
})

let config: SyncConfig | undefined
let running: Promise<void> | null = null
let again = false
/** Neues beim Dienst, das in einer Übungsrunde noch nicht eingespielt wurde */
let pending = false

/** Seiten ohne laufende Übung: nur hier wird Neues vom anderen Gerät eingespielt */
const CALM = new Set([
  '/',
  '/ueben',
  '/einstellungen',
  '/sync',
  '/speicher',
  '/lizenzen',
  '/lehrplan',
  '/grammatik',
  '/kultur',
  '/toene',
  '/toene/uebersicht',
  '/pinyin',
  '/pinyin/tabelle',
  '/clips',
  '/zeichen',
  '/zeichen/woerter',
  '/zeichen/auswahl',
  '/zeichen/decks',
  '/zeichen/deck',
  '/zeichen/wort',
])
const calm = () => CALM.has(route.path)

async function hash(text: string): Promise<string> {
  const buf = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(text))
  return Array.from(new Uint8Array(buf), (b) => b.toString(16).padStart(2, '0')).join('')
}

/** nach dem Einspielen: alles, was die App im Speicher hält, neu lesen */
async function reloadAll() {
  await Promise.all([
    loadProgress(),
    refreshStreak(),
    reloadSettings(),
    loadMomo(),
    reloadZeichen(),
    reloadToneProgress(),
    reloadBausteinWeak(),
    reloadPinyinProgress(),
  ])
}

async function saveConfig() {
  if (config) await setMeta(CONFIG_META, config)
}

/** ein Abgleich jetzt (läuft schon einer, folgt gleich danach ein weiterer) */
export function syncNow(): Promise<void> {
  if (!config) return Promise.resolve()
  if (running) {
    again = true
    return running
  }
  running = (async () => {
    do {
      again = false
      await runOnce()
    } while (again && config)
  })().finally(() => (running = null))
  return running
}

async function runOnce() {
  const c = config
  if (!c) return
  // eine Fehlermeldung vom letzten Mal gilt nach einem gelungenen Sync nicht mehr
  const failedBefore = sync.status === 'fehler' || sync.status === 'offline'
  sync.status = 'laeuft'
  try {
    const [id, key] = await Promise.all([slotId(c.code), pairKey(c.code)])
    const r = await syncOnce(c.memo, {
      read: () => readLernstand(),
      apply: applyChanges,
      get: (have) => getSlot(id, c.password, have),
      put: (base, data) => putSlot(id, c.password, base, data),
      seal: (t) => sealText(t, key),
      open: (d) => openText(d, key),
      hash,
      calm,
    })
    if (config !== c) return // inzwischen beendet
    c.memo = r.memo
    pending = r.deferred
    if (!r.deferred) c.lastAt = Date.now()
    await saveConfig()
    if (r.applied) {
      await reloadAll()
      sync.message = summaryText(r.applied)
    } else if (failedBefore) sync.message = ''
    sync.lastAt = c.lastAt
    sync.status = 'ok'
    sync.badPassword = false
  } catch (e) {
    sync.badPassword = e instanceof RemoteError && e.kind === 'password'
    sync.status = e instanceof RemoteError && e.kind === 'offline' ? 'offline' : 'fehler'
    sync.message =
      e instanceof RemoteError
        ? e.message
        : e instanceof SealError
          ? 'Der Stand beim Dienst passt nicht zu diesem Kopplungscode.'
          : e instanceof LernstandError
            ? e.message
            : 'Das Synchronisieren hat nicht geklappt.'
    if (!(e instanceof RemoteError)) console.warn('Sync', e)
  }
}

/** beim Start der App: Einstellung laden und die Anlässe für den Abgleich einrichten */
export async function initSync() {
  if (!sync.available) return
  const saved = await getMeta<SyncConfig>(CONFIG_META)
  if (saved?.code && saved.password) {
    config = { ...saved, memo: saved.memo ?? { version: 0, hash: '' } }
    sync.configured = true
    sync.code = formatCode(config.code)
    sync.lastAt = config.lastAt
    void syncNow()
  }
  document.addEventListener('visibilitychange', () => void syncNow())
  window.addEventListener('online', () => void syncNow())
  setInterval(() => {
    if (!document.hidden) void syncNow()
  }, 5 * 60_000)
  // nach einer Übungsrunde: sobald man wieder auf einer ruhigen Seite ist
  let wasCalm = calm()
  $effect.root(() => {
    $effect(() => {
      const now = CALM.has(route.path)
      if (now && (!wasCalm || pending)) void syncNow()
      wasCalm = now
    })
  })
}

/**
 * Abgleich einrichten. Ohne `code`: neue Sync-Kette, sonst diesem Code beitreten (Gerät hinzufügen). Prüft das Zugangswort
 * gleich beim Dienst; wirft RemoteError oder Error mit Meldung.
 */
export async function setupSync(password: string, code?: string): Promise<void> {
  const pw = password.trim()
  if (!pw) throw new Error('Bitte das Zugangswort eingeben.')
  let c: string
  if (code !== undefined) {
    const n = normalizeCode(code)
    if (!n) throw new Error('Der Kopplungscode hat 20 Zeichen, etwa 7K3Q-M9XF-2D8R-W4TB-H6PZ.')
    c = n
  } else c = newPairCode().replace(/-/g, '')
  // Zugangswort prüfen, bevor etwas gespeichert wird; beim Beitreten muss es das Fach schon geben
  const remote = await getSlot(await slotId(c), pw, -1)
  if (code !== undefined && remote.version === 0)
    throw new Error(
      'Zu diesem Code gibt es noch keinen Stand. Ist er richtig abgetippt, und hat das Gerät, das ihn zeigt, schon synchronisiert?',
    )
  config = { code: c, password: pw, memo: { version: 0, hash: '' } }
  await saveConfig()
  sync.configured = true
  sync.code = formatCode(c)
  sync.message = ''
  await syncNow()
}

/** neues Zugangswort merken, nachdem der Dienst das alte abgewiesen hat; prüft es gleich beim Dienst */
export async function changePassword(password: string): Promise<void> {
  const pw = password.trim()
  if (!pw) throw new Error('Bitte das Zugangswort eingeben.')
  if (!config) return
  await getSlot(await slotId(config.code), pw, -1)
  config.password = pw
  await saveConfig()
  sync.badPassword = false
  await syncNow()
}

/** Abgleich auf diesem Gerät beenden; `wipe`: auch den Stand beim Dienst löschen (dann endet er für beide Geräte) */
export async function stopSync(wipe = false): Promise<void> {
  const c = config
  if (!c) return
  if (wipe) await deleteSlot(await slotId(c.code), c.password)
  config = undefined
  await setMeta(CONFIG_META, null)
  sync.configured = false
  sync.status = 'aus'
  sync.code = ''
  sync.message = ''
  sync.lastAt = undefined
  sync.badPassword = false
}

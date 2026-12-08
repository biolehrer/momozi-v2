// Ein Abgleich mit dem Dienst, ohne Speicher und Netz (die kommen als `deps` herein, auto.svelte.ts verdrahtet sie):
//  1. Stand beim Dienst holen, aber nur, wenn er neuer ist als beim letzten Abgleich
//  2. ist er neuer: entschlüsseln, mit dem Stand hier zusammenführen (merge.ts) und speichern
//  3. hat dieses Gerät etwas, das der Dienst nicht hat: hochladen, nur auf die gerade gelesene Version; hat das andere
//     Gerät inzwischen hochgeladen (Konflikt), von vorn
// Mitten in einer Übungsrunde wird nichts heruntergeladen (`calm`), hochgeladen schon.
import { parseLernstand, SYNCED_SETTINGS, SYNCED_ZEICHEN, type Lernstand } from './lernstand'
import { isEmptyChange, mergeLernstand, type LernstandChanges, type MergeSummary } from './merge'

/** was sich das Gerät vom letzten Abgleich merkt */
export interface SyncMemo {
  /** Version beim Dienst nach dem letzten Abgleich (0: noch nichts) */
  version: number
  /** Fingerabdruck des Lernstands hier nach dem letzten Abgleich: Hat er sich seitdem geändert? */
  hash: string
}

export interface SyncDeps {
  read(): Promise<Lernstand>
  apply(changes: LernstandChanges): Promise<void>
  /** Stand beim Dienst; `data` fehlt, wenn er `have` entspricht oder leer ist */
  get(have: number): Promise<{ version: number; data?: string }>
  /** hochladen auf Version `base`; Konflikt: ok false mit der Version beim Dienst */
  put(base: number, data: string): Promise<{ ok: boolean; version: number }>
  seal(text: string): Promise<string>
  open(data: string): Promise<string>
  hash(text: string): Promise<string>
  /** darf jetzt heruntergeladen und eingespielt werden (keine Übungsrunde offen)? */
  calm(): boolean
}

export interface SyncResult {
  memo: SyncMemo
  /** eingespielt (fehlt: nichts Neues vom anderen Gerät) */
  applied?: MergeSummary
  uploaded: boolean
  /** Neues beim Dienst, aber gerade nicht eingespielt (Übungsrunde offen) */
  deferred: boolean
}

const KEYS = { settings: SYNCED_SETTINGS, zeichen: SYNCED_ZEICHEN }

/** Lernstand als Text, ohne den Erstellzeitpunkt (sonst änderte sich der Fingerabdruck bei jedem Lesen) */
export const stableText = (s: Lernstand) => JSON.stringify({ ...s, created: 0 })

export async function syncOnce(memo: SyncMemo, deps: SyncDeps, tries = 3): Promise<SyncResult> {
  let applied: MergeSummary | undefined
  for (let attempt = 0; attempt < tries; attempt++) {
    const remote = await deps.get(memo.version)
    let local = await deps.read()
    let upload: boolean
    if (remote.version !== memo.version && remote.data) {
      if (!deps.calm()) return { memo, applied, uploaded: false, deferred: true }
      const incoming = parseLernstand(await deps.open(remote.data))
      const { changes, summary } = mergeLernstand(local, incoming, KEYS)
      if (!isEmptyChange(changes)) {
        await deps.apply(changes)
        applied = summary
        local = await deps.read()
      }
      // hat dieses Gerät etwas, das dort fehlt?
      upload = !isEmptyChange(mergeLernstand(incoming, local, KEYS).changes)
    } else if (remote.version === 0) {
      // leeres Fach (neue Kopplung oder gelöscht): diesen Stand als ersten hochladen
      upload = true
    } else {
      upload = (await deps.hash(stableText(local))) !== memo.hash
    }
    const text = stableText(local)
    const hash = await deps.hash(text)
    if (!upload)
      return {
        memo: { version: remote.version, hash },
        applied,
        uploaded: false,
        deferred: false,
      }
    const res = await deps.put(remote.version, await deps.seal(text))
    if (res.ok)
      return {
        memo: { version: res.version, hash },
        applied,
        uploaded: true,
        deferred: false,
      }
    // Konflikt: das andere Gerät war schneller; mit dessen Stand von vorn
    memo = {
      version: memo.version === res.version ? -1 : memo.version,
      hash: memo.hash,
    }
  }
  throw new Error('Das Synchronisieren kam nicht zu Ende, weil sich der Stand beim Dienst ständig änderte.')
}

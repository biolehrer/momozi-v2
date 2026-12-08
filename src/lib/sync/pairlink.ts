// Kopplungscode als QR-Code: Er enthält einen Link auf „Backup & Sync“ mit dem Code, damit auch die Kamera-App des
// Geräts etwas damit anfangen kann. Der Code steht im Hash-Teil der Adresse und geht deshalb nie an einen Server.
// Gescannt wird aber vor allem in der App selbst (components/QrScanner.svelte): Auf dem iPad hat die App vom
// Home-Bildschirm einen anderen Speicher als Safari, in das die Kamera-App den Link öffnen würde.
import { normalizeCode } from './crypto'

/** Name des Parameters in `#/sync?kopplung=…` */
export const PAIR_PARAM = 'kopplung'

/** Link zum Hinzufügen eines Geräts; `base`: Adresse der App ohne Hash */
export function pairLink(code: string, base: string): string {
  return `${base}#/sync?${PAIR_PARAM}=${code}`
}

/** Kopplungscode aus einem gescannten Text: dem Link von pairLink oder dem Code allein; sonst null */
export function codeFromScan(text: string): string | null {
  const t = text.trim()
  const m = /[?&]kopplung=([0-9A-Za-z-]+)/.exec(t)
  if (m) return normalizeCode(m[1])
  if (/^[0-9A-Za-z -]+$/.test(t)) return normalizeCode(t)
  return null
}

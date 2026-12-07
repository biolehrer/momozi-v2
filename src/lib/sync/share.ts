// Lernstand-Datei weitergeben: über das Teilen-Menü des Geräts (Mail, Messenger, Dateien, AirDrop …) oder, wo das nicht
// geht, als Download. Nichts wird hochgeladen. Aus Momozì übernommen; neu ist der Umweg über eine .txt-Datei, weil
// Chrome unter Android nur bestimmte Dateiarten teilen lässt (JSON gehört nicht dazu, Text schon).
import { lernstandFilename } from './lernstand'

export type ShareResult = 'shared' | 'downloaded' | 'aborted'

/** Muss direkt aus einem Tippen heraus laufen (Safari verlangt das fürs Teilen): Den Text also vorher bereitlegen */
export async function shareLernstand(text: string, now = new Date()): Promise<ShareResult> {
  const json = new File([text], lernstandFilename(now, 'json'), { type: 'application/json' })
  const txt = new File([text], lernstandFilename(now, 'txt'), { type: 'text/plain' })
  const file = navigator.canShare?.({ files: [json] }) ? json : navigator.canShare?.({ files: [txt] }) ? txt : null
  if (file) {
    try {
      await navigator.share({ files: [file], title: 'Lernstand Momozì 2' })
      return 'shared'
    } catch (e) {
      if ((e as Error).name === 'AbortError') return 'aborted'
      // sonst: herunterladen
    }
  }
  const url = URL.createObjectURL(json)
  const a = document.createElement('a')
  a.href = url
  a.download = json.name
  document.body.appendChild(a)
  a.click()
  a.remove()
  setTimeout(() => URL.revokeObjectURL(url), 2000)
  return 'downloaded'
}

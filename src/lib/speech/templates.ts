// Vorlagen für den groben Lautvergleich (public/data/speech/silben.json): einmal laden, dann im Speicher behalten.
// Für den Versuch „Sprechen“ und die Sprechübungen in Lektionen.
import { decodeTemplates, type Template, type TemplateFile } from './sound.ts'

let loading: Promise<Template[]> | null = null

/** Vorlagen laden (einmal je Sitzung; nach einem Fehler beim nächsten Aufruf neu) */
export function loadTemplates(): Promise<Template[]> {
  loading ??= fetch(`${import.meta.env.BASE_URL}data/speech/silben.json`)
    .then((r) => {
      if (!r.ok) throw new Error('Vorlagen fehlen')
      return r.json() as Promise<TemplateFile>
    })
    .then(decodeTemplates)
  loading.catch(() => (loading = null))
  return loading
}

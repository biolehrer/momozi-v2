// IDs einer Stufe tragen ihre Stufe: Alles, was content/hsk3/ an IDs vergibt (Einheiten, Lektionen, Knoten,
// Zeichen-Knoten, Sätze, Grammatik, Texte mit ihren Zeilen und Fragen, Aufgabensätze des Abschlusstests), beginnt mit
// „h3-“. So stoßen die Stufen nie zusammen, und eine aus einer anderen Stufe abgeschriebene ID fällt auf, bevor der
// Lernstand an ihr hängt (danach lässt sie sich nicht mehr ändern). Gruppen in word-usage.json haben sprechende
// Namen ohne Stufe und gehören nicht dazu.
import type { Problems } from './rules.ts'

/** Dateien einer Stufe, deren IDs die Stufe tragen */
export const LEVEL_ID_FILES = ['lessons', 'sentences', 'grammar', 'stories', 'conversations', 'podcasts', 'exam'] as const

/** alle Werte von `id` in der Datei, mit dem Weg dorthin (für die Meldung) */
function idsOf(x: unknown, at: string, out: { at: string; id: string }[]): void {
  if (Array.isArray(x)) x.forEach((v, i) => idsOf(v, `${at}[${i}]`, out))
  else if (x && typeof x === 'object')
    for (const [k, v] of Object.entries(x)) {
      if (k === 'id' && typeof v === 'string') out.push({ at, id: v })
      else idsOf(v, at ? `${at}.${k}` : k, out)
    }
}

export function checkLevelIds(level: number, files: readonly { file: string; data: unknown }[]): { count: number; problems: Problems } {
  const prefix = `h${level}-`
  const problems: Problems = []
  let count = 0
  for (const { file, data } of files) {
    const ids: { at: string; id: string }[] = []
    idsOf(data, '', ids)
    count += ids.length
    for (const { at, id } of ids) if (!id.startsWith(prefix)) problems.push(`${file} ${at}: id „${id}“ beginnt nicht mit „${prefix}“`)
  }
  return { count, problems }
}

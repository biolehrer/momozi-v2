// content/toene.json schreiben, wenn ein Messskript (tone-pairs.ts, tone-speak.ts) seine Liste eingetragen hat: wie
// gewohnt eingerückt, aber in den langen Listen `pairs` und `speak` je Wort eine Zeile und Zahlenlisten (Töne) in
// einer Zeile, damit Änderungen lesbar bleiben.
import fs from 'node:fs'
import path from 'node:path'

export const TONES_FILE = path.resolve(import.meta.dirname, '../../content/toene.json')

export function readTonesFile(): Record<string, unknown> {
  return JSON.parse(fs.readFileSync(TONES_FILE, 'utf8')) as Record<string, unknown>
}

export function writeTonesFile(file: Record<string, unknown>) {
  const lists: [string, unknown[]][] = []
  const copy = { ...file }
  for (const name of ['pairs', 'speak'])
    if (Array.isArray(copy[name])) {
      lists.push([name, copy[name] as unknown[]])
      copy[name] = []
    }
  let text = JSON.stringify(copy, null, 2).replace(/\[\s*(-?\d+(?:,\s*-?\d+)*)\s*\]/g, (_, n: string) => `[${n.split(/,\s*/).join(', ')}]`)
  for (const [name, entries] of lists)
    text = text.replace(`"${name}": []`, `"${name}": [\n${entries.map((e) => `    ${JSON.stringify(e)}`).join(',\n')}\n  ]`)
  fs.writeFileSync(TONES_FILE, text + '\n')
}

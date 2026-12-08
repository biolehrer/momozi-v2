// Zerlegung der Zeichen in Bausteine für die Inhaltsprüfung (scripts/content/data/zerlegung.json): aus dictionary.txt von
// Make Me a Hanzi (https://github.com/skishore/makemeahanzi, Lizenz LGPL 3.0 oder später, abgeleitet aus Unihan und
// cjklib), dasselbe Projekt, aus dem die Strichdaten von Hanzi Writer stammen. Übernommen werden nur die Zerlegungen
// (Ideographic Description Sequence, etwa „⿰亻尔“) der Zeichen aus den HSK-Wortlisten 1–6 und aller Bausteine, die
// darin vorkommen, damit sich eine Zerlegung bis in die Tiefe verfolgen lässt. Die Datei kommt nicht in die App.
//
// Aufruf: dictionary.txt in einen eigenen leeren Ordner laden, dann
//   npm run import-zerlegung -- <Pfad zu dictionary.txt>
import fs from 'node:fs'
import path from 'node:path'

const ROOT = path.resolve(import.meta.dirname, '..')
const OUT = path.join(ROOT, 'scripts/content/data/zerlegung.json')
const source = process.argv[2]
if (!source) {
  console.error('Aufruf: npm run import-zerlegung -- <Pfad zu dictionary.txt>')
  process.exit(1)
}

interface Entry {
  character: string
  decomposition?: string
}
const all = new Map<string, string>()
for (const line of fs.readFileSync(source, 'utf8').split('\n')) {
  if (!line.trim()) continue
  const e = JSON.parse(line) as Entry
  if (typeof e.character === 'string' && typeof e.decomposition === 'string') all.set(e.character, e.decomposition)
}

const wanted = new Set<string>()
for (let level = 1; level <= 6; level++) {
  const list = JSON.parse(fs.readFileSync(path.join(ROOT, `public/data/words/hsk${level}.json`), 'utf8')) as { words: { s: string }[] }
  for (const w of list.words) for (const ch of w.s) wanted.add(ch)
}
// Bausteine der Zerlegungen mitnehmen, bis nichts Neues mehr dazukommt
const out: Record<string, string> = {}
const todo = [...wanted]
while (todo.length) {
  const ch = todo.pop()!
  if (ch in out) continue
  const ids = all.get(ch)
  if (ids === undefined) continue
  out[ch] = ids
  for (const part of ids) if (all.has(part) && !(part in out)) todo.push(part)
}

const sorted = Object.fromEntries(Object.entries(out).sort(([a], [b]) => (a < b ? -1 : a > b ? 1 : 0)))
const file = {
  _source: 'Make Me a Hanzi, dictionary.txt (https://github.com/skishore/makemeahanzi), Feld decomposition',
  _license: 'GNU Lesser General Public License 3.0 oder später (LGPL-3.0-or-later), siehe zerlegung.LICENSE.md',
  chars: sorted,
}
fs.writeFileSync(OUT, JSON.stringify(file, null, 0).replace(/","/g, '",\n"') + '\n')
const missing = [...wanted].filter((ch) => !(ch in out))
console.log(`${Object.keys(sorted).length} Zeichen und Bausteine geschrieben, ohne Zerlegung: ${missing.length ? missing.join('') : 'keines'}`)

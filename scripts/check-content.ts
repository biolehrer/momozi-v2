// Inhaltsprüfung: wendet die Regeln aus scripts/content/rules.ts auf alle Inhaltsdateien an.
// Aufruf: npm run check:content   (Exit-Code 1, wenn etwas nicht stimmt)
//
// Jede Datei unter public/data/ und content/ muss von einer Prüfung erfasst sein. Wer eine neue Inhaltsart
// anlegt (Lektionen, Grammatik, Sätze), ergänzt hier im selben Pull Request die passende Prüfung.

import fs from 'node:fs'
import path from 'node:path'
import type { DictEntry, WordList, WordListInfo } from '../src/lib/types.ts'
import {
  buildReadings,
  checkDictFormat,
  checkSources,
  checkWordLists,
  uncoveredFiles,
  type Problems,
} from './content/rules.ts'

const ROOT = path.resolve(import.meta.dirname, '..')
const MAX_SHOWN = 100

function listFiles(dir: string): string[] {
  const abs = path.join(ROOT, dir)
  if (!fs.existsSync(abs)) return []
  return fs
    .readdirSync(abs, { recursive: true, withFileTypes: true })
    .filter((e) => e.isFile() && e.name !== '.DS_Store')
    .map((e) => path.relative(ROOT, path.join(e.parentPath, e.name)).split(path.sep).join('/'))
    .sort()
}

function readJson<T>(file: string): T {
  return JSON.parse(fs.readFileSync(path.join(ROOT, file), 'utf8')) as T
}

interface Section {
  name: string
  summary: string
  problems: Problems
}
const sections: Section[] = []

function section(name: string, run: () => { summary: string; problems: Problems }) {
  try {
    sections.push({ name, ...run() })
  } catch (e) {
    sections.push({ name, summary: '', problems: [`konnte nicht geprüft werden: ${(e as Error).message}`] })
  }
}

const files = [...listFiles('public/data'), ...listFiles('content')]

// Lesungen aus dem Wörterbuch (Plausibilitätsnetz) und von Hand geprüfte Ausnahmen
let dict: DictEntry[] = []
section('Wörterbuch (ungeprüft, nur Form)', () => {
  const raw = readJson<unknown>('public/data/dict.json')
  const problems = checkDictFormat(raw)
  if (!problems.length) dict = raw as DictEntry[]
  return { summary: `${dict.length.toLocaleString('de-DE')} Einträge`, problems }
})
const readings = buildReadings(dict)
const exceptions = new Set(
  Object.keys(readJson<Record<string, string>>('scripts/content/reading-exceptions.json')).filter((k) => !k.startsWith('_')),
)

section('HSK-Wortlisten', () => {
  const index = readJson<WordListInfo[]>('public/data/words/index.json')
  const lists = files
    .filter((f) => /^public\/data\/words\/hsk\d+\.json$/.test(f))
    .map((f) => ({ file: path.basename(f), list: readJson<WordList>(f) }))
  const count = lists.reduce((n, l) => n + (l.list.words?.length ?? 0), 0)
  return {
    summary: `${count.toLocaleString('de-DE')} Wörter in ${lists.length} Listen`,
    problems: checkWordLists(lists, index, readings, exceptions),
  }
})

section('Herkunft', () => ({ summary: 'sources.json', problems: checkSources(readJson('public/data/sources.json')) }))

section('Abdeckung', () => ({
  summary: `${files.length} Dateien`,
  problems: uncoveredFiles(files, [
    /^public\/data\/dict\.json$/,
    /^public\/data\/sources\.json$/,
    /^public\/data\/words\/index\.json$/,
    /^public\/data\/words\/hsk\d+\.json$/,
  ]),
}))

let total = 0
console.log('Inhaltsprüfung')
for (const s of sections) {
  const ok = !s.problems.length
  console.log(`  ${ok ? '✓' : '✗'} ${s.name}${s.summary ? `: ${s.summary}` : ''}`)
  for (const p of s.problems.slice(0, Math.max(0, MAX_SHOWN - total))) console.log(`      ${p}`)
  total += s.problems.length
}
if (total > MAX_SHOWN) console.log(`      … und ${total - MAX_SHOWN} weitere`)
if (total) {
  console.log(`\nNicht bestanden: ${total} Problem${total === 1 ? '' : 'e'}.`)
  process.exitCode = 1
} else console.log('\nBestanden.')

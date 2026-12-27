// Abgleich der Inhalte mit der Audiodatenbank (Regeln und Gründe: audio-rules.ts). Läuft nicht im CI, denn die
// Datenbank ist ein eigenes Repo; nach jedem Vertonungs-Durchgang und vor dem Abschluss einer Stufe laufen lassen:
//   node scripts/audio/check-audio.ts --audio ../momozi-audio            alle Stufen
//   node scripts/audio/check-audio.ts --audio ../momozi-audio --level 5  nur HSK 5
// Geprüft wird:
//   - Lernsätze (content/hskN/sentences.json) in beiden Stimmen (index.json, index-m.json),
//   - jede Zeile, die im Abschluss- oder Zwischentest gehört wird (Formen hear…), in der Hauptstimme,
//   - Zeilen von Geschichten, Gesprächen und Podcasts: vollständig, sobald der Text Aufnahmen hat,
//   - Wortzeiten aller Satzaufnahmen beider Stimmen (der Reihe nach, ohne Überlappung).
// Ausgabe je Befund eine Zeile; Rückgabewert 1, wenn etwas fehlt.
import fs from 'node:fs'
import path from 'node:path'
import { missing, textGaps, timeProblems, type IndexSentence, type Problems, type VoicedText } from './audio-rules.ts'

const ROOT = path.resolve(import.meta.dirname, '../..')
const args = process.argv.slice(2)
const opt = (name: string) => {
  const i = args.indexOf(name)
  return i >= 0 ? args[i + 1] : undefined
}
const audioDir = opt('--audio')
if (!audioDir) {
  console.error('Aufruf: node scripts/audio/check-audio.ts --audio <Ordner von momozi-audio> [--level N]')
  process.exit(2)
}
const only = opt('--level')

type Json = Record<string, unknown>
const read = (file: string): Json | undefined => (fs.existsSync(file) ? (JSON.parse(fs.readFileSync(file, 'utf8')) as Json) : undefined)
const index = (name: string) => (read(path.join(audioDir, name))?.sentences ?? {}) as Record<string, IndexSentence>
const main = index('index.json')
const male = index('index-m.json')
const inMain = (k: string) => !!main[k]
const inMale = (k: string) => !!male[k]

/** Zeilen, die ein Hör-Satz des Tests abspielt (wie heardLines in views/Exam.svelte): Ansage, Frage, Gesprächszeilen */
function heardIn(sets: unknown): string[] {
  const out: string[] = []
  const line = (l: unknown) => {
    const id = (l as { id?: unknown } | undefined)?.id
    if (typeof id === 'string') out.push(id)
  }
  for (const set of Array.isArray(sets) ? (sets as Json[]) : [])
    for (const it of [set.example, ...((set.items as unknown[]) ?? [])] as (Json | undefined)[]) {
      if (!it) continue
      line(it.say)
      line(it.ask)
      if (Array.isArray(it.lines)) it.lines.forEach(line)
    }
  return out
}

const problems: Problems = []
const levels = fs
  .readdirSync(path.join(ROOT, 'content'))
  .map((d) => /^hsk(\d+)$/.exec(d)?.[1])
  .filter((n): n is string => !!n && (!only || n === only))
  .sort((a, b) => Number(a) - Number(b))

for (const n of levels) {
  const dir = path.join(ROOT, 'content', `hsk${n}`)
  const sentences = ((read(path.join(dir, 'sentences.json'))?.sentences ?? []) as { id: string }[]).map((s) => s.id)
  problems.push(...missing(sentences, inMain, `HSK ${n}, Lernsatz ohne Frauenstimme`))
  problems.push(...missing(sentences, inMale, `HSK ${n}, Lernsatz ohne Männerstimme`))

  const texts: VoicedText[] = []
  for (const [file, key] of [
    ['stories.json', 'stories'],
    ['conversations.json', 'conversations'],
    ['podcasts.json', 'podcasts'],
  ] as const) {
    const list = (read(path.join(dir, file))?.[key] ?? []) as { id: string; lines?: { id?: string }[] }[]
    for (const t of list) texts.push({ id: t.id, lines: (t.lines ?? []).map((l) => l.id).filter((k): k is string => !!k) })
  }
  problems.push(...textGaps(texts, inMain).map((p) => `HSK ${n}, Text ${p}`))

  const exam = read(path.join(dir, 'exam.json')) ?? {}
  const heard = Object.entries(exam).flatMap(([form, sets]) => (form.startsWith('hear') ? heardIn(sets) : []))
  problems.push(...missing(heard, inMain, `HSK ${n}, Hörzeile im Test ohne Aufnahme`))
}

for (const [name, idx] of [
  ['Frauenstimme', main],
  ['Männerstimme', male],
] as const)
  for (const [k, s] of Object.entries(idx)) if (!only || k.startsWith(`h${only}-`)) problems.push(...timeProblems(k, s).map((p) => `Wortzeiten ${name}, ${p}`))

for (const p of problems) console.log(p)
console.log(problems.length ? `${problems.length} Befunde` : 'Alles vertont, Wortzeiten in Ordnung')
process.exit(problems.length ? 1 : 0)

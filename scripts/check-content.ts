// Inhaltsprüfung: wendet die Regeln aus scripts/content/rules.ts auf alle Inhaltsdateien an.
// Aufruf: npm run check:content   (Exit-Code 1, wenn etwas nicht stimmt)
//
// Jede Datei unter public/data/ und content/ muss von einer Prüfung erfasst sein. Wer eine neue Inhaltsart
// anlegt (Lektionen, Grammatik, Sätze), ergänzt hier im selben Pull Request die passende Prüfung.

import fs from 'node:fs'
import path from 'node:path'
import { buildPath, isReviewed, type LessonFile, type Sentence } from '../src/lib/content.ts'
import { wordKey, type DictEntry, type Word, type WordList, type WordListInfo } from '../src/lib/types.ts'
import { DERIVED_STROKES } from '../src/lib/zeichen/derived-strokes.ts'
import { checkAussprache } from './content/aussprache-rules.ts'
import { checkBausteinInfo } from './content/baustein-rules.ts'
import { checkComplete } from './content/ergaenzen-rules.ts'
import { checkCourse, type LevelFiles } from './content/course-rules.ts'
import { checkLevelIds, LEVEL_ID_FILES } from './content/level-id-rules.ts'
import { checkMomo } from './content/momo-rules.ts'
import { checkTimeOrders } from './content/order-rules.ts'
import { ORDER_EXCEPTIONS } from '../src/lib/lesson/order-exceptions.ts'
import { acceptedOrders } from '../src/lib/lesson/time-order.ts'
import { checkWordParts } from './content/parts-rules.ts'
import { checkInfer } from './content/infer-rules.ts'
import { checkUsageAcrossLevels, checkWordUsage } from './content/usage-rules.ts'
import { checkWordSenses } from './content/sense-rules.ts'
import { checkWordExamples, examplesReader } from './content/example-rules.ts'
import { usageIndex, type WordUsageFile } from '../src/lib/word-usage.ts'
import { checkWordMeanings } from './content/meaning-rules.ts'
import { checkPinyin } from './content/pinyin-rules.ts'
import { checkParenPinyinIn } from './content/paren-pinyin-rules.ts'
import { checkPlansParallel, courseIndex, type CourseFiles } from './content/plan-rules.ts'
import { checkGrammarPractice } from './content/practice-rules.ts'
import { checkRecap, type RecapLessons } from './content/recap-rules.ts'
import { checkReuse, type ReuseLevel } from './content/reuse-rules.ts'
import { checkSoundTemplates } from './content/speech-rules.ts'
import { checkStrokes } from './content/stroke-rules.ts'
import { checkTones } from './content/tone-rules.ts'
import { checkZeichenNodes } from './content/zeichen-rules.ts'
import { Zerlegung } from './content/zerlegung.ts'
import { zhReader } from '../src/lib/zh-text.ts'
import { WordsWithForms } from '../src/lib/word-forms.ts'
import { applyMeanings, type WordMeaningsFile } from '../src/lib/word-meanings.ts'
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
  /** Hinweise, die die Prüfung nicht scheitern lassen */
  notes?: string[]
}
const sections: Section[] = []

// Fortschritt sofort (stderr), das Ergebnis gesammelt am Ende: Die ganze Prüfung dauert einige Minuten, und ohne
// Zwischenstand sieht ein langer Lauf aus wie ein hängender.
const started = performance.now()
function progress(name: string, since: number) {
  const s = (performance.now() - since) / 1000
  const total = Math.round((performance.now() - started) / 1000)
  process.stderr.write(`  … ${name}${s >= 1 ? ` (${Math.round(s)} s)` : ''}, bisher ${total} s\n`)
}

function section(name: string, run: () => { summary: string; problems: Problems; notes?: string[] }) {
  const since = performance.now()
  try {
    sections.push({ name, ...run() })
  } catch (e) {
    sections.push({ name, summary: '', problems: [`konnte nicht geprüft werden: ${(e as Error).message}`] })
  }
  progress(name, since)
}

async function sectionAsync(name: string, run: () => Promise<{ summary: string; problems: Problems; notes?: string[] }>) {
  const since = performance.now()
  try {
    sections.push({ name, ...(await run()) })
  } catch (e) {
    sections.push({ name, summary: '', problems: [`konnte nicht geprüft werden: ${(e as Error).message}`] })
  }
  progress(name, since)
}

/** Heutiges Datum in Deutschland (JJJJ-MM-TT), damit ein Prüfvermerk von heute auch im CI (UTC) gilt */
const today = new Intl.DateTimeFormat('sv-SE', { timeZone: 'Europe/Berlin' }).format(new Date())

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

// Wörter der HSK-Listen für die Prüfungen der Lerninhalte, mit den geschärften Bedeutungen (content/hskN/word-meanings.json,
// src/lib/word-meanings.ts) wie in der App
const hsk = new Map<string, { word: Word; level: number }>()
for (const f of files.filter((f) => /^public\/data\/words\/hsk\d+\.json$/.test(f))) {
  const list = readJson<WordList>(f)
  const raw = new Map((list.words ?? []).map((w) => [`${w.s}|${w.n}`, w]))
  const fixFile = `content/hsk${list.level}/word-meanings.json`
  const fixes = files.includes(fixFile) ? readJson<WordMeaningsFile>(fixFile) : undefined
  if (fixes) section(`Geschärfte Bedeutungen HSK ${list.level}`, () => checkWordMeanings(fixFile, fixes, raw, today))
  const fixed = fixes && isReviewed(fixes.reviewed, today) ? fixes.meanings : undefined
  for (const word of applyMeanings(list.words ?? [], fixed)) hsk.set(wordKey(word), { word, level: list.level })
}
const EXTRA = 'content/extra-words.json'
/** Ausnahmen von der Grenze für Zusatzwörter je Lektion (nur mit Freigabe des Nutzers) */
const EXTRA_EXCEPTIONS = 'scripts/content/extra-exceptions.json'

/** Strichdaten (hanzi-writer-data): für „Zeichen üben“ und die gezeichneten Bausteine */
const STROKE_DIR = path.join(ROOT, 'node_modules/hanzi-writer-data')

/** Zerlegung der Zeichen in Bausteine (Make Me a Hanzi, neu laden mit `npm run import-zerlegung`) */
const zerlegung = () => new Zerlegung(readJson<{ chars: Record<string, string> }>('scripts/content/data/zerlegung.json').chars)

// Lernpfad (Datenmodell: src/lib/content.ts, Regeln: scripts/content/course-rules.ts), mit Geschichten, Gesprächen,
// Podcasts und den Aufgaben des Abschlusstests im HSK-Format (scripts/content/exam-rules.ts)
section('Lernpfad: Lektionen, Sätze, Grammatik, Zusatzwörter', () => {
  const levels = new Map<number, LevelFiles>()
  for (const f of files) {
    const m = f.match(/^content\/hsk(\d+)\/(lessons|sentences|grammar|stories|conversations|podcasts|exam|bausteine)\.json$/)
    if (!m) continue
    const level = Number(m[1])
    const entry = levels.get(level) ?? { level }
    entry[m[2] as Exclude<keyof LevelFiles, 'level'>] = { file: f, data: readJson(f) }
    levels.set(level, entry)
  }
  const extra = files.includes(EXTRA) ? { file: EXTRA, data: readJson(EXTRA) } : undefined
  const extraExceptions = fs.existsSync(path.join(ROOT, EXTRA_EXCEPTIONS))
    ? { file: EXTRA_EXCEPTIONS, data: readJson(EXTRA_EXCEPTIONS) }
    : undefined
  if (!levels.size && !extra) return { summary: 'noch keine Lerninhalte', problems: [] }
  return checkCourse({ levels: [...levels.values()], extra, extraExceptions, hsk, readings, exceptions, today, zerlegung: zerlegung() })
})

// Seite „Bausteine“ unter „Zeichen üben“: Grundform, Stelle und Merksatz je Baustein, für alle Stufen (Typen:
// BausteinInfoFile in src/lib/content.ts, Regeln: checkBausteinInfo in scripts/content/baustein-rules.ts)
const BAUSTEIN_INFO = 'content/bausteine.json'
if (files.includes(BAUSTEIN_INFO))
  section('Bausteine (Seite unter „Zeichen üben“)', () => {
    const parts = new Map<string, number>()
    const cards = new Map<string, Set<string>>()
    for (const f of files.filter((f) => /^content\/hsk\d+\/bausteine\.json$/.test(f))) {
      const level = Number(f.match(/hsk(\d+)/)![1])
      for (const b of readJson<{ bausteine?: { part?: string; chars?: unknown; known?: unknown }[] }>(f).bausteine ?? []) {
        if (typeof b.part !== 'string') continue
        if (!(parts.get(b.part)! <= level)) parts.set(b.part, level)
        const chars = [b.chars, b.known].flatMap((l) => (Array.isArray(l) ? l.filter((c): c is string => typeof c === 'string') : []))
        cards.set(b.part, new Set([...(cards.get(b.part) ?? []), ...chars]))
      }
    }
    const words = courseWords()
    const sentences = files
      .filter((x) => /^content\/hsk\d+\/sentences\.json$/.test(x))
      .flatMap((x) => readJson<{ sentences?: Sentence[] }>(x).sentences ?? [])
    const extra = files.includes(EXTRA) ? (readJson<{ words?: Word[] }>(EXTRA).words ?? []) : []
    const extraKeys = new Set(extra.map((w) => wordKey(w)))
    const readerFor = (level: number) =>
      zhReader(words, (k) => extraKeys.has(k) || (hsk.get(k)?.level ?? Infinity) <= level, sentences, (k) => extraKeys.has(k))
    const hasStrokes = (c: string) => fs.existsSync(path.join(STROKE_DIR, `${DERIVED_STROKES[c] ?? c}.json`))
    const r = checkBausteinInfo(BAUSTEIN_INFO, readJson(BAUSTEIN_INFO), {
      parts,
      readings,
      exceptions,
      readerFor,
      hasStrokes,
      cards,
      zerlegung: zerlegung(),
      today,
    })
    return { summary: `${r.count} Bausteine`, problems: r.problems }
  })

// Zeichen ergänzen: halbe Zeichen mit fehlendem Baustein (Typen: CompleteFile in src/lib/content.ts, Regeln:
// scripts/content/ergaenzen-rules.ts)
for (const f of files.filter((f) => /^content\/hsk\d+\/ergaenzen\.json$/.test(f)))
  section(`Zeichen ergänzen ${f.split('/')[1].toUpperCase()}`, () => {
    const level = Number(f.match(/hsk(\d+)/)![1])
    const parts = new Map<string, number>()
    for (const b of files.filter((x) => /^content\/hsk\d+\/bausteine\.json$/.test(x))) {
      const n = Number(b.match(/hsk(\d+)/)![1])
      for (const x of readJson<{ bausteine?: { part?: string }[] }>(b).bausteine ?? [])
        if (typeof x.part === 'string' && !(parts.get(x.part)! <= n)) parts.set(x.part, n)
    }
    const noMeaning = new Map<string, Set<string>>()
    if (files.includes(BAUSTEIN_INFO))
      for (const b of readJson<{ bausteine?: { part?: string; noMeaning?: string[] }[] }>(BAUSTEIN_INFO).bausteine ?? [])
        if (typeof b.part === 'string') noMeaning.set(b.part, new Set(b.noMeaning ?? []))
    const chars = new Set<string>()
    const singles = new Set<string>()
    for (const { word, level: l } of hsk.values()) {
      if (l <= level) for (const c of word.s) chars.add(c)
      if ([...word.s].length === 1) singles.add(word.s)
    }
    const strokes = (c: string) => {
      const file = path.join(STROKE_DIR, `${DERIVED_STROKES[c] ?? c}.json`)
      if (!fs.existsSync(file)) return undefined
      const d = JSON.parse(fs.readFileSync(file, 'utf8')) as { strokes: string[]; radStrokes?: number[] }
      // abgeleitete Bausteine (⻊ aus 跑): nur die Striche des Radikals
      return DERIVED_STROKES[c] ? (d.radStrokes?.length ?? 0) : d.strokes.length
    }
    const r = checkComplete(f, readJson(f), level, { chars, singles, parts, noMeaning, strokes, zerlegung: zerlegung(), today })
    return { summary: `${r.count} Aufgaben`, problems: r.problems }
  })

// Wortstellung beim Satzbau (Regeln: scripts/content/order-rules.ts): Wo Zeitangabe und Subjekt die Plätze tauschen
// können, nimmt die App beide Stellungen an, außer src/lib/lesson/order-exceptions.ts begründet, warum nicht
section('Satzbau: Zeitangabe vor oder nach dem Subjekt', () => {
  const sentences = files
    .filter((f) => /^content\/hsk\d+\/sentences\.json$/.test(f))
    .flatMap((f) => readJson<{ sentences?: Sentence[] }>(f).sentences ?? [])
  const extra = files.includes(EXTRA) ? (readJson<{ words?: { s?: string; k?: string }[] }>(EXTRA).words ?? []) : []
  const names = new Set(extra.filter((w) => w.k === 'name').map((w) => w.s))
  const isName = (h: string) => names.has(h)
  const problems = checkTimeOrders(sentences, isName, ORDER_EXCEPTIONS)
  const withOrder = sentences.filter((s) => s.alt?.length || acceptedOrders(s, isName).length).length
  return { summary: `${sentences.length} Sätze, ${withOrder} mit weiterer Wortstellung`, problems }
})

// Satzbau in jeder Runde (Regeln: scripts/content/plan-rules.ts): die Planung der App mit den echten Lerninhalten
// (auf mehrere Worker verteilt, sonst der weitaus längste Teil der Prüfung)
await sectionAsync('Satzbau in den Runden', async () => {
  const levels: CourseFiles['levels'][number][] = []
  for (const f of files) {
    const m = f.match(/^content\/hsk(\d+)\/lessons\.json$/)
    if (!m) continue
    const dir = `content/hsk${m[1]}`
    const opt = <T>(name: string) => (files.includes(`${dir}/${name}.json`) ? readJson<T>(`${dir}/${name}.json`) : undefined)
    levels.push({ lessons: readJson(f), sentences: opt('sentences'), grammar: opt('grammar'), practice: opt('grammar-practice'), usage: opt('word-usage') })
  }
  if (!levels.length) return { summary: 'noch keine Lektionen', problems: [] }
  return checkPlansParallel({ hsk, extra: files.includes(EXTRA) ? readJson(EXTRA) : undefined, levels })
})

// Weitere Übungssätze je Grammatikregel für „Üben“ → Grammatik (Typen: GrammarPracticeFile in src/lib/content.ts,
// Regeln: scripts/content/practice-rules.ts), gegen den Lernpfad, wie die App ihn lädt
for (const f of files.filter((f) => /^content\/hsk\d+\/grammar-practice\.json$/.test(f)))
  section(`Grammatik üben: weitere Sätze ${f.split('/')[1].toUpperCase()}`, () => {
    const lessons = files.filter((x) => /^content\/hsk\d+\/lessons\.json$/.test(x))
    const opt = <T>(name: string) => (files.includes(name) ? readJson<T>(name) : undefined)
    const c = courseIndex({
      hsk,
      extra: opt(EXTRA),
      levels: lessons.map((l) => {
        const dir = path.dirname(l)
        return { lessons: readJson(l), sentences: opt(`${dir}/sentences.json`), grammar: opt(`${dir}/grammar.json`) }
      }),
    })
    return checkGrammarPractice(f, readJson(f), { level: Number(f.match(/hsk(\d+)/)![1]), path: c.path, sentences: c.sentences, grammar: c.grammar, today })
  })

/** Wörter der HSK-Listen und Zusatzwörter mit ihren Formen (Verdopplungen, Stücke getrennter Wörter); ob die Zusatzwörter selbst stimmen, prüft der Abschnitt Lernpfad */
function courseWords(): WordsWithForms {
  const words = new WordsWithForms()
  for (const [k, { word }] of hsk) words.set(k, word)
  if (files.includes(EXTRA)) {
    const extra = readJson<{ words?: unknown }>(EXTRA).words
    for (const w of Array.isArray(extra) ? (extra as Word[]) : []) if (typeof w?.s === 'string' && typeof w?.n === 'string') words.set(wordKey(w), w)
  }
  return words
}

// Zerlegung von Wörtern für die Karte „Neues Wort“ (Typen: WordPartsFile in src/lib/content.ts, Regeln:
// scripts/content/parts-rules.ts)
for (const f of files.filter((f) => /^content\/hsk\d+\/word-parts\.json$/.test(f)))
  section(`Zerlegung ${f.split('/')[1].toUpperCase()}`, () => checkWordParts(f, readJson(f), { words: courseWords(), today }))

// Wörter erschließen: Wörter aus bekannten Zeichen, deren Bedeutung man vor der Karte „Neues Wort“ rät (Typen: InferFile
// in src/lib/content.ts, Regeln: scripts/content/infer-rules.ts), gegen den Lernpfad, wie die App ihn lädt
for (const f of files.filter((f) => /^content\/hsk\d+\/erschliessen\.json$/.test(f)))
  section(`Wörter erschließen ${f.split('/')[1].toUpperCase()}`, () => {
    const lessons = files.filter((x) => /^content\/hsk\d+\/lessons\.json$/.test(x)).map((x) => readJson<LessonFile>(x))
    const extra = files.includes(EXTRA) ? (readJson<{ words?: (Word & { k?: string })[] }>(EXTRA).words ?? []) : []
    const parts = new Map(
      files
        .filter((x) => /^content\/hsk\d+\/word-parts\.json$/.test(x))
        .flatMap((x) => Object.entries(readJson<{ words?: Record<string, [string, string][]> }>(x).words ?? {})),
    )
    return checkInfer(f, readJson(f), {
      words: courseWords(),
      names: new Set(extra.filter((w) => w.k === 'name').map((w) => wordKey(w))),
      levelOf: (k) => hsk.get(k)?.level,
      path: buildPath(lessons),
      parts,
      today,
    })
  })

// Gebrauch von Wörtern und Wortgruppen mit gleicher deutscher Bedeutung für die Karte „Neues Wort“ (Typen und Anzeige:
// src/lib/word-usage.ts, Regeln: scripts/content/usage-rules.ts), gegen den Lernpfad, wie die App ihn lädt
for (const f of files.filter((f) => /^content\/hsk\d+\/word-usage\.json$/.test(f)))
  section(`Gebrauch und Wortgruppen ${f.split('/')[1].toUpperCase()}`, () => {
    const level = Number(f.match(/hsk(\d+)/)![1])
    const words = courseWords()
    const lessons = files.filter((x) => /^content\/hsk\d+\/lessons\.json$/.test(x)).map((x) => readJson<LessonFile>(x))
    const sentences = files
      .filter((x) => /^content\/hsk\d+\/sentences\.json$/.test(x))
      .flatMap((x) => readJson<{ sentences?: Sentence[] }>(x).sentences ?? [])
    const extra = files.includes(EXTRA) ? (readJson<{ words?: (Word & { k?: string })[] }>(EXTRA).words ?? []) : []
    const extraKeys = new Set(extra.map((w) => wordKey(w)))
    const names = new Set(extra.filter((w) => w.k === 'name').map((w) => wordKey(w)))
    const reader = zhReader(words, (k) => extraKeys.has(k) || (hsk.get(k)?.level ?? Infinity) <= level, sentences, (k) => extraKeys.has(k))
    return checkWordUsage(f, readJson(f), { words, names, path: buildPath(lessons), reader, today })
  })

// Bedeutungen eines Wortes mit Beispielsätzen (senses in word-usage.json; Auswahl: src/lib/word-examples.ts, Regeln:
// scripts/content/sense-rules.ts), gegen die Lernsätze und Grammatikregeln aller Stufen
for (const f of files.filter((f) => /^content\/hsk\d+\/word-usage\.json$/.test(f)))
  section(`Bedeutungen mit Beispielen ${f.split('/')[1].toUpperCase()}`, () => {
    const all = (name: string) => files.filter((x) => new RegExp(`^content/hsk\\d+/${name}\\.json$`).test(x))
    const words = courseWords()
    const sentences = all('sentences').flatMap((x) => readJson<{ sentences?: Sentence[] }>(x).sentences ?? [])
    const rules = new Map<string, string[]>()
    for (const x of all('grammar')) for (const r of readJson<{ grammar?: { id: string; examples?: string[] }[] }>(x).grammar ?? []) rules.set(r.id, [...(r.examples ?? [])])
    for (const x of all('grammar-practice'))
      for (const e of readJson<{ practice?: { grammar: string; sentences: string[] }[] }>(x).practice ?? []) rules.get(e.grammar)?.push(...e.sentences)
    const extra = files.includes(EXTRA) ? (readJson<{ words?: (Word & { k?: string })[] }>(EXTRA).words ?? []) : []
    const extraKeys = new Set(extra.map((w) => wordKey(w)))
    const readers = new Map<number, ReturnType<typeof zhReader>>()
    const readerFor = (level: number) => {
      let r = readers.get(level)
      if (!r) readers.set(level, (r = zhReader(words, (k) => extraKeys.has(k) || (hsk.get(k)?.level ?? Infinity) <= level, sentences, (k) => extraKeys.has(k))))
      return r
    }
    const first = new Map<string, number>()
    for (const x of files.filter((x) => /^public\/data\/words\/hsk\d+\.json$/.test(x))) {
      const list = readJson<WordList>(x)
      for (const w of list.words ?? []) if ((first.get(wordKey(w)) ?? Infinity) > list.level) first.set(wordKey(w), list.level)
    }
    const problems = checkWordSenses(f, readJson(f), { words, levelOf: (k) => first.get(k), sentences: new Map(sentences.map((s) => [s.id, s])), rules, readerFor })
    const n = Object.keys(readJson<{ senses?: object }>(f).senses ?? {}).length
    return { summary: `${n} Wörter mit Bedeutungen`, problems }
  })

// Beispielsätze von Hand zu jedem Wort für die Karte „Neues Wort“ (Typen und Anzeige: src/lib/word-examples.ts, Regeln:
// scripts/content/example-rules.ts), gegen den Lernpfad und die Gebrauchszeilen, wie die App sie lädt
for (const f of files.filter((f) => /^content\/hsk\d+\/word-examples\.json$/.test(f)))
  section(`Beispielsätze ${f.split('/')[1].toUpperCase()}`, () => {
    const level = Number(f.match(/hsk(\d+)/)![1])
    const words = courseWords()
    const lessons = files.filter((x) => /^content\/hsk\d+\/lessons\.json$/.test(x)).map((x) => readJson<LessonFile>(x))
    const sentences = files
      .filter((x) => /^content\/hsk\d+\/sentences\.json$/.test(x))
      .flatMap((x) => readJson<{ sentences?: Sentence[] }>(x).sentences ?? [])
    const extra = files.includes(EXTRA) ? (readJson<{ words?: (Word & { k?: string })[] }>(EXTRA).words ?? []) : []
    const extraKeys = new Set(extra.map((w) => wordKey(w)))
    const usage = usageIndex(files.filter((x) => /^content\/hsk\d+\/word-usage\.json$/.test(x)).map((x) => readJson<WordUsageFile>(x)))
    return checkWordExamples(f, readJson(f), {
      words,
      names: new Set(extra.filter((w) => w.k === 'name').map((w) => wordKey(w))),
      path: buildPath(lessons),
      sentences: new Map(sentences.map((s) => [s.id, s])),
      usage,
      readerFor: examplesReader(words, (k) => extraKeys.has(k) || (hsk.get(k)?.level ?? Infinity) <= level, sentences, (k) => extraKeys.has(k)),
      today,
    })
  })

// Dieselben Dateien über alle Stufen: Gruppen-IDs und Gebrauchszeilen nur einmal (die App legt sie zusammen)
{
  const usageFiles = files.filter((f) => /^content\/hsk\d+\/word-usage\.json$/.test(f))
  if (usageFiles.length > 1)
    section('Gebrauch und Wortgruppen über alle Stufen', () => checkUsageAcrossLevels(usageFiles.map((file) => ({ file, data: readJson(file) }))))
}

// Bereich „Töne“ (Typen: src/lib/tones/tones.ts, Regeln: scripts/content/tone-rules.ts). Beispiele aus den HSK-Listen und
// Zusatzwörtern.
const TONES = 'content/toene.json'
if (files.includes(TONES)) section('Töne', () => checkTones(TONES, readJson(TONES), courseWords(), today))

// Bereich „Pinyin üben“ (Typen: src/lib/pinyin/pinyin-course.ts, Regeln: scripts/content/pinyin-rules.ts): Etappen mit
// Aussprachehilfen und Hörübungen; alle Silben aus der Silbentabelle (src/lib/pinyin/pinyin-table.ts)
const PINYIN = 'content/pinyin.json'
if (files.includes(PINYIN)) section('Pinyin', () => checkPinyin(PINYIN, readJson(PINYIN), today))

// Erklärkarte des Knotens „Aussprache“ vor Lektion 1 (Typen: src/lib/aussprache.ts, Regeln:
// scripts/content/aussprache-rules.ts): kurz, Silben zum Anhören aus der Silbentabelle, die vier Töne an einer Silbe
const AUSSPRACHE = 'content/aussprache.json'
if (files.includes(AUSSPRACHE)) section('Aussprache (Knoten vor Lektion 1)', () => checkAussprache(AUSSPRACHE, readJson(AUSSPRACHE), today))

// Momos Hinweise (Auslöser und Typen: src/lib/momo/hints.ts, Regeln: scripts/content/momo-rules.ts). Chinesisch darin
// aus den HSK-Listen und Zusatzwörtern; {lektion:…} nur mit Grammatikpunkten, die eine Lektion einführt.
const MOMO = 'content/momo.json'
if (files.includes(MOMO))
  section('Momos Hinweise', () => {
    const lessonGrammar = new Set<string>()
    for (const f of files.filter((f) => /^content\/hsk\d+\/lessons\.json$/.test(f))) {
      const file = readJson<{ units?: { lessons?: { kind?: string; grammar?: unknown }[] }[] }>(f)
      for (const u of file.units ?? [])
        for (const l of u.lessons ?? []) if (l.kind === 'neu' && Array.isArray(l.grammar)) for (const g of l.grammar) lessonGrammar.add(String(g))
    }
    return checkMomo(MOMO, readJson(MOMO), { words: courseWords(), lessonGrammar, today })
  })

// Lautvorlagen der Sprechübung (Format: TemplateFile in src/lib/speech/sound.ts, Regeln: scripts/content/speech-rules.ts)
const SOUND_TEMPLATES = 'public/data/speech/silben.json'
if (files.includes(SOUND_TEMPLATES))
  section('Lautvorlagen (Sprechübung)', () => checkSoundTemplates(SOUND_TEMPLATES, readJson(SOUND_TEMPLATES), readings, exceptions))

// Pinyin in Klammern in Erklärtexten („高考 (gāokǎo)“): passt zu den Zeichen, Wörter zusammen, Grundform der Töne
// (Regeln: scripts/content/paren-pinyin-rules.ts, getrennte Wörter mit Grund: scripts/content/paren-pinyin-apart.json)
section('Pinyin in Klammern', () => {
  const words = new Set([...hsk.values()].map((h) => h.word.s).filter((s) => [...s].length > 1))
  if (files.includes(EXTRA)) for (const w of readJson<{ words?: Word[] }>(EXTRA).words ?? []) if ([...w.s].length > 1) words.add(w.s)
  const apart = new Set(Object.keys(readJson<Record<string, string>>('scripts/content/paren-pinyin-apart.json')).filter((k) => !k.startsWith('_')))
  const content = files.filter((f) => /^content\/.+\.json$/.test(f))
  return {
    summary: `${content.length} Dateien`,
    problems: content.flatMap((f) => checkParenPinyinIn(f, readJson(f), { readings, exceptions, words, apart })),
  }
})

// IDs je Stufe (Regel: scripts/content/level-id-rules.ts): alles in content/hskN/ beginnt mit hN-
section('IDs der Stufen', () => {
  const levels = new Map<number, { file: string; data: unknown }[]>()
  const kinds: readonly string[] = LEVEL_ID_FILES
  for (const f of files) {
    const m = f.match(/^content\/hsk(\d+)\/([a-z-]+)\.json$/)
    if (!m || !kinds.includes(m[2])) continue
    const list = levels.get(Number(m[1])) ?? []
    list.push({ file: f, data: readJson(f) })
    levels.set(Number(m[1]), list)
  }
  let count = 0
  const problems: Problems = []
  for (const [level, list] of [...levels].sort((a, b) => a[0] - b[0])) {
    const r = checkLevelIds(level, list)
    count += r.count
    problems.push(...r.problems)
  }
  return { summary: `${count} IDs in ${levels.size} Stufen`, problems }
})
// Strichdaten für „Zeichen üben“ (Regeln: scripts/content/stroke-rules.ts): für jedes Zeichen in `write` der Lektionen;
// fehlende bei den übrigen Wörtern der Listen nur als Hinweis
section('Strichdaten (Zeichen üben)', () => {
  if (!fs.existsSync(STROKE_DIR)) return { summary: '', problems: ['Paket hanzi-writer-data fehlt (npm install)'] }
  const write: { where: string; keys: string[] }[] = []
  for (const f of files.filter((f) => /^content\/hsk\d+\/lessons\.json$/.test(f))) {
    const file = readJson<{ units?: { lessons?: { id?: string; write?: unknown }[] }[] }>(f)
    for (const u of file.units ?? [])
      for (const l of u.lessons ?? [])
        if (Array.isArray(l.write)) write.push({ where: `${f} ${l.id ?? '?'}`, keys: l.write.map(String) })
  }
  return checkStrokes({ write, words: courseWords().keys(), has: (c) => fs.existsSync(path.join(STROKE_DIR, `${c}.json`)) })
})

// Zeichen-Knoten im Lernpfad (Regeln: scripts/content/zeichen-rules.ts): Jedes Wort aus `write` der Lektionen kommt in
// einem Knoten dran, der Test einer Einheit nennt nur Wörter ihrer Lektionen
section('Zeichen-Knoten im Lernpfad', () => {
  const lessons = files.filter((f) => /^content\/hsk\d+\/lessons\.json$/.test(f)).map((f) => readJson<LessonFile>(f))
  return lessons.length ? checkZeichenNodes(lessons) : { summary: 'noch keine Lektionen', problems: [] }
})

// Abschluss einer Einheit: Zeichen, das Momo schreibt, und „Das kannst du jetzt“ (Typen: RecapFile in src/lib/content.ts,
// Regeln: scripts/content/recap-rules.ts). Wörter früherer Stufen zählen als gelernt.
for (const f of files.filter((f) => /^content\/hsk\d+\/recap\.json$/.test(f)))
  section(`Abschluss der Einheiten ${f.split('/')[1].toUpperCase()}`, () => {
    const level = Number(f.match(/hsk(\d+)/)![1])
    const lessonsOf = (n: number) => {
      const file = `content/hsk${n}/lessons.json`
      return files.includes(file) ? readJson<RecapLessons>(file) : { units: [] }
    }
    const earlier = new Set<string>()
    for (let n = 1; n < level; n++)
      for (const u of lessonsOf(n).units ?? [])
        for (const l of u.lessons ?? []) for (const w of [l.words, l.extra].flat()) if (typeof w === 'string') earlier.add(w)
    return checkRecap(f, readJson(f), {
      lessons: lessonsOf(level),
      earlier,
      words: courseWords(),
      hasStrokes: (c) => fs.existsSync(path.join(STROKE_DIR, `${c}.json`)),
      today,
    })
  })

// Wiederholen und Steigern innerhalb einer fertigen Stufe (Regeln: scripts/content/reuse-rules.ts): neue Wörter und
// Regeln kommen wieder, die Stufe davor bleibt im Gebrauch, Texte werden länger; Pflicht ab HSK 4, davor Hinweise
section('Wiederholen und Steigern je Stufe', () => {
  const levels: ReuseLevel[] = []
  for (const f of files) {
    const m = f.match(/^content\/hsk(\d+)\/lessons\.json$/)
    if (!m) continue
    const dir = `content/hsk${m[1]}`
    const list = <T,>(name: string, key: string): T[] =>
      files.includes(`${dir}/${name}.json`) ? (readJson<Record<string, T[]>>(`${dir}/${name}.json`)[key] ?? []) : []
    levels.push({
      level: Number(m[1]),
      units: readJson<{ units: ReuseLevel['units'] }>(f).units,
      sentences: list('sentences', 'sentences'),
      grammar: list('grammar', 'grammar'),
      stories: list('stories', 'stories'),
      conversations: list('conversations', 'conversations'),
      podcasts: list('podcasts', 'podcasts'),
    })
  }
  return checkReuse(levels)
})

section('Abdeckung', () => ({
  summary: `${files.length} Dateien`,
  problems: uncoveredFiles(files, [
    /^public\/data\/dict\.json$/,
    /^public\/data\/sources\.json$/,
    /^public\/data\/words\/index\.json$/,
    /^public\/data\/words\/hsk\d+\.json$/,
    /^content\/hsk\d+\/(lessons|sentences|grammar|grammar-practice|stories|conversations|podcasts|exam|word-parts|word-usage|word-examples|word-meanings|recap|bausteine|ergaenzen|erschliessen)\.json$/,
    /^content\/extra-words\.json$/,
    /^content\/toene\.json$/,
    /^content\/pinyin\.json$/,
    /^content\/aussprache\.json$/,
    /^content\/momo\.json$/,
    /^content\/bausteine\.json$/,
    /^public\/data\/speech\/silben\.json$/,
  ]),
}))

let total = 0
console.log('Inhaltsprüfung')
for (const s of sections) {
  const ok = !s.problems.length
  console.log(`  ${ok ? '✓' : '✗'} ${s.name}${s.summary ? `: ${s.summary}` : ''}`)
  for (const p of s.problems.slice(0, Math.max(0, MAX_SHOWN - total))) console.log(`      ${p}`)
  for (const n of s.notes ?? []) console.log(`      Hinweis: ${n}`)
  total += s.problems.length
}
if (total > MAX_SHOWN) console.log(`      … und ${total - MAX_SHOWN} weitere`)
if (total) {
  console.log(`\nNicht bestanden: ${total} Problem${total === 1 ? '' : 'e'}.`)
  process.exitCode = 1
} else console.log('\nBestanden.')

// Kleine Teststufe (scripts/teststufe/hsk2/): zwei Einheiten HSK 2 mit wenigen Lektionen, Grammatik und Abschluss, damit
// sich der Pfad mit zwei Stufen prüfen lässt, bevor echte HSK-2-Inhalte kommen; dazu ein Abschlusstest im Aufbau von
// HSK 2 (exam.json: je Teil die nötigen Sätze, die Formen aus HSK 1 mit Sätzen aus dessen Abschlusstest, Gespräch und
// Frage sowie Schreiben neu, nur mit Wörtern und Zeichen aus HSK 1) und zwei Bausteinen (bausteine.json). Sie kommt nie in die App; nur der
// Entwicklungsserver lädt sie auf Wunsch (`npm run dev -- --mode teststufe`, src/lib/course.svelte.ts).
// Dieser Test schickt sie zusammen mit dem echten HSK 1 durch dieselben Regeln wie die Inhaltsprüfung.
import fs from 'node:fs'
import path from 'node:path'
import { describe, expect, it } from 'vitest'
import type { LessonFile } from '../../src/lib/content.ts'
import type { DictEntry, Word, WordList } from '../../src/lib/types.ts'
import { wordKey } from '../../src/lib/types.ts'
import { WordsWithForms } from '../../src/lib/word-forms.ts'
import { checkCourse, type LevelFiles } from '../content/course-rules.ts'
import { checkRecap, type RecapLessons } from '../content/recap-rules.ts'
import { buildReadings } from '../content/rules.ts'
import { checkZeichenNodes } from '../content/zeichen-rules.ts'
import { Zerlegung } from '../content/zerlegung.ts'

const ROOT = path.resolve(import.meta.dirname, '../..')
const read = <T>(file: string): T => JSON.parse(fs.readFileSync(path.join(ROOT, file), 'utf8')) as T
const opt = <T>(file: string): T | undefined => (fs.existsSync(path.join(ROOT, file)) ? read<T>(file) : undefined)
// heute wie in check-content.ts: Prüfvermerke von heute sind gültig
const TODAY = new Intl.DateTimeFormat('sv-SE', { timeZone: 'Europe/Berlin' }).format(new Date())
const PROBE = 'scripts/teststufe/hsk2'

const hsk = new Map<string, { word: Word; level: number }>()
for (const level of [1, 2, 3, 4, 5, 6]) for (const word of read<WordList>(`public/data/words/hsk${level}.json`).words) hsk.set(wordKey(word), { word, level })
const extra = read<{ reviewed: unknown; words: (Word & { k: string })[] }>('content/extra-words.json')
const words = new WordsWithForms()
for (const [k, { word }] of hsk) words.set(k, word)
for (const w of extra.words) words.set(wordKey(w), w)

/** Dateien einer Stufe wie in check-content.ts: HSK 1 aus content/, HSK 2 aus der Teststufe */
function levelFiles(level: number, dir: string): LevelFiles {
  const files: LevelFiles = { level }
  for (const kind of ['lessons', 'sentences', 'grammar', 'stories', 'conversations', 'podcasts', 'exam', 'bausteine'] as const) {
    const file = `${dir}/${kind}.json`
    const data = opt(file)
    if (data) files[kind] = { file, data }
  }
  return files
}

describe('Teststufe HSK 2', () => {
  it('besteht mit HSK 1 die Regeln des Lernpfads', () => {
    const dict = read<DictEntry[]>('public/data/dict.json')
    const exceptions = new Set(Object.keys(read<Record<string, string>>('scripts/content/reading-exceptions.json')).filter((k) => !k.startsWith('_')))
    const report = checkCourse({
      levels: [levelFiles(1, 'content/hsk1'), levelFiles(2, PROBE)],
      extra: { file: 'content/extra-words.json', data: extra },
      extraExceptions: { file: 'scripts/content/extra-exceptions.json', data: read('scripts/content/extra-exceptions.json') },
      hsk,
      readings: buildReadings(dict),
      exceptions,
      today: TODAY,
      zerlegung: new Zerlegung(read<{ chars: Record<string, string> }>('scripts/content/data/zerlegung.json').chars),
    })
    expect(report.problems).toEqual([])
    expect(report.summary).toContain('2 Bausteine')
  })

  // Die Rundenplanung (plan-rules.ts) braucht mit ganz HSK 1 über eine Minute; sie lief beim Bau der Teststufe ohne
  // Befund und gehört nicht in jeden Testlauf
  it('besteht die Zeichen-Knoten und den Abschluss der Einheiten', () => {
    const level = (dir: string) => ({ lessons: read<LessonFile>(`${dir}/lessons.json`) })
    const levels = [level('content/hsk1'), level(PROBE)]
    expect(checkZeichenNodes(levels.map((l) => l.lessons)).problems).toEqual([])
    const earlier = new Set<string>()
    for (const u of read<RecapLessons>('content/hsk1/lessons.json').units ?? [])
      for (const l of u.lessons ?? []) for (const w of [l.words, l.extra].flat()) if (typeof w === 'string') earlier.add(w)
    const strokes = path.join(ROOT, 'node_modules/hanzi-writer-data')
    const recap = checkRecap(`${PROBE}/recap.json`, read(`${PROBE}/recap.json`), {
      lessons: read<RecapLessons>(`${PROBE}/lessons.json`),
      earlier,
      words,
      hasStrokes: (c) => fs.existsSync(path.join(strokes, `${c}.json`)),
      today: TODAY,
    })
    expect(recap.problems).toEqual([])
  })
})

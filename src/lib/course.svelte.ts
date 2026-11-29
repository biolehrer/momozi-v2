// Lerninhalte laden: Lektionen, Sätze und Grammatik (content/hskN/*.json – beim Build als eigene kleine Dateien
// gebündelt und vom Service Worker offline gespeichert), dazu die HSK-Wortlisten und die Zusatzwörter.
// In den Pfad kommen nur geprüfte Lektionen (buildPath), Zusatzwörter und der Bereich Töne (content/toene.json) nur
// mit gültigem Prüfvermerk.
import {
  buildPath,
  isReviewed,
  type ExtraWordsFile,
  type GrammarFile,
  type GrammarPoint,
  type LessonFile,
  type Sentence,
  type SentenceFile,
} from './content'
import { loadWordList } from './data'
import type { CourseIndex } from './lesson/setup'
import type { ToneFile } from './tones'
import { wordKey, type Word, type WordListInfo } from './types'
import { zhReader, type ZhReader } from './zh-text'

const modules = import.meta.glob('/content/**/*.json', { import: 'default' })

export interface Course extends CourseIndex {
  /** HSK-Stufen der App (auch ohne Lektionen) */
  levels: number[]
  /** HSK-Stufe je Wort; Zusatzwörter haben keine */
  wordLevel: ReadonlyMap<string, number>
  /** Bereich „Töne“ unter Zeichen */
  tones: ToneFile | null
}

let data = $state.raw<Course | null>(null)

export const course = {
  get data(): Course | null {
    return data
  },
}

/** Nachschlagen für Pinyin über chinesischen Stellen in Erklärtexten einer HSK-Stufe (zh-text.ts), je Stufe einmal gebaut */
const readers = new WeakMap<Course, Map<number, ZhReader>>()
export function zhReaderFor(level: number): ZhReader | undefined {
  const d = data
  if (!d) return undefined
  let byLevel = readers.get(d)
  if (!byLevel) readers.set(d, (byLevel = new Map()))
  let reader = byLevel.get(level)
  if (!reader) {
    // zum Kurs gehören die HSK-Listen bis zu dieser Stufe und die Zusatzwörter (ohne Stufe)
    reader = zhReader(d.words, (k) => (d.wordLevel.get(k) ?? 0) <= level, d.sentences.values())
    byLevel.set(level, reader)
  }
  return reader
}

async function content<T>(path: string): Promise<T | undefined> {
  const load = modules[path]
  return load ? ((await load()) as T) : undefined
}

export async function loadCourse(lists: readonly WordListInfo[]) {
  const words = new Map<string, Word>()
  const wordLevel = new Map<string, number>()
  const levelWords = new Map<number, string[]>()
  const wordLists = await Promise.all(lists.map((l) => loadWordList(l.id)))
  for (const list of wordLists) {
    const keys: string[] = []
    for (const w of list.words) {
      const k = wordKey(w)
      words.set(k, w)
      wordLevel.set(k, list.level)
      keys.push(k)
    }
    levelWords.set(list.level, keys)
  }
  const extra = await content<ExtraWordsFile>('/content/extra-words.json')
  const names = new Set<string>()
  if (extra && isReviewed(extra.reviewed)) {
    for (const w of extra.words) {
      const k = wordKey(w)
      words.set(k, w)
      if (w.k === 'name') names.add(k)
    }
  }
  const tones = await content<ToneFile>('/content/toene.json')

  const lessonFiles: LessonFile[] = []
  const sentences = new Map<string, Sentence>()
  const grammar = new Map<string, GrammarPoint>()
  await Promise.all(
    lists.map(async ({ level }) => {
      const [l, s, g] = await Promise.all([
        content<LessonFile>(`/content/hsk${level}/lessons.json`),
        content<SentenceFile>(`/content/hsk${level}/sentences.json`),
        content<GrammarFile>(`/content/hsk${level}/grammar.json`),
      ])
      if (l) lessonFiles.push(l)
      for (const x of s?.sentences ?? []) sentences.set(x.id, x)
      for (const x of g?.grammar ?? []) if (isReviewed(x.reviewed)) grammar.set(x.id, x)
    }),
  )
  data = {
    path: buildPath(lessonFiles),
    words,
    sentences,
    grammar,
    levelWords,
    names,
    wordLevel,
    levels: lists.map((l) => l.level).sort((a, b) => a - b),
    tones: tones && isReviewed(tones.reviewed) ? tones : null,
  }
}

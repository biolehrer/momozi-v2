// Lerninhalte laden: Lektionen, Sätze und Grammatik (content/hskN/*.json – beim Build als eigene kleine Dateien
// gebündelt und vom Service Worker offline gespeichert), dazu die HSK-Wortlisten und die Zusatzwörter.
// In den Pfad kommen nur geprüfte Lektionen (buildPath), Zusatzwörter und die Bereiche Töne (content/toene.json) und
// Pinyin (content/pinyin.json) sowie die Erklärkarte des Knotens „Aussprache“ (content/aussprache.json) nur mit gültigem
// Prüfvermerk. Ebenso Training, Geschichte, Gespräch und Podcast
// (buildNodes), die drei mit Text nur mit geprüftem Text. Podcasts stehen bis zu ihrer Aufnahme als „kommt später“ im Pfad. Dazu je Stufe die geprüften
// Aufgabensätze des Abschlusstests im HSK-Format (content/hskN/exam.json, lib/exam.ts, Bilder: content/pictures.json) und die geprüften weiteren
// Übungssätze je Grammatikregel für „Üben“ → Grammatik (content/hskN/grammar-practice.json, lib/grammar.ts). Zum
// Abschluss jeder Einheit das Zeichen, das Momo schreibt, und „Das kannst du jetzt“ (content/hskN/recap.json,
// lib/recap.ts), nur mit Prüfvermerk.
import {
  buildNodes,
  buildPath,
  isReviewed,
  pathSteps,
  practiceByGrammar,
  type ConversationFile,
  type ExamFile,
  type ExamPicture,
  type ExtraWordsFile,
  type GrammarFile,
  type GrammarPoint,
  type GrammarPracticeFile,
  type LessonFile,
  type PathNodeEntry,
  type PathStep,
  type PictureFile,
  type PodcastFile,
  type RecapFile,
  type ReadingText,
  type Sentence,
  type SentenceFile,
  type StoryFile,
  type UnitRecapEntry,
  type WordPart,
  type WordPartsFile,
  withAussprache,
  withoutWriting,
  zeichenNodes,
} from './content'
import { loadWordList } from './data'
import { recapsOf, unitCounts, type UnitCount } from './recap'
// Kreis mit state.svelte.ts (lädt den Kurs): `app` wird erst in den Gettern unten gelesen, nach dem Laden aller Module
import { app } from './state.svelte'
import type { CourseIndex } from './lesson/setup'
import type { AusspracheFile } from './aussprache'
import type { PinyinFile } from './pinyin-course'
import type { ToneFile } from './tones'
import { wordKey, type Word, type WordListInfo } from './types'
import { zhReader, type ZhReader } from './zh-text'

const modules = import.meta.glob('/content/**/*.json', { import: 'default' })

export interface Course extends CourseIndex {
  /** HSK-Stufen der App (auch ohne Lektionen) */
  levels: number[]
  /** HSK-Stufe je Wort; Zusatzwörter haben keine */
  wordLevel: ReadonlyMap<string, number>
  /** Satz-IDs je Stufe (content/hskN/sentences.json), etwa für „Für unterwegs laden“ in den Optionen */
  levelSentences: ReadonlyMap<number, readonly string[]>
  /** Bereich „Töne“ unter Zeichen */
  tones: ToneFile | null
  /** Bereich „Pinyin üben“ (content/pinyin.json), nur mit Prüfvermerk */
  pinyin: PinyinFile | null
  /** Erklärkarte des Knotens „Aussprache“ vor Lektion 1 (content/aussprache.json), nur mit Prüfvermerk */
  aussprache: AusspracheFile | null
  /** Training, Geschichte, Gespräch, Podcast und Zeichen-Knoten im Pfad (ohne Zeichen-Knoten, wenn der Schalter aus ist) */
  readonly nodes: PathNodeEntry[]
  /** Lektionen und Knoten in Pfad-Reihenfolge, ebenso */
  readonly steps: PathStep[]
  /** geprüfte Geschichten, Gespräche und Podcasts nach id */
  texts: ReadonlyMap<string, ReadingText>
  /** Abschlusstest im HSK-Format je Stufe, nur geprüfte Aufgabensätze */
  exam: ReadonlyMap<number, ExamFile>
  /** Bilder für die Bildteile des Abschlusstests (content/pictures.json), nur mit Prüfvermerk */
  pictures: ReadonlyMap<string, ExamPicture>
  /** Zerlegung ausgewählter Wörter für die Karte „Neues Wort“ (content/hskN/word-parts.json, nur mit Prüfvermerk) */
  parts: ReadonlyMap<string, readonly WordPart[]>
  /** Abschluss je Einheit (Unit.id): Zeichen und „Das kannst du jetzt“, nur geprüfte */
  recaps: ReadonlyMap<string, UnitRecapEntry>
  /** neue Wörter und Zeichen je Einheit (Unit.id) */
  unitCounts: ReadonlyMap<string, UnitCount>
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
  const pictureFile = await content<PictureFile>('/content/pictures.json')
  const pictures = new Map(pictureFile && isReviewed(pictureFile.reviewed) ? pictureFile.pictures.map((p) => [p.id, p]) : [])
  const pinyin = await content<PinyinFile>('/content/pinyin.json')
  const ausspracheFile = await content<AusspracheFile>('/content/aussprache.json')
  const aussprache = ausspracheFile && isReviewed(ausspracheFile.reviewed) ? ausspracheFile : null

  const lessonFiles: LessonFile[] = []
  const sentences = new Map<string, Sentence>()
  const levelSentences = new Map<number, string[]>()
  const grammar = new Map<string, GrammarPoint>()
  const texts = new Map<string, ReadingText>()
  const exam = new Map<number, ExamFile>()
  const parts = new Map<string, readonly WordPart[]>()
  const practice = new Map<string, readonly string[]>()
  const recapFiles: (RecapFile | undefined)[] = []
  await Promise.all(
    lists.map(async ({ level }) => {
      const [l, s, g, st, cv, pc, ex, wp, gp, rc] = await Promise.all([
        content<LessonFile>(`/content/hsk${level}/lessons.json`),
        content<SentenceFile>(`/content/hsk${level}/sentences.json`),
        content<GrammarFile>(`/content/hsk${level}/grammar.json`),
        content<StoryFile>(`/content/hsk${level}/stories.json`),
        content<ConversationFile>(`/content/hsk${level}/conversations.json`),
        content<PodcastFile>(`/content/hsk${level}/podcasts.json`),
        content<ExamFile>(`/content/hsk${level}/exam.json`),
        content<WordPartsFile>(`/content/hsk${level}/word-parts.json`),
        content<GrammarPracticeFile>(`/content/hsk${level}/grammar-practice.json`),
        content<RecapFile>(`/content/hsk${level}/recap.json`),
      ])
      recapFiles.push(rc)
      for (const [k, v] of practiceByGrammar([gp])) practice.set(k, v)
      if (wp && isReviewed(wp.reviewed)) for (const [k, v] of Object.entries(wp.words)) parts.set(k, v)
      if (l) lessonFiles.push(l)
      for (const x of s?.sentences ?? []) sentences.set(x.id, x)
      if (s) levelSentences.set(level, s.sentences.map((x) => x.id))
      for (const x of g?.grammar ?? []) if (isReviewed(x.reviewed)) grammar.set(x.id, x)
      for (const x of [...(st?.stories ?? []), ...(cv?.conversations ?? []), ...(pc?.podcasts ?? [])])
        if (isReviewed(x.reviewed)) texts.set(x.id, x)
      if (ex)
        exam.set(level, {
          level,
          hearPicture: (ex.hearPicture ?? []).filter((x) => isReviewed(x.reviewed)),
          hearReply: ex.hearReply.filter((x) => isReviewed(x.reviewed)),
          hearMatch: (ex.hearMatch ?? []).filter((x) => isReviewed(x.reviewed)),
          hearQuestion: ex.hearQuestion.filter((x) => isReviewed(x.reviewed)),
          readPicture: (ex.readPicture ?? []).filter((x) => isReviewed(x.reviewed)),
          readReply: ex.readReply.filter((x) => isReviewed(x.reviewed)),
          readGap: ex.readGap.filter((x) => isReviewed(x.reviewed)),
          readText: ex.readText.filter((x) => isReviewed(x.reviewed)),
        })
    }),
  )
  const path = buildPath(lessonFiles)
  const fromFiles = buildNodes(lessonFiles, path)
    .filter((n) => n.kind === 'training' || texts.has(n.id))
    // Podcasts: noch keine Aufnahmen
    .map((n) => (n.kind === 'podcast' ? { ...n, soon: true } : n))
  // dazu die Zeichen-Knoten hinter den Trainings (Zeichen schreiben, views/zeichen/Practice.svelte); ist „Zeichen
  // schreiben im Lernpfad“ aus (Optionen), läuft der Pfad ohne sie. Beide Fassungen stehen fest, der Schalter wählt
  // vorn in HSK 1 der freiwillige Knoten „Aussprache“, wenn seine Erklärkarte geprüft ist
  const withStart = aussprache ? withAussprache(path, fromFiles) : fromFiles
  const nodes = zeichenNodes(path, withStart)
  const withWriting = { nodes, steps: pathSteps(path, nodes) }
  const plain = withoutWriting(nodes)
  const without = { nodes: plain, steps: pathSteps(path, plain) }
  const shown = () => (app.settings.zeichenInPath === false ? without : withWriting)
  data = {
    path,
    get nodes() {
      return shown().nodes
    },
    get steps() {
      return shown().steps
    },
    texts,
    exam,
    pictures,
    parts,
    recaps: recapsOf(recapFiles),
    unitCounts: unitCounts(lessonFiles),
    words,
    sentences,
    grammar,
    practice,
    levelWords,
    names,
    wordLevel,
    levelSentences,
    levels: lists.map((l) => l.level).sort((a, b) => a - b),
    tones: tones && isReviewed(tones.reviewed) ? tones : null,
    pinyin: pinyin && isReviewed(pinyin.reviewed) ? pinyin : null,
    aussprache,
  }
}

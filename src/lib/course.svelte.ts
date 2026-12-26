// Lerninhalte laden: Lektionen, Sätze und Grammatik (content/hskN/*.json – beim Build als eigene kleine Dateien
// gebündelt und vom Service Worker offline gespeichert), dazu die HSK-Wortlisten und die Zusatzwörter.
// In den Pfad kommen nur geprüfte Lektionen (buildPath), Zusatzwörter und die Bereiche Töne (content/toene.json) und
// Pinyin (content/pinyin.json) sowie die Erklärkarte des Knotens „Aussprache“ (content/aussprache.json) nur mit gültigem
// Prüfvermerk. Ebenso Training, Geschichte, Gespräch und Podcast
// (buildNodes), die drei mit Text nur mit geprüftem Text. Podcasts liest man als Text, bis jede Zeile eine eigene
// Aufnahme hat (markUnvoicedPodcasts). Dazu je Stufe die geprüften
// Aufgabensätze des Abschlusstests im HSK-Format (content/hskN/exam.json, lib/exam.ts) und die geprüften weiteren
// Übungssätze je Grammatikregel für „Üben“ → Grammatik (content/hskN/grammar-practice.json, lib/grammar.ts). Zum
// Abschluss jeder Einheit das Zeichen, das Momo schreibt, und „Das kannst du jetzt“ (content/hskN/recap.json,
// lib/recap.ts), nur mit Prüfvermerk. Für die Karte „Neues Wort“ der Gebrauch von Wörtern und Wortgruppen mit gleicher
// deutscher Bedeutung (content/hskN/word-usage.json, lib/word-usage.ts), nur mit Prüfvermerk; dort auch die Bedeutungen
// von Wörtern mit mehreren Funktionen für ihre Beispielsätze (lib/word-examples.ts), und je Wort Beispielsätze von Hand
// (content/hskN/word-examples.json), nur mit Prüfvermerk. Beim Kennenlernen eines
// Zeichens seine Bausteine (content/hskN/bausteine.json, lib/zeichen/bausteine.ts), nur mit Prüfvermerk.
import {
  allLinesVoiced,
  buildNodes,
  buildPath,
  isReviewed,
  markUnvoicedPodcasts,
  pathSteps,
  practiceByGrammar,
  type ConversationFile,
  type BausteinFile,
  type CompleteFile,
  type BausteinInfoFile,
  type ExamFile,
  type ExtraWordsFile,
  type GrammarFile,
  type GrammarPoint,
  type GrammarPracticeFile,
  type InferEntry,
  type InferFile,
  type LessonFile,
  type PathNodeEntry,
  type PathStep,
  type PodcastFile,
  type RecapFile,
  type ReadingText,
  type Reviewed,
  type Sentence,
  type SentenceFile,
  type StoryFile,
  type UnitRecapEntry,
  type WordPart,
  type WordPartsFile,
  withAussprache,
  withLessonRefs,
  withoutWriting,
  zeichenNodes,
} from './content'
import { sentenceAudioUrl } from './audio/audio.svelte'
import { loadWordList } from './data'
import { bausteinCards, bausteinIndex, type BausteinCard, type BausteinIndex } from './zeichen/bausteine'
import { completeIndex, type CompleteIndex } from './zeichen/complete'
import { inferIndex } from './lesson/infer'
import { recapsOf, unitCounts, type UnitCount } from './recap'
// Kreis mit state.svelte.ts (lädt den Kurs): `app` wird erst in den Gettern unten gelesen, nach dem Laden aller Module
import { app } from './state.svelte'
import type { CourseIndex } from './lesson/setup'
import type { AusspracheFile } from './aussprache'
import type { PinyinFile } from './pinyin/pinyin-course'
import type { ToneFile } from './tones/tones'
import { wordKey, type Word, type WordListInfo } from './types'
import { zhReader, type ZhReader } from './zh-text'
import { WordsWithForms } from './word-forms'
import { introOrder, usageIndex, type UsageIndex, type WordUsageFile } from './word-usage'
import { exampleIndex, sentenceOrder, type WordExample, type WordExampleFile } from './word-examples'

const modules = import.meta.glob('/content/**/*.json', { import: 'default' })
// Nur im Entwicklungsserver mit `--mode teststufe`: dazu die kleine Teststufe HSK 3 (scripts/teststufe/), als läge sie
// unter content/ (sie ersetzt dort die noch leere Stufe). So lässt sich der Pfad mit drei Stufen ausprobieren, bevor es
// echte Inhalte gibt. Im Build fällt der Zweig weg (MODE ist dort „production“).
if (import.meta.env.MODE === 'teststufe')
  for (const [k, v] of Object.entries(import.meta.glob('/scripts/teststufe/hsk*/*.json', { import: 'default' })))
    modules[k.replace('/scripts/teststufe/', '/content/')] = v

export interface Course extends CourseIndex {
  /** HSK-Stufen der App (auch ohne Lektionen) */
  levels: number[]
  /** HSK-Stufe je Wort; Zusatzwörter haben keine */
  wordLevel: ReadonlyMap<string, number>
  /** Satz-IDs je Stufe (content/hskN/sentences.json), etwa für „Für unterwegs laden“ in den Optionen */
  levelSentences: ReadonlyMap<number, readonly string[]>
  /** Bereich „Töne“ unter „Üben“ */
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
  /** Zerlegung ausgewählter Wörter für die Karte „Neues Wort“ (content/hskN/word-parts.json, nur mit Prüfvermerk) */
  parts: ReadonlyMap<string, readonly WordPart[]>
  /** Gebrauchszeilen und Wortgruppen für die Karte „Neues Wort“ (content/hskN/word-usage.json, nur mit Prüfvermerk) */
  usage: UsageIndex
  /** Reihenfolge, in der der Pfad die Wörter vorstellt (introOrder): mit welchen Wörtern man ein neues verwechseln kann */
  wordOrder: ReadonlyMap<string, number>
  /** Beispielsätze von Hand für die Karte „Neues Wort“ (content/hskN/word-examples.json, nur mit Prüfvermerk) */
  examples: ReadonlyMap<string, readonly WordExample[]>
  /** Reihenfolge, in der der Pfad die Sätze einführt: welche Beispielsätze zu einem Wort zuerst kommen (lib/word-examples.ts) */
  sentenceOrder: ReadonlyMap<string, number>
  /** Abschluss je Einheit (Unit.id): Zeichen und „Das kannst du jetzt“, nur geprüfte */
  recaps: ReadonlyMap<string, UnitRecapEntry>
  /** neue Wörter und Zeichen je Einheit (Unit.id) */
  unitCounts: ReadonlyMap<string, UnitCount>
  /** Bausteine je Zeichen, das sie einführt (nur geprüfte) */
  bausteine: BausteinIndex
  /** alle geprüften Bausteine in Pfad-Reihenfolge, mit ihren Angaben aus content/bausteine.json (Seite „Bausteine“) */
  bausteinCards: readonly BausteinCard[]
  /** Aufgaben „Zeichen ergänzen“ je Zeichen (content/hskN/ergaenzen.json, nur geprüfte) */
  complete: CompleteIndex
  /** Aufgaben „Wörter erschließen“ je Wort (content/hskN/erschliessen.json, nur geprüfte) */
  infer: ReadonlyMap<string, InferEntry>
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
    // zum Kurs gehören die HSK-Listen bis zu dieser Stufe und die Zusatzwörter (ohne Stufe); bei gleichen Zeichen gilt
    // die Lesung aus den Listen (了 le, nicht das Zusatzwort 了 liǎo). Die Beispielsätze der Karte „Neues Wort“
    // bringen ihre Zerlegung mit, damit ihr Pinyin genau stimmt (还 hái oder huán)
    const examples = [...d.examples.values()].flat()
    reader = zhReader(d.words, (k) => (d.wordLevel.get(k) ?? 0) <= level, [...d.sentences.values(), ...examples], (k) => !d.wordLevel.has(k))
    byLevel.set(level, reader)
  }
  return reader
}

async function content<T>(path: string): Promise<T | undefined> {
  const load = modules[path]
  if (!load) return undefined
  // Ein kurzer Netzhänger bei einer der vielen Dateien soll den Start nicht abbrechen: zweimal nachfassen
  for (let i = 0; ; i++) {
    try {
      return (await load()) as T
    } catch (e) {
      if (i >= 2) throw e
      await new Promise((r) => setTimeout(r, 400 * (i + 1)))
    }
  }
}

/** nur geprüfte Aufgabensätze des Abschlusstests (eine Form, die die Datei nicht hat, bleibt leer) */
const reviewedSets = <T extends { reviewed?: Reviewed }>(list: T[] | undefined): T[] => (list ?? []).filter((x) => isReviewed(x.reviewed))

export async function loadCourse(lists: readonly WordListInfo[]) {
  // dazu Verdopplungen (看看) und Stücke getrennter Wörter (帮个忙) in Sätzen und Texten als Formen ihres Grundworts
  const words = new WordsWithForms()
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
  const usageFiles: WordUsageFile[] = []
  const exampleFiles: WordExampleFile[] = []
  const bausteinFiles: (BausteinFile | undefined)[] = []
  const completeFiles: (CompleteFile | undefined)[] = []
  const inferFiles: (InferFile | undefined)[] = []
  await Promise.all(
    lists.map(async ({ level }) => {
      const [l, s, g, st, cv, pc, ex, wp, gp, rc, wu, bs, ce, ie, we] = await Promise.all([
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
        content<WordUsageFile>(`/content/hsk${level}/word-usage.json`),
        content<BausteinFile>(`/content/hsk${level}/bausteine.json`),
        content<CompleteFile>(`/content/hsk${level}/ergaenzen.json`),
        content<InferFile>(`/content/hsk${level}/erschliessen.json`),
        content<WordExampleFile>(`/content/hsk${level}/word-examples.json`),
      ])
      bausteinFiles.push(bs)
      inferFiles.push(ie)
      completeFiles.push(ce)
      recapFiles.push(rc)
      if (wu && isReviewed(wu.reviewed)) usageFiles.push(wu)
      if (we && isReviewed(we.reviewed)) exampleFiles.push(we)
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
          hearWord: reviewedSets(ex.hearWord),
          hearReply: reviewedSets(ex.hearReply),
          hearMatch: reviewedSets(ex.hearMatch),
          hearQuestion: reviewedSets(ex.hearQuestion),
          hearTalk: reviewedSets(ex.hearTalk),
          readMatch: reviewedSets(ex.readMatch),
          readReply: reviewedSets(ex.readReply),
          readGap: reviewedSets(ex.readGap),
          readText: reviewedSets(ex.readText),
          writePart: reviewedSets(ex.writePart),
          writeChar: reviewedSets(ex.writeChar),
          writeSentence: reviewedSets(ex.writeSentence),
          readFill: reviewedSets(ex.readFill),
          writeText: reviewedSets(ex.writeText),
          readCloze: reviewedSets(ex.readCloze),
          readOrder: reviewedSets(ex.readOrder),
        })
    }),
  )
  const path = buildPath(lessonFiles)
  // Verweise auf Lektionen in den Grammatiktexten ({lektion:…}) als Nummern, wie sie im Pfad stehen
  for (const [id, g] of grammar) grammar.set(id, withLessonRefs(g, path))
  const fromFiles = buildNodes(lessonFiles, path).filter((n) => n.kind === 'training' || n.kind === 'zeichen' || texts.has(n.id))
  // dazu die Zeichen-Knoten hinter den Trainings oder an ihren festen Stellen (Zeichen schreiben,
  // views/zeichen/Practice.svelte); ist „Zeichen schreiben im Lernpfad“ aus (Optionen), läuft der Pfad ohne sie. Beide Fassungen stehen fest, der Schalter wählt
  // vorn in HSK 1 der freiwillige Knoten „Aussprache“, wenn seine Erklärkarte geprüft ist
  const withStart = aussprache ? withAussprache(path, fromFiles) : fromFiles
  const nodes = zeichenNodes(path, withStart)
  const plain = withoutWriting(nodes)
  // Podcasts liest man als Text, bis jede Zeile eine eigene Aufnahme hat (Audiodatenbank; solange ihr Index nicht
  // geladen ist, gilt keine als da). Je Fassung (mit oder ohne Zeichen-Knoten) und Stand der Aufnahmen einmal gerechnet
  const podcasts = nodes.filter((n) => n.kind === 'podcast').map((n) => n.id)
  const voiced = (id: string) => {
    const t = texts.get(id)
    return !!t && allLinesVoiced(t, (l) => !!sentenceAudioUrl(l))
  }
  const variants = new Map<string, { nodes: PathNodeEntry[]; steps: PathStep[] }>()
  const shown = () => {
    const writing = app.settings.zeichenInPath !== false
    const ready = podcasts.filter(voiced)
    const key = `${writing}|${ready.join(',')}`
    let v = variants.get(key)
    if (!v) {
      const marked = markUnvoicedPodcasts(writing ? nodes : plain, new Set(ready))
      v = { nodes: marked, steps: pathSteps(path, marked) }
      variants.set(key, v)
    }
    return v
  }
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
    parts,
    usage: usageIndex(usageFiles),
    wordOrder: introOrder(path),
    examples: exampleIndex(exampleFiles),
    sentenceOrder: sentenceOrder(path),
    recaps: recapsOf(recapFiles),
    unitCounts: unitCounts(lessonFiles),
    bausteine: bausteinIndex(bausteinFiles),
    bausteinCards: bausteinCards(bausteinFiles, await content<BausteinInfoFile>('/content/bausteine.json')),
    complete: completeIndex(completeFiles, (f) => isReviewed(f.reviewed)),
    infer: inferIndex(inferFiles),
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

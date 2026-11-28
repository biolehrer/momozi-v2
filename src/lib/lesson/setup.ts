// Eine Übungsrunde zusammenstellen: Lektion aus dem Pfad oder freie Wiederholung aus der Lernkartei.
// Hier entscheidet sich, welche Wörter und Sätze als Ablenker taugen (nur bis dahin Gelerntes zuerst) und was aus
// der Lernkartei mit in die Lektion kommt. Reine Rechenlogik ohne Svelte-Zustand.
import { introducedSentencesOf, knownBefore, newWordsOf, sentencesBefore, type GrammarPoint, type PathLesson, type Sentence } from '../content.ts'
import { pickForReview, type MemoryItem } from '../memory.ts'
import { makeRng, shuffle, type Rng } from '../rng.ts'
import type { Word } from '../types.ts'
import type { Exercise } from './exercises.ts'
import { planLesson, planPractice, type PlanContext, type ReviewSet } from './plan.ts'

export interface CourseIndex {
  path: readonly PathLesson[]
  words: ReadonlyMap<string, Word>
  sentences: ReadonlyMap<string, Sentence>
  grammar: ReadonlyMap<string, GrammarPoint>
  /** Wortschlüssel je HSK-Stufe (für Ablenker, wenn die gelernten nicht reichen) */
  levelWords: ReadonlyMap<number, readonly string[]>
  /** Personennamen (Zusatzwörter mit `k: "name"`): Der Test fragt sie nicht als eigenes Wort ab, nur in Sätzen */
  names?: ReadonlySet<string>
}

/** Welche Aufnahmen es gibt (lib/audio.svelte.ts) */
export interface AudioCheck {
  word: (key: string) => boolean
  sentence: (s: Sentence) => boolean
}

/** Aus der Lernkartei in eine neue Lektion: höchstens so viele fällige Wörter und Sätze */
const LESSON_REVIEW_WORDS = 3
const LESSON_REVIEW_SENTENCES = 3
/** freie Wiederholung im Pfad */
export const REVIEW_ITEMS = 12
export const REVIEW_SIZE = 16
const PRACTICE_LESSON_SIZE = 24

const isWord = (id: string) => id.startsWith('w:')
const isSentence = (id: string) => id.startsWith('s:')

/** Fällige Elemente in Wörter und Sätze aufteilen; nur was `allowed` erlaubt (bis dahin gelernt) */
export function splitItems(items: readonly MemoryItem[], allowed: (id: string) => boolean): ReviewSet {
  const ok = items.filter((i) => allowed(i.id))
  return { words: ok.filter((i) => isWord(i.id)).map((i) => i.id.slice(2)), sentences: ok.filter((i) => isSentence(i.id)).map((i) => i.id.slice(2)) }
}

function context(c: CourseIndex, known: ReadonlySet<string>, first: readonly string[], sentences: string[], level: number, audio: AudioCheck, rng: Rng): PlanContext {
  const knownList = [...known]
  const rest = (c.levelWords.get(level) ?? []).filter((k) => !known.has(k))
  return {
    word: (k) => c.words.get(k),
    sentence: (id) => c.sentences.get(id),
    grammar: (id) => c.grammar.get(id),
    wordAudio: audio.word,
    sentenceAudio: (id) => {
      const s = c.sentences.get(id)
      return !!s && audio.sentence(s)
    },
    wordPool: [...first, ...shuffle(knownList.filter((k) => !first.includes(k)), rng), ...shuffle(rest, rng)],
    tilePool: knownList,
    sentencePool: sentences,
    rng,
  }
}

/** Übungen für die Lektion an Stelle `index` des Pfads */
export function planForLesson(c: CourseIndex, index: number, items: readonly MemoryItem[], now: number, audio: AudioCheck, seed: number): Exercise[] {
  const lesson = c.path[index]
  const rng = makeRng(seed)
  const before = knownBefore(c.path, index)
  const fresh = newWordsOf(lesson)
  const known = new Set([...before, ...fresh])
  const earlier = sentencesBefore(c.path, index)
  const sentencePool = [...introducedSentencesOf(lesson), ...lesson.review, ...[...earlier].reverse()]
  const ctx = context(c, known, fresh, [...new Set(sentencePool)], lesson.level, audio, rng)

  if (lesson.kind !== 'neu') {
    // Wiederholung: Wörter aus den bisherigen Lektionen der Einheit, Test: aus der ganzen Stufe, ohne Personennamen
    // (陈, 欣怡 … sind kein Prüfstoff; sie kommen im Test nur in Sätzen vor). Sätze aus `review`, gemischt: Gibt es
    // mehr, als in eine Runde passen, bringt jeder Durchgang eine andere Auswahl.
    const test = lesson.kind === 'test'
    const inScope = (l: PathLesson) => (test ? l.level === lesson.level : l.unitId === lesson.unitId)
    const scopeWords = c.path
      .slice(0, index + 1)
      .filter(inScope)
      .flatMap(newWordsOf)
      .filter((k) => !test || !c.names?.has(k))
    return planPractice(
      { words: [], sentences: shuffle(lesson.review, rng) },
      ctx,
      { words: shuffle(scopeWords, rng), sentences: [] },
      PRACTICE_LESSON_SIZE,
    )
  }

  const earlierSet = new Set(earlier)
  const due = pickForReview(items, LESSON_REVIEW_WORDS + LESSON_REVIEW_SENTENCES + 6, now, false)
  const review = splitItems(due, (id) => (isWord(id) ? before.has(id.slice(2)) : earlierSet.has(id.slice(2))))
  return planLesson(lesson, ctx, {
    words: review.words.slice(0, LESSON_REVIEW_WORDS),
    sentences: review.sentences.slice(0, LESSON_REVIEW_SENTENCES),
  })
}

/**
 * Freie Wiederholung: die fälligsten und schwächsten Wörter und Sätze aus der Lernkartei (aufgefüllt mit den
 * schwächsten, wenn wenig fällig ist). `reached`: Pfad-Stelle der nächsten offenen Lektion (alles davor gilt als gelernt).
 */
export function planForReview(c: CourseIndex, reached: number, items: readonly MemoryItem[], now: number, audio: AudioCheck, seed: number): Exercise[] {
  const rng = makeRng(seed)
  const usable = items.filter((i) => (isWord(i.id) ? c.words.has(i.id.slice(2)) : c.sentences.has(i.id.slice(2))))
  const set = splitItems(pickForReview(usable, REVIEW_ITEMS, now), () => true)
  const known = new Set([...knownBefore(c.path, reached), ...usable.filter((i) => isWord(i.id)).map((i) => i.id.slice(2))])
  const sentences = [...new Set([...sentencesBefore(c.path, reached), ...usable.filter((i) => isSentence(i.id)).map((i) => i.id.slice(2))])]
  const level = c.path[Math.min(reached, c.path.length - 1)]?.level ?? 1
  return planPractice(set, context(c, known, set.words, sentences.reverse(), level, audio, rng), undefined, REVIEW_SIZE)
}

// Eine Übungsrunde zusammenstellen: Lektion aus dem Pfad oder freie Wiederholung aus der Lernkartei.
// Hier entscheidet sich, welche Wörter und Sätze als Ablenker taugen (nur bis dahin Gelerntes zuerst) und was aus
// der Lernkartei mit in die Lektion kommt. Für Abwechslung kommen Sätze zu Grammatikregeln aus anderen Lektionen
// dazu (grammarSentences), nur solche, die man schon hatte. Runden der Lektionsseite tragen zu jeder Hörübung ihre stille Fassung für
// „Gerade nicht hören“ (withSilent in plan.ts), der Abschlusstest nicht. Reine Rechenlogik ohne Svelte-Zustand.
import {
  insertKind,
  introducedSentencesOf,
  knownBefore,
  newWordsOf,
  partsOf,
  sentencesBefore,
  sentencesByGrammar,
  type Drill,
  type GrammarPoint,
  type PathLesson,
  type ReadingText,
  type Sentence,
} from '../content.ts'
import { balancedPick, EXAM_SLOTS, examQuestions, pickReading, SLOT_ORDER, type ExamSlot, type ExamTask } from '../exam.ts'
import { ruleSentences, ruleSources, type Learned } from '../grammar.ts'
import { pickForReview, SPEAK_FORM, wasShaky, weakestForm, type ItemId, type MemoryItem } from '../memory.ts'
import { tasksPerUnit, type SkippedUnit } from '../placement.ts'
import { makeRng, shuffle, type Rng } from '../rng.ts'
import type { Word } from '../types.ts'
import { sentenceIndex, type CourseSentences } from './distractors.ts'
import { itemsOf, type Exercise } from './exercises.ts'
import {
  canBuild,
  LESSON_SECONDS,
  PART_SECONDS,
  planExam,
  planGrammar,
  planLesson,
  planPlacement,
  planPractice,
  planReview,
  planTraining,
  withSilent,
  type PlanContext,
  type ReviewSet,
} from './plan.ts'

export interface CourseIndex {
  path: readonly PathLesson[]
  words: ReadonlyMap<string, Word>
  sentences: ReadonlyMap<string, Sentence>
  grammar: ReadonlyMap<string, GrammarPoint>
  /** Wortschlüssel je HSK-Stufe (für Ablenker, wenn die gelernten nicht reichen) */
  levelWords: ReadonlyMap<number, readonly string[]>
  /** Personennamen (Zusatzwörter mit `k: "name"`): werden vorgestellt, aber nie als Wort abgefragt, nur in Sätzen */
  names?: ReadonlySet<string>
  /** weitere Übungssätze je Grammatikregel (content/hskN/grammar-practice.json, nur mit Prüfvermerk) */
  practice?: ReadonlyMap<string, readonly string[]>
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
/**
 * so viele Wörter, die zuletzt beim Nachsprechen schwerfielen (Schwäche mindestens SPEAK_WEAK, also zweimal nicht
 * geschafft), nimmt eine Wiederholung zusätzlich mit; ihre Sprechübung kommt dann bevorzugt (addSpeaking)
 */
export const REVIEW_SPEAK_WORDS = 2
export const SPEAK_WEAK = 1
const PRACTICE_LESSON_SIZE = 24
/** gemischte Runde einer geschafften Lektion mit Teilen: so viele Sätze daraus */
const MIX_SENTENCES = 8
/** in einen Teil einer neuen Lektion: höchstens so viele Sätze zu Grammatikregeln früherer Lektionen */
const LESSON_GRAMMAR_SENTENCES = 2
/** in die gemischte Runde: höchstens so viele ihrer Sätze ersetzt durch Sätze zu ihren Regeln aus anderen Lektionen */
const MIX_GRAMMAR_SENTENCES = 2

/**
 * Was eine Runde zu einer Lektion übt: einen Teil (Index ab 0) oder, wenn die Lektion mit allen Teilen geschafft ist,
 * eine gemischte Wiederholung der ganzen Lektion („mix“; bei einer Lektion ohne Teile die Lektion noch einmal)
 */
export type LessonRound = number | 'mix'

const isWord = (id: string) => id.startsWith('w:')

/** Schwächen der Lernkartei für die Planung (PlanContext.weakForm): die Form, in der ein Element zuletzt schwerfiel */
function weakForms(items: readonly MemoryItem[]): PlanContext['weakForm'] {
  const byId = new Map(items.filter((i) => i.weak).map((i) => [i.id, i]))
  if (!byId.size) return undefined
  return (id, forms) => weakestForm(byId.get(id), forms)
}

/** Was beim letzten Mal danebenging (PlanContext.shaky): für die Kennzeichnung von Fälligem in einem Lektionsteil */
function shakyItems(items: readonly MemoryItem[]): PlanContext['shaky'] {
  const ids = new Set(items.filter(wasShaky).map((i) => i.id))
  return ids.size ? (id) => ids.has(id) : undefined
}
const isSentence = (id: string) => id.startsWith('s:')

/** Sätze des Kurses, einmal je Kurs aufbereitet (für die Ablenker beim Satzbau) */
const indexes = new WeakMap<ReadonlyMap<string, Sentence>, CourseSentences>()
function courseSentences(c: CourseIndex): CourseSentences {
  let index = indexes.get(c.sentences)
  if (!index) indexes.set(c.sentences, (index = sentenceIndex(c.sentences.values())))
  return index
}

/** Fällige Elemente in Wörter und Sätze aufteilen; nur was `allowed` erlaubt (bis dahin gelernt) */
export function splitItems(items: readonly MemoryItem[], allowed: (id: string) => boolean): ReviewSet {
  const ok = items.filter((i) => allowed(i.id))
  return { words: ok.filter((i) => isWord(i.id)).map((i) => i.id.slice(2)), sentences: ok.filter((i) => isSentence(i.id)).map((i) => i.id.slice(2)) }
}

/**
 * Was eine Runde braucht. Ablenker: erst `first`, dann Bekanntes, dann weitere Wörter der Stufe außer `later` (Wörter
 * späterer Teile derselben Lektion: sie sollen nicht als falsche Antwort auftauchen, kurz bevor man sie lernt).
 * Satzbausteine nur aus Bekanntem: erst `first`, dann das zuletzt Gelernte (`known` in Lernreihenfolge).
 */
function context(
  c: CourseIndex,
  known: ReadonlySet<string>,
  first: readonly string[],
  sentences: string[],
  level: number,
  audio: AudioCheck,
  rng: Rng,
  later: ReadonlySet<string> = new Set(),
): PlanContext {
  const isName = (k: string) => !!c.names?.has(k)
  const knownList = [...known].filter((k) => !isName(k))
  const rest = (c.levelWords.get(level) ?? []).filter((k) => !known.has(k) && !later.has(k))
  // zusammengesetzte Wörter im Wechsel ganz und zerlegt, angefangen mit ganz
  let split = true
  return {
    word: (k) => c.words.get(k),
    sentence: (id) => c.sentences.get(id),
    grammar: (id) => c.grammar.get(id),
    wordAudio: audio.word,
    isName,
    sentenceAudio: (id) => {
      const s = c.sentences.get(id)
      return !!s && audio.sentence(s)
    },
    wordPool: [...first.filter((k) => !isName(k)), ...shuffle(knownList.filter((k) => !first.includes(k)), rng), ...shuffle(rest, rng)],
    isKnown: (k) => known.has(k),
    tilePool: [...first.filter((k) => known.has(k) && !isName(k)), ...knownList.filter((k) => !first.includes(k)).reverse()],
    sentencePool: sentences,
    splitTiles: () => (split = !split),
    course: courseSentences(c),
    rng,
  }
}

/**
 * Sätze zu Grammatikregeln aus `rules` (ihre Beispiele und weiteren Übungssätze, siehe ruleSentences), die man schon
 * hatte (`learned`), außer `exclude`: je Regel höchstens ein zufälliger Satz, die Regeln in zufälliger Folge, höchstens
 * `max` Sätze. Kultur-Einschübe zählen nicht als Regel.
 */
export function grammarSentences(
  c: CourseIndex,
  rules: readonly string[],
  learned: Learned,
  exclude: ReadonlySet<string>,
  max: number,
  rng: Rng,
): string[] {
  const out: string[] = []
  const buildable = (x: string) => {
    const s = c.sentences.get(x)
    return !!s && canBuild(s)
  }
  for (const id of shuffle([...new Set(rules)], rng)) {
    if (out.length >= max) break
    const point = c.grammar.get(id)
    if (!point || insertKind(point.title).label === 'Kultur') continue
    const options = ruleSentences(point, learned, buildable, c.practice?.get(id)).filter((x) => !exclude.has(x) && !out.includes(x))
    if (options.length) out.push(options[Math.floor(rng() * options.length)])
  }
  return out
}

/** Wörter der Sätze in Satzfolge, ohne doppelte */
function wordsOfSentences(c: CourseIndex, ids: readonly string[]): string[] {
  return [...new Set(ids.flatMap((id) => c.sentences.get(id)?.words ?? []))]
}

/**
 * Übungen für die Lektion an Stelle `index` des Pfads: einen Teil (`round`, ab 0) oder die gemischte Runde einer
 * geschafften Lektion. Bekannt sind die Wörter und Sätze bis einschließlich dieses Teils. Ein Teil einer neuen Lektion
 * bringt dazu Sätze zu Regeln früherer Lektionen, die gemischte Runde Sätze zu ihren eigenen Regeln aus anderen
 * Lektionen, die man schon hatte (`learned`, learnedContent in lib/grammar.ts; ohne: keine).
 */
export function planForLesson(
  c: CourseIndex,
  index: number,
  items: readonly MemoryItem[],
  now: number,
  audio: AudioCheck,
  seed: number,
  round: LessonRound = 0,
  learned?: Learned,
): Exercise[] {
  const lesson = c.path[index]
  const rng = makeRng(seed)
  const parts = partsOf(lesson)
  const multi = parts.length > 1
  const mix = round === 'mix' && multi
  const at = mix ? parts.length - 1 : Math.min(Math.max(0, round === 'mix' ? 0 : round), parts.length - 1)
  const part = parts[at]
  const reached = parts.slice(0, at + 1)
  const before = knownBefore(c.path, index)
  const fresh = mix ? newWordsOf(lesson) : newWordsOf(part)
  const known = new Set([...before, ...reached.flatMap(newWordsOf)])
  const earlier = sentencesBefore(c.path, index)
  // Ablenker beim Übersetzen: Sätze bis zu diesem Teil zuerst; spätere Teile nur als deutscher Text unter den Antworten
  const sentencePool = [
    ...reached.flatMap(introducedSentencesOf),
    ...reached.flatMap((p) => p.review),
    ...parts.slice(at + 1).flatMap(introducedSentencesOf),
    ...[...earlier].reverse(),
  ]
  const later = new Set(parts.slice(at + 1).flatMap(newWordsOf))
  const ctx = context(c, known, fresh, [...new Set(sentencePool)], lesson.level, audio, rng, later)
  ctx.weakForm = weakForms(items)
  // Wiederholung: Wörter aus den bisherigen Lektionen der Einheit, Test: aus der ganzen Stufe (Namen fragt der Plan
  // nicht ab)
  const scopeWords = () => {
    const inScope = (l: PathLesson) => (lesson.kind === 'test' ? l.level === lesson.level : l.unitId === lesson.unitId)
    return c.path.slice(0, index + 1).filter(inScope).flatMap(newWordsOf)
  }

  if (mix) {
    // gemischte Runde: eine Auswahl der Sätze der Lektion (jedes Mal eine andere) mit ihren Wörtern; bei einer neuen
    // Lektion ersetzen Sätze zu ihren Regeln aus anderen Lektionen, die man schon hatte, einige davon
    const pool = lesson.kind === 'neu' ? introducedSentencesOf(lesson) : lesson.review
    let chosen = shuffle(pool, rng).slice(0, MIX_SENTENCES)
    if (lesson.kind === 'neu' && learned) {
      const other = grammarSentences(c, lesson.grammar, learned, new Set(pool), MIX_GRAMMAR_SENTENCES, rng)
      if (other.length) chosen = shuffle([...chosen.slice(0, MIX_SENTENCES - other.length), ...other], rng)
    }
    const words = lesson.kind === 'neu' ? [...shuffle(newWordsOf(lesson), rng), ...wordsOfSentences(c, chosen)] : [...shuffle(wordsOfSentences(c, chosen), rng), ...shuffle(scopeWords(), rng)]
    return withSilent(planReview({ sentences: chosen, words }, ctx), ctx)
  }

  if (lesson.kind !== 'neu') {
    // Teil einer Wiederholung oder eines Tests: seine Sätze verstehen und bauen, dazu ihre Wörter
    if (multi)
      return withSilent(
        planReview({ sentences: shuffle(part.review, rng), words: [...shuffle(wordsOfSentences(c, part.review), rng), ...shuffle(scopeWords(), rng)] }, ctx),
        ctx,
      )
    // ohne Teile: Sätze aus `review`, gemischt; gibt es mehr, als in eine Runde passen, bringt jeder Durchgang eine
    // andere Auswahl
    return withSilent(
      planPractice({ words: [], sentences: shuffle(lesson.review, rng) }, ctx, { words: shuffle(scopeWords(), rng), sentences: [] }, PRACTICE_LESSON_SIZE),
      ctx,
    )
  }

  const earlierSet = new Set(earlier)
  ctx.shaky = shakyItems(items)
  // Fälliges aus der Lernkartei, nur bis hierher Gelerntes: Wörter und Sätze je für sich, die wichtigsten zuerst. Der
  // Teil nimmt sie im Wechsel und hält dafür Zeit frei (DUE_SECONDS in plan.ts)
  const dueWords = pickForReview(
    items.filter((i) => isWord(i.id) && before.has(i.id.slice(2))),
    LESSON_REVIEW_WORDS,
    now,
    false,
  )
  const dueSentences = pickForReview(
    items.filter((i) => isSentence(i.id) && earlierSet.has(i.id.slice(2))),
    LESSON_REVIEW_SENTENCES,
    now,
    false,
  )
  const review = splitItems([...dueWords, ...dueSentences], () => true)
  const previous = parts.slice(0, at)
  // Abwechslung: Sätze zu Regeln früherer Lektionen, aus Lektionen vor dieser (bringen nur Bekanntes mit)
  const sources = ruleSources(c.path)
  const grammar = grammarSentences(
    c,
    [...sources].filter(([, src]) => src.lesson.index < index).map(([id]) => id),
    { words: before, sentences: earlierSet },
    new Set([...introducedSentencesOf(part), ...part.review]),
    LESSON_GRAMMAR_SENTENCES,
    rng,
  )
  const plan = planLesson(
    part,
    ctx,
    review,
    {
      seconds: multi ? PART_SECONDS : LESSON_SECONDS,
      keepAll: multi,
      // aus früheren Teilen der Lektion: der letzte Teil zuerst
      earlier: { sentences: [...previous].reverse().flatMap((p) => shuffle(introducedSentencesOf(p), rng)), words: shuffle(previous.flatMap(newWordsOf), rng) },
      grammar,
    },
  )
  return withSilent(plan, ctx)
}

/**
 * Training zu den Lektionen `lessons` (trainingLessons in content.ts): ihre Grammatik, Wörter und Sätze gemischt.
 * Bekannt ist alles bis einschließlich der letzten dieser Lektionen; Ablenker zuerst aus ihnen.
 */
export function planForTraining(c: CourseIndex, lessons: readonly PathLesson[], audio: AudioCheck, seed: number, items: readonly MemoryItem[] = []): Exercise[] {
  const last = lessons[lessons.length - 1]
  if (!last) return []
  const rng = makeRng(seed)
  const reached = last.index + 1
  const words = lessons.flatMap(newWordsOf)
  const sentences = lessons.flatMap(introducedSentencesOf)
  const pool = [...new Set([...sentences, ...[...sentencesBefore(c.path, reached)].reverse()])]
  const ctx = context(c, knownBefore(c.path, reached), words, pool, last.level, audio, rng)
  ctx.weakForm = weakForms(items)
  const grammar = lessons.flatMap((l) => sentencesByGrammar(l, (id) => c.grammar.get(id)?.examples).groups.map((g) => g.sentences))
  return withSilent(planTraining({ grammar: grammar.filter((g) => g.length), sentences, words }, ctx), ctx)
}

/**
 * Freie Wiederholung: die fälligsten und schwächsten Wörter und Sätze aus der Lernkartei (aufgefüllt mit den
 * schwächsten, wenn wenig fällig ist), jedes in der Form, in der es zuletzt schwerfiel (Hören, Lesen, Bauen …), dazu bis
 * zu REVIEW_SPEAK_WORDS Wörter, die beim Nachsprechen schwerfielen. `reached`: Pfad-Stelle der nächsten offenen Lektion
 * (alles davor gilt als gelernt).
 */
export function planForReview(c: CourseIndex, reached: number, items: readonly MemoryItem[], now: number, audio: AudioCheck, seed: number): Exercise[] {
  const rng = makeRng(seed)
  const usable = items.filter((i) => (isWord(i.id) ? c.words.has(i.id.slice(2)) : c.sentences.has(i.id.slice(2))))
  const set = splitItems(pickForReview(usable, REVIEW_ITEMS, now), () => true)
  const known = new Set([...knownBefore(c.path, reached), ...usable.filter((i) => isWord(i.id)).map((i) => i.id.slice(2))])
  const sentences = [...new Set([...sentencesBefore(c.path, reached), ...usable.filter((i) => isSentence(i.id)).map((i) => i.id.slice(2))])]
  const level = c.path[Math.min(reached, c.path.length - 1)]?.level ?? 1
  const ctx = context(c, known, set.words, sentences.reverse(), level, audio, rng)
  ctx.weakForm = weakForms(usable)
  // Wörter, die zuletzt beim Nachsprechen schwerfielen, kommen dazu (vorn, damit sie sicher drankommen)
  const speakWeak = usable
    .filter((i) => isWord(i.id) && (i.weak?.[SPEAK_FORM] ?? 0) >= SPEAK_WEAK)
    .sort((a, b) => (b.weak?.[SPEAK_FORM] ?? 0) - (a.weak?.[SPEAK_FORM] ?? 0) || a.last - b.last)
    .slice(0, REVIEW_SPEAK_WORDS)
    .map((i) => i.id.slice(2))
  return withSilent(planPractice(set, ctx, { words: speakWeak, sentences: [] }, REVIEW_SIZE), ctx)
}

/**
 * Eine Grammatikregel gezielt üben (Üben → Grammatik, lib/grammar.ts): ihre Sätze (Beispiele und weitere Übungssätze aus
 * `c.practice`), die man im Lernpfad schon hatte (`learned`), jedes Mal eine andere Auswahl in anderer Reihenfolge, dazu
 * Lücken aus den drills der Lektionen, die in diesen Sätzen liegen. Bekannt (Bausteine, Ablenker) ist alles vor der
 * Lektion der Regel und alles Gelernte; Ablenker zuerst aus der Lektion der Regel. Beim Verstehen stehen zuerst die
 * anderen Sätze der Regel zur Wahl: Sie sehen ähnlich aus, man muss also genau lesen. Keine Regel oder nichts gelernt:
 * keine Übungen.
 */
export function planForGrammar(c: CourseIndex, id: string, learned: Learned, audio: AudioCheck, seed: number): Exercise[] {
  const point = c.grammar.get(id)
  const src = ruleSources(c.path).get(id)
  if (!point || !src) return []
  const rng = makeRng(seed)
  const own = shuffle(
    ruleSentences(
      point,
      learned,
      (x) => {
        const s = c.sentences.get(x)
        return !!s && canBuild(s)
      },
      c.practice?.get(id),
    ),
    rng,
  )
  if (!own.length) return []
  const known = new Set([...knownBefore(c.path, src.lesson.index), ...learned.words])
  const recent = c.path
    .flatMap(introducedSentencesOf)
    .filter((x) => learned.sentences.has(x))
    .reverse()
  const pool = [...new Set([...own, ...recent, ...[...sentencesBefore(c.path, src.lesson.index)].reverse()])]
  const ctx = context(c, known, newWordsOf(src.lesson), pool, src.lesson.level, audio, rng)
  const drills = c.path.flatMap((l) => l.drills ?? [])
  return withSilent(planGrammar({ sentences: own, drills }, ctx), ctx)
}

/** Einstufungstest: die Übungen und aus welcher übersprungenen Einheit jedes abgefragte Wort und jeder Satz stammt */
export interface PlacementPlan {
  plan: Exercise[]
  unitOf: Map<ItemId, string>
}

/**
 * Einstufungstest vor einem Sprung im Pfad (lib/placement.ts, skippedUnits): je übersprungener Einheit tasksPerUnit
 * Aufgaben aus ihren noch offenen Lektionen, etwa zur Hälfte Sätze (nur baubare; eigene Lern- und Übungssätze vor
 * wiederholten) und Wörter, zufällig gewählt; fehlt das eine, füllt das andere auf. Kein Wort und kein Satz zweimal.
 * Bekannt (Ablenker, Bausteine) ist alles bis zum Ende der letzten übersprungenen Lektion, Ablenker zuerst aus den
 * übersprungenen Wörtern.
 */
export function planForPlacement(c: CourseIndex, units: readonly SkippedUnit[], audio: AudioCheck, seed: number): PlacementPlan {
  const lessons = units.flatMap((u) => u.lessons)
  if (!lessons.length) return { plan: [], unitOf: new Map() }
  const rng = makeRng(seed)
  const end = Math.max(...lessons.map((l) => l.index)) + 1
  const n = tasksPerUnit(units.length)
  const usable = (k: string) => c.words.has(k) && !c.names?.has(k)
  const buildable = (id: string) => {
    const s = c.sentences.get(id)
    return !!s && canBuild(s)
  }
  const usedWords = new Set<string>()
  const usedSentences = new Set<string>()
  const groups: ReviewSet[] = units.map((u) => {
    const words = shuffle([...new Set(u.lessons.flatMap(newWordsOf))].filter((k) => usable(k) && !usedWords.has(k)), rng)
    const fresh = (ids: string[]) => shuffle([...new Set(ids)].filter((id) => buildable(id) && !usedSentences.has(id)), rng)
    const own = fresh(u.lessons.filter((l) => l.kind === 'neu').flatMap(introducedSentencesOf))
    const sentences = [...new Set([...own, ...fresh(u.lessons.flatMap((l) => l.review))])]
    const nSentences = Math.min(sentences.length, Math.max(Math.ceil(n / 2), n - words.length))
    const set = { words: words.slice(0, n - nSentences), sentences: sentences.slice(0, nSentences) }
    set.words.forEach((k) => usedWords.add(k))
    set.sentences.forEach((id) => usedSentences.add(id))
    return set
  })
  const skippedWords = shuffle([...new Set(lessons.flatMap(newWordsOf))], rng)
  const pool = [...new Set([...groups.flatMap((g) => g.sentences), ...[...sentencesBefore(c.path, end)].reverse()])]
  const ctx = context(c, knownBefore(c.path, end), skippedWords, pool, c.path[end - 1]?.level ?? 1, audio, rng)
  const planned = planPlacement(groups, ctx)
  const unitOf = new Map<ItemId, string>()
  planned.forEach((exercises, i) => exercises.flatMap(itemsOf).forEach((id) => unitOf.set(id, units[i].id)))
  return { plan: withSilent(planned.flat(), ctx), unitOf }
}

/** Abschlusstest: die Aufgaben eines Versuchs und sein Lesetext */
export interface ExamPlan {
  tasks: ExamTask[]
  reading?: string
}

/**
 * Abschlusstest der Stufe `level` (lib/exam.ts): aus jeder Einheit der Stufe etwa gleich viele Wörter und Sätze
 * (balancedPick), Sätze nur aus mindestens zwei Wörtern, Hören nur mit Aufnahme, Lücken aus den drills der Lektionen.
 * Nach dem Lesen kommen die Verständnisfragen eines Lesetexts (pickReading: nicht `lastReading`). Bekannt (Ablenker,
 * Bausteine) ist alles bis zum Ende der Stufe.
 */
export function planForExam(
  c: CourseIndex,
  level: number,
  readings: readonly ReadingText[],
  lastReading: string | undefined,
  audio: AudioCheck,
  seed: number,
): ExamPlan {
  const rng = makeRng(seed)
  const inLevel = c.path.filter((l) => l.level === level)
  const lessons = inLevel.filter((l) => l.kind === 'neu')
  if (!lessons.length) return { tasks: [] }
  const units = [...new Set(lessons.map((l) => l.unitId))]
  const end = Math.max(...inLevel.map((l) => l.index)) + 1
  const of = (unit: string) => lessons.filter((l) => l.unitId === unit)
  const perUnit = (list: (unit: string) => string[]) => new Map(units.map((u) => [u, list(u)]))
  /** echter Satz: mindestens zwei Wörter */
  const real = (id: string) => {
    const s = c.sentences.get(id)
    return s && canBuild(s) ? s : undefined
  }
  const heard = (id: string) => audio.sentence(real(id)!)
  const words = perUnit((u) => of(u).flatMap(newWordsOf).filter((k) => c.words.has(k) && !c.names?.has(k) && audio.word(k)))
  const sentences = perUnit((u) => of(u).flatMap(introducedSentencesOf).filter((id) => !!real(id)))
  /** Lücken: je Satz die erste aus den drills, bei der Einheit der Lektion, die sie übt */
  const drills = new Map<string, Drill>()
  for (const l of lessons) for (const d of l.drills ?? []) if (real(d.s) && !drills.has(d.s)) drills.set(d.s, d)
  const gaps = perUnit((u) => of(u).flatMap((l) => (l.drills ?? []).map((d) => d.s)).filter((id) => drills.has(id)))
  const picked = balancedPick(
    [
      { slot: 'hearWord', byUnit: words, pool: 'word' },
      { slot: 'hearSentence', byUnit: perUnit((u) => sentences.get(u)!.filter(heard)), pool: 'sentence' },
      { slot: 'readSentence', byUnit: sentences, pool: 'sentence' },
      { slot: 'gap', byUnit: gaps, pool: 'sentence' },
      { slot: 'buildDe', byUnit: sentences, pool: 'sentence' },
      { slot: 'buildAudio', byUnit: perUnit((u) => sentences.get(u)!.filter(heard)), pool: 'sentence' },
    ],
    units,
    rng,
  )
  const ids = (slot: ExamSlot) => (picked.get(slot) ?? []).map((p) => p.id)
  const pool = shuffle([...new Set(sentencesBefore(c.path, end))], rng)
  const ctx = context(c, knownBefore(c.path, end), [], pool, level, audio, rng)
  const built = planExam(
    {
      hearWord: ids('hearWord'),
      hearSentence: ids('hearSentence'),
      readSentence: ids('readSentence'),
      gap: ids('gap').map((id) => drills.get(id)!),
      buildDe: ids('buildDe'),
      buildAudio: ids('buildAudio'),
    },
    ctx,
  )
  const reading = pickReading(readings, lastReading, rng)
  const text = readings.find((t) => t.id === reading)
  const tasks: ExamTask[] = []
  for (const slot of SLOT_ORDER) {
    const part = EXAM_SLOTS[slot].part
    ;(picked.get(slot) ?? []).forEach((p, i) => {
      const ex = built[slot][i]
      if (ex) tasks.push({ part, slot, unit: p.unit, ex })
    })
    // der Lesetext nach dem Lesen, vor dem Satzbau
    if (slot === 'gap' && text) for (const q of examQuestions(text)) tasks.push({ part: 'lesetext', text: text.id, q })
  }
  return { tasks, ...(text ? { reading: text.id } : {}) }
}

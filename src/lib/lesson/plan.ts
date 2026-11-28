// Ablauf einer Lektion: Aus den Lerninhalten entsteht eine feste Folge von Übungen (gleicher Startwert, gleiche
// Folge). Reine Rechenlogik ohne Svelte-Zustand, damit sie sich testen lässt.
//
// Neue Lektion („neu“):
//   1. neue Wörter in Dreiergruppen: vorstellen, dann gleich abfragen (Bedeutung, Hören, Zeichen im Wechsel)
//   2. Paare finden mit den neuen Wörtern
//   3. je Grammatikpunkt (auch Kultur-Einschübe): erklären, dann gleich seine Lernsätze vorstellen und bauen, erst
//      danach der nächste Punkt. Seine Lernsätze sind die Beispiele (examples), die Lernsätze der Lektion sind; ein
//      Satz, der Beispiel mehrerer Punkte ist, kommt nach dem letzten davon. So folgt nie eine Erklärung direkt auf
//      die andere, und kein Satz wird vor der Regel gebaut, die er zeigt (genug Sätze je Punkt: Inhaltsprüfung).
//   4. übrige Lernsätze: vorstellen, dann aus Bausteinen bauen
//   5. Übungsblock gemischt: Übungssätze (bauen, übersetzen, hören), Lücken, Lernsätze noch einmal anders,
//      Wiederholung früherer Sätze und Wörter
// Wiederholung, Test und die freie Wiederholung im Pfad: nur der gemischte Übungsblock aus früher Gelerntem.
// Namen (Zusatzwörter mit k: "name") werden nur vorgestellt und kommen dann in Sätzen vor: keine Wortabfrage, keine
// Paare, keine Ablenker.
import { newWordsOf, type GrammarPoint, type Lesson, type Sentence } from '../content.ts'
import { shuffle, type Rng } from '../rng.ts'
import type { Word } from '../types.ts'
import { buildTiles, sameMeaning, translationOptions, wordOptions } from './distractors.ts'
import type { Exercise } from './exercises.ts'

export interface PlanContext {
  word: (key: string) => Word | undefined
  sentence: (id: string) => Sentence | undefined
  grammar: (id: string) => GrammarPoint | undefined
  /** gibt es eine Aufnahme für das Wort? */
  wordAudio: (key: string) => boolean
  /** Personenname? Namen werden nicht als Wort abgefragt */
  isName: (key: string) => boolean
  /** lässt sich der Satz vorspielen (eigene Aufnahme oder alle Wörter einzeln)? */
  sentenceAudio: (id: string) => boolean
  /** Wörter für Ablenker in Abfragen, bevorzugte zuerst (Lektion, bekannte, weitere der Stufe); ohne Namen */
  wordPool: string[]
  /** bekannte Wörter für Satzbausteine (nur Gelerntes, damit Ablenker lesbar sind); ohne Namen */
  tilePool: string[]
  /** bekannte Sätze für Übersetzungs-Ablenker, bevorzugte zuerst */
  sentencePool: string[]
  rng: Rng
}

/** Zum Wiederholen ausgewählt: Wörter und Sätze (z. B. aus der Lernkartei) */
export interface ReviewSet {
  words: string[]
  sentences: string[]
}

const WORD_OPTIONS = 4
const TRANSLATE_OPTIONS = 3
const GROUP = 3
const PAIRS_MAX = 5
/** Obergrenze einer Lektion (ohne Wiederholungen von Fehlern), damit sie in etwa 10 Minuten passt */
const MAX_EXERCISES = 40

function wordChoice(key: string, mode: 'zh-de' | 'de-zh' | 'audio-zh', ctx: PlanContext): Exercise {
  const m = mode === 'audio-zh' && !ctx.wordAudio(key) ? 'de-zh' : mode
  return { kind: 'word-choice', key, mode: m, options: wordOptions(key, ctx.wordPool, ctx.word, WORD_OPTIONS, ctx.rng) }
}

/** Paare: bis zu PAIRS_MAX Wörter ohne gemeinsame Bedeutung (sonst wären zwei Zuordnungen richtig) */
function pairsOf(keys: readonly string[], ctx: PlanContext): Exercise | null {
  const chosen: Word[] = []
  const out: string[] = []
  for (const k of keys) {
    const w = ctx.word(k)
    if (!w || ctx.isName(k) || chosen.some((c) => c.s === w.s || sameMeaning(c, w))) continue
    chosen.push(w)
    out.push(k)
    if (out.length >= PAIRS_MAX) break
  }
  return out.length >= 3 ? { kind: 'pairs', keys: out } : null
}

function translate(s: Sentence, prompt: 'zh' | 'audio', ctx: PlanContext): Exercise {
  const p = prompt === 'audio' && !ctx.sentenceAudio(s.id) ? 'zh' : prompt
  return { kind: 'translate', id: s.id, prompt: p, options: translationOptions(s, ctx.sentencePool, ctx.sentence, TRANSLATE_OPTIONS, ctx.rng) }
}

function build(s: Sentence, prompt: 'de' | 'audio', extra: number, ctx: PlanContext): Exercise {
  const p = prompt === 'audio' && !ctx.sentenceAudio(s.id) ? 'de' : prompt
  return { kind: 'build', id: s.id, prompt: p, tiles: buildTiles(s, ctx.tilePool, ctx.word, extra, ctx.rng) }
}

/** Satzübung im Wechsel der Formen; `i` wählt die Form */
const SENTENCE_FORMS = ['build-de', 'translate-zh', 'translate-audio', 'build-audio'] as const
function sentenceExercise(s: Sentence, i: number, ctx: PlanContext): Exercise {
  switch (SENTENCE_FORMS[i % SENTENCE_FORMS.length]) {
    case 'build-de':
      return build(s, 'de', 2, ctx)
    case 'translate-zh':
      return translate(s, 'zh', ctx)
    case 'translate-audio':
      return translate(s, 'audio', ctx)
    default:
      return build(s, 'audio', 1, ctx)
  }
}

const WORD_MODES = ['zh-de', 'audio-zh', 'de-zh'] as const

/**
 * Zu welchem Grammatikpunkt gehört ein Satz? Zum letzten der Punkte (in Lektionsreihenfolge), der ihn als Beispiel
 * nennt: Dann sind alle Regeln, die der Satz zeigt, erklärt, wenn er gebaut wird. Satz-ID → Grammatik-ID.
 */
export function lessonSentenceOwners(points: readonly Pick<GrammarPoint, 'id' | 'examples'>[]): Map<string, string> {
  const owner = new Map<string, string>()
  for (const g of points) for (const id of g.examples) owner.set(id, g.id)
  return owner
}

/**
 * Übungsblock mischen, ohne dass dieselbe Übungsart oder derselbe Satz direkt hintereinander kommt (soweit möglich)
 */
export function mixBlock(items: readonly Exercise[], rng: Rng): Exercise[] {
  const out = shuffle(items, rng)
  const clash = (a: Exercise, b: Exercise) => a.kind === b.kind || ('id' in a && 'id' in b && a.id === b.id)
  for (let i = 1; i < out.length; i++) {
    if (!clash(out[i - 1], out[i])) continue
    const j = out.findIndex((e, k) => k > i && !clash(out[i - 1], e) && (k + 1 >= out.length || !clash(out[i], out[k + 1])))
    if (j > 0) [out[i], out[j]] = [out[j], out[i]]
  }
  return out
}

/** Übungen für Wiederholungen: Wörter abfragen, Paare, Sätze in wechselnder Form */
function reviewBlock(set: ReviewSet, ctx: PlanContext, offset = 0): Exercise[] {
  const block: Exercise[] = []
  set.words
    .filter((k) => ctx.word(k) && !ctx.isName(k))
    .forEach((k, i) => block.push(wordChoice(k, WORD_MODES[(i + offset) % WORD_MODES.length], ctx)))
  set.sentences.forEach((id, i) => {
    const s = ctx.sentence(id)
    if (s) block.push(sentenceExercise(s, i + offset, ctx))
  })
  return block
}

/** Neue Lektion: vorstellen, erklären, üben, wiederholen */
export function planLesson(lesson: Lesson, ctx: PlanContext, review: ReviewSet = { words: [], sentences: [] }): Exercise[] {
  if (lesson.kind !== 'neu') return planPractice({ words: newWordsOf(lesson), sentences: lesson.review }, ctx, review, 24)

  const intro: Exercise[] = []
  const words = newWordsOf(lesson).filter((k) => ctx.word(k))

  // 1. Wörter in Gruppen: erst vorstellen, dann gleich abfragen (Namen nur vorstellen)
  for (let g = 0; g < words.length; g += GROUP) {
    const group = words.slice(g, g + GROUP)
    for (const k of group) intro.push({ kind: 'word-intro', key: k })
    shuffle(
      group.filter((k) => !ctx.isName(k)),
      ctx.rng,
    ).forEach((k, i) => intro.push(wordChoice(k, WORD_MODES[(g + i) % WORD_MODES.length], ctx)))
  }
  // 2. Paare mit den neuen Wörtern (bei wenigen neuen mit bekannten aufgefüllt)
  const quizWords = words.filter((k) => !ctx.isName(k))
  const pairs = pairsOf([...quizWords, ...shuffle(ctx.tilePool.filter((k) => !words.includes(k)), ctx.rng)], ctx)
  if (pairs && quizWords.length >= 2) intro.push(pairs)

  // 3. Grammatik: jeder Punkt mit seinen Lernsätzen (vorstellen, dann bauen mit einem Ablenker)
  const learn = lesson.sentences.map(ctx.sentence).filter((s): s is Sentence => !!s)
  const learnSentence = (s: Sentence) => {
    intro.push({ kind: 'sentence-intro', id: s.id }, build(s, 'de', 1, ctx))
  }
  const points = lesson.grammar.flatMap((id) => ctx.grammar(id) ?? [])
  const owner = lessonSentenceOwners(points)
  for (const g of points) {
    intro.push({ kind: 'grammar', id: g.id })
    for (const s of learn) if (owner.get(s.id) === g.id) learnSentence(s)
  }

  // 4. übrige Lernsätze
  for (const s of learn) if (!owner.has(s.id)) learnSentence(s)

  // 5. Übungsblock
  const block: Exercise[] = []
  lesson.practice.forEach((id, i) => {
    const s = ctx.sentence(id)
    if (s) block.push(sentenceExercise(s, i, ctx))
  })
  // Lernsätze noch einmal in anderer Form: verstehen (lesen oder hören)
  learn.forEach((s, i) => block.push(translate(s, i % 2 ? 'zh' : 'audio', ctx)))
  for (const d of lesson.drills ?? []) {
    const s = ctx.sentence(d.s)
    const right = s?.words[d.gap]
    if (!s || !right) continue
    block.push({ kind: 'gap', id: s.id, gap: d.gap, options: shuffle([right, ...d.wrong.filter((k) => ctx.word(k))], ctx.rng) })
  }
  // Wiederholung: Sätze aus der Lektion (review) und aus der Lernkartei
  const reviewSentences = [...new Set([...lesson.review, ...review.sentences])]
  block.push(...reviewBlock({ words: review.words.filter((k) => !words.includes(k)), sentences: reviewSentences }, ctx, 1))

  const room = Math.max(0, MAX_EXERCISES - intro.length)
  return [...intro, ...mixBlock(block, ctx.rng).slice(0, room)]
}

/**
 * Übungen ohne neue Inhalte: Wiederholungs- und Testlektionen, freie Wiederholung im Pfad. `extra` sind
 * zusätzlich ausgewählte Elemente (Lernkartei); `size` begrenzt die Zahl der Übungen.
 */
export function planPractice(set: ReviewSet, ctx: PlanContext, extra: ReviewSet = { words: [], sentences: [] }, size = 16): Exercise[] {
  const words = [...new Set([...extra.words, ...set.words])].filter((k) => ctx.word(k) && !ctx.isName(k))
  const sentences = [...new Set([...extra.sentences, ...set.sentences])].filter((id) => ctx.sentence(id))
  // etwa ein Drittel Wörter, der Rest Sätze; Paare, wenn genug Wörter da sind
  const nWords = Math.min(words.length, Math.max(3, Math.round(size / 3)))
  const chosenWords = words.slice(0, nWords)
  const chosenSentences = sentences.slice(0, Math.max(0, size - nWords - 1))
  const block = reviewBlock({ words: chosenWords, sentences: chosenSentences }, ctx)
  const pairs = pairsOf(shuffle(words, ctx.rng), ctx)
  if (pairs && words.length >= 4) block.push(pairs)
  return mixBlock(block, ctx.rng).slice(0, size)
}

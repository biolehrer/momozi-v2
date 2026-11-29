// Ablauf einer Lektion: Aus den Lerninhalten entsteht eine feste Folge von Übungen (gleicher Startwert, gleiche
// Folge). Reine Rechenlogik ohne Svelte-Zustand, damit sie sich testen lässt.
//
// Eine Lektion besteht aus Teilen (content.ts, partsOf), kurzen Einheiten, die man einzeln durchläuft. Jeder Teil ist
// auf eine Richtzeit ausgelegt (PART_SECONDS, etwa 6 Minuten bei gemütlichem Tempo, geschätzt je Übungsart).
// Ein Teil einer neuen Lektion („neu“):
//   1. neue Wörter in Dreiergruppen: vorstellen, dann gleich abfragen (Bedeutung, Hören, Zeichen im Wechsel)
//   2. Paare finden mit den neuen Wörtern
//   3. je Grammatikpunkt (auch Kultur-Einschübe): erklären, dann gleich seine Lernsätze aus Bausteinen bauen, erst
//      danach der nächste Punkt. Welche Lernsätze zu welchem Punkt gehören, bestimmt sentencesByGrammar
//      (content.ts), dieselbe Zuordnung, mit der die Inhaltsprüfung mindestens zwei Sätze je Punkt verlangt. So folgt
//      nie eine Erklärung direkt auf die andere, und kein Satz wird vor der Regel gebaut, die er zeigt. Die Karte
//      zeigt einen dieser Sätze als Beispiel; gebaut werden danach die übrigen, das Beispiel sicher im Übungsblock.
//   4. übrige Lernsätze bauen
//   Lernsätze werden nicht erst fertig vorgestellt: Man übersetzt sie gleich selbst aus Bausteinen, mit ein paar
//   Ablenkern als Fallen (selbst knobeln prägt sich besser ein). Die Rückmeldung zeigt danach den Satz, beim ersten
//   Mal auch die wörtliche Übersetzung und den Hinweis.
//   5. Übungsblock: jeder Satz des Teils in zwei bis drei Formen, dazu Sätze aus früheren Teilen der Lektion,
//      Wiederholungssätze und Fälliges aus der Lernkartei, so viel in die Richtzeit passt, Wichtiges zuerst (fill).
//      Jeder Übungssatz und jede Lücke des Teils kommt mindestens einmal vor. Verstehen (übersetzen, hören) und
//      bilden (bauen, Lücken) wechseln sich ab, der Satzbau verteilt sich über den ganzen Block (interleave): Wer nur
//      einen Teil der Runde schafft, hat trotzdem Sätze gebaut. Denselben Satz erst verstehen, dann bilden.
// Teile von Wiederholungen und Tests und die gemischte Runde einer geschafften Lektion (planReview): jeden Satz
// verstehen und bauen, dazu Wörter. Freie Wiederholung im Pfad und Wiederholungen ohne Teile: planPractice.
// Gebaut werden nur Sätze aus mindestens zwei Wörtern: Ein Wort allein ist kein Satz und ein einzelner Baustein keine
// Aufgabe. Zusammengesetzte Wörter liegen im Übungsblock im Wechsel ganz oder zerlegt als Bausteine (你好 oder 你 + 好).
// Ablenker beim Satzbau: drei, nach dem Gehörten zwei (TILE_DISTRACTORS), Regeln in distractors.ts.
// Namen (Zusatzwörter mit k: "name") werden nur vorgestellt und kommen dann in Sätzen vor: keine Wortabfrage, keine
// Paare, keine Ablenker.
import { BUILD_WORDS_MIN, newWordsOf, sentencesByGrammar, type Drill, type GrammarPoint, type Lesson, type Sentence } from '../content.ts'
import { shuffle, type Rng } from '../rng.ts'
import type { Word } from '../types.ts'
import { buildTiles, canSplit, sameMeaning, translationOptions, wordOptions, type CourseSentences } from './distractors.ts'
import type { Exercise, ExerciseKind } from './exercises.ts'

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
  /** bekannte Wörter für Satzbausteine (nur Gelerntes, damit Ablenker lesbar sind), kürzlich gelernte zuerst; ohne Namen */
  tilePool: string[]
  /** bekannte Sätze für Übersetzungs-Ablenker, bevorzugte zuerst */
  sentencePool: string[]
  /**
   * Zerlegt dieser Satzbau zusammengesetzte Wörter in bekannte Wörter (你好 → 你 + 好)? Gefragt wird nur bei Sätzen,
   * in denen sich etwas zerlegen lässt; die Antwort wechselt bei jedem Aufruf. Fehlt es, bleiben die Wörter ganz.
   */
  splitTiles?: () => boolean
  /** alle Sätze des Kurses: Ablenker dürfen keinen gleichwertigen anderen Satz ergeben, verwandte Wörter zuerst */
  course?: CourseSentences
  rng: Rng
}

/** Zum Wiederholen ausgewählt: Wörter und Sätze (z. B. aus der Lernkartei) */
export interface ReviewSet {
  words: string[]
  sentences: string[]
}

/** Was ein Teil einer neuen Lektion einführt und übt: ein Teil aus partsOf oder eine Lektion ohne Teile */
export type PartInput = Pick<Lesson, 'words' | 'grammar' | 'sentences' | 'practice' | 'review'> & {
  extra?: readonly string[]
  drills?: readonly Drill[]
}

export interface PartOptions {
  /** Richtzeit in Sekunden: PART_SECONDS, für eine Lektion ohne Teile LESSON_SECONDS */
  seconds?: number
  /** jeder Übungssatz und jede Lücke mindestens einmal, auch wenn die Richtzeit dafür nicht reicht */
  keepAll?: boolean
  /** Sätze und Wörter aus früheren Teilen der Lektion, bevorzugte zuerst: festigen, solange Zeit ist */
  earlier?: ReviewSet
}

/** Geschätzte Sekunden je Übungsart bei gemütlichem Tempo: lesen, hören, antworten, Rückmeldung lesen */
export const SECONDS: Readonly<Record<ExerciseKind, number>> = {
  'word-intro': 8,
  'word-choice': 7,
  pairs: 25,
  grammar: 45,
  build: 20,
  translate: 12,
  gap: 12,
  // wird erst nach der Planung eingestreut (speak.ts) und zählt nicht zur Richtzeit
  speak: 15,
}
/** Richtzeit eines Lektionsteils: etwa 6 Minuten bei gemütlichem Tempo; wer schnell ist, braucht etwa die Hälfte */
export const PART_SECONDS = 360
/** Richtzeit einer Lektion ohne Teile, etwa 10 Minuten */
export const LESSON_SECONDS = 600
/** Richtzeit eines Trainings: anderthalb Teile, etwa 9 Minuten */
export const TRAINING_SECONDS = Math.round(PART_SECONDS * 1.5)
/** Sätze aus früheren Teilen der Lektion, die ein Teil noch einmal übt */
const EARLIER_SENTENCES = 4
/** Wortabfragen in einer Wiederholungsrunde (planReview) höchstens, auch wenn noch Zeit wäre */
const REVIEW_WORDS = 12

const WORD_OPTIONS = 4
const TRANSLATE_OPTIONS = 3
/** Ablenker beim Satzbau nach der Übersetzung bzw. nach dem Gehörten (höchstens; distractors.ts begrenzt die Bausteine) */
export const TILE_DISTRACTORS = { de: 3, audio: 2 } as const
const GROUP = 3
const PAIRS_MAX = 5
const NONE: ReviewSet = { words: [], sentences: [] }

/** geschätzte Dauer einer Folge von Übungen in Sekunden (ohne Wiederholungen von Fehlern) */
export function secondsOf(exercises: readonly Exercise[]): number {
  return exercises.reduce((n, e) => n + SECONDS[e.kind], 0)
}

/** Satzbau braucht mindestens zwei Wörter (BUILD_WORDS_MIN): Ein Wort allein ist kein Satz, ein einzelner Baustein nichts zu bauen */
export function canBuild(s: Pick<Sentence, 'words'>): boolean {
  return s.words.length >= BUILD_WORDS_MIN
}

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

/**
 * Satz aus Bausteinen bauen; ein Satz aus nur einem Wort wird stattdessen übersetzt. `alternate`: zusammengesetzte
 * Wörter im Wechsel zerlegen (ctx.splitTiles), sonst bleiben sie ganz.
 */
function build(s: Sentence, prompt: 'de' | 'audio', ctx: PlanContext, alternate = false): Exercise {
  if (!canBuild(s)) return translate(s, prompt === 'audio' ? 'audio' : 'zh', ctx)
  const p = prompt === 'audio' && !ctx.sentenceAudio(s.id) ? 'de' : prompt
  const split = alternate && !!ctx.splitTiles && canSplit(s, ctx.tilePool, ctx.word) && ctx.splitTiles()
  const tiles = buildTiles(s, ctx.tilePool, ctx.word, TILE_DISTRACTORS[p], ctx.rng, { split, audio: p === 'audio', course: ctx.course })
  return { kind: 'build', id: s.id, prompt: p, tiles }
}

/**
 * Formen einer Satzübung: R Übersetzung zum gelesenen Satz wählen, H zum gehörten, B nach der Übersetzung bauen,
 * D nach dem Gehörten bauen
 */
type Form = 'R' | 'H' | 'B' | 'D'

/** Form `f`, wenn sie für den Satz geht: ohne Aufnahme nichts zum Hören, ein einzelnes Wort wird übersetzt statt gebaut */
function formFor(s: Sentence, f: Form, ctx: PlanContext): Form {
  const audio = ctx.sentenceAudio(s.id)
  const g: Form = audio ? f : f === 'H' ? 'R' : f === 'D' ? 'B' : f
  if (canBuild(s)) return g
  return g === 'D' && audio ? 'H' : g === 'B' || g === 'D' ? 'R' : g
}

function sentenceForm(s: Sentence, f: Form, ctx: PlanContext): Exercise {
  switch (f) {
    case 'R':
      return translate(s, 'zh', ctx)
    case 'H':
      return translate(s, 'audio', ctx)
    case 'B':
      return build(s, 'de', ctx, true)
    default:
      return build(s, 'audio', ctx, true)
  }
}

/** Satzübung im Wechsel der Formen; `i` wählt die Form */
const ROTATION: readonly Form[] = ['B', 'R', 'H', 'D']
function sentenceExercise(s: Sentence, i: number, ctx: PlanContext): Exercise {
  return sentenceForm(s, formFor(s, ROTATION[i % ROTATION.length], ctx), ctx)
}

const WORD_MODES = ['zh-de', 'audio-zh', 'de-zh'] as const

/**
 * Übungsblock mischen, ohne dass derselbe Satz oder dieselbe Übungsart direkt hintereinander kommt (soweit möglich;
 * derselbe Satz zählt mehr)
 */
export function mixBlock(items: readonly Exercise[], rng: Rng): Exercise[] {
  const out = shuffle(items, rng)
  const sameSentence = (a: Exercise, b: Exercise) => 'id' in a && 'id' in b && a.id === b.id
  const similar = (a: Exercise, b: Exercise) => a.kind === b.kind || sameSentence(a, b)
  for (const clash of [sameSentence, similar]) {
    for (let i = 1; i < out.length; i++) {
      if (!clash(out[i - 1], out[i])) continue
      const j = out.findIndex(
        (e, k) =>
          k > i &&
          !clash(out[i - 1], e) &&
          (k + 1 >= out.length || !clash(out[i], out[k + 1])) &&
          (k - 1 === i || !sameSentence(out[k - 1], out[i])),
      )
      if (j > 0) [out[i], out[j]] = [out[j], out[i]]
    }
  }
  return out
}

/** Der Satz einer Satzübung (übersetzen, bauen, Lücke) */
function sentenceOf(e: Exercise | undefined): string | undefined {
  return e?.kind === 'translate' || e?.kind === 'build' || e?.kind === 'gap' ? e.id : undefined
}

/**
 * Übungsblock aus den Übungen zum Verstehen (Wörter, übersetzen, hören) und zum Bilden (bauen, Lücken) zusammenfügen:
 * Das Bilden verteilt sich gleichmäßig über den Block, je eine Übung am Anfang ihres Abschnitts, statt erst am Ende zu
 * kommen. Wer nur einen Teil der Runde schafft, hat so trotzdem Sätze gebaut. Einen Satz, den es im Block auch zu
 * verstehen gibt, erst einmal verstehen, dann bilden, und nie zwei Übungen zum selben Satz direkt hintereinander,
 * soweit möglich. Sonst bleibt die Reihenfolge innerhalb der beiden Listen.
 */
export function interleave(understand: readonly Exercise[], produce: readonly Exercise[]): Exercise[] {
  const u = [...understand]
  const p = [...produce]
  const total = p.length
  const n = u.length + p.length
  const out: Exercise[] = []
  let made = 0
  const notAfterSame = (e: Exercise) => {
    const id = sentenceOf(e)
    return !id || id !== sentenceOf(out[out.length - 1])
  }
  /** Sätze, die es im Block zu verstehen gibt, und die davon schon verstanden sind */
  const toUnderstand = new Set(u.map(sentenceOf))
  const understood = new Set<string | undefined>()
  const ready = (e: Exercise) => {
    const id = sentenceOf(e)
    return !id || !toUnderstand.has(id) || understood.has(id)
  }
  const take = (list: Exercise[], i: number) => {
    const [e] = list.splice(i, 1)
    if (list === u) understood.add(sentenceOf(e))
    else made++
    return e
  }
  /** Bleibt nur noch der Satz davor: weiter vorn einschieben, wo kein Nachbar zum selben Satz gehört, nicht vor `from` */
  const insert = (e: Exercise, from: number) => {
    const id = sentenceOf(e)
    let k = out.length
    while (k > from && (sentenceOf(out[k - 1]) === id || sentenceOf(out[k]) === id)) k--
    out.splice(k, 0, e)
  }
  while (u.length || p.length) {
    // fällig, sobald das Bilden hinter der gleichmäßigen Verteilung zurückliegt
    const due = p.length > 0 && (!u.length || made < Math.ceil(((out.length + 1) * total) / n))
    if (due) {
      const i = p.findIndex((e) => ready(e) && notAfterSame(e))
      if (i >= 0) {
        out.push(take(p, i))
        continue
      }
      if (!u.length) {
        const e = take(p, 0)
        insert(e, out.findIndex((x) => x.kind === 'translate' && x.id === sentenceOf(e)) + 1)
        continue
      }
      // wartet noch auf das Verstehen seines Satzes: das zuerst
      const waiting = new Set(p.filter((e) => !ready(e)).map(sentenceOf))
      const j = u.findIndex((e) => waiting.has(sentenceOf(e)) && notAfterSame(e))
      if (j >= 0) {
        out.push(take(u, j))
        continue
      }
    }
    const j = u.findIndex(notAfterSame)
    if (j >= 0) out.push(take(u, j))
    else insert(take(u, 0), 0)
  }
  return out
}

/** Kandidat für einen Übungsblock; erzeugt wird die Übung erst, wenn sie in die Richtzeit passt */
interface Slot {
  /** Übungsart, für die geschätzte Dauer */
  kind: ExerciseKind
  /** 0: verstehen (Wörter, übersetzen, hören), 1: bilden (bauen, Lücken); im Block im Wechsel (interleave) */
  phase: 0 | 1
  /** Vorrang: 0 kommt immer (mit keepAll), sonst kleinere zuerst, solange Zeit ist */
  rank: number
  make: () => Exercise
}

function formSlot(s: Sentence, f: Form, rank: number, ctx: PlanContext): Slot {
  const form = formFor(s, f, ctx)
  const builds = form === 'B' || form === 'D'
  return { kind: builds ? 'build' : 'translate', phase: builds ? 1 : 0, rank, make: () => sentenceForm(s, form, ctx) }
}

/** Satzübungen in den Formen `forms`, soweit sie für den Satz gehen und ohne doppelte, mit Vorrang `ranks` */
function formSlots(s: Sentence, forms: readonly Form[], ranks: readonly number[], ctx: PlanContext): Slot[] {
  const out: Form[] = []
  for (const f of forms) {
    const g = formFor(s, f, ctx)
    if (!out.includes(g)) out.push(g)
  }
  return out.slice(0, ranks.length).map((f, i) => formSlot(s, f, ranks[i], ctx))
}

function wordSlot(key: string, mode: number, rank: number, ctx: PlanContext): Slot {
  return { kind: 'word-choice', phase: 0, rank, make: () => wordChoice(key, WORD_MODES[mode % WORD_MODES.length], ctx) }
}

/**
 * Was in `seconds` passt, nach Vorrang; Gleichrangiges in der gegebenen Reihenfolge. Dann je Phase gemischt und
 * zusammengefügt: Bilden verteilt über den ganzen Block (interleave).
 */
function fill(slots: readonly Slot[], seconds: number, keepAll: boolean, rng: Rng): Exercise[] {
  let left = seconds
  const chosen: Slot[] = []
  for (const s of [...slots].sort((a, b) => a.rank - b.rank)) {
    const cost = SECONDS[s.kind]
    if (cost > left && !(keepAll && s.rank === 0)) continue
    chosen.push(s)
    left -= cost
  }
  const made = chosen.map((s) => ({ phase: s.phase, ex: s.make() }))
  const [understand, produce] = ([0, 1] as const).map((phase) =>
    mixBlock(
      made.filter((m) => m.phase === phase).map((m) => m.ex),
      rng,
    ),
  )
  return interleave(understand, produce)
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

/**
 * Ein Teil einer neuen Lektion (oder eine Lektion ohne Teile): vorstellen, erklären, üben, wiederholen. `review`:
 * fällige Wörter und Sätze aus der Lernkartei, kommen nur dran, wenn noch Zeit ist.
 */
export function planLesson(part: PartInput, ctx: PlanContext, review: ReviewSet = NONE, opts: PartOptions = {}): Exercise[] {
  const { seconds = LESSON_SECONDS, keepAll = false, earlier = NONE } = opts
  const intro: Exercise[] = []
  const words = newWordsOf(part).filter((k) => ctx.word(k))

  // 1. Wörter in Gruppen: erst vorstellen, dann gleich abfragen (Namen nur vorstellen)
  const modeOf = new Map<string, number>()
  for (let g = 0; g < words.length; g += GROUP) {
    const group = words.slice(g, g + GROUP)
    for (const k of group) intro.push({ kind: 'word-intro', key: k })
    shuffle(
      group.filter((k) => !ctx.isName(k)),
      ctx.rng,
    ).forEach((k, i) => {
      modeOf.set(k, g + i)
      intro.push(wordChoice(k, WORD_MODES[(g + i) % WORD_MODES.length], ctx))
    })
  }
  // 2. Paare mit den neuen Wörtern (bei wenigen neuen mit bekannten aufgefüllt)
  const quizWords = words.filter((k) => !ctx.isName(k))
  const pairs = pairsOf([...quizWords, ...shuffle(ctx.tilePool.filter((k) => !words.includes(k)), ctx.rng)], ctx)
  if (pairs && quizWords.length >= 2) intro.push(pairs)

  // 3. Grammatik: jeder Punkt mit seinen Lernsätzen, gleich selbst gebaut (nach der Übersetzung, Wörter ganz)
  const learn = part.sentences.map(ctx.sentence).filter((s): s is Sentence => !!s)
  const learnSentence = (id: string) => {
    const s = ctx.sentence(id)
    if (s) intro.push(build(s, 'de', ctx))
  }
  const { groups, rest } = sentencesByGrammar(part, (id) => ctx.grammar(id)?.examples)
  /** Beispiele der Grammatikkarten: nicht gleich gebaut, sondern sicher im Übungsblock */
  const shown = new Set<string>()
  for (const g of groups) {
    const point = ctx.grammar(g.grammar)
    if (!point) continue
    // Ein Lernsatz allein bleibt zum Bauen da (nie zwei Erklärungen hintereinander); die Karte zeigt ihn trotzdem
    const [first, ...others] = g.sentences
    const example = first ?? point.examples.find((id) => ctx.sentence(id))
    intro.push(example ? { kind: 'grammar', id: g.grammar, example } : { kind: 'grammar', id: g.grammar })
    if (others.length) shown.add(first)
    ;(others.length ? others : g.sentences).forEach(learnSentence)
  }

  // 4. übrige Lernsätze
  rest.forEach(learnSentence)

  // 5. Übungsblock: Kandidaten mit Vorrang, dann so viel, wie in die Richtzeit passt
  const slots: Slot[] = []
  const used = new Set([...part.sentences, ...part.practice])
  // Übungssätze sind neu: erst verstehen (kommt immer), dann bauen, dann auf die andere Art verstehen
  part.practice.forEach((id, i) => {
    const s = ctx.sentence(id)
    if (s) slots.push(...formSlots(s, i % 2 ? ['H', 'B', 'R'] : ['R', 'D', 'H'], [0, 1, 3], ctx))
  })
  for (const d of part.drills ?? []) {
    const s = ctx.sentence(d.s)
    const right = s?.words[d.gap]
    if (!s || !right) continue
    const options = () => shuffle([right, ...d.wrong.filter((k) => ctx.word(k))], ctx.rng)
    slots.push({ kind: 'gap', phase: 1, rank: 0, make: () => ({ kind: 'gap', id: s.id, gap: d.gap, options: options() }) })
  }
  // Lernsätze sind schon gebaut: noch einmal verstehen, dann nach dem Gehörten bauen. Beispiele der Grammatikkarten
  // standen nur auf der Karte: jetzt sicher selbst bauen, dann verstehen, wenn Zeit ist
  learn.forEach((s, i) =>
    slots.push(...(shown.has(s.id) ? formSlots(s, ['B', i % 2 ? 'R' : 'H'], [0, 2], ctx) : formSlots(s, [i % 2 ? 'R' : 'H', 'D'], [1, 2], ctx))),
  )
  // Wiederholung, je eine Form: Sätze des Teils (review), aus früheren Teilen der Lektion, aus der Lernkartei
  const once = (ids: readonly string[], rank: number, max: number, offset: number) => {
    let n = 0
    for (const id of ids) {
      const s = ctx.sentence(id)
      if (n >= max || !s || used.has(id)) continue
      used.add(id)
      slots.push(formSlot(s, ROTATION[(n + offset) % ROTATION.length], rank, ctx))
      n++
    }
  }
  once(part.review, 2, Infinity, 1)
  once(earlier.sentences, 3, EARLIER_SENTENCES, 0)
  once(review.sentences, 4, Infinity, 2)
  const quizzed = new Set(quizWords)
  const wordsOnce = (keys: readonly string[], rank: number, offset: number) =>
    keys
      .filter((k) => ctx.word(k) && !ctx.isName(k) && !quizzed.has(k))
      .forEach((k, i) => {
        quizzed.add(k)
        slots.push(wordSlot(k, i + offset, rank, ctx))
      })
  wordsOnce(review.words, 4, 1)
  wordsOnce(earlier.words, 5, 2)
  // neue Wörter des Teils noch einmal in anderer Form, wenn dann noch Zeit ist
  quizWords.forEach((k) => slots.push(wordSlot(k, (modeOf.get(k) ?? 0) + 1, 6, ctx)))

  return [...intro, ...fill(slots, seconds - secondsOf(intro), keepAll, ctx.rng)]
}

/**
 * Teil einer Wiederholung oder eines Tests und die gemischte Runde einer geschafften Lektion: jeden Satz erst
 * verstehen, dann bauen, dazu Paare und Wörter (bevorzugte zuerst), so viel in die Richtzeit passt. Jeder Satz kommt
 * mindestens einmal vor.
 */
export function planReview(set: ReviewSet, ctx: PlanContext, seconds = PART_SECONDS): Exercise[] {
  const slots: Slot[] = []
  const sentences = [...new Set(set.sentences)].map(ctx.sentence).filter((s): s is Sentence => !!s)
  sentences.forEach((s, i) => slots.push(...formSlots(s, i % 2 ? ['H', 'B'] : ['R', 'D'], [0, 1], ctx)))
  const words = [...new Set(set.words)].filter((k) => ctx.word(k) && !ctx.isName(k))
  const pairs = words.length >= 4 ? pairsOf(shuffle(words, ctx.rng), ctx) : null
  if (pairs) slots.push({ kind: 'pairs', phase: 0, rank: 2, make: () => pairs })
  words.slice(0, REVIEW_WORDS).forEach((k, i) => slots.push(wordSlot(k, i, 2, ctx)))
  return fill(slots, seconds, true, ctx.rng)
}

/** Was ein Training übt: der Stoff mehrerer Lektionen */
export interface TrainingSet {
  /** Lernsätze je Grammatikpunkt (und Kultur-Einschub) dieser Lektionen */
  grammar: readonly (readonly string[])[]
  /** alle Lern- und Übungssätze dieser Lektionen */
  sentences: readonly string[]
  /** ihre neuen Wörter */
  words: readonly string[]
}

/**
 * Training zum Stoff mehrerer Lektionen, etwa anderthalbmal so lang wie ein Teil: je Grammatikpunkt ein Lernsatz zum
 * Bauen (kommt immer), dann die neuen Wörter (Paare, Abfragen in wechselnder Form), dann weitere Sätze im Wechsel
 * verstehen und bauen, so viel in die Richtzeit passt (Vorrang in dieser Reihenfolge). Der Satzbau verteilt sich über
 * das ganze Training (interleave).
 */
export function planTraining(set: TrainingSet, ctx: PlanContext, seconds = TRAINING_SECONDS): Exercise[] {
  const slots: Slot[] = []
  const used = new Set<string>()
  for (const ids of set.grammar) {
    const s = shuffle(ids.filter((id) => !used.has(id)), ctx.rng)
      .map(ctx.sentence)
      .find((x): x is Sentence => !!x)
    if (!s) continue
    used.add(s.id)
    slots.push(formSlot(s, 'B', 0, ctx))
  }
  const words = [...new Set(set.words)].filter((k) => ctx.word(k) && !ctx.isName(k))
  const pairs = words.length >= 4 ? pairsOf(shuffle(words, ctx.rng), ctx) : null
  if (pairs) slots.push({ kind: 'pairs', phase: 0, rank: 1, make: () => pairs })
  shuffle(words, ctx.rng).forEach((k, i) => slots.push(wordSlot(k, i, 1, ctx)))
  shuffle(
    [...new Set(set.sentences)].filter((id) => !used.has(id)),
    ctx.rng,
  )
    .map(ctx.sentence)
    .filter((x): x is Sentence => !!x)
    .forEach((x, i) => slots.push(formSlot(x, ROTATION[i % ROTATION.length], 2, ctx)))
  return fill(slots, seconds, true, ctx.rng)
}

/**
 * Übungen ohne neue Inhalte: Wiederholungs- und Testlektionen ohne Teile, freie Wiederholung im Pfad. `extra` sind
 * zusätzlich ausgewählte Elemente (Lernkartei); `size` begrenzt die Zahl der Übungen.
 */
export function planPractice(set: ReviewSet, ctx: PlanContext, extra: ReviewSet = NONE, size = 16): Exercise[] {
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

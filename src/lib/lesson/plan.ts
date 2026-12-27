// Ablauf einer Lektion: Aus den Lerninhalten entsteht eine feste Folge von Übungen (gleicher Startwert, gleiche
// Folge). Reine Rechenlogik ohne Svelte-Zustand, damit sie sich testen lässt.
//
// Eine Lektion besteht aus Teilen (content.ts, partsOf), kurzen Einheiten, die man einzeln durchläuft. Jeder Teil ist
// auf eine Richtzeit ausgelegt (PART_SECONDS, etwa 6 Minuten bei gemütlichem Tempo, geschätzt je Übungsart).
// Ein Teil einer neuen Lektion („neu“):
//   1. neue Wörter in Zweiergruppen: vorstellen, dann gleich abfragen (Bedeutung, Hören, Zeichen im Wechsel); ein Wort
//      aus bekannten Zeichen errät man vor seiner Karte (Wörter erschließen, infer.ts)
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
//      Für Fälliges hält jeder Teil etwa eine Minute frei (DUE_SECONDS): So viel davon kommt sicher dran, gekennzeichnet
//      als Wiederholung (DueMark), damit wer nur dem Pfad folgt, keinen Berg vor sich herschiebt.
//      Jeder Übungssatz und jede Lücke des Teils kommt mindestens einmal vor. Angeordnet nach einer festen Logik,
//      aber gemischt statt in Abschnitten je Übungsart (arrange): leicht beginnen, einen Satz erst verstehen
//      (übersetzen, hören) und ein, zwei Übungen später selbst bilden (bauen, Lücken), Wörter dazwischen verteilt. So
//      kommt Satzbau von Anfang an immer wieder dran, auch wer nur einen Teil der Runde schafft, hat Sätze gebaut.
// Teile von Wiederholungen und Tests und die gemischte Runde einer geschafften Lektion (planReview): jeden Satz
// verstehen und bauen, dazu Wörter. Freie Wiederholung im Pfad und Wiederholungen ohne Teile: planPractice.
// Gebaut werden nur Sätze aus mindestens zwei Wörtern: Ein Wort allein ist kein Satz und ein einzelner Baustein keine
// Aufgabe. Zusammengesetzte Wörter liegen im Übungsblock im Wechsel ganz oder zerlegt als Bausteine (你好 oder 你 + 好).
// Ablenker beim Satzbau: drei, nach dem Gehörten zwei (TILE_DISTRACTORS), Regeln in distractors.ts.
// Namen (Zusatzwörter mit k: "name") werden nur vorgestellt und kommen dann in Sätzen vor: keine Wortabfrage, keine
// Paare, keine Ablenker.
import { sentenceItem, wordItem, type ItemId } from '../memory.ts'
import { BUILD_WORDS_MIN, isContrastCard, newWordsOf, sentencesByGrammar, type Drill, type GrammarPoint, type Lesson, type Sentence } from '../content.ts'
import { contrastExercises } from './contrast.ts'
import { shuffle, type Rng } from '../rng.ts'
import type { Word } from '../types.ts'
import { buildTiles, canSplit, sameMeaning, translationOptions, wordOptions, type CourseSentences } from './distractors.ts'
import { dueOf, isListening, itemsOf, type Exercise, type ExerciseKind } from './exercises.ts'

export interface PlanContext {
  word: (key: string) => Word | undefined
  sentence: (id: string) => Sentence | undefined
  grammar: (id: string) => GrammarPoint | undefined
  /**
   * Gruppen mit gleicher deutscher Bedeutung, zu denen nach dem Wort ein Einschub „Unterschied“ kommt
   * (lib/word-usage.ts, compareGroups). Fehlt es, gibt es keine Einschübe.
   */
  compare?: (key: string) => string[]
  /**
   * Aufgabe „Wörter erschließen“ (lib/lesson/infer.ts) vor der Vorstellung des Worts, falls es eine gibt und das Wort
   * neu ist. Fehlt es, gibt es keine.
   */
  infer?: (key: string) => Exercise | undefined
  /** gibt es eine Aufnahme für das Wort? */
  wordAudio: (key: string) => boolean
  /** Personenname? Namen werden nicht als Wort abgefragt */
  isName: (key: string) => boolean
  /** lässt sich der Satz vorspielen (eigene Aufnahme oder alle Wörter einzeln)? */
  sentenceAudio: (id: string) => boolean
  /** Wörter für Ablenker in Abfragen, bevorzugte zuerst (Lektion, bekannte, weitere der Stufe); ohne Namen */
  wordPool: string[]
  /** Hat man das Wort schon gelernt? Gelernte Wörter sind bessere Ablenker (wordOptions); ohne: alle gleich */
  isKnown?: (key: string) => boolean
  /** Wort derselben Lektion? Unter den gelernten die besten Ablenker (wordOptions) */
  isNear?: (key: string) => boolean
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
  /**
   * Schwächen aus der Lernkartei (MemoryItem.weak): die Form, in der ein Wort oder Satz zuletzt schwerfiel, unter den
   * möglichen `forms`. Wiederholungen (Lernkartei, frühere Sätze, gemischte Runde, Training) fragen es dann so ab.
   * Fehlt es oder ist nichts bekannt, wechseln die Formen wie sonst.
   */
  weakForm?: <F extends string>(id: ItemId, forms: readonly F[]) => F | undefined
  /** Ging das Element beim letzten Mal daneben (wasShaky in lib/memory.ts)? Für die Kennzeichnung von Fälligem; fehlt: nie */
  shaky?: (id: ItemId) => boolean
  /**
   * Beim Wiederholen eines Satzes: welcher Satz drankommt, er selbst oder eine seiner Abwandlungen, die man schon erreicht
   * hat, im Wechsel (setup.ts); nie einer aus `used` (schon in der Runde). Fehlt: immer der Satz selbst.
   */
  rotate?: (id: string, used: ReadonlySet<string>) => string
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
  /** Abwandlungen, die im Teil je einmal drankommen (Sätze mit `of`) */
  variants?: readonly string[]
  /** bunte Sätze des Teils: kommen, wenn Zeit bleibt, und zählen für keine Karte der Lernkartei */
  fresh?: readonly string[]
}

export interface PartOptions {
  /** Richtzeit in Sekunden: PART_SECONDS, für eine Lektion ohne Teile LESSON_SECONDS */
  seconds?: number
  /** jeder Übungssatz und jede Lücke mindestens einmal, auch wenn die Richtzeit dafür nicht reicht */
  keepAll?: boolean
  /** Sätze und Wörter aus früheren Teilen der Lektion, bevorzugte zuerst: festigen, solange Zeit ist */
  earlier?: ReviewSet
  /** Sätze zu Grammatikregeln früherer Lektionen (setup.ts): für Abwechslung, im Wechsel mit `earlier`, solange Zeit ist */
  grammar?: readonly string[]
}

/** Geschätzte Sekunden je Übungsart bei gemütlichem Tempo: lesen, hören, antworten, Rückmeldung lesen */
export const SECONDS: Readonly<Record<ExerciseKind, number>> = {
  'word-intro': 8,
  // Wörter erschließen (infer.ts): zählt nicht zur Richtzeit, wie der Einschub „Unterschied“; ein Teil mit solchen Wörtern
  // dauert so je Wort etwa zehn Sekunden länger, statt Übungen zu verlieren
  infer: 0,
  'word-choice': 7,
  pairs: 25,
  grammar: 45,
  // Einschub „Unterschied“ (etwa eine halbe Minute): zählt nicht zur Richtzeit, damit er den Teil nicht um Abwandlungen
  // und Wiederholung bringt; ein Teil mit Einschub dauert so etwas länger (HSK 1: 75 Einschübe in 63 Teilen)
  usage: 0,
  build: 20,
  translate: 12,
  gap: 12,
  // wird erst nach der Planung eingestreut (speak.ts) und zählt nicht zur Richtzeit
  speak: 15,
  // ersetzt erst nach der Planung Wortabfragen (typing.ts) und zählt nicht zur Richtzeit
  type: 20,
  'type-sentence': 40,
  // kommt erst nach der Planung dazu (writing.ts) und zählt nicht zur Richtzeit
  write: 30,
  // kommt erst nach der Planung dazu (lib/zeichen/complete.ts) und zählt nicht zur Richtzeit
  complete: 12,
  // kommt erst nach der Planung dazu (write-gap.ts) und zählt nicht zur Richtzeit
  'write-gap': 30,
  // Gegenüberstellungen (lib/lesson/contrast.ts): Lage lesen, zwei, drei Sätze vergleichen; einen Satz umbauen
  fits: 15,
  reshape: 25,
}
/** Richtzeit eines Lektionsteils: etwa 6 Minuten bei gemütlichem Tempo; wer schnell ist, braucht etwa die Hälfte */
export const PART_SECONDS = 360
/** Richtzeit einer Lektion ohne Teile, etwa 10 Minuten */
export const LESSON_SECONDS = 600
/** Richtzeit eines Trainings: anderthalb Teile, etwa 9 Minuten */
export const TRAINING_SECONDS = Math.round(PART_SECONDS * 1.5)
/**
 * So viele Sekunden hält ein Teil einer neuen Lektion für Fälliges aus der Lernkartei frei, etwa eine Minute: so viel
 * davon kommt sicher dran, auch wenn der Teil sonst voll wäre. Ohne Fälliges bekommt der Teil die Zeit für anderes.
 */
export const DUE_SECONDS = 60
/** Sätze aus früheren Teilen der Lektion, die ein Teil noch einmal übt */
const EARLIER_SENTENCES = 4
/**
 * So viele Übungen bekommt ein Satz in dem Teil, der ihn einführt, höchstens (Lernsätze: bauen und verstehen, Übungssätze:
 * verstehen und bauen, mit Lücke die Lücke statt der zweiten): Ein drittes Mal fühlt sich wie Dauerschleife an.
 * Abwechslung bringen stattdessen Abwandlungen (variants).
 */
export const SENTENCE_EXERCISES_MAX = 2
/** Formen für Abwandlungen im Wechsel: bauen nach der Übersetzung, verstehen nach Gehörtem, verstehen nach Gelesenem */
const VARIANT_FORMS = ['B', 'H', 'R'] as const
/** Wortabfragen in einer Wiederholungsrunde (planReview) höchstens, auch wenn noch Zeit wäre */
const REVIEW_WORDS = 12

const WORD_OPTIONS = 4
/** Antworten bei „Übersetzung wählen“: vier, damit Raten nur selten trifft */
const TRANSLATE_OPTIONS = 4
/** Ablenker beim Satzbau nach der Übersetzung bzw. nach dem Gehörten (höchstens; distractors.ts begrenzt die Bausteine) */
export const TILE_DISTRACTORS = { de: 3, audio: 2 } as const
/** neue Wörter je Gruppe: nach höchstens zwei Karten kommt eine Abfrage, sonst wird aus Lernen Durchblättern */
const GROUP = 2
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
  return { kind: 'word-choice', key, mode: m, options: wordOptions(key, ctx.wordPool, ctx.word, WORD_OPTIONS, ctx.rng, m, ctx.isKnown, ctx.isNear) }
}

/** so viele Antworten hat eine Wortabfrage gleich nach der Vorstellung mindestens (introChoice) */
const INTRO_OPTIONS_MIN = 3

/**
 * Wortabfrage gleich nach der Vorstellung (planLesson): Ablenker nur aus Wörtern, die man schon kennt oder in diesem
 * Teil gerade gesehen hat (`seen`), nie aus Wörtern des Teils, deren Karte erst noch kommt (`ahead`): Sonst sieht man
 * ein Wort als falsche Antwort, kurz bevor man es lernt. Lieber drei Antworten als vier; erst wenn auch die nicht
 * zusammenkommen (der allererste Teil), helfen weitere Wörter aus dem Vorrat aus.
 */
function introChoice(key: string, mode: 'zh-de' | 'de-zh' | 'audio-zh', ctx: PlanContext, seen: ReadonlySet<string>, ahead: ReadonlySet<string>): Exercise {
  const pool = ctx.wordPool.filter((k) => !ahead.has(k))
  const familiar = pool.filter((k) => seen.has(k) || !!ctx.isKnown?.(k))
  // gerade gesehene Wörter des Teils zählen hier wie gelernte, damit sie vor beliebigen bekannten kommen (isNear)
  const ex = wordChoice(key, mode, { ...ctx, wordPool: familiar, isKnown: (k) => seen.has(k) || !!ctx.isKnown?.(k) })
  return ex.kind === 'word-choice' && ex.options.length >= INTRO_OPTIONS_MIN ? ex : wordChoice(key, mode, { ...ctx, wordPool: pool })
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

/**
 * Satz an seinem Platz in einer Runde: `of`, wenn er für einen anderen Satz steht (Abwandlung oder Stellvertreter beim
 * Wiederholen), `free`, wenn er für keinen zählt (bunter Satz in seinem Teil)
 */
type Placed = Sentence & { free?: true }

/** Abwandlung oder Stellvertreter: `of` an der Übung, damit sie in der Lernkartei für ihren Satz zählt (itemsOf); ein freier Satz zählt für keinen */
const variantOf = (s: Placed) => (s.of ? { of: s.of } : s.free ? { free: true as const } : {})

/** Satz `pick` an der Stelle von `id` (ctx.rotate): ist es ein anderer, zählt er für `id` */
function standIn(id: string, pick: string, ctx: PlanContext): Sentence | undefined {
  const s = ctx.sentence(pick)
  return !s || pick === id || s.of === id ? s : { ...s, of: id }
}

/**
 * Ein Satz und seine Abwandlungen sagen oft fast dasselbe (我叫李明 und 我是李明): Keiner von ihnen taugt als falsche
 * Übersetzung zu einem anderen der Familie
 */
function poolWithoutFamily(s: Sentence, ctx: PlanContext): readonly string[] {
  const root = s.of ?? s.id
  const family = ctx.course?.variants(root)
  return ctx.sentencePool.filter((id) => id !== root && (family ? !family.has(id) : ctx.sentence(id)?.of !== root))
}

function translate(s: Sentence, prompt: 'zh' | 'audio', ctx: PlanContext): Exercise {
  const p = prompt === 'audio' && !ctx.sentenceAudio(s.id) ? 'zh' : prompt
  const options = translationOptions(s, poolWithoutFamily(s, ctx), ctx.sentence, TRANSLATE_OPTIONS, ctx.rng, p === 'audio', ctx.course)
  return { kind: 'translate', id: s.id, prompt: p, options, ...variantOf(s) }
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
  return { kind: 'build', id: s.id, prompt: p, tiles, ...variantOf(s) }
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

/** Satzübung im Wechsel der Formen; `i` wählt die Form, außer der Satz fiel zuletzt in einer Form schwer */
const ROTATION: readonly Form[] = ['B', 'R', 'H', 'D']
function sentenceExercise(s: Sentence, i: number, ctx: PlanContext): Exercise {
  return sentenceForm(s, formFor(s, weakOr(s, ROTATION[i % ROTATION.length], ctx), ctx), ctx)
}

const FORMS: readonly Form[] = ['R', 'H', 'B', 'D']
/** Eintrag in der Lernkartei: bei einer Abwandlung der ihres Satzes */
const itemOf = (s: Sentence) => sentenceItem(s.of ?? s.id)

/** Form zum Wiederholen eines Satzes: die, in der er zuletzt schwerfiel (Lernkartei), sonst `f` */
function weakOr(s: Sentence, f: Form, ctx: PlanContext): Form {
  return ctx.weakForm?.(itemOf(s), FORMS) ?? f
}

/**
 * Verstehen und Bauen eines Satzes in einer Wiederholung: Fiel er zuletzt in einer Form schwer, tritt sie an die Stelle
 * der Form derselben Art (R und H verstehen, B und D bauen).
 */
function weakPair(s: Sentence, pair: readonly [Form, Form], ctx: PlanContext): [Form, Form] {
  const w = ctx.weakForm?.(itemOf(s), FORMS)
  if (!w) return [...pair]
  return w === 'R' || w === 'H' ? [w, pair[1]] : [pair[0], w]
}

const WORD_MODES = ['zh-de', 'audio-zh', 'de-zh'] as const
type WordMode = (typeof WORD_MODES)[number]

/** Abfrageart zum Wiederholen eines Worts: die, in der es zuletzt schwerfiel (Lernkartei), sonst die `mode`-te im Wechsel */
function wordMode(key: string, mode: number, ctx: PlanContext): WordMode {
  return ctx.weakForm?.(wordItem(key), WORD_MODES) ?? WORD_MODES[mode % WORD_MODES.length]
}

/** Form einer Übung zu einem Wort oder Satz (Wort und Abfrageart, Satz und R/H/B/D), um doppelte zu erkennen */
function formKey(e: Exercise): string | undefined {
  switch (e.kind) {
    case 'word-choice':
      return `w:${e.key}:${e.mode}`
    case 'translate':
      return `s:${e.id}:${e.prompt === 'zh' ? 'R' : 'H'}`
    case 'build':
      return `s:${e.id}:${e.prompt === 'de' ? 'B' : 'D'}`
    default:
      return undefined
  }
}

/** Stille Formen für eine Hörübung, die erste bevorzugt; erzeugt wird erst die gewählte */
function silentForms(e: Exercise, ctx: PlanContext): { key: string; make: () => Exercise }[] {
  if (!isListening(e)) return []
  if (e.kind === 'word-choice') {
    return (['de-zh', 'zh-de'] as const).map((m) => ({ key: `w:${e.key}:${m}`, make: () => wordChoice(e.key, m, ctx) }))
  }
  const base = e.kind === 'translate' || e.kind === 'build' ? ctx.sentence(e.id) : undefined
  if (!base || (e.kind !== 'translate' && e.kind !== 'build')) return []
  // die stille Fassung zählt für denselben Satz wie die Übung (Stellvertreter, bunter Satz)
  const s: Placed = e.of && base.of !== e.of ? { ...base, of: e.of } : e.free ? { ...base, free: true } : base
  const forms: Form[] = e.kind === 'translate' ? ['R', 'B'] : ['B', 'R']
  return forms.filter((f) => f === 'R' || canBuild(s)).map((f) => ({ key: `s:${s.id}:${f}`, make: () => sentenceForm(s, f, ctx) }))
}

/**
 * „Gerade nicht hören“ (Zahnrad in der Lektion, gilt nur für die laufende Runde): Jede Hörübung der Runde bekommt ihre
 * stille Fassung mit demselben Wort oder Satz (`silent`); die zeigt die Lektion an ihrer Stelle, solange der Schalter
 * an ist, und die Runde bleibt so lang, wie sie ist. Gewählt wird eine Form, die die Runde für dieses Wort oder diesen
 * Satz noch nicht hat, damit nicht dieselbe Übung zweimal kommt: Zeichen zum Gehörten → zur Bedeutung, sonst Bedeutung
 * zum Zeichen; Übersetzung zum Gehörten → zum gelesenen Satz, sonst nach der Übersetzung bauen; nach dem Gehörten bauen
 * → nach der Übersetzung, sonst übersetzen. Ist keine Form mehr frei, bleibt es bei der ersten.
 */
export function withSilent(plan: readonly Exercise[], ctx: PlanContext): Exercise[] {
  const used = new Set(plan.map(formKey).filter((k) => k !== undefined))
  return plan.map((e) => {
    const forms = silentForms(e, ctx)
    if (!forms.length) return e
    const form = forms.find((f) => !used.has(f.key)) ?? forms[0]
    used.add(form.key)
    // Fälliges bleibt auch in der stillen Fassung als Wiederholung gekennzeichnet
    const silent = form.make()
    const due = dueOf(e)
    return { ...e, silent: due ? ({ ...silent, due } as Exercise) : silent }
  })
}

/** Fälliges als Wiederholung kennzeichnen: „hat zuletzt gewackelt“, wenn es beim letzten Mal danebenging */
function markDue(e: Exercise, ctx: PlanContext): Exercise {
  const item = itemsOf(e)[0]
  return { ...e, due: item && ctx.shaky?.(item) ? 'shaky' : 'older' } as Exercise
}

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

/** Wie schwer eine Übung ist, 0 bis 3: Wort erkennen, Satz lesen, Satz hören oder Lücke, bauen, nach dem Gehörten bauen */
function difficulty(e: Exercise): number {
  switch (e.kind) {
    case 'word-choice':
      return e.mode === 'zh-de' ? 0 : 1
    case 'pairs':
      return 0
    case 'translate':
      return e.prompt === 'zh' ? 1 : 2
    case 'gap':
      return 2
    case 'build':
      return e.prompt === 'de' ? 2 : 3
    default:
      return 1
  }
}

/** Zwei Übungen zum selben Satz liegen mindestens so viele Stellen auseinander: mindestens eine andere dazwischen */
const SAME_SENTENCE_APART = 2

/**
 * Höchstens so oft Bilden (bauen, Lücken) direkt hintereinander, in der Einführung wie im Übungsblock (mehrere Sätze am
 * Stück zu bauen fühlt sich seltsam an)
 */
export const MAX_PRODUCE_RUN = 2

/** Wie weit die Schwereren nach hinten rücken (Anteil des Blocks) */
const RAMP = 0.15

/**
 * Sanft ansteigend: Die Leichtesten verteilen sich über den Block bis auf das letzte Stück (RAMP), die Schwersten über
 * den Block ohne das erste Stück, gleich Schwere in ihrer Reihenfolge. Liefert je Übung ihre Stelle zwischen 0 und 1.
 */
function ramp(list: readonly Exercise[]): { e: Exercise; at: number }[] {
  const levels = [...new Set(list.map(difficulty))].sort((a, b) => a - b)
  const out = list.map((e) => {
    const g = levels.indexOf(difficulty(e))
    const same = list.filter((x) => difficulty(x) === difficulty(e))
    const from = levels.length > 1 ? (RAMP * g) / (levels.length - 1) : 0
    const width = levels.length > 1 ? 1 - RAMP : 1
    return { e, at: from + (width * (same.indexOf(e) + 0.5)) / same.length }
  })
  return out.sort((a, b) => a.at - b.at)
}

/** Lücken nach dem Bauen desselben Satzes (zum Sortieren): Die Lücke zeigt den Satz fast ganz, gebaut wird er vorher */
const gapLast = (e: Exercise) => (e.kind === 'gap' ? 1 : 0)

/** Stellen (ramp) so tauschen, dass zum selben Satz das Bauen vor der Lücke kommt */
function buildBeforeGap(list: { e: Exercise; at: number }[]): { e: Exercise; at: number }[] {
  const bySentence = new Map<string, { e: Exercise; at: number }[]>()
  for (const x of list) {
    const id = sentenceOf(x.e)
    if (id) bySentence.set(id, [...(bySentence.get(id) ?? []), x])
  }
  for (const same of bySentence.values()) {
    const at = same.map((x) => x.at).sort((a, b) => a - b)
    ;[...same].sort((a, b) => gapLast(a.e) - gapLast(b.e)).forEach((x, i) => (x.at = at[i]))
  }
  return list.sort((a, b) => a.at - b.at)
}

/** Listen nach ihren Stellen (0 bis 1) zu einer Folge verzahnen */
function merge(...lists: { e: Exercise; at: number }[][]): Exercise[] {
  return lists
    .flat()
    .map((x, i) => ({ ...x, i }))
    .sort((a, b) => a.at - b.at || a.i - b.i)
    .map((x) => x.e)
}

/**
 * Übungsblock anordnen: einer festen Logik nach, aber gemischt statt in Abschnitten je Übungsart.
 * - Verstehen: Wörter und Sätze gleichmäßig gemischt, sanft ansteigend (lesen eher vor hören, Wort erkennen eher vor
 *   Wort schreiben oder hören).
 * - Bilden (bauen, Lücken) folgt seinem Satz: kurz nachdem man ihn zum ersten Mal verstanden hat, mit mindestens
 *   einer anderen Übung dazwischen. Sätze, die man schon kennt (im Block nur zu bilden oder in der Einführung schon
 *   gebaut), verteilen sich über den ganzen Block, ebenfalls sanft ansteigend (nach der Übersetzung bauen eher vor nach
 *   dem Gehörten). Wartet mehr als eine, kommt die zuerst, die am längsten wartet.
 * - Nach dem Bilden kommt erst wieder etwas zum Verstehen; nur wenn mehr zu bilden als zu verstehen bleibt, zweimal
 *   Bilden am Stück, nie dreimal. Die Runde beginnt nicht mit Bilden, und zwei Übungen zum selben Satz liegen nicht
 *   direkt hintereinander (soweit es geht).
 * So kommt Satzbau von Anfang an immer wieder dran: Wer nur einen Teil der Runde schafft, hat trotzdem Sätze gebaut.
 * `before`: was in der Runde direkt davor kommt (Einführung einer Lektion), für den Abstand zum selben Satz und welche
 * Sätze man schon gebaut hat.
 */
export function arrange(understand: readonly Exercise[], produce: readonly Exercise[], before: readonly Exercise[] = []): Exercise[] {
  const built = new Set(before.filter(produces).map(sentenceOf))
  // Sätze, die man danach bildet, unter gleich schweren zuerst verstehen: So beginnt das Bilden früh, und die nur zu
  // verstehenden halten später Abstand zwischen dem Bilden
  const later = (e: Exercise) => !produce.some((p) => sentenceOf(p) === sentenceOf(e)) || built.has(sentenceOf(e))
  const translations = understand.filter((e) => e.kind === 'translate')
  const base = merge(
    ramp([...translations.filter((e) => !later(e)), ...translations.filter(later)]),
    ramp(understand.filter((e) => e.kind !== 'translate')),
  )
  /** Sätze, die man im Block erst versteht und danach bildet */
  const toUnderstand = new Set(base.map(sentenceOf).filter((id) => id !== undefined && !built.has(id)))
  // zum selben Satz das Leichtere zuerst: nach der Übersetzung bauen vor nach dem Gehörten, bauen vor der Lücke
  const bound = produce.filter((e) => toUnderstand.has(sentenceOf(e)!)).sort((a, b) => difficulty(a) - difficulty(b) || gapLast(a) - gapLast(b))
  // Hat ein Satz etwas zu bilden, kommt sein erstes Verstehen so früh, dass danach noch Platz dafür ist (mit Abstand)
  for (const id of new Set(bound.map(sentenceOf))) {
    const i = base.findIndex((e) => sentenceOf(e) === id)
    const latest = Math.max(0, base.length - 1 - SAME_SENTENCE_APART * bound.filter((e) => sentenceOf(e) === id).length)
    if (i > latest) base.splice(latest, 0, ...base.splice(i, 1))
  }
  const n = base.length + produce.length
  const out: Exercise[] = []
  /** wo ein Satz zuletzt vorkam und wo er zum ersten Mal verstanden wurde */
  const last = new Map<string, number>()
  before.forEach((e, i) => {
    const id = sentenceOf(e)
    if (id) last.set(id, i - before.length)
  })
  const understoodAt = new Map<string, number>()
  /** zu bilden, mit der Stelle, ab der die Übung dran sein darf */
  const todo = [
    ...bound.map((e) => ({ e, ready: () => (understoodAt.get(sentenceOf(e)!) ?? Infinity) + SAME_SENTENCE_APART })),
    ...buildBeforeGap(ramp(produce.filter((e) => !toUnderstand.has(sentenceOf(e)!)))).map(({ e, at }) => ({ e, ready: () => Math.floor(at * n) })),
  ]
  const apart = (e: Exercise) => {
    const id = sentenceOf(e)
    return !id || (last.get(id) ?? -Infinity) <= out.length - SAME_SENTENCE_APART
  }
  const push = (e: Exercise) => {
    const id = sentenceOf(e)
    if (id) {
      if (e.kind === 'translate' && !understoodAt.has(id)) understoodAt.set(id, out.length)
      last.set(id, out.length)
    }
    out.push(e)
  }
  let b = 0
  /**
   * die Übung zum Bilden, die am längsten wartet (ohne `now`: auch noch nicht bereite), nicht direkt nach ihrem Satz
   * und nicht vor dem Rest zum Verstehen, wenn der nur noch zu ihrem Satz gehört
   */
  const waiting = (now = Infinity) => {
    let best = -1
    todo.forEach((t, i) => {
      const crowds = b < base.length && base.slice(b).every((e) => sentenceOf(e) === sentenceOf(t.e))
      if (t.ready() <= now && apart(t.e) && !crowds && (best < 0 || t.ready() < todo[best].ready())) best = i
    })
    return best
  }
  while (b < base.length || todo.length) {
    const k = out.length
    const before1 = out[k - 1] ?? before[before.length + k - 1]
    const before2 = out[k - 2] ?? before[before.length + k - 2]
    const left = base.length - b
    const next = waiting(k)
    const pause = left > 0 && (k === 0 || (produces(before1) && (todo.length <= left || produces(before2))))
    if (next >= 0 && !pause) {
      push(todo.splice(next, 1)[0].e)
    } else if (left > 0) {
      // die nächste zum Verstehen, nicht direkt hinter einer zum selben Satz, soweit möglich
      const j = base.findIndex((e, i) => i >= b && apart(e))
      if (j > b) base.splice(b, 0, ...base.splice(j, 1))
      push(base[b++])
    } else {
      // nur noch Bilden übrig (was dann am selben Satz klebt, löst separate)
      push(todo.splice(Math.max(waiting(), 0), 1)[0].e)
    }
  }
  return separate(out, before, toUnderstand)
}

const produces = (e: Exercise | undefined) => e?.kind === 'build' || e?.kind === 'gap' || e?.kind === 'reshape'

/**
 * Was danach noch stört, auseinanderrücken: zwei Übungen zum selben Satz direkt hintereinander (wiegt schwerer) und
 * Bilden öfter als MAX_PRODUCE_RUN am Stück (bleibt, wenn am Ende nur noch Bilden übrig ist). Dafür eine der Übungen
 * woandershin oder etwas zum Verstehen in die Reihe Bilden hinein, dorthin, wo es insgesamt weniger solche Stellen
 * gibt, ohne Bilden an den Anfang oder (bei Sätzen aus `toUnderstand`) vor das erste Verstehen seines Satzes zu ziehen;
 * bei gleich guten Stellen die nächste. Geht es nicht, bleibt es so.
 */
function separate(list: Exercise[], before: readonly Exercise[], toUnderstand: ReadonlySet<string | undefined>): Exercise[] {
  const at = (l: readonly Exercise[], k: number) => (k >= 0 ? l[k] : before[before.length + k])
  /** an Stelle k derselbe Satz wie direkt davor */
  const twin = (l: readonly Exercise[], k: number) => sentenceOf(l[k]) !== undefined && sentenceOf(l[k]) === sentenceOf(at(l, k - 1))
  /** an Stelle k Bilden, davor schon MAX_PRODUCE_RUN-mal */
  const tooMany = (l: readonly Exercise[], k: number) => {
    for (let j = 0; j <= MAX_PRODUCE_RUN; j++) if (!produces(at(l, k - j))) return false
    return true
  }
  const count = (l: readonly Exercise[], bad: (l: readonly Exercise[], k: number) => boolean) => l.filter((_, k) => bad(l, k)).length
  const score = (l: readonly Exercise[]) => count(l, twin) * (l.length + 1) + count(l, tooMany)
  const understoodFirst = (l: readonly Exercise[]) =>
    l.every((e, k) => !produces(e) || !toUnderstand.has(sentenceOf(e)) || l.slice(0, k).some((u) => u.kind === 'translate' && u.id === sentenceOf(e)))
  const inOrder = (l: readonly Exercise[]) => !(produces(l[0]) && l.some((e) => !produces(e))) && understoodFirst(l)
  let current = score(list)
  for (let i = 1; i < list.length && current > 0; i++) {
    const pair = twin(list, i)
    const run = tooMany(list, i)
    if (!pair && !run) continue
    /** beste Folge bisher: weniger Störstellen, bei gleich vielen die kleinere Verschiebung */
    const best: { l?: Exercise[]; score: number; d: number } = { score: current, d: Infinity }
    const consider = (l: Exercise[], d: number) => {
      const s = score(l)
      if ((s < best.score || (s === best.score && best.l && d < best.d)) && inOrder(l)) Object.assign(best, { l, score: s, d })
    }
    /** Übung von Stelle f nach Stelle to verschieben */
    const shift = (f: number, to: number) => {
      if (f === to) return
      const l = list.slice()
      l.splice(to, 0, ...l.splice(f, 1))
      consider(l, Math.abs(to - f))
    }
    /** zwei Übungen tauschen */
    const swap = (a: number, b: number) => {
      if (a === b) return
      const l = list.slice()
      ;[l[a], l[b]] = [l[b], l[a]]
      consider(l, Math.abs(a - b))
    }
    // eine der beiden Übungen zum selben Satz woandershin oder gegen eine andere tauschen
    if (pair)
      for (const k of [i - 1, i])
        for (let to = 0; to < list.length; to++) {
          shift(k, to)
          swap(k, to)
        }
    if (run) {
      const inRun = Array.from({ length: MAX_PRODUCE_RUN + 1 }, (_, j) => i - j).filter((k) => k >= 0)
      // Bilden aus der Reihe woandershin oder etwas zum Verstehen hinein bzw. dagegen tauschen
      for (const k of inRun) for (let to = 0; to < list.length; to++) shift(k, to)
      list.forEach((e, f) => {
        if (produces(e)) return
        for (let to = Math.max(0, i - MAX_PRODUCE_RUN - 1); to <= Math.min(list.length - 1, i + 1); to++) shift(f, to)
        for (const k of inRun) swap(f, k)
      })
    }
    if (!best.l) continue
    list = best.l
    current = best.score
    i = 0
  }
  return list
}

/** Kandidat für einen Übungsblock; erzeugt wird die Übung erst, wenn sie in die Richtzeit passt */
interface Slot {
  /** Übungsart, für die geschätzte Dauer */
  kind: ExerciseKind
  /** 0: verstehen (Wörter, übersetzen, hören), 1: bilden (bauen, Lücken); im Block angeordnet von arrange */
  phase: 0 | 1
  /** Vorrang: unter 0 kommt immer (Fälliges im freigehaltenen Rahmen), 0 auch (mit keepAll), sonst kleinere zuerst, solange Zeit ist */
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

/** Wortabfrage; `weak`: beim Wiederholen in der Abfrageart, in der das Wort zuletzt schwerfiel (wordMode) */
function wordSlot(key: string, mode: number, rank: number, ctx: PlanContext, weak = false): Slot {
  const m = weak ? wordMode(key, mode, ctx) : WORD_MODES[mode % WORD_MODES.length]
  return { kind: 'word-choice', phase: 0, rank, make: () => wordChoice(key, m, ctx) }
}

/**
 * Bilden (bauen, Lücken) höchstens doppelt so oft wie Verstehen, sonst ließe es sich nicht so verteilen, dass nie mehr
 * als zweimal Bilden am Stück kommt (arrange). Seit jeder Satz in seinem Teil höchstens zweimal drankommt
 * (SENTENCE_EXERCISES_MAX), haben Teile mit vielen Lücken weniger zum Verstehen: Dann kommt weiteres Verstehen dazu, das
 * nicht in die Richtzeit passte, nach Vorrang (meist Wörter in anderer Form, kurz); reicht auch das nicht, fällt Bilden
 * weg, das nicht sicher kommen muss (Vorrang über 0), das zuletzt gewählte zuerst. `chosen` und `rest` nach Vorrang
 * geordnet.
 */
function balance(chosen: Slot[], rest: readonly Slot[]): void {
  let understand = chosen.filter((s) => s.phase === 0).length
  let produce = chosen.length - understand
  const spare = rest.filter((s) => s.phase === 0)
  while (produce > 2 * understand && spare.length) {
    chosen.push(spare.shift()!)
    understand++
  }
  for (let i = chosen.length - 1; i >= 0 && produce > 2 * understand; i--) {
    const s = chosen[i]
    if (s.phase === 1 && s.rank > 0) {
      chosen.splice(i, 1)
      produce--
    }
  }
}

/**
 * Was in `seconds` passt, nach Vorrang; Gleichrangiges in der gegebenen Reihenfolge. Dann je Phase gemischt und
 * angeordnet (arrange): Bilden kurz nach dem Verstehen seines Satzes, über den ganzen Block verteilt.
 */
function fill(slots: readonly Slot[], seconds: number, keepAll: boolean, rng: Rng, before: readonly Exercise[] = []): Exercise[] {
  let left = seconds
  const chosen: Slot[] = []
  const rest: Slot[] = []
  for (const s of [...slots].sort((a, b) => a.rank - b.rank)) {
    const cost = SECONDS[s.kind]
    if (cost > left && s.rank >= 0 && !(keepAll && s.rank === 0)) {
      rest.push(s)
      continue
    }
    chosen.push(s)
    left -= cost
  }
  balance(chosen, rest)
  const made = chosen.map((s) => ({ phase: s.phase, ex: s.make() }))
  const [understand, produce] = ([0, 1] as const).map((phase) =>
    mixBlock(
      made.filter((m) => m.phase === phase).map((m) => m.ex),
      rng,
    ),
  )
  return arrange(understand, produce, before)
}

/**
 * Sätze zum Wiederholen, jeder als er selbst oder im Wechsel als eine seiner Abwandlungen (ctx.rotate), ohne doppelte;
 * `used`: schon in der Runde
 */
function rotated(ids: readonly string[], ctx: PlanContext, used: Set<string> = new Set()): Sentence[] {
  const out: Sentence[] = []
  for (const id of ids) {
    if (used.has(id)) continue
    const s = standIn(id, ctx.rotate?.(id, used) ?? id, ctx)
    used.add(id)
    if (!s) continue
    used.add(s.id)
    out.push(s)
  }
  return out
}

/** Übungen für Wiederholungen: Wörter abfragen, Paare, Sätze in wechselnder Form */
function reviewBlock(set: ReviewSet, ctx: PlanContext, offset = 0): Exercise[] {
  const block: Exercise[] = []
  set.words
    .filter((k) => ctx.word(k) && !ctx.isName(k))
    .forEach((k, i) => block.push(wordChoice(k, wordMode(k, i + offset, ctx), ctx)))
  rotated(set.sentences, ctx).forEach((s, i) => block.push(sentenceExercise(s, i + offset, ctx)))
  return block
}

/** Beide Listen im Wechsel, mit der ersten beginnend; was übrig bleibt, hinten an */
function takeTurns<T>(a: readonly T[], b: readonly T[]): T[] {
  const out: T[] = []
  for (let i = 0; i < Math.max(a.length, b.length); i++) {
    if (i < a.length) out.push(a[i])
    if (i < b.length) out.push(b[i])
  }
  return out
}

/**
 * Ein Teil einer neuen Lektion (oder eine Lektion ohne Teile): vorstellen, erklären, üben, wiederholen. `review`:
 * fällige Wörter und Sätze aus der Lernkartei, wichtigste zuerst. Sätze und Wörter im Wechsel, so viele, wie in
 * DUE_SECONDS passen, kommen sicher dran, die übrigen nur, wenn noch Zeit ist; alle gekennzeichnet (DueMark).
 */
export function planLesson(part: PartInput, ctx: PlanContext, review: ReviewSet = NONE, opts: PartOptions = {}): Exercise[] {
  const { seconds = LESSON_SECONDS, keepAll = false, earlier = NONE, grammar = [] } = opts
  const intro: Exercise[] = []
  const words = newWordsOf(part).filter((k) => ctx.word(k))

  // 1. Wörter in Gruppen: erst vorstellen, dann gleich abfragen (Namen nur vorstellen), mit Ablenkern aus Bekanntem
  //    und schon Gezeigtem (introChoice)
  //    Ganz am Anfang (noch kein Wort bekannt) ist die erste Gruppe ein Wort größer, damit die Abfrage drei Antworten
  //    aus Gezeigtem hat (INTRO_OPTIONS_MIN)
  const modeOf = new Map<string, number>()
  const knownBefore = ctx.wordPool.some((k) => !words.includes(k) && !!ctx.isKnown?.(k))
  for (let g = 0, size = knownBefore ? GROUP : INTRO_OPTIONS_MIN; g < words.length; g += size, size = GROUP) {
    const group = words.slice(g, g + size)
    const seen = new Set(words.slice(0, g + size))
    const ahead = new Set(words.slice(g + size))
    for (const k of group) {
      // aus bekannten Zeichen: erst raten, was es heißt, dann die Karte
      const guess = ctx.infer?.(k)
      if (guess) intro.push(guess)
      intro.push({ kind: 'word-intro', key: k })
    }
    shuffle(
      group.filter((k) => !ctx.isName(k)),
      ctx.rng,
    ).forEach((k, i) => {
      modeOf.set(k, g + i)
      intro.push(introChoice(k, WORD_MODES[(g + i) % WORD_MODES.length], ctx, seen, ahead))
    })
  }
  // 2. Paare mit den neuen Wörtern (bei wenigen neuen mit bekannten aufgefüllt)
  const quizWords = words.filter((k) => !ctx.isName(k))
  const pairs = pairsOf([...quizWords, ...shuffle(ctx.tilePool.filter((k) => !words.includes(k)), ctx.rng)], ctx)
  if (pairs && quizWords.length >= 2) intro.push(pairs)
  // 2a. Einschub „Unterschied“, wenn ein neues Wort einem bekannten auf Deutsch gleicht (对不起, jetzt 不好意思): je
  //     Gruppe einer, nach ihrem letzten neuen Wort des Teils (er zeigt dann alle bekannten Wörter der Gruppe)
  const compare = new Map<string, string>()
  for (const k of words) for (const id of ctx.compare?.(k) ?? []) compare.set(id, k)
  for (const [group, key] of compare) intro.push({ kind: 'usage', group, key })

  // 3. Grammatik: jeder Punkt mit seinen Lernsätzen, gleich selbst gebaut (nach der Übersetzung, Wörter ganz), aber
  //    höchstens MAX_PRODUCE_RUN am Stück: Weitere Lernsätze baut man sicher im Übungsblock, zwischen Übungen zum
  //    Verstehen (sonst kamen nach einer Karte bis zu fünf Sätze hintereinander)
  const learn = part.sentences.map(ctx.sentence).filter((s): s is Sentence => !!s)
  /** Lernsätze, die erst im Übungsblock gebaut werden */
  const deferred = new Set<string>()
  const learnSentence = (id: string) => {
    const s = ctx.sentence(id)
    if (!s) return
    const last = intro.slice(-MAX_PRODUCE_RUN)
    if (canBuild(s) && last.length === MAX_PRODUCE_RUN && last.every(produces)) deferred.add(id)
    else intro.push(build(s, 'de', ctx))
  }
  const { groups, rest } = sentencesByGrammar(part, (id) => ctx.grammar(id)?.examples)
  /** Beispiele der Grammatikkarten: nicht gleich gebaut, sondern sicher im Übungsblock */
  const shown = new Set<string>()
  for (const g of groups) {
    const point = ctx.grammar(g.grammar)
    if (!point) continue
    // Gegenüberstellung: die Karte, dann gleich alle ihre Übungen (lib/lesson/contrast.ts); eigene Lernsätze hat sie nicht
    if (isContrastCard(point)) {
      intro.push({ kind: 'grammar', id: g.grammar }, ...contrastExercises(point, ctx))
      g.sentences.forEach(learnSentence)
      continue
    }
    // Ein Lernsatz allein bleibt zum Bauen da (nie zwei Erklärungen hintereinander); die Karte zeigt ihn trotzdem
    const [first, ...others] = g.sentences
    const example = first ?? point.examples.find((id) => ctx.sentence(id))
    intro.push(example ? { kind: 'grammar', id: g.grammar, example } : { kind: 'grammar', id: g.grammar })
    if (others.length) shown.add(first)
    ;(others.length ? others : g.sentences).forEach(learnSentence)
  }

  // 4. übrige Lernsätze, ebenso
  rest.forEach(learnSentence)

  // 5. Übungsblock: Kandidaten mit Vorrang, dann so viel, wie in die Richtzeit passt. Jeder Satz kommt im Teil
  //    höchstens zweimal dran (SENTENCE_EXERCISES_MAX); statt eines dritten Mals kommen Abwandlungen (variants)
  const slots: Slot[] = []
  const used = new Set([...part.sentences, ...part.practice])
  /** Sätze mit Lücke: Die Lücke ist ihre zweite Übung */
  const gapped = new Set((part.drills ?? []).map((d) => d.s))
  // Übungssätze sind neu: erst verstehen (kommt immer), dann bauen oder die Lücke
  part.practice.forEach((id, i) => {
    const s = ctx.sentence(id)
    const understand: Form = i % 2 ? 'H' : 'R'
    if (s) slots.push(...formSlots(s, gapped.has(id) ? [understand] : [understand, i % 2 ? 'B' : 'D'], [0, 1], ctx))
  })
  for (const d of part.drills ?? []) {
    const s = ctx.sentence(d.s)
    const right = s?.words[d.gap]
    if (!s || !right) continue
    const options = () => shuffle([right, ...d.wrong.filter((k) => ctx.word(k))], ctx.rng)
    slots.push({ kind: 'gap', phase: 1, rank: 0, make: () => ({ kind: 'gap', id: s.id, gap: d.gap, options: options() }) })
  }
  // Lernsätze sind schon gebaut: noch einmal verstehen (oder die Lücke). Beispiele der Grammatikkarten standen nur auf
  // der Karte: jetzt sicher selbst bauen, dann verstehen, wenn Zeit ist. Zurückgestellte Lernsätze (siehe 3.) bauen
  // sicher wie das Beispiel, dazu wie die übrigen Lernsätze verstehen
  learn.forEach((s, i) => {
    const understand: Form = i % 2 ? 'R' : 'H'
    if (shown.has(s.id)) slots.push(...formSlots(s, gapped.has(s.id) ? ['B'] : ['B', understand], [0, 2], ctx))
    else {
      // zurückgestellt: hier zum ersten Mal gebaut, die Wörter ganz wie in der Einführung
      if (deferred.has(s.id)) slots.push({ kind: 'build', phase: 1, rank: 0, make: () => build(s, 'de', ctx) })
      if (!gapped.has(s.id)) slots.push(...formSlots(s, [understand], [1], ctx))
    }
  })
  // Abwandlungen des Teils: je einmal, wo früher ein Satz zum dritten Mal kam; nach dem Muster ihres Satzes, aber neu,
  // also nicht nach dem Gehörten bauen (das schwerste ohne Vorlage)
  ;(part.variants ?? []).forEach((id, i) => {
    const s = ctx.sentence(id)
    if (!s || used.has(id)) return
    used.add(id)
    slots.push(formSlot(s, VARIANT_FORMS[i % VARIANT_FORMS.length], 2, ctx))
  })
  // bunte Sätze des Teils: je einmal wie die Abwandlungen; sie zählen für keine Karte der Lernkartei (free) und kommen
  // später beim Wiederholen an Stelle anderer Sätze wieder (kinIndex in content.ts)
  ;(part.fresh ?? []).forEach((id, i) => {
    const s = ctx.sentence(id)
    if (!s || used.has(id)) return
    used.add(id)
    const free: Placed = { ...s, free: true }
    slots.push(formSlot(free, VARIANT_FORMS[(i + (part.variants?.length ?? 0)) % VARIANT_FORMS.length], 2, ctx))
  })
  // Wiederholung, je eine Form: Sätze des Teils (review), aus früheren Teilen der Lektion im Wechsel mit Sätzen zu
  // Regeln früherer Lektionen, aus der Lernkartei; in der Form, in der ein Satz zuletzt schwerfiel (weakOr), sonst im Wechsel
  const once = (ids: readonly string[], rank: number, max: number, offset: number, into = slots) => {
    let n = 0
    for (const id of ids) {
      if (n >= max || used.has(id)) continue
      // der Satz selbst oder im Wechsel eine seiner Abwandlungen oder ein Stellvertreter (ctx.rotate)
      const s = standIn(id, ctx.rotate?.(id, used) ?? id, ctx)
      if (!s) continue
      used.add(id)
      used.add(s.id)
      into.push(formSlot(s, weakOr(s, ROTATION[(n + offset) % ROTATION.length], ctx), rank, ctx))
      n++
    }
  }
  once(part.review, 2, Infinity, 1)
  once(takeTurns(earlier.sentences, grammar), 3, EARLIER_SENTENCES + grammar.length, 0)
  const dueSentences: Slot[] = []
  once(review.sentences, 4, Infinity, 2, dueSentences)
  const quizzed = new Set(quizWords)
  const wordsOnce = (keys: readonly string[], rank: number, offset: number, into = slots) =>
    keys
      .filter((k) => ctx.word(k) && !ctx.isName(k) && !quizzed.has(k))
      .forEach((k, i) => {
        quizzed.add(k)
        into.push(wordSlot(k, i + offset, rank, ctx, true))
      })
  const dueWords: Slot[] = []
  wordsOnce(review.words, 4, 1, dueWords)
  // Fälliges: Sätze und Wörter im Wechsel; was in DUE_SECONDS passt, kommt sicher dran (Vorrang unter 0)
  let reserve = DUE_SECONDS
  for (const slot of takeTurns(dueSentences, dueWords)) {
    const sure = SECONDS[slot.kind] <= reserve
    if (sure) reserve -= SECONDS[slot.kind]
    slots.push({ ...slot, rank: sure ? -1 : slot.rank, make: () => markDue(slot.make(), ctx) })
  }
  wordsOnce(earlier.words, 5, 2)
  // neue Wörter des Teils noch einmal in anderer Form, wenn dann noch Zeit ist
  quizWords.forEach((k) => slots.push(wordSlot(k, (modeOf.get(k) ?? 0) + 1, 6, ctx)))

  return [...intro, ...fill(slots, seconds - secondsOf(intro), keepAll, ctx.rng, intro)]
}

/**
 * Teil einer Wiederholung oder eines Tests und die gemischte Runde einer geschafften Lektion: jeden Satz erst
 * verstehen, dann bauen, dazu Paare und Wörter (bevorzugte zuerst), so viel in die Richtzeit passt. Jeder Satz kommt
 * mindestens einmal vor.
 */
export function planReview(set: ReviewSet, ctx: PlanContext, seconds = PART_SECONDS): Exercise[] {
  const slots: Slot[] = []
  const sentences = rotated([...new Set(set.sentences)], ctx)
  sentences.forEach((s, i) => slots.push(...formSlots(s, weakPair(s, i % 2 ? ['H', 'B'] : ['R', 'D'], ctx), [0, 1], ctx)))
  const words = [...new Set(set.words)].filter((k) => ctx.word(k) && !ctx.isName(k))
  const pairs = words.length >= 4 ? pairsOf(shuffle(words, ctx.rng), ctx) : null
  if (pairs) slots.push({ kind: 'pairs', phase: 0, rank: 2, make: () => pairs })
  words.slice(0, REVIEW_WORDS).forEach((k, i) => slots.push(wordSlot(k, i, 2, ctx, true)))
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
 * verstehen und bauen, so viel in die Richtzeit passt (Vorrang in dieser Reihenfolge). Angeordnet wie ein Übungsblock
 * (arrange): leicht beginnen, Satzbau über das ganze Training verteilt.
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
  shuffle(words, ctx.rng).forEach((k, i) => slots.push(wordSlot(k, i, 1, ctx, true)))
  rotated(shuffle([...new Set(set.sentences)], ctx.rng), ctx, used).forEach((x, i) =>
    slots.push(formSlot(x, weakOr(x, ROTATION[i % ROTATION.length], ctx), 2, ctx)),
  )
  return fill(slots, seconds, true, ctx.rng)
}

/** Was eine Runde zu einer Grammatikregel übt: Sätze, die sie zeigen, und Lücken in diesen Sätzen */
export interface GrammarSet {
  sentences: readonly string[]
  drills: readonly Drill[]
}

/** Richtzeit einer Runde zu einer Grammatikregel: etwa 4 Minuten */
export const GRAMMAR_SECONDS = 240
/** so viele Sätze übt eine Runde zu einer Regel höchstens */
export const GRAMMAR_SENTENCES = 6

/**
 * Eine Grammatikregel gezielt üben (Üben → Grammatik, lib/grammar.ts): ihre Sätze aus Bausteinen bauen, ohne
 * Wortabfragen. Jeder Satz wird einmal verstanden (gelesen oder gehört, im Wechsel) und nach der Übersetzung gebaut;
 * was dann noch in die Richtzeit passt, in dieser Reihenfolge: nach dem Gehörten bauen, auf die andere Art verstehen,
 * Lücken. Bilden (bauen, Lücken) kommt höchstens doppelt so oft wie Verstehen, damit nie mehr als MAX_PRODUCE_RUN am
 * Stück kommen müssen; angeordnet von interleave. Sätze aus nur einem Wort fallen weg; `sentences` in der gewünschten
 * Reihenfolge, höchstens GRAMMAR_SENTENCES davon.
 */
export function planGrammar(set: GrammarSet, ctx: PlanContext, seconds = GRAMMAR_SECONDS): Exercise[] {
  const sentences = [...new Set(set.sentences)]
    .map(ctx.sentence)
    .filter((s): s is Sentence => !!s && canBuild(s))
    .slice(0, GRAMMAR_SENTENCES)
  const slots: Slot[] = []
  sentences.forEach((s, i) => {
    const [first, second]: Form[] = i % 2 ? ['H', 'R'] : ['R', 'H']
    slots.push(...formSlots(s, [first, 'B'], [0, 0], ctx))
    if (formFor(s, 'D', ctx) === 'D') slots.push(formSlot(s, 'D', 1, ctx))
    if (formFor(s, second, ctx) !== formFor(s, first, ctx)) slots.push(formSlot(s, second, 2, ctx))
  })
  const chosen = new Set(sentences.map((s) => s.id))
  const gapped = new Set<string>()
  for (const d of set.drills) {
    const s = ctx.sentence(d.s)
    const right = s?.words[d.gap]
    if (!s || !right || !chosen.has(s.id) || gapped.has(s.id)) continue
    gapped.add(s.id)
    const options = () => shuffle([right, ...d.wrong.filter((k) => ctx.word(k))], ctx.rng)
    slots.push({ kind: 'gap', phase: 1, rank: 3, make: () => ({ kind: 'gap', id: s.id, gap: d.gap, options: options() }) })
  }
  // nach Vorrang, solange Zeit ist (Vorrang 0 immer); Bilden nur, solange es höchstens doppelt so oft wie Verstehen kommt
  let left = seconds
  const taken: Slot[] = []
  const count = (phase: 0 | 1) => taken.filter((t) => t.phase === phase).length
  for (const slot of [...slots].sort((a, b) => a.rank - b.rank)) {
    const cost = SECONDS[slot.kind]
    if (slot.rank > 0 && cost > left) continue
    if (slot.phase === 1 && count(1) >= MAX_PRODUCE_RUN * count(0)) continue
    taken.push(slot)
    left -= cost
  }
  const made = taken.map((t) => ({ phase: t.phase, ex: t.make() }))
  return interleave(
    made.filter((m) => m.phase === 0).map((m) => m.ex),
    made.filter((m) => m.phase === 1).map((m) => m.ex),
  )
}

/**
 * Verstehen und Bilden verzahnen (Runde zu einer Grammatikregel): Die Runde beginnt mit Verstehen, danach folgen auf
 * jedes Verstehen null bis MAX_PRODUCE_RUN-mal Bilden, gleichmäßig verteilt, hinten eher mehr. Verstanden wird in der
 * gegebenen Reihenfolge, das Leichtere zuerst (gelesen vor gehört). Beim Bilden kommt das Leichtere zuerst (nach der
 * Übersetzung bauen und Lücken vor nach dem Gehörten bauen, das erst nach dem Bauen nach der Übersetzung desselben
 * Satzes), unter gleich schweren ein Satz, den man schon verstanden hat, der am längsten wartet; sonst einer, den man
 * gleich selbst knobelt. Derselbe Satz kommt nicht direkt hintereinander, soweit es geht. Mehr Bilden, als nach dieser
 * Regel Platz hat, kommt ans Ende.
 */
export function interleave(understand: readonly Exercise[], produce: readonly Exercise[]): Exercise[] {
  const u = [...understand].map((e, i) => ({ e, i })).sort((a, b) => difficulty(a.e) - difficulty(b.e) || a.i - b.i).map((x) => x.e)
  const p = [...produce]
  const out: Exercise[] = []
  const understoodAt = new Map<string, number>()
  const previous = () => sentenceOf(out[out.length - 1])
  const pushUnderstand = () => {
    const j = Math.max(
      0,
      u.findIndex((e) => sentenceOf(e) !== previous()),
    )
    const [e] = u.splice(j, 1)
    const id = sentenceOf(e)
    if (id && !understoodAt.has(id)) understoodAt.set(id, out.length)
    out.push(e)
  }
  const pushProduce = () => {
    const rank = (e: Exercise) => {
      const id = sentenceOf(e)
      const seen = id !== undefined && understoodAt.has(id)
      // nach dem Gehörten bauen erst, wenn der Satz nach der Übersetzung gebaut ist
      const early = e.kind === 'build' && e.prompt === 'audio' && p.some((x) => x.kind === 'build' && x.prompt === 'de' && x.id === id)
      return [id === previous() ? 1 : 0, early ? 1 : 0, difficulty(e), seen ? 0 : 1, seen ? understoodAt.get(id!)! : 0]
    }
    let best = 0
    p.forEach((e, k) => {
      const a = rank(e)
      const b = rank(p[best])
      const i = a.findIndex((x, n) => x !== b[n])
      if (i >= 0 && a[i] < b[i]) best = k
    })
    out.push(p.splice(best, 1)[0])
  }
  const n = u.length
  for (let i = 0; i < n; i++) {
    pushUnderstand()
    // gleichmäßig verteilt, hinten eher mehr: nach dem i-ten Verstehen bis zum Anteil (i + 1) / n alles Bilden
    const due = n ? Math.floor(((i + 1) * produce.length) / n) - Math.floor((i * produce.length) / n) : 0
    for (let k = 0; k < Math.min(due, MAX_PRODUCE_RUN) && p.length; k++) pushProduce()
  }
  while (p.length) pushProduce()
  return out
}

/** Wortabfragen im Einstufungstest: Zeichen lesen und Gehörtes erkennen im Wechsel */
const PLACEMENT_WORD_MODES = ['zh-de', 'audio-zh'] as const

/**
 * Einstufungstest vor einem Sprung im Pfad (lib/path/placement.ts): je Gruppe (übersprungene Einheit) ihre Wörter und
 * Sätze, Gruppe für Gruppe, damit die Auswertung sieht, ab welcher Einheit es hakt. Wörter erkennen (Zeichen lesen,
 * Gehörtes erkennen im Wechsel), Sätze im Wechsel verstehen und selbst bauen (Wörter ganz); in jeder Gruppe Wort und
 * Satz abwechselnd, ein Wort vorneweg. Liefert die Übungen je Gruppe.
 */
export function planPlacement(groups: readonly ReviewSet[], ctx: PlanContext): Exercise[][] {
  let w = 0
  let n = 0
  return groups.map((g) => {
    const words = g.words
      .filter((k) => ctx.word(k) && !ctx.isName(k))
      .map((k) => wordChoice(k, PLACEMENT_WORD_MODES[w++ % PLACEMENT_WORD_MODES.length], ctx))
    const sentences = g.sentences
      .map(ctx.sentence)
      .filter((s): s is Sentence => !!s)
      .map((s) => (n++ % 2 ? build(s, 'de', ctx) : translate(s, 'zh', ctx)))
    const out: Exercise[] = []
    for (let i = 0; i < Math.max(words.length, sentences.length); i++) {
      if (words[i]) out.push(words[i])
      if (sentences[i]) out.push(sentences[i])
    }
    return out
  })
}

/** Meisterprüfung (lib/path/mastery.ts): Wörter zum Gehörten und zur Bedeutung wählen, nie nur das Zeichen lesen */
const MASTERY_WORD_MODES = ['audio-zh', 'de-zh'] as const
/** Sätze: vor allem selbst bauen (nach der Übersetzung, nach dem Gehörten), dazu Gehörtes verstehen; nie nur lesen */
const MASTERY_FORMS: readonly Form[] = ['B', 'D', 'B', 'H']

/**
 * Meisterprüfung einer Einheit (lib/path/mastery.ts): bis zu `size` Aufgaben, davon bis zu `nWords` zu Wörtern, der Rest zu
 * Sätzen, jedes Wort und jeder Satz höchstens einmal (Sätze im Wechsel mit ihren Abwandlungen, ctx.rotate). Nur
 * schwere Formen: Wörter zum Gehörten oder zur Bedeutung wählen, Sätze nach der Übersetzung oder dem Gehörten bauen
 * und Gehörtes übersetzen; Sätze, die sich bauen lassen, kommen zuerst dran. Keine Vorstellungen, keine Paare. Fehlt
 * eins, füllt das andere auf. Gemischt wie eine Wiederholung (mixBlock).
 */
export function planMastery(set: ReviewSet, ctx: PlanContext, size: number, nWords: number): Exercise[] {
  const words = set.words.filter((k) => ctx.word(k) && !ctx.isName(k))
  const all = set.sentences.filter((id) => ctx.sentence(id))
  const sentences = [...all.filter((id) => canBuild(ctx.sentence(id)!)), ...all.filter((id) => !canBuild(ctx.sentence(id)!))]
  const takeWords = Math.min(words.length, Math.max(nWords, size - sentences.length))
  const block: Exercise[] = words.slice(0, takeWords).map((k, i) => wordChoice(k, MASTERY_WORD_MODES[i % MASTERY_WORD_MODES.length], ctx))
  rotated(sentences.slice(0, Math.max(0, size - block.length)), ctx).forEach((s, i) =>
    block.push(sentenceForm(s, formFor(s, MASTERY_FORMS[i % MASTERY_FORMS.length], ctx), ctx)),
  )
  return mixBlock(block, ctx.rng).slice(0, size)
}

/**
 * Übungen ohne neue Inhalte: Wiederholungs- und Testlektionen ohne Teile, freie Wiederholung im Pfad. `extra` sind
 * zusätzlich ausgewählte Elemente (Lernkartei); `size` begrenzt die Zahl der Übungen. Ohne `every` wählt die Runde aus
 * dem Stoff etwa ein Drittel Wörter, sonst kommt jedes Element dran (die freie Wiederholung hat schon ausgewählt).
 */
export function planPractice(set: ReviewSet, ctx: PlanContext, extra: ReviewSet = NONE, size = 16, every = false): Exercise[] {
  const words = [...new Set([...extra.words, ...set.words])].filter((k) => ctx.word(k) && !ctx.isName(k))
  const sentences = [...new Set([...extra.sentences, ...set.sentences])].filter((id) => ctx.sentence(id))
  if (every) {
    const block = reviewBlock({ words, sentences }, ctx)
    const pairs = pairsOf(shuffle(words, ctx.rng), ctx)
    if (pairs && words.length >= 4 && block.length < size) block.push(pairs)
    return mixBlock(block, ctx.rng).slice(0, size)
  }
  // etwa ein Drittel Wörter, der Rest Sätze; Paare, wenn genug Wörter da sind
  const nWords = Math.min(words.length, Math.max(3, Math.round(size / 3)))
  const chosenWords = words.slice(0, nWords)
  const chosenSentences = sentences.slice(0, Math.max(0, size - nWords - 1))
  const block = reviewBlock({ words: chosenWords, sentences: chosenSentences }, ctx)
  const pairs = pairsOf(shuffle(words, ctx.rng), ctx)
  if (pairs && words.length >= 4) block.push(pairs)
  return mixBlock(block, ctx.rng).slice(0, size)
}

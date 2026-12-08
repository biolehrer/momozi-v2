// Satzbau in jeder Runde: plant jeden Teil jeder Lektion, die gemischte Runde einer Lektion mit Teilen (auch mit dem
// ganzen Pfad geschafft, dann mit Sätzen zu ihren Regeln aus anderen Lektionen) und jedes Training so, wie die App es tut (src/lib/lesson/setup.ts), mit und ohne Aufnahmen und mit mehreren Startwerten.
// Jede Runde mit Sätzen, die sich bauen lassen (mindestens zwei Wörter), muss Satzbau enthalten, den ersten spätestens
// zur Hälfte ihrer geschätzten Dauer (SECONDS in src/lib/lesson/plan.ts): Wer eine Runde nur halb schafft, soll
// trotzdem Sätze gebaut haben. Außerdem nie öfter als MAX_PRODUCE_RUN-mal Bilden (bauen, Lücken) am Stück, auch nicht
// in der Einführung (sonst kämen nach einer Grammatikkarte bis zu fünf Sätze zum Bauen hintereinander). Sprechübungen
// kommen erst nach der Planung dazu (src/lib/lesson/speak.ts) und zählen hier nicht. Jede Abwandlung (variants) kommt
// in ihrem Teil dran: Wo die Richtzeit nicht reicht, gehört sie in einen späteren Teil (Satzwiederholungen sollen
// gerade durch sie abwechslungsreicher werden).
// Ebenso jede Runde zu einer Grammatikregel unter „Üben“ → Grammatik (planForGrammar), und zwar mit dem wenigsten, was
// man dann gelernt haben kann: gleich nachdem der Teil mit der Regel geschafft ist; hat die Regel weitere Übungssätze
// (grammar-practice.json), auch mit dem meisten: der ganze Pfad geschafft.
// Die Daten lädt die App in src/lib/course.svelte.ts; courseIndex baut denselben Stand aus den Dateien nach.
import {
  buildNodes,
  buildPath,
  isReadingCard,
  isReviewed,
  partsOf,
  pathSteps,
  practiceByGrammar,
  trainingLessons,
  type ExtraWordsFile,
  type GrammarFile,
  type GrammarPoint,
  type GrammarPracticeFile,
  type LessonFile,
  type Sentence,
  type SentenceFile,
} from '../../src/lib/content.ts'
import { learnedContent, ruleSources } from '../../src/lib/grammar.ts'
import type { Exercise } from '../../src/lib/lesson/exercises.ts'
import { canBuild, MAX_PRODUCE_RUN, secondsOf } from '../../src/lib/lesson/plan.ts'
import { planForGrammar, planForLesson, planForTraining, type AudioCheck, type CourseIndex, type LessonRound } from '../../src/lib/lesson/setup.ts'
import { wordKey, type Word } from '../../src/lib/types.ts'
import { introOrder, usageIndex, type WordUsageFile } from '../../src/lib/word-usage.ts'
import type { Problems } from './rules.ts'
import { WordsWithForms } from '../../src/lib/word-forms.ts'

/** so viele Startwerte je Runde: Die Planung mischt, Satzbau soll bei jedem früh kommen */
export const PLAN_SEEDS = 6
/** spätestens bei diesem Anteil der geschätzten Dauer einer Runde beginnt der erste Satzbau */
export const FIRST_BUILD_BY = 0.5

const AUDIO: Record<string, AudioCheck> = {
  'mit Aufnahmen': { word: () => true, sentence: () => true },
  'ohne Aufnahmen': { word: () => false, sentence: () => false },
}

export interface CourseFiles {
  /** Wörter der HSK-Listen mit ihrer Stufe */
  hsk: ReadonlyMap<string, { word: Word; level: number }>
  /** content/extra-words.json */
  extra?: ExtraWordsFile
  /** je Stufe: content/hskN/lessons.json, sentences.json, grammar.json, grammar-practice.json, word-usage.json */
  levels: readonly { lessons?: LessonFile; sentences?: SentenceFile; grammar?: GrammarFile; practice?: GrammarPracticeFile; usage?: WordUsageFile }[]
}

/** Lernpfad, wie die App ihn lädt: nur geprüfte Lektionen, Grammatik und Zusatzwörter */
export function courseIndex(files: CourseFiles): CourseIndex & { lessonFiles: LessonFile[] } {
  // wie die App: Verdopplungen und Stücke getrennter Wörter als Formen ihres Grundworts (src/lib/word-forms.ts)
  const words = new WordsWithForms()
  const levelWords = new Map<number, string[]>()
  for (const [k, { word, level }] of files.hsk) {
    words.set(k, word)
    levelWords.set(level, [...(levelWords.get(level) ?? []), k])
  }
  const names = new Set<string>()
  if (files.extra && isReviewed(files.extra.reviewed)) {
    for (const w of files.extra.words) {
      const k = wordKey(w)
      words.set(k, w)
      if (w.k === 'name') names.add(k)
    }
  }
  const sentences = new Map<string, Sentence>()
  const grammar = new Map<string, GrammarPoint>()
  const lessonFiles: LessonFile[] = []
  for (const l of files.levels) {
    if (l.lessons) lessonFiles.push(l.lessons)
    for (const s of l.sentences?.sentences ?? []) sentences.set(s.id, s)
    for (const g of l.grammar?.grammar ?? []) if (isReviewed(g.reviewed)) grammar.set(g.id, g)
  }
  const practice = practiceByGrammar(files.levels.map((l) => l.practice))
  const path = buildPath(lessonFiles)
  // Einschübe „Unterschied“ nach neuen Wörtern, wie die App sie plant (nur geprüfte Dateien)
  const usage = usageIndex(files.levels.flatMap((l) => (l.usage && isReviewed(l.usage.reviewed) ? [l.usage] : [])))
  return { path, words, sentences, grammar, practice, levelWords, names, usage, wordOrder: introOrder(path), lessonFiles }
}

/** Problem einer Runde, sonst null: kein Satzbau oder der erste zu spät */
export function buildProblem(plan: readonly Exercise[], sentence: (id: string) => Sentence | undefined): string | null {
  const buildable = plan.some((e) => (e.kind === 'translate' || e.kind === 'build' || e.kind === 'gap') && canBuild(sentence(e.id) ?? { words: [] }))
  if (!buildable) return null
  const first = plan.findIndex((e) => e.kind === 'build')
  if (first < 0) return 'kein Satzbau, obwohl es Sätze zum Bauen gibt'
  const share = secondsOf(plan.slice(0, first)) / secondsOf(plan)
  return share > FIRST_BUILD_BY
    ? `erster Satzbau erst nach ${Math.round(share * 100)} % der Runde (Übung ${first + 1} von ${plan.length}), spätestens zur Hälfte`
    : null
}

/** Problem einer Runde, sonst null: öfter als MAX_PRODUCE_RUN-mal Bilden am Stück (die längste Reihe) */
export function runProblem(plan: readonly Exercise[]): string | null {
  let longest = { from: 0, length: 0 }
  let from = 0
  plan.forEach((e, i) => {
    if (e.kind !== 'build' && e.kind !== 'gap') from = i + 1
    else if (i + 1 - from > longest.length) longest = { from, length: i + 1 - from }
  })
  if (longest.length <= MAX_PRODUCE_RUN) return null
  const where = `Übung ${longest.from + 1} bis ${longest.from + longest.length} von ${plan.length}`
  return `${longest.length}-mal Bilden am Stück (${where}), höchstens ${MAX_PRODUCE_RUN}`
}

/** Problem eines Teils, sonst null: Abwandlungen des Teils, die in der Runde nicht drankommen (die Richtzeit reicht nicht) */
export function variantProblem(plan: readonly Exercise[], variants: readonly string[]): string | null {
  const shown = new Set(plan.flatMap((e) => (e.kind === 'build' || e.kind === 'translate' ? [e.id] : [])))
  const missing = variants.filter((id) => !shown.has(id))
  if (!missing.length) return null
  const list = missing.map((id) => `„${id}“`).join(', ')
  return `${missing.length === 1 ? `Abwandlung ${list} kommt` : `Abwandlungen ${list} kommen`} nicht dran, die Richtzeit des Teils reicht nicht: weniger Abwandlungen oder in einen späteren Teil`
}

/** Jede Runde des Pfads und jedes Training: Satzbau, und zwar früh, und nie zu oft am Stück */
export function checkPlans(files: CourseFiles): { summary: string; problems: Problems } {
  const c = courseIndex(files)
  const problems: Problems = []
  const sentence = (id: string) => c.sentences.get(id)
  let rounds = 0
  const check = (where: string, plan: (audio: AudioCheck, seed: number) => Exercise[], variants: readonly string[] = []) => {
    rounds++
    for (const [label, audio] of Object.entries(AUDIO)) {
      for (let seed = 1; seed <= PLAN_SEEDS; seed++) {
        const planned = plan(audio, seed)
        const problem = buildProblem(planned, sentence) ?? runProblem(planned) ?? variantProblem(planned, variants)
        if (problem) {
          problems.push(`${where}: ${problem} (Startwert ${seed}, ${label})`)
          return
        }
      }
    }
  }
  const all = learnedContent(c.path, () => Infinity)
  c.path.forEach((lesson, index) => {
    // der Abschlusstest hat eigene Aufgaben (content/hskN/exam.json, scripts/content/exam-rules.ts)
    if (lesson.kind === 'test') return
    const parts = partsOf(lesson)
    const list: LessonRound[] = parts.map((_, i) => i)
    if (parts.length > 1) list.push('mix')
    for (const r of list)
      check(
        `${lesson.id} ${r === 'mix' ? 'gemischte Runde' : `Teil ${r + 1}`}`,
        (audio, seed) => planForLesson(c, index, [], 0, audio, seed, r),
        r === 'mix' || lesson.kind !== 'neu' ? [] : parts[r].variants,
      )
    // gemischte Runde einer neuen Lektion, wenn man alles hatte: mit Sätzen zu ihren Regeln aus anderen Lektionen
    if (parts.length > 1 && lesson.kind === 'neu')
      check(`${lesson.id} gemischte Runde (ganzer Pfad geschafft)`, (audio, seed) => planForLesson(c, index, [], 0, audio, seed, 'mix', all))
  })
  const nodes = buildNodes(c.lessonFiles, c.path)
  const steps = pathSteps(c.path, nodes)
  for (const node of nodes.filter((n) => n.kind === 'training'))
    check(node.id, (audio, seed) => planForTraining(c, trainingLessons(steps, node), audio, seed))
  // Grammatik üben: gleich nach dem Teil mit der Regel (alles davor geschafft, von ihrer Lektion bis zu diesem Teil)
  let rules = 0
  for (const [id, src] of ruleSources(c.path)) {
    // Kultur-Karten zum Lesen haben nichts zum Üben (isReadingCard)
    const point = c.grammar.get(id)
    if (!point || isReadingCard(point)) continue
    rules++
    const learned = learnedContent(c.path, (l) => (l.index < src.lesson.index ? Infinity : l === src.lesson ? src.part + 1 : 0))
    let empty = false
    check(`Grammatik üben ${id}`, (audio, seed) => {
      const plan = planForGrammar(c, id, learned, audio, seed)
      empty ||= !plan.length
      return plan
    })
    if (empty) problems.push(`Grammatik üben ${id}: keine Sätze zum Üben, sobald man die Regel hatte`)
    // mit weiteren Übungssätzen (grammar-practice.json) auch mit dem meisten: der ganze Pfad geschafft
    if (!c.practice?.get(id)?.length) continue
    rules++
    check(`Grammatik üben ${id} (ganzer Pfad geschafft)`, (audio, seed) => planForGrammar(c, id, all, audio, seed))
  }
  const grammar = rules ? ` (davon ${rules} zu Grammatikregeln unter „Üben“)` : ''
  return { summary: `${rounds} Runden${grammar} mit je ${PLAN_SEEDS} Startwerten, mit und ohne Aufnahmen`, problems }
}

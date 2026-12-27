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
import os from 'node:os'
import { Worker } from 'node:worker_threads'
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

/**
 * Problem eines Teils, sonst null: Abwandlungen oder bunte Sätze des Teils, die in der Runde nicht drankommen (die
 * Richtzeit reicht nicht)
 */
export function variantProblem(plan: readonly Exercise[], variants: readonly string[]): string | null {
  const shown = new Set(plan.flatMap((e) => (e.kind === 'build' || e.kind === 'translate' ? [e.id] : [])))
  const missing = variants.filter((id) => !shown.has(id))
  if (!missing.length) return null
  const list = missing.map((id) => `„${id}“`).join(', ')
  return `${missing.length === 1 ? `Satz ${list} (Abwandlung oder bunter Satz) kommt` : `Sätze ${list} (Abwandlungen oder bunte Sätze) kommen`} nicht dran, die Richtzeit des Teils reicht nicht: weniger davon oder in einen späteren Teil`
}

/** Eine zu prüfende Runde: wo, wie die App sie plant, welche Abwandlungen drankommen müssen */
interface RoundCheck {
  where: string
  plan: (audio: AudioCheck, seed: number) => Exercise[]
  variants?: readonly string[]
  /** Problem, wenn eine der Planungen leer bleibt */
  empty?: string
}

/** Alle Runden des Pfads, alle Trainings und alle Runden unter „Üben“ → Grammatik, in fester Reihenfolge */
function roundChecks(c: ReturnType<typeof courseIndex>): { checks: RoundCheck[]; rules: number } {
  const checks: RoundCheck[] = []
  const all = learnedContent(c.path, () => Infinity)
  c.path.forEach((lesson, index) => {
    // der Abschlusstest hat eigene Aufgaben (content/hskN/exam.json, scripts/content/exam-rules.ts)
    if (lesson.kind === 'test') return
    const parts = partsOf(lesson)
    const list: LessonRound[] = parts.map((_, i) => i)
    if (parts.length > 1) list.push('mix')
    for (const r of list)
      checks.push({
        where: `${lesson.id} ${r === 'mix' ? 'gemischte Runde' : `Teil ${r + 1}`}`,
        plan: (audio, seed) => planForLesson(c, index, [], 0, audio, seed, r),
        variants: r === 'mix' || lesson.kind !== 'neu' ? [] : [...parts[r].variants, ...parts[r].fresh],
      })
    // gemischte Runde einer neuen Lektion, wenn man alles hatte: mit Sätzen zu ihren Regeln aus anderen Lektionen
    if (parts.length > 1 && lesson.kind === 'neu')
      checks.push({
        where: `${lesson.id} gemischte Runde (ganzer Pfad geschafft)`,
        plan: (audio, seed) => planForLesson(c, index, [], 0, audio, seed, 'mix', all),
      })
  })
  const nodes = buildNodes(c.lessonFiles, c.path)
  const steps = pathSteps(c.path, nodes)
  for (const node of nodes.filter((n) => n.kind === 'training'))
    checks.push({ where: node.id, plan: (audio, seed) => planForTraining(c, trainingLessons(steps, node), audio, seed) })
  // Grammatik üben: gleich nach dem Teil mit der Regel (alles davor geschafft, von ihrer Lektion bis zu diesem Teil)
  let rules = 0
  for (const [id, src] of ruleSources(c.path)) {
    // Kultur-Karten zum Lesen haben nichts zum Üben (isReadingCard)
    const point = c.grammar.get(id)
    if (!point || isReadingCard(point)) continue
    rules++
    const learned = learnedContent(c.path, (l) => (l.index < src.lesson.index ? Infinity : l === src.lesson ? src.part + 1 : 0))
    checks.push({
      where: `Grammatik üben ${id}`,
      plan: (audio, seed) => planForGrammar(c, id, learned, audio, seed),
      empty: `Grammatik üben ${id}: keine Sätze zum Üben, sobald man die Regel hatte`,
    })
    // mit weiteren Übungssätzen (grammar-practice.json) auch mit dem meisten: der ganze Pfad geschafft
    if (!c.practice?.get(id)?.length) continue
    rules++
    checks.push({ where: `Grammatik üben ${id} (ganzer Pfad geschafft)`, plan: (audio, seed) => planForGrammar(c, id, all, audio, seed) })
  }
  return { checks, rules }
}

/** Probleme einer Runde: das erste gefundene (über Aufnahmen und Startwerte), dazu ob eine Planung leer blieb */
function runRoundCheck(r: RoundCheck, sentence: (id: string) => Sentence | undefined): string[] {
  const problems: string[] = []
  let empty = false
  search: for (const [label, audio] of Object.entries(AUDIO)) {
    for (let seed = 1; seed <= PLAN_SEEDS; seed++) {
      const planned = r.plan(audio, seed)
      empty ||= !planned.length
      const problem = buildProblem(planned, sentence) ?? runProblem(planned) ?? variantProblem(planned, r.variants ?? [])
      if (problem) {
        problems.push(`${r.where}: ${problem} (Startwert ${seed}, ${label})`)
        break search
      }
    }
  }
  if (r.empty && empty) problems.push(r.empty)
  return problems
}

/** Zwischenstand eines Workers: so viele seiner Runden fertig, von so vielen Runden insgesamt */
export interface WorkerProgress {
  done: number
  rounds: number
}

/** Anteil eines Workers: die Runden mit Nummer i, für die i % of === index (abwechselnd, weil spätere Runden länger dauern) */
export interface PlanShare {
  index: number
  of: number
}

export interface PlanResults {
  rounds: number
  rules: number
  /** je geprüfter Runde ihre Nummer und ihre Probleme (nur Runden mit Problemen) */
  results: [number, string[]][]
}

/** Prüft die Runden des Anteils `share`; `progress` erfährt nach jeder Runde, wie viele des Anteils fertig sind und wie viele es insgesamt gibt */
export function planResults(files: CourseFiles, share: PlanShare = { index: 0, of: 1 }, progress?: (done: number, rounds: number) => void): PlanResults {
  const c = courseIndex(files)
  const sentence = (id: string) => c.sentences.get(id)
  const { checks, rules } = roundChecks(c)
  const results: [number, string[]][] = []
  let done = 0
  checks.forEach((r, i) => {
    if (i % share.of !== share.index) return
    const problems = runRoundCheck(r, sentence)
    if (problems.length) results.push([i, problems])
    progress?.(++done, checks.length)
  })
  return { rounds: checks.length, rules, results }
}

/**
 * Zwischenstand der Planung auf stderr, je zehn Prozent: Sie dauert auf vier Kernen einige Minuten, auf einem viermal so
 * lang, und ohne Ausgabe sieht das aus wie ein hängender Lauf.
 */
function progressPrinter(): (done: number, rounds: number) => void {
  let shown = 0
  return (done, rounds) => {
    const tenth = Math.floor((done / rounds) * 10)
    if (tenth <= shown) return
    shown = tenth
    process.stderr.write(`    Satzbau in den Runden: ${tenth * 10} % von ${rounds} Runden\n`)
  }
}

function summarize(parts: readonly PlanResults[]): { summary: string; problems: Problems } {
  const problems = parts
    .flatMap((p) => p.results)
    .sort((a, b) => a[0] - b[0])
    .flatMap(([, list]) => list)
  const { rounds, rules } = parts[0]
  const grammar = rules ? ` (davon ${rules} zu Grammatikregeln unter „Üben“)` : ''
  return { summary: `${rounds} Runden${grammar} mit je ${PLAN_SEEDS} Startwerten, mit und ohne Aufnahmen`, problems }
}

/** Jede Runde des Pfads und jedes Training: Satzbau, und zwar früh, und nie zu oft am Stück */
export function checkPlans(files: CourseFiles, showProgress = false): { summary: string; problems: Problems } {
  return summarize([planResults(files, undefined, showProgress ? progressPrinter() : undefined)])
}

/**
 * Wie checkPlans, aber auf mehrere Worker verteilt (scripts/content/plan-worker.ts): Die Planung ist der weitaus
 * längste Teil der Inhaltsprüfung, und jede Runde lässt sich für sich prüfen. Gleiches Ergebnis in gleicher Reihenfolge.
 */
export async function checkPlansParallel(files: CourseFiles, workers = Math.min(4, os.availableParallelism())): Promise<{ summary: string; problems: Problems }> {
  if (workers <= 1) return checkPlans(files, true)
  const print = progressPrinter()
  const done = new Array<number>(workers).fill(0)
  const parts = await Promise.all(
    Array.from(
      { length: workers },
      (_, index) =>
        new Promise<PlanResults>((resolve, reject) => {
          const worker = new Worker(new URL('./plan-worker.ts', import.meta.url), { workerData: { files, share: { index, of: workers } } })
          // Zwischenstände ({ done, rounds }), am Ende das Ergebnis
          worker.on('message', (m: PlanResults | WorkerProgress) => {
            if ('done' in m) {
              done[index] = m.done
              print(done.reduce((a, b) => a + b, 0), m.rounds)
            } else resolve(m)
          })
          worker.once('error', reject)
          worker.once('exit', (code) => reject(new Error(`Worker ${index + 1} endete mit Code ${code}`)))
        }),
    ),
  )
  return summarize(parts)
}

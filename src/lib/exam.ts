// Abschlusstest einer HSK-Stufe (Lektion der Art „test“ am Ende der Stufe, #/pruefung?id=…, views/Exam.svelte): eine
// Prüfung über alles aus der Stufe, ausdrücklich keine Lektion. Vier Teile (EXAM_PARTS): Hören (Wörter hören und die
// Zeichen wählen, Sätze hören und die Bedeutung wählen), Lesen (Sätze lesen und die Bedeutung wählen, Lücken füllen),
// Lesetext (ein kurzer, neuer Text mit Verständnisfragen aus content/hskN/exam.json) und Satzbau (nach der deutschen
// Vorgabe und nach dem Gehörten).
// Die Aufgaben kommen bei jedem Versuch neu aus allen Wörtern und Sätzen der Stufe, aus jeder Einheit etwa gleich viele
// (balancedPick); der Lesetext ist nicht derselbe wie beim letzten Mal (pickReading). Gibt es für die Stufe keinen
// Lesetext, entfällt der Teil, und die Grenze zum Bestehen richtet sich nach den übrigen Aufgaben.
// Prüfungsmodus: keine Rückmeldung bis zum Ende, Fehler kommen nicht noch einmal, keine Übersetzungshilfe, kein
// Zeitlimit. Vor dem Start wählt man, ob mit oder ohne Pinyin (gilt für den ganzen Versuch). Vor jedem Teil steht ein
// kurzes Fenster; innerhalb des Teils kann man zu schon beantworteten Aufgaben zurück und Antworten ändern (canVisit).
// Wer den Teil abschließt („Sicher weiter?“), kommt nicht mehr dorthin zurück; nach dem letzten Teil gibt man ab
// (stepAfter). Wer unterbricht, macht beim nächsten Öffnen an derselben Stelle weiter (ExamState, gespeichert in
// progress.svelte.ts). Wertung: ein Punkt je Aufgabe, bestanden ab EXAM_PASS. Die offizielle HSK-1-Prüfung verlangt
// bisher 60 %; die App ist bewusst strenger, weil ihre Aufgaben vertrauter sind.
// Reine Rechenlogik ohne Svelte-Zustand (Übungen bauen: lesson/setup.ts planForExam).
import type { ReadingText, TextQuestion } from './content.ts'
import { itemsOf, type Exercise } from './lesson/exercises.ts'
import type { ItemId } from './memory.ts'
import { shuffle, type Rng } from './rng.ts'

export type ExamPartId = 'hoeren' | 'lesen' | 'lesetext' | 'satzbau'

/** Teile in Prüfungsreihenfolge */
export const EXAM_PARTS: readonly { id: ExamPartId; name: string }[] = [
  { id: 'hoeren', name: 'Hören' },
  { id: 'lesen', name: 'Lesen' },
  { id: 'lesetext', name: 'Lesetext' },
  { id: 'satzbau', name: 'Satzbau' },
]

/** worum es im Teil geht, für das Fenster davor */
export const EXAM_PART_INFO: Readonly<Record<ExamPartId, string>> = {
  hoeren: 'Du hörst Wörter und Sätze und wählst, was passt.',
  lesen: 'Du liest Sätze, wählst ihre Bedeutung und füllst Lücken.',
  lesetext: 'Du liest einen kurzen Text und beantwortest Fragen dazu. Den Text kannst du bei jeder Frage wieder aufrufen.',
  satzbau: 'Du baust Sätze aus Bausteinen, nach der deutschen Vorgabe und nach dem Gehörten.',
}

/**
 * Bis zu dieser HSK-Stufe steht in der offiziellen Prüfung Pinyin über den Zeichen (Probeprüfungen HSK 1 und 2:
 * „试卷上的试题都加拼音“, alle Aufgaben mit Pinyin; im Musterheft der neuen Prüfung von 12/2025 ebenso bei HSK 1 und 2).
 * Für höhere Stufen ist das nicht belegt; die Frage vor dem Start nennt dann keine Regel, sondern fragt nur.
 */
export const OFFICIAL_PINYIN_MAX_LEVEL = 2

/** Aufgabenarten aus Wörtern und Sätzen der Stufe; der Lesetext hat seine Verständnisfragen */
export type ExamSlot = 'hearWord' | 'hearSentence' | 'readSentence' | 'gap' | 'buildDe' | 'buildAudio'

/** je Aufgabenart: zu welchem Teil sie gehört, wie viele Aufgaben sie hat und wie sie heißt */
export const EXAM_SLOTS: Readonly<Record<ExamSlot, { part: Exclude<ExamPartId, 'lesetext'>; tasks: number; name: string }>> = {
  hearWord: { part: 'hoeren', tasks: 6, name: 'Wörter hören' },
  hearSentence: { part: 'hoeren', tasks: 6, name: 'Sätze hören' },
  readSentence: { part: 'lesen', tasks: 6, name: 'Sätze lesen' },
  gap: { part: 'lesen', tasks: 6, name: 'Lücken füllen' },
  buildDe: { part: 'satzbau', tasks: 8, name: 'Sätze nach der Vorgabe bauen' },
  buildAudio: { part: 'satzbau', tasks: 4, name: 'Sätze nach dem Gehörten bauen' },
}
/** Verständnisfragen zum Lesetext */
export const EXAM_QUESTIONS = 4
/** bestanden ab diesem Anteil richtiger Aufgaben */
export const EXAM_PASS = 0.8
/** Richtzeit in Minuten (kein Zeitlimit) */
export const EXAM_MINUTES = 30

/** Reihenfolge der Aufgabenarten im Test: in jedem Teil erst das Leichtere */
export const SLOT_ORDER: readonly ExamSlot[] = ['hearWord', 'hearSentence', 'readSentence', 'gap', 'buildDe', 'buildAudio']
/**
 * Reihenfolge beim Auswählen: die Art mit den wenigsten Kandidaten zuerst (Lücken gibt es nur mit drills, Hören nur mit
 * Aufnahme), damit sie ihre Sätze bekommt, bevor die anderen Arten sie belegen
 */
const PICK_ORDER: readonly ExamSlot[] = ['gap', 'buildAudio', 'hearSentence', 'buildDe', 'readSentence', 'hearWord']

/** Aufgaben im Test: mit oder ohne Lesetext */
export function examTaskCount(withReading: boolean): number {
  return Object.values(EXAM_SLOTS).reduce((n, s) => n + s.tasks, 0) + (withReading ? EXAM_QUESTIONS : 0)
}

/** Teile im Test: ohne Lesetext fehlt dieser Teil */
export function examParts(withReading: boolean): { id: ExamPartId; name: string }[] {
  return EXAM_PARTS.filter((p) => withReading || p.id !== 'lesetext')
}

/** Aufbau für den Lehrplan: je Teil die Zahl der Aufgaben und die Aufgabenarten (der Lesetext hat nur seine Fragen) */
export function examOutline(withReading: boolean): { id: ExamPartId; name: string; tasks: number; kinds: string[] }[] {
  return examParts(withReading).map((p) => {
    const slots = Object.values(EXAM_SLOTS).filter((s) => s.part === p.id)
    return {
      ...p,
      tasks: p.id === 'lesetext' ? EXAM_QUESTIONS : slots.reduce((n, s) => n + s.tasks, 0),
      kinds: slots.map((s) => s.name),
    }
  })
}

/** so viele Punkte braucht man von `total` zum Bestehen: EXAM_PASS, aufgerundet (32 von 40) */
export function examNeeded(total: number): number {
  return Math.ceil(EXAM_PASS * total - 1e-9)
}

/** Anteil in Prozent, auf ganze Zahlen gerundet */
export function examPercent(correct: number, total: number): number {
  return total ? Math.round((100 * correct) / total) : 0
}

/** Aufgabe im Test: eine Übung zu einem Wort oder Satz aus einer Einheit oder eine Verständnisfrage zum Lesetext */
export type ExamTask =
  | { part: Exclude<ExamPartId, 'lesetext'>; slot: ExamSlot; unit: string; ex: Exercise }
  | { part: 'lesetext'; text: string; q: number }

/** Antwort auf eine Aufgabe */
export interface ExamAnswer {
  correct: boolean
  /** was man gewählt oder gebaut hat, so wie es die Auswertung zeigt */
  given: string
  /**
   * was gewählt ist, damit es beim Zurückgehen wieder dasteht: die Stelle der Antwort unter den Wahlmöglichkeiten der
   * Aufgabe (`options`, beim Lesetext die der Frage) oder beim Satzbau die Bausteine in der gewählten Reihenfolge
   * (Stellen in `tiles`)
   */
  choice?: number | number[]
}

/** Antworten eines Versuchs, je Aufgabe an derselben Stelle; null: noch offen */
export type ExamAnswers = readonly (Pick<ExamAnswer, 'correct'> | null | undefined)[]

/** Kandidaten einer Aufgabenart: Wort- oder Satzschlüssel je Einheit */
export interface SlotCandidates {
  slot: ExamSlot
  byUnit: ReadonlyMap<string, readonly string[]>
  /** Wörter und Sätze werden getrennt verbraucht: Jeder Satz kommt höchstens einmal dran, auch über die Arten hinweg */
  pool: 'word' | 'sentence'
}

export interface Picked {
  unit: string
  id: string
}

/**
 * Je Aufgabenart EXAM_SLOTS[slot].tasks Wörter oder Sätze wählen, gleichmäßig über die Einheiten: immer aus einer
 * Einheit, die bisher am wenigsten Aufgaben hat und noch einen freien Kandidaten dieser Art hat (bei Gleichstand
 * zufällig), dort ein zufälliger Kandidat. Kein Wort und kein Satz zweimal. Fehlen Kandidaten, bleibt die Art kürzer.
 * Innerhalb einer Art stehen die Aufgaben in der Reihenfolge der Einheiten (vom frühen zum späten Stoff).
 */
export function balancedPick(candidates: readonly SlotCandidates[], units: readonly string[], rng: Rng): Map<ExamSlot, Picked[]> {
  const count = new Map(units.map((u) => [u, 0]))
  const used = { word: new Set<string>(), sentence: new Set<string>() }
  const out = new Map<ExamSlot, Picked[]>()
  for (const slot of PICK_ORDER) {
    const picked: Picked[] = []
    out.set(slot, picked)
    const c = candidates.find((x) => x.slot === slot)
    if (!c) continue
    const lists = new Map(units.map((u) => [u, shuffle([...new Set(c.byUnit.get(u) ?? [])], rng)]))
    const free = (u: string) => lists.get(u)?.find((id) => !used[c.pool].has(id))
    while (picked.length < EXAM_SLOTS[slot].tasks) {
      const open = units.filter((u) => free(u) !== undefined)
      if (!open.length) break
      const least = Math.min(...open.map((u) => count.get(u) ?? 0))
      const tied = open.filter((u) => (count.get(u) ?? 0) === least)
      const unit = tied[Math.floor(rng() * tied.length)]
      const id = free(unit)!
      used[c.pool].add(id)
      count.set(unit, (count.get(unit) ?? 0) + 1)
      picked.push({ unit, id })
    }
    picked.sort((a, b) => units.indexOf(a.unit) - units.indexOf(b.unit))
  }
  return out
}

/** Verständnisfragen eines Lesetexts (Aufgaben ohne type), höchstens EXAM_QUESTIONS, als Stellen in `questions` */
export function examQuestions(text: Pick<ReadingText, 'questions'>): number[] {
  return text.questions.flatMap((q, i) => (q.type === undefined ? [i] : [])).slice(0, EXAM_QUESTIONS)
}

/** Lesetext für einen Versuch: zufällig, aber nicht derselbe wie beim letzten Mal (wenn es mehrere gibt) */
export function pickReading(texts: readonly Pick<ReadingText, 'id' | 'questions'>[], last: string | undefined, rng: Rng): string | undefined {
  const usable = texts.filter((t) => examQuestions(t).length)
  const fresh = usable.filter((t) => t.id !== last)
  const from = fresh.length ? fresh : usable
  return from.length ? from[Math.floor(rng() * from.length)].id : undefined
}

export interface ExamPartResult {
  id: ExamPartId
  name: string
  correct: number
  total: number
}

export interface ExamResult {
  correct: number
  total: number
  /** auf ganze Zahlen gerundet */
  percent: number
  /** Punkte, die zum Bestehen nötig sind */
  needed: number
  passed: boolean
  /** Punkte je Teil, in Prüfungsreihenfolge (nur Teile mit Aufgaben) */
  parts: ExamPartResult[]
  /** Stellen der falsch beantworteten Aufgaben */
  wrong: number[]
  /** bis zu zwei Einheiten mit den meisten Fehlern (bei Gleichstand die frühere); nur Einheiten mit Fehlern */
  weakest: string[]
}

/**
 * Auswertung: ein Punkt je richtig beantworteter Aufgabe (fehlt eine Antwort, zählt sie als falsch), bestanden ab
 * EXAM_PASS. `units`: die Einheiten der Stufe in Pfad-Reihenfolge.
 */
export function examResult(tasks: readonly ExamTask[], answers: ExamAnswers, units: readonly string[]): ExamResult {
  const ok = (i: number) => answers[i]?.correct === true
  const total = tasks.length
  const correct = tasks.filter((_, i) => ok(i)).length
  const parts = EXAM_PARTS.flatMap((p) => {
    const own = tasks.flatMap((t, i) => (t.part === p.id ? [i] : []))
    return own.length ? [{ id: p.id, name: p.name, correct: own.filter(ok).length, total: own.length }] : []
  })
  const wrong = tasks.flatMap((_, i) => (ok(i) ? [] : [i]))
  const errors = new Map<string, number>()
  for (const i of wrong) {
    const t = tasks[i]
    if (t.part !== 'lesetext') errors.set(t.unit, (errors.get(t.unit) ?? 0) + 1)
  }
  const weakest = units
    .filter((u) => errors.get(u))
    .sort((a, b) => errors.get(b)! - errors.get(a)! || units.indexOf(a) - units.indexOf(b))
    .slice(0, 2)
  const needed = examNeeded(total)
  return { correct, total, percent: examPercent(correct, total), needed, passed: total > 0 && correct >= needed, parts, wrong, weakest }
}

/** Antworten für die Lernkartei: je abgefragtes Wort und je Satz, ob es richtig war (Fragen zum Lesetext zählen nicht) */
export function examAnswers(tasks: readonly ExamTask[], answers: ExamAnswers): Record<ItemId, boolean> {
  const out: Record<ItemId, boolean> = {}
  tasks.forEach((t, i) => {
    const a = answers[i]
    if (t.part === 'lesetext' || !a) return
    for (const id of itemsOf(t.ex)) out[id] = a.correct
  })
  return out
}

/** Ein angefangener Versuch, wie er gespeichert wird (bis zur Abgabe) */
export interface ExamState {
  /** id der Testlektion */
  lesson: string
  /** Beginn des Versuchs */
  started: number
  tasks: ExamTask[]
  /** Antworten je Aufgabe, an derselben Stelle wie in `tasks`; null: noch offen */
  answers: (ExamAnswer | null)[]
  /**
   * Stelle der Aufgabe, bis zu der man gekommen ist: Im Teil dieser Aufgabe kann man bis hierhin zurück, Teile davor sind
   * abgeschlossen
   */
  reached: number
  /** mit Pinyin über den Zeichen (vor dem Start gewählt) */
  pinyin: boolean
  /** Lesetext dieses Versuchs */
  reading?: string
}

/** Ein Teil im Versuch: die Aufgaben von `start` bis vor `end`; `number` zählt ab 1 */
export interface ExamSpan {
  id: ExamPartId
  name: string
  number: number
  start: number
  end: number
}

/** Teile eines Versuchs in Prüfungsreihenfolge (die Aufgaben eines Teils stehen beieinander, lesson/setup.ts planForExam) */
export function examSpans(tasks: readonly Pick<ExamTask, 'part'>[]): ExamSpan[] {
  const out: ExamSpan[] = []
  tasks.forEach((t, i) => {
    const last = out[out.length - 1]
    if (last?.id === t.part) last.end = i + 1
    else out.push({ id: t.part, name: EXAM_PARTS.find((p) => p.id === t.part)?.name ?? t.part, number: out.length + 1, start: i, end: i + 1 })
  })
  return out
}

/** Teil, zu dem Aufgabe `i` gehört */
export function spanAt(spans: readonly ExamSpan[], i: number): ExamSpan | undefined {
  return spans.find((s) => i >= s.start && i < s.end)
}

/**
 * Darf man zu Aufgabe `i`? Nur im laufenden Teil, dem Teil von `reached`, und nicht weiter als bis `reached`:
 * Abgeschlossene Teile bleiben zu, und überspringen lässt sich nichts.
 */
export function canVisit(spans: readonly ExamSpan[], reached: number, i: number): boolean {
  const s = spanAt(spans, reached)
  return !!s && i >= s.start && i <= reached
}

/** Was nach „Weiter“ auf Aufgabe `at` kommt: die nächste Aufgabe des Teils oder das Fenster, das ihn abschließt */
export type ExamStep = { task: number } | { close: ExamSpan; next?: ExamSpan }

/**
 * Nach „Weiter“: im Teil die nächste Aufgabe, nach seiner letzten das Fenster „Sicher weiter?“ mit dem nächsten Teil,
 * nach dem letzten Teil die Abgabe (ohne `next`)
 */
export function stepAfter(spans: readonly ExamSpan[], at: number): ExamStep {
  const k = spans.findIndex((s) => at >= s.start && at < s.end)
  if (k < 0) return { task: at + 1 }
  const s = spans[k]
  if (at + 1 < s.end) return { task: at + 1 }
  const next = spans[k + 1]
  return next ? { close: s, next } : { close: s }
}

/**
 * Beim Öffnen eines Versuchs (Start oder Weitermachen): Steht man am Anfang eines Teils, der noch nicht begonnen ist,
 * kommt erst das Fenster des Teils.
 */
export function startsWithWindow(spans: readonly ExamSpan[], answers: ExamAnswers, reached: number): boolean {
  const s = spanAt(spans, reached)
  return !!s && reached === s.start && !answers[reached]
}

/** noch offene Aufgaben eines Teils */
export function openCount(span: Pick<ExamSpan, 'start' | 'end'>, answers: ExamAnswers): number {
  let n = 0
  for (let i = span.start; i < span.end; i++) if (!answers[i]) n++
  return n
}

/** Was es im Kurs gibt (zum Prüfen gespeicherter Versuche) */
export interface ExamContent {
  word: (key: string) => boolean
  sentence: (id: string) => { words: readonly string[] } | undefined
  question: (text: string, q: number) => TextQuestion | undefined
}

/** Steht alles, worauf die Aufgabe verweist, (noch) im Kurs? */
export function examTaskUsable(t: ExamTask, has: ExamContent): boolean {
  if (t.part === 'lesetext') return !!has.question(t.text, t.q)
  const ex = t.ex
  const words = (keys: readonly string[]) => keys.length > 0 && keys.every(has.word)
  switch (ex.kind) {
    case 'word-choice':
      return has.word(ex.key) && words(ex.options)
    case 'translate':
      return !!has.sentence(ex.id) && ex.options.every((id) => !!has.sentence(id))
    case 'gap': {
      const s = has.sentence(ex.id)
      return !!s && ex.gap >= 0 && ex.gap < s.words.length && words(ex.options)
    }
    case 'build':
      return !!has.sentence(ex.id) && words(ex.tiles)
    default:
      return false
  }
}

/** gespeicherte Antwort: richtig oder falsch, Text für die Auswertung, die Wahl als Stelle oder Liste von Stellen */
function validAnswer(a: unknown): boolean {
  if (!a || typeof a !== 'object') return false
  const x = a as Partial<ExamAnswer>
  const index = (v: unknown) => Number.isInteger(v) && (v as number) >= 0
  const choice = x.choice === undefined || index(x.choice) || (Array.isArray(x.choice) && x.choice.every(index))
  return typeof x.correct === 'boolean' && typeof x.given === 'string' && choice
}

/**
 * Gespeicherten Versuch weiterführen: nur ein Versuch dieser Testlektion, dessen Aufgaben alle noch zum Kurs passen
 * (nach einer Änderung der Inhalte fängt man neu an). Gespeichert ist er bis zur Abgabe (finishExam löscht ihn), auch
 * wenn schon alle Aufgaben beantwortet sind. Versuche aus der Zeit, als Antworten nur der Reihe nach kamen (ohne
 * `reached` und `pinyin`), gehen an der ersten offenen Aufgabe weiter, mit Pinyin.
 */
export function resumeExam(state: unknown, lessonId: string, has: ExamContent): ExamState | null {
  if (!state || typeof state !== 'object') return null
  const s = state as { [K in keyof ExamState]?: unknown }
  const tasks = s.tasks
  const answers = s.answers
  if (s.lesson !== lessonId || typeof s.started !== 'number' || !Array.isArray(tasks) || !tasks.length || !Array.isArray(answers)) return null
  if (answers.length > tasks.length || !answers.every((a) => a == null || validAnswer(a))) return null
  if (s.reading !== undefined && typeof s.reading !== 'string') return null
  if (s.pinyin !== undefined && typeof s.pinyin !== 'boolean') return null
  if (!tasks.every((t) => !!t && typeof t === 'object' && examTaskUsable(t as ExamTask, has))) return null
  let reached: number
  if (s.reached === undefined) {
    // früher: Antworten lückenlos der Reihe nach, und die letzte Antwort gab den Test ab
    if (answers.length >= tasks.length || answers.some((a) => a == null)) return null
    reached = answers.length
  } else {
    if (!Number.isInteger(s.reached) || (s.reached as number) < 0 || (s.reached as number) >= tasks.length) return null
    reached = s.reached as number
  }
  return {
    lesson: lessonId,
    started: s.started,
    tasks: tasks as ExamTask[],
    answers: tasks.map((_, i) => (answers[i] as ExamAnswer | null | undefined) ?? null),
    reached,
    pinyin: s.pinyin ?? true,
    ...(typeof s.reading === 'string' ? { reading: s.reading } : {}),
  }
}

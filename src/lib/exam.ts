// Abschlusstest einer HSK-Stufe (Lektion der Art „test“ am Ende der Stufe, #/pruefung?id=…, views/Exam.svelte) im
// Format der offiziellen HSK-Prüfung: Aufgabenformen, Reihenfolge und Zeit wie im Original, mit eigenen Aufgaben
// (content/hskN/exam.json, Typen in content.ts). Ausdrücklich keine Lektion, sondern eine Prüfung über die Stufe.
//
// Grundlage ist das Musterheft von 汉考国际 für die neue HSK (Stufen 1–6, veröffentlicht 12/2025, gültig ab 7/2026):
// HSK 1 hat 40 Aufgaben, Hören (20, etwa 12 Minuten) und Lesen (20 in 20 Minuten), je vier Teile zu fünf Aufgaben,
// Pinyin über allen Zeichen. Der Abschlusstest hat alle acht Teile mit 40 Aufgaben (EXAM_PARTS). Drei Teile arbeiten
// mit Bildern (Hören 1 und 3, Lesen 1); statt der Fotos der Prüfung zeigen sie Bildzeichen (content/pictures.json).
//
// Ablauf wie in der Prüfung: Im Hören läuft jede Aufgabe von selbst (zweimal vorgespielt, dann kurz Zeit zum Antworten,
// danach die nächste), zurück geht es nicht. Im Lesen läuft eine Uhr für alle Lese-Aufgaben zusammen, so viel Zeit je
// Aufgabe wie in der Prüfung (eine Minute); innerhalb des Lesens kann man frei springen und Antworten ändern. Ist die
// Zeit um, wird abgegeben. Rückmeldung erst am Ende. Wie oft die neue Prüfung jede Höraufgabe vorspielt, sagt das
// Musterheft nicht; die bisherige HSK 1 spielte jede zweimal (EXAM_HEAR_PLAYS). Vor dem Start wählt man, ob mit oder
// ohne Pinyin (gilt für den ganzen Versuch). Wertung: ein Punkt je Aufgabe, bestanden ab EXAM_PASS. Für die neue
// Prüfung ist keine Grenze veröffentlicht, die bisherige HSK 1 verlangte 60 %; die App ist bewusst strenger.
// Reine Rechenlogik ohne Svelte-Zustand.
import type { ExamFile, ExamSet, TextLine } from './content.ts'
import type { Rng } from './rng.ts'

export type ExamForm = 'hearPicture' | 'hearReply' | 'hearMatch' | 'hearQuestion' | 'readPicture' | 'readReply' | 'readGap' | 'readText'
export type ExamSection = 'hoeren' | 'lesen'

export interface ExamPart {
  form: ExamForm
  section: ExamSection
  /** Nummer des Teils in der offiziellen Prüfung (Hören Teil 2 …) */
  number: number
  name: string
  /** worum es geht, für das Fenster vor dem Teil */
  info: string
  /** Zahl der Wahlmöglichkeiten: drei (A–C) oder sechs gemeinsame für den ganzen Teil (A–F) */
  choices: 3 | 6
}

/** die Teile des Abschlusstests in Prüfungsreihenfolge */
export const EXAM_PARTS: readonly ExamPart[] = [
  {
    form: 'hearPicture',
    section: 'hoeren',
    number: 1,
    name: 'Was passt zum Bild?',
    info: 'Du hörst ein Wort oder eine kurze Wendung und wählst das passende Bild.',
    choices: 3,
  },
  {
    form: 'hearReply',
    section: 'hoeren',
    number: 2,
    name: 'Frage und Antwort',
    info: 'Du hörst eine Frage und wählst die passende Antwort.',
    choices: 3,
  },
  {
    form: 'hearMatch',
    section: 'hoeren',
    number: 3,
    name: 'Kurze Gespräche',
    info: 'Du hörst ein kurzes Gespräch. Welches Bild von A bis F passt dazu? Jedes Bild passt nur einmal, eines gehört zum Beispiel.',
    choices: 6,
  },
  {
    form: 'hearQuestion',
    section: 'hoeren',
    number: 4,
    name: 'Aussage und Frage',
    info: 'Du hörst eine kurze Aussage und danach eine Frage dazu. Wähle die richtige Antwort.',
    choices: 3,
  },
  {
    form: 'readPicture',
    section: 'lesen',
    number: 1,
    name: 'Satz und Bild',
    info: 'Welches Bild von A bis F passt zu dem Satz? Jedes Bild passt nur einmal, eines gehört zum Beispiel.',
    choices: 6,
  },
  {
    form: 'readReply',
    section: 'lesen',
    number: 2,
    name: 'Die passende Antwort',
    info: 'Zu jedem Satz passt eine der Antworten A bis F. Jede Antwort passt nur einmal, eine gehört zum Beispiel.',
    choices: 6,
  },
  {
    form: 'readGap',
    section: 'lesen',
    number: 3,
    name: 'Lücken füllen',
    info: 'Welches Wort von A bis F gehört in die Lücke? Jedes Wort passt nur einmal, eines gehört zum Beispiel.',
    choices: 6,
  },
  {
    form: 'readText',
    section: 'lesen',
    number: 4,
    name: 'Kurze Texte',
    info: 'Du liest einen kurzen Text und beantwortest die Frage mit ★ dazu.',
    choices: 3,
  },
]

export const SECTION_NAMES: Readonly<Record<ExamSection, string>> = { hoeren: 'Hören', lesen: 'Lesen' }

/** Aufgaben je Satz einer Form (wie je Teil in der Prüfung) */
export const EXAM_ITEMS = 5
/** so oft wird jede Höraufgabe vorgespielt */
export const EXAM_HEAR_PLAYS = 2
/** Pause zwischen zwei Durchgängen einer Höraufgabe (ms) */
export const EXAM_HEAR_PAUSE = 1500
/** Pause zwischen Aussage und Frage (Hören Teil 4, ms) */
export const EXAM_QUESTION_PAUSE = 700
/** Zeit zum Antworten nach dem letzten Durchgang, dann kommt die nächste Aufgabe (ms) */
export const EXAM_ANSWER_TIME = 12_000
/** Lesezeit je Aufgabe wie in der Prüfung: 20 Minuten für 20 Aufgaben (ms) */
export const EXAM_READ_PER_TASK = 60_000
/** bestanden ab diesem Anteil richtiger Aufgaben */
export const EXAM_PASS = 0.8
/** ungefähre Dauer in Minuten (Hören läuft von selbst, gut 10 Minuten; Lesen hat seine Uhr), für Pfad und Lehrplan */
export const EXAM_MINUTES = 30

/**
 * Bis zu dieser HSK-Stufe steht in der offiziellen Prüfung Pinyin über den Zeichen (Probeprüfungen HSK 1 und 2:
 * „试卷上的试题都加拼音“, alle Aufgaben mit Pinyin; im Musterheft der neuen Prüfung ebenso bei HSK 1 und 2). Für höhere
 * Stufen ist das nicht belegt; die Frage vor dem Start nennt dann keine Regel, sondern fragt nur.
 */
export const OFFICIAL_PINYIN_MAX_LEVEL = 2

export const LETTERS = 'ABCDEF'

/** die Sätze einer Form (nur geprüfte; das filtert das Laden der Inhalte) */
export function setsOf(file: ExamFile, form: ExamForm): readonly ExamSet<unknown>[] {
  return file[form]
}

/** gibt es zu jeder Form einen Satz? Erst dann lässt sich der Abschlusstest starten */
export function examReady(file: ExamFile | undefined): file is ExamFile {
  return !!file && EXAM_PARTS.every((p) => setsOf(file, p.form).some((s) => s.items.length === EXAM_ITEMS))
}

export type ExamSets = Record<ExamForm, string>

/**
 * Je Form ein Satz für einen Versuch: zufällig, aber nach Möglichkeit nicht derselbe wie beim letzten Versuch
 * (`last`). Ohne Satz für eine Form: undefined.
 */
export function pickSets(file: ExamFile, last: Partial<ExamSets> | undefined, rng: Rng): ExamSets | undefined {
  const out: Partial<ExamSets> = {}
  for (const p of EXAM_PARTS) {
    const usable = setsOf(file, p.form).filter((s) => s.items.length === EXAM_ITEMS)
    if (!usable.length) return undefined
    const fresh = usable.filter((s) => s.id !== last?.[p.form])
    const from = fresh.length ? fresh : usable
    out[p.form] = from[Math.floor(rng() * from.length)].id
  }
  return out as ExamSets
}

/** Aufgabe im Abschlusstest: Form und Stelle in den Aufgaben ihres Satzes */
export interface ExamTask {
  form: ExamForm
  item: number
}

/** alle Aufgaben in Prüfungsreihenfolge: je Teil die fünf Aufgaben seines Satzes */
export function examTasks(): ExamTask[] {
  return EXAM_PARTS.flatMap((p) => Array.from({ length: EXAM_ITEMS }, (_, item) => ({ form: p.form, item })))
}

export const partOf = (form: ExamForm): ExamPart => EXAM_PARTS.find((p) => p.form === form)!

/** Stellen der Aufgaben eines Abschnitts (Hören, Lesen) */
export function sectionRange(section: ExamSection): { start: number; end: number } {
  const tasks = examTasks()
  const own = tasks.flatMap((t, i) => (partOf(t.form).section === section ? [i] : []))
  return { start: own[0], end: own[own.length - 1] + 1 }
}

/** Zeit für das ganze Lesen (ms) */
export function readTime(): number {
  const r = sectionRange('lesen')
  return (r.end - r.start) * EXAM_READ_PER_TASK
}

/** Minuten als Text „12:05“ (mm:ss), aufgerundet auf ganze Sekunden */
export function clock(ms: number): string {
  const s = Math.max(0, Math.ceil(ms / 1000))
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`
}

/** Satz einer Form nach id */
export function setById<F extends ExamForm>(file: ExamFile, form: F, id: string): ExamFile[F][number] | undefined {
  return (file[form] as ExamFile[F][number][]).find((s) => s.id === id)
}

/** Wahlmöglichkeit, die ein Bild ist (Bild-ID aus content/pictures.json) */
export interface PictureChoice {
  picture: string
}
/** Wahlmöglichkeit: eine Zeile, ein Wortschlüssel (Lesen Teil 3) oder ein Bild (Hören 1 und 3, Lesen 1) */
export type ExamChoice = TextLine | string | PictureChoice

export const isPicture = (c: ExamChoice): c is PictureChoice => typeof c === 'object' && 'picture' in c
const pictures = (ids: readonly string[] | undefined): PictureChoice[] => (ids ?? []).map((picture) => ({ picture }))

/** Wahlmöglichkeiten einer Aufgabe in der Reihenfolge A, B, C …: Zeilen, Wortschlüssel (Lesen Teil 3) oder Bilder */
export function choicesOf(file: ExamFile, sets: ExamSets, t: ExamTask): ExamChoice[] {
  switch (t.form) {
    case 'hearPicture':
      return pictures(setById(file, 'hearPicture', sets.hearPicture)?.items[t.item]?.pictures)
    case 'hearMatch':
      return pictures(setById(file, 'hearMatch', sets.hearMatch)?.pictures)
    case 'readPicture':
      return pictures(setById(file, 'readPicture', sets.readPicture)?.pictures)
    case 'hearReply':
      return setById(file, 'hearReply', sets.hearReply)?.items[t.item]?.options ?? []
    case 'hearQuestion':
      return setById(file, 'hearQuestion', sets.hearQuestion)?.items[t.item]?.options ?? []
    case 'readReply':
      return setById(file, 'readReply', sets.readReply)?.options ?? []
    case 'readGap':
      return setById(file, 'readGap', sets.readGap)?.options ?? []
    case 'readText':
      return setById(file, 'readText', sets.readText)?.items[t.item]?.options ?? []
  }
}

/** richtige Wahl einer Aufgabe (Stelle in choicesOf); -1, wenn es die Aufgabe nicht (mehr) gibt */
export function solutionOf(file: ExamFile, sets: ExamSets, t: ExamTask): number {
  switch (t.form) {
    case 'hearPicture':
      return setById(file, 'hearPicture', sets.hearPicture)?.items[t.item]?.answer ?? -1
    case 'hearMatch':
      return setById(file, 'hearMatch', sets.hearMatch)?.items[t.item]?.answer ?? -1
    case 'readPicture':
      return setById(file, 'readPicture', sets.readPicture)?.items[t.item]?.answer ?? -1
    case 'hearReply':
      return setById(file, 'hearReply', sets.hearReply)?.items[t.item]?.answer ?? -1
    case 'hearQuestion':
      return setById(file, 'hearQuestion', sets.hearQuestion)?.items[t.item]?.answer ?? -1
    case 'readReply':
      return setById(file, 'readReply', sets.readReply)?.items[t.item]?.answer ?? -1
    case 'readGap': {
      const set = setById(file, 'readGap', sets.readGap)
      const it = set?.items[t.item]
      return set && it ? set.options.indexOf(it.line.words[it.gap]) : -1
    }
    case 'readText':
      return setById(file, 'readText', sets.readText)?.items[t.item]?.answer ?? -1
  }
}

/** Wahl beim Beispiel eines Teils (für die Anzeige „Beispiel: F“ und um die Wahl dort zu kennzeichnen) */
export function exampleSolution(file: ExamFile, sets: ExamSets, form: ExamForm): number {
  switch (form) {
    case 'readReply':
      return setById(file, 'readReply', sets.readReply)?.example.answer ?? -1
    case 'readGap': {
      const set = setById(file, 'readGap', sets.readGap)
      return set ? set.options.indexOf(set.example.line.words[set.example.gap]) : -1
    }
    default: {
      const set = setById(file, form, sets[form]) as { example: { answer: number } } | undefined
      return set?.example.answer ?? -1
    }
  }
}

/** Ein angefangener Versuch, wie er gespeichert wird (bis zur Abgabe) */
export interface ExamState {
  /** Lektion des Abschlusstests */
  lesson: string
  /** Beginn des Versuchs */
  started: number
  sets: ExamSets
  /** gewählte Antwort je Aufgabe (Stelle in choicesOf), null: offen; an derselben Stelle wie in examTasks() */
  answers: (number | null)[]
  /**
   * Aufgabe, bis zu der man gekommen ist. Im Hören ist es die laufende Aufgabe (sie beginnt beim Weitermachen von
   * vorn); ab der ersten Lese-Aufgabe läuft das Lesen.
   */
  reached: number
  /** mit Pinyin über den Zeichen (vor dem Start gewählt) */
  pinyin: boolean
  /** verbleibende Lesezeit (ms); die Uhr läuft nur, solange der Abschlusstest offen ist */
  readLeft: number
  /** das Fenster vor dem Teil der erreichten Aufgabe ist bestätigt (sonst kommt es beim Weitermachen noch einmal) */
  begun?: boolean
}

/** neuer Versuch */
export function newExamState(lesson: string, sets: ExamSets, pinyin: boolean, now: number): ExamState {
  return { lesson, started: now, sets, answers: examTasks().map(() => null), reached: 0, pinyin, readLeft: readTime(), begun: false }
}

/**
 * Darf man zu Aufgabe `i`? Im Hören nur zur laufenden Aufgabe (es geht von selbst weiter, zurück nicht). Im Lesen zu
 * jeder Lese-Aufgabe, sobald das Lesen begonnen hat.
 */
export function canVisit(reached: number, i: number): boolean {
  const lesen = sectionRange('lesen')
  if (reached < lesen.start) return i === reached
  return i >= lesen.start && i < lesen.end
}

/** Beginnt mit Aufgabe `i` ein neuer Teil (dann kommt sein Fenster davor)? */
export function startsPart(i: number): boolean {
  const tasks = examTasks()
  return i === 0 || (i < tasks.length && tasks[i].form !== tasks[i - 1].form)
}

export interface ExamPartResult {
  form: ExamForm
  correct: number
  total: number
}

export interface ExamResult {
  correct: number
  total: number
  /** auf ganze Zahlen gerundet */
  percent: number
  sections: { id: ExamSection; correct: number; total: number }[]
  parts: ExamPartResult[]
  /** Stellen der falsch beantworteten oder offenen Aufgaben */
  wrong: number[]
  /** so viele Punkte braucht man zum Bestehen */
  needed: number
  passed: boolean
}

/** Punkte zum Bestehen bei `total` Aufgaben */
export function examNeeded(total: number): number {
  return Math.ceil(EXAM_PASS * total - 1e-9)
}

/** Auswertung: ein Punkt je richtiger Aufgabe; offene Aufgaben zählen als falsch */
export function examResult(file: ExamFile, state: Pick<ExamState, 'sets' | 'answers'>): ExamResult {
  const tasks = examTasks()
  const ok = tasks.map((t, i) => state.answers[i] != null && state.answers[i] === solutionOf(file, state.sets, t))
  const count = (pred: (t: ExamTask) => boolean) => {
    const own = tasks.flatMap((t, i) => (pred(t) ? [i] : []))
    return { correct: own.filter((i) => ok[i]).length, total: own.length }
  }
  const correct = ok.filter(Boolean).length
  const total = tasks.length
  const percent = total ? Math.round((100 * correct) / total) : 0
  return {
    correct,
    total,
    percent,
    sections: (['hoeren', 'lesen'] as const).map((id) => ({ id, ...count((t) => partOf(t.form).section === id) })),
    parts: EXAM_PARTS.map((p) => ({ form: p.form, ...count((t) => t.form === p.form) })),
    wrong: tasks.flatMap((_, i) => (ok[i] ? [] : [i])),
    needed: examNeeded(total),
    passed: total > 0 && correct >= examNeeded(total),
  }
}

/**
 * Gespeicherten Versuch weiterführen: nur einer dieser Lektion, dessen Sätze es alle noch gibt und dessen Antworten zu
 * ihren Wahlmöglichkeiten passen (nach einer Änderung der Inhalte fängt man neu an).
 */
export function resumeExam(raw: unknown, lesson: string, file: ExamFile): ExamState | null {
  if (!raw || typeof raw !== 'object') return null
  const s = raw as { [K in keyof ExamState]?: unknown }
  const tasks = examTasks()
  if (s.lesson !== lesson || typeof s.started !== 'number' || typeof s.pinyin !== 'boolean') return null
  if (typeof s.readLeft !== 'number' || !(s.readLeft >= 0) || s.readLeft > readTime()) return null
  if (!Number.isInteger(s.reached) || (s.reached as number) < 0 || (s.reached as number) >= tasks.length) return null
  if (s.begun !== undefined && typeof s.begun !== 'boolean') return null
  const sets = s.sets as Partial<Record<ExamForm, unknown>> | undefined
  if (!sets || typeof sets !== 'object') return null
  for (const p of EXAM_PARTS) {
    const id = sets[p.form]
    if (typeof id !== 'string' || setById(file, p.form, id)?.items.length !== EXAM_ITEMS) return null
  }
  const answers = s.answers
  if (!Array.isArray(answers) || answers.length !== tasks.length) return null
  const valid = tasks.every((t, i) => {
    const a = answers[i]
    return a === null || (Number.isInteger(a) && a >= 0 && a < choicesOf(file, sets as ExamSets, t).length)
  })
  if (!valid) return null
  return {
    lesson,
    started: s.started,
    sets: sets as ExamSets,
    answers: answers as (number | null)[],
    reached: s.reached as number,
    pinyin: s.pinyin,
    readLeft: s.readLeft,
    begun: (s.begun as boolean | undefined) ?? false,
  }
}

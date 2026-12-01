// Probetest im Format der offiziellen HSK-Prüfung (#/probetest?stufe=N, views/MockExam.svelte; Inhalte in
// content/hskN/mock-exam.json, Typen in content.ts). Anders als der Abschlusstest (lib/exam.ts) prüft er nicht den
// Stoff des Lernpfads in den Übungsformen der App, sondern übt die Aufgabenformen und den Zeitdruck der echten Prüfung.
//
// Grundlage ist das Musterheft von 汉考国际 für die neue HSK (Stufen 1–6, veröffentlicht 12/2025, gültig ab 7/2026):
// HSK 1 hat 40 Aufgaben, Hören (20, etwa 12 Minuten) und Lesen (20 in 20 Minuten), je vier Teile zu fünf Aufgaben,
// Pinyin über allen Zeichen. Drei Teile arbeiten mit Bildern (Hören 1 und 3, Lesen 1); die fehlen vorerst, der
// Probetest hat die übrigen fünf Teile mit 25 Aufgaben (MOCK_PARTS).
//
// Ablauf wie in der Prüfung: Im Hören läuft jede Aufgabe von selbst (zweimal vorgespielt, dann kurz Zeit zum Antworten,
// danach die nächste), zurück geht es nicht. Im Lesen läuft eine Uhr für alle Lese-Aufgaben zusammen, so viel Zeit je
// Aufgabe wie in der Prüfung (eine Minute); innerhalb des Lesens kann man frei springen und Antworten ändern. Ist die
// Zeit um, wird abgegeben. Rückmeldung erst am Ende. Wie oft die neue Prüfung jede Höraufgabe vorspielt, sagt das
// Musterheft nicht; die bisherige HSK 1 spielte jede zweimal (MOCK_HEAR_PLAYS).
// Reine Rechenlogik ohne Svelte-Zustand.
import type { MockExamFile, MockSet, TextLine } from './content.ts'
import type { Rng } from './rng.ts'

export type MockForm = 'hearReply' | 'hearQuestion' | 'readReply' | 'readGap' | 'readText'
export type MockSection = 'hoeren' | 'lesen'

export interface MockPart {
  form: MockForm
  section: MockSection
  /** Nummer des Teils in der offiziellen Prüfung (Hören Teil 2 …) */
  number: number
  name: string
  /** worum es geht, für das Fenster vor dem Teil */
  info: string
  /** Zahl der Wahlmöglichkeiten: drei (A–C) oder sechs gemeinsame für den ganzen Teil (A–F) */
  choices: 3 | 6
}

/** die Teile des Probetests in Prüfungsreihenfolge */
export const MOCK_PARTS: readonly MockPart[] = [
  {
    form: 'hearReply',
    section: 'hoeren',
    number: 2,
    name: 'Frage und Antwort',
    info: 'Du hörst eine Frage und wählst die passende Antwort.',
    choices: 3,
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

/** Teile der offiziellen HSK 1 mit Bildern, die im Probetest noch fehlen */
export const MOCK_PICTURE_PARTS: readonly { section: MockSection; number: number }[] = [
  { section: 'hoeren', number: 1 },
  { section: 'hoeren', number: 3 },
  { section: 'lesen', number: 1 },
]

export const SECTION_NAMES: Readonly<Record<MockSection, string>> = { hoeren: 'Hören', lesen: 'Lesen' }

/** Aufgaben je Satz einer Form (wie je Teil in der Prüfung) */
export const MOCK_ITEMS = 5
/** so oft wird jede Höraufgabe vorgespielt */
export const MOCK_HEAR_PLAYS = 2
/** Pause zwischen zwei Durchgängen einer Höraufgabe (ms) */
export const MOCK_HEAR_PAUSE = 1500
/** Pause zwischen Aussage und Frage (Hören Teil 4, ms) */
export const MOCK_QUESTION_PAUSE = 700
/** Zeit zum Antworten nach dem letzten Durchgang, dann kommt die nächste Aufgabe (ms) */
export const MOCK_ANSWER_TIME = 12_000
/** Lesezeit je Aufgabe wie in der Prüfung: 20 Minuten für 20 Aufgaben (ms) */
export const MOCK_READ_PER_TASK = 60_000
/** XP für einen abgegebenen Probetest */
export const MOCK_XP = 20
/** Die bisherige HSK 1 war ab 120 von 200 Punkten bestanden; für die neue nennt das Musterheft keine Grenze */
export const OLD_HSK_PASS = 0.6

export const LETTERS = 'ABCDEF'

/** die Sätze einer Form (nur geprüfte; das filtert das Laden der Inhalte) */
export function setsOf(file: MockExamFile, form: MockForm): readonly MockSet<unknown>[] {
  return file[form]
}

/** gibt es zu jeder Form einen Satz? Erst dann lässt sich der Probetest starten */
export function mockReady(file: MockExamFile | undefined): file is MockExamFile {
  return !!file && MOCK_PARTS.every((p) => setsOf(file, p.form).some((s) => s.items.length === MOCK_ITEMS))
}

export type MockSets = Record<MockForm, string>

/**
 * Je Form ein Satz für einen Versuch: zufällig, aber nach Möglichkeit nicht derselbe wie beim letzten Versuch
 * (`last`). Ohne Satz für eine Form: undefined.
 */
export function pickSets(file: MockExamFile, last: Partial<MockSets> | undefined, rng: Rng): MockSets | undefined {
  const out: Partial<MockSets> = {}
  for (const p of MOCK_PARTS) {
    const usable = setsOf(file, p.form).filter((s) => s.items.length === MOCK_ITEMS)
    if (!usable.length) return undefined
    const fresh = usable.filter((s) => s.id !== last?.[p.form])
    const from = fresh.length ? fresh : usable
    out[p.form] = from[Math.floor(rng() * from.length)].id
  }
  return out as MockSets
}

/** Aufgabe im Probetest: Form und Stelle in den Aufgaben ihres Satzes */
export interface MockTask {
  form: MockForm
  item: number
}

/** alle Aufgaben in Prüfungsreihenfolge: je Teil die fünf Aufgaben seines Satzes */
export function mockTasks(): MockTask[] {
  return MOCK_PARTS.flatMap((p) => Array.from({ length: MOCK_ITEMS }, (_, item) => ({ form: p.form, item })))
}

export const partOf = (form: MockForm): MockPart => MOCK_PARTS.find((p) => p.form === form)!

/** Stellen der Aufgaben eines Abschnitts (Hören, Lesen) */
export function sectionRange(section: MockSection): { start: number; end: number } {
  const tasks = mockTasks()
  const own = tasks.flatMap((t, i) => (partOf(t.form).section === section ? [i] : []))
  return { start: own[0], end: own[own.length - 1] + 1 }
}

/** Zeit für das ganze Lesen (ms) */
export function readTime(): number {
  const r = sectionRange('lesen')
  return (r.end - r.start) * MOCK_READ_PER_TASK
}

/** Minuten als Text „12:05“ (mm:ss), aufgerundet auf ganze Sekunden */
export function clock(ms: number): string {
  const s = Math.max(0, Math.ceil(ms / 1000))
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`
}

/** Satz einer Form nach id */
export function setById<F extends MockForm>(file: MockExamFile, form: F, id: string): MockExamFile[F][number] | undefined {
  return (file[form] as MockExamFile[F][number][]).find((s) => s.id === id)
}

/** Wahlmöglichkeiten einer Aufgabe in der Reihenfolge A, B, C …: Zeilen oder (Lesen Teil 3) Wortschlüssel */
export function choicesOf(file: MockExamFile, sets: MockSets, t: MockTask): (TextLine | string)[] {
  switch (t.form) {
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
export function solutionOf(file: MockExamFile, sets: MockSets, t: MockTask): number {
  switch (t.form) {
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
export function exampleSolution(file: MockExamFile, sets: MockSets, form: MockForm): number {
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
export interface MockState {
  level: number
  /** Beginn des Versuchs */
  started: number
  sets: MockSets
  /** gewählte Antwort je Aufgabe (Stelle in choicesOf), null: offen; an derselben Stelle wie in mockTasks() */
  answers: (number | null)[]
  /**
   * Aufgabe, bis zu der man gekommen ist. Im Hören ist es die laufende Aufgabe (sie beginnt beim Weitermachen von
   * vorn); ab der ersten Lese-Aufgabe läuft das Lesen.
   */
  reached: number
  /** mit Pinyin über den Zeichen (vor dem Start gewählt) */
  pinyin: boolean
  /** verbleibende Lesezeit (ms); die Uhr läuft nur, solange der Probetest offen ist */
  readLeft: number
  /** das Fenster vor dem Teil der erreichten Aufgabe ist bestätigt (sonst kommt es beim Weitermachen noch einmal) */
  begun?: boolean
}

/** neuer Versuch */
export function newMockState(level: number, sets: MockSets, pinyin: boolean, now: number): MockState {
  return { level, started: now, sets, answers: mockTasks().map(() => null), reached: 0, pinyin, readLeft: readTime(), begun: false }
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
  const tasks = mockTasks()
  return i === 0 || (i < tasks.length && tasks[i].form !== tasks[i - 1].form)
}

export interface MockPartResult {
  form: MockForm
  correct: number
  total: number
}

export interface MockResult {
  correct: number
  total: number
  /** auf ganze Zahlen gerundet */
  percent: number
  sections: { id: MockSection; correct: number; total: number }[]
  parts: MockPartResult[]
  /** Stellen der falsch beantworteten oder offenen Aufgaben */
  wrong: number[]
  /** über der Grenze der bisherigen HSK 1 (60 %) */
  aboveOldPass: boolean
}

/** Auswertung: ein Punkt je richtiger Aufgabe; offene Aufgaben zählen als falsch */
export function mockResult(file: MockExamFile, state: Pick<MockState, 'sets' | 'answers'>): MockResult {
  const tasks = mockTasks()
  const ok = tasks.map((t, i) => state.answers[i] != null && state.answers[i] === solutionOf(file, state.sets, t))
  const count = (pred: (t: MockTask) => boolean) => {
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
    parts: MOCK_PARTS.map((p) => ({ form: p.form, ...count((t) => t.form === p.form) })),
    wrong: tasks.flatMap((_, i) => (ok[i] ? [] : [i])),
    aboveOldPass: total > 0 && correct >= Math.ceil(OLD_HSK_PASS * total - 1e-9),
  }
}

/**
 * Gespeicherten Versuch weiterführen: nur einer dieser Stufe, dessen Sätze es alle noch gibt und dessen Antworten zu
 * ihren Wahlmöglichkeiten passen (nach einer Änderung der Inhalte fängt man neu an).
 */
export function resumeMock(raw: unknown, level: number, file: MockExamFile): MockState | null {
  if (!raw || typeof raw !== 'object') return null
  const s = raw as { [K in keyof MockState]?: unknown }
  const tasks = mockTasks()
  if (s.level !== level || typeof s.started !== 'number' || typeof s.pinyin !== 'boolean') return null
  if (typeof s.readLeft !== 'number' || !(s.readLeft >= 0) || s.readLeft > readTime()) return null
  if (!Number.isInteger(s.reached) || (s.reached as number) < 0 || (s.reached as number) >= tasks.length) return null
  if (s.begun !== undefined && typeof s.begun !== 'boolean') return null
  const sets = s.sets as Partial<Record<MockForm, unknown>> | undefined
  if (!sets || typeof sets !== 'object') return null
  for (const p of MOCK_PARTS) {
    const id = sets[p.form]
    if (typeof id !== 'string' || setById(file, p.form, id)?.items.length !== MOCK_ITEMS) return null
  }
  const answers = s.answers
  if (!Array.isArray(answers) || answers.length !== tasks.length) return null
  const valid = tasks.every((t, i) => {
    const a = answers[i]
    return a === null || (Number.isInteger(a) && a >= 0 && a < choicesOf(file, sets as MockSets, t).length)
  })
  if (!valid) return null
  return {
    level,
    started: s.started,
    sets: sets as MockSets,
    answers: answers as (number | null)[],
    reached: s.reached as number,
    pinyin: s.pinyin,
    readLeft: s.readLeft,
    begun: (s.begun as boolean | undefined) ?? false,
  }
}

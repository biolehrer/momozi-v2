// Übungsarten einer Lektion. Die App erzeugt sie aus den Lerninhalten (lib/lesson/plan.ts); jede Übung nennt nur
// Schlüssel und IDs, die Anzeige holt sich die Daten selbst. Hörübungen tragen ihre stille Fassung mit (`silent`, siehe
// withSilent in plan.ts): Die zeigt die Lektion an ihrer Stelle, solange „Gerade nicht hören“ an ist.
import { sentenceItem, wordItem, type ItemId } from '../memory.ts'
import { shuffle, type Rng } from '../rng.ts'

/**
 * Fälliges aus der Lernkartei im Übungsblock eines Lektionsteils (planLesson): Die Lektion kennzeichnet es als
 * Wiederholung, `shaky` mit dem Zusatz „hat zuletzt gewackelt“ (beim letzten Mal ein Fehler), sonst „von früher“
 */
export type DueMark = 'shaky' | 'older'

export type Exercise =
  /** neues Wort vorstellen (keine Abfrage) */
  | { kind: 'word-intro'; key: string }
  /**
   * Wörter erschließen (lib/lesson/infer.ts): vor der Vorstellung eines Worts aus bekannten Zeichen raten, was es heißt;
   * `options` sind Wortschlüssel, das Wort selbst und drei andere. Zählt nicht als Antwort
   */
  | { kind: 'infer'; key: string; options: string[] }
  /** Wort abfragen: Bedeutung zum Zeichen, Zeichen zur Bedeutung oder Zeichen zum Gehörten */
  | { kind: 'word-choice'; key: string; mode: 'zh-de' | 'de-zh' | 'audio-zh'; options: string[]; silent?: Exercise; due?: DueMark }
  /** Paare finden: Zeichen und Bedeutung zuordnen */
  | { kind: 'pairs'; keys: string[] }
  /** Grammatikpunkt erklären (keine Abfrage) */
  /** Grammatik erklären; `example`: der eine Beispielsatz auf der Karte (die übrigen Lernsätze werden danach gebaut) */
  | { kind: 'grammar'; id: string; example?: string }
  /**
   * Einschub „Unterschied“ (lib/word-usage.ts, compareView): Wörter einer Gruppe mit gleicher deutscher Bedeutung,
   * kurz gegenübergestellt, dazu Fragen „Was passt besser?“. Kommt nach dem Vorstellen von `key`, wenn man ein früheres
   * Wort der Gruppe schon kennt; zählt nicht als Antwort.
   */
  | { kind: 'usage'; group: string; key: string }
  /**
   * Satz aus Wort-Bausteinen bauen (mit Ablenkern) – nach der deutschen Übersetzung oder nach dem Gehörten. `of` (wie
   * bei translate): der Satz ist eine Abwandlung dieses Satzes und zählt in der Lernkartei für ihn (itemsOf)
   */
  | { kind: 'build'; id: string; prompt: 'de' | 'audio'; tiles: string[]; of?: string; free?: true; silent?: Exercise; due?: DueMark }
  /**
   * deutsche Übersetzung wählen – zum chinesischen Satz oder zum Gehörten. `free` (wie bei build): ein bunter Satz in
   * seinem Teil, er zählt für keine Karte der Lernkartei (itemsOf)
   */
  | { kind: 'translate'; id: string; prompt: 'zh' | 'audio'; options: string[]; of?: string; free?: true; silent?: Exercise; due?: DueMark }
  /** Lücke füllen (feste Ablenker aus den Lerninhalten) */
  | { kind: 'gap'; id: string; gap: number; options: string[] }
  /** Wort nachsprechen (lib/lesson/speak.ts): überspringbar, ohne Wertung; nur still als Schwäche in der Lernkartei */
  | { kind: 'speak'; key: string }
  /**
   * Wort tippen wie auf einer chinesischen Handytastatur (lib/lesson/ime.ts, typing.ts): Pinyin ohne Töne, Zeichen aus
   * der Leiste, nach der deutschen Bedeutung oder nach dem Gehörten. Nur in Wiederholungen und Trainings; `seed` mischt
   * die Leiste.
   */
  | { kind: 'type'; key: string; prompt: 'de' | 'audio'; seed: number; silent?: Exercise; due?: DueMark }
  /** Satz nach der deutschen Übersetzung tippen statt bauen (typing.ts): Wort für Wort oder in Wortgruppen */
  | { kind: 'type-sentence'; id: string; seed: number; of?: string; free?: true; due?: DueMark }
  /**
   * Wort aus dem Gedächtnis schreiben, Strich für Strich (lib/lesson/writing.ts): nur Wörter, die man schon einmal
   * geschrieben hat. Zählt als Antwort, aber nicht für die Lernkartei der Wörter, sondern im Lernstand von „Zeichen üben“
   */
  | { kind: 'write'; key: string }
  /**
   * Zeichen in die Lücke schreiben (lib/lesson/write-gap.ts, ab HSK 3): im Satz `id` fehlt im Wort an Stelle `gap` das
   * Zeichen an Stelle `char` (ab 0), darüber steht sein Pinyin. Nur Zeichen, die man schon geschrieben hat. Zählt als
   * Antwort, aber weder für die Lernkartei noch für „Zeichen üben“
   */
  | { kind: 'write-gap'; id: string; gap: number; char: number }
  /**
   * Zeichen ergänzen (lib/zeichen/complete.ts): im Wort `key` fehlt dem Zeichen an Stelle `at` der Baustein `part`
   * (seine Striche: `hide`), zu wählen aus `options`. Zählt als Antwort, nicht für die Lernkartei der Wörter
   */
  | {
      kind: 'complete'
      key: string
      at: number
      part: string
      hide: number[]
      /** `forms`: Schlüssel des Einzelworts, das der Baustein statt des gesuchten ergäbe (日 → 晴) */
      options: { part: string; de: string; forms?: string }[]
      /** der Baustein trägt die Bedeutung des Zeichens nicht (nur die Form) */
      noMeaning?: boolean
    }

  /**
   * Gegenüberstellung, „Welcher Satz passt?“ (lib/lesson/contrast.ts): eine Lage auf Deutsch (Aufgabe `index` unter
   * contrast.choose der Karte `card`), dazu fast gleiche Sätze `options`, alle richtiges Chinesisch, nur `id` passt
   */
  | { kind: 'fits'; card: string; index: number; id: string; options: string[]; of?: string }
  /**
   * Gegenüberstellung, „Umformen“ (lib/lesson/contrast.ts): Satz `from` in die andere Form bringen, Zielsatz `id` aus
   * Bausteinen bauen (Aufgabe `index` unter contrast.reshape der Karte `card`). Unter den Bausteinen liegen die Wörter,
   * die nur der Ausgangssatz hat (把 beim Umformen in 被), als Falle
   */
  | { kind: 'reshape'; card: string; index: number; id: string; from: string; tiles: string[]; of?: string }

export type ExerciseKind = Exercise['kind']

/** Hörübung: Wort zum Gehörten wählen oder tippen, Übersetzung zum Gehörten wählen, Satz nach dem Gehörten bauen */
export function isListening(e: Exercise): boolean {
  return (
    (e.kind === 'word-choice' && e.mode === 'audio-zh') ||
    ((e.kind === 'translate' || e.kind === 'build' || e.kind === 'type') && e.prompt === 'audio')
  )
}

/** Was die Lektion zeigt: bei „Gerade nicht hören“ statt einer Hörübung ihre stille Fassung, sonst die Übung selbst */
export function shownExercise(e: Exercise, hearingPaused: boolean): Exercise {
  return (hearingPaused && 'silent' in e && e.silent) || e
}

/** Kennzeichnung als Wiederholung von Fälligem (DueMark), sonst undefined */
export function dueOf(e: Exercise): DueMark | undefined {
  return 'due' in e ? e.due : undefined
}

/**
 * Übungen ohne Abfrage: nur Vorstellen und Erklären (auch der Einschub „Unterschied“: seine Fragen zählen nicht, und
 * „Wörter erschließen“: geraten wird vor dem Lernen)
 */
export function isIntro(e: Exercise): boolean {
  return e.kind === 'word-intro' || e.kind === 'grammar' || e.kind === 'usage' || e.kind === 'infer'
}

/** Übungen, die als Antwort zählen (Trefferquote, Wiederholen nach Fehlern): alles außer Vorstellen, Erklären, Sprechen */
export function isGraded(e: Exercise): boolean {
  return !isIntro(e) && e.kind !== 'speak'
}

/**
 * Übungsform einer Abfrage für die Schwächen in der Lernkartei (MemoryItem.weak in lib/memory.ts): bei Wörtern die
 * Abfrageart, bei Sätzen R (Übersetzung zum Satz), H (zum Gehörten), B (bauen nach dem Deutschen), D (nach dem Gehörten).
 * Tippen hat je Vorgabe eine eigene Form (type-de, type-audio), einen Satz tippen T. Paare und Lücken haben keine eigene
 * Form.
 */
export function formOf(e: Exercise): string | undefined {
  switch (e.kind) {
    case 'word-choice':
      return e.mode
    case 'translate':
      return e.prompt === 'zh' ? 'R' : 'H'
    case 'build':
      return e.prompt === 'de' ? 'B' : 'D'
    case 'type':
      return `type-${e.prompt}`
    case 'type-sentence':
      return 'T'
    default:
      return undefined
  }
}

/**
 * Was eine Übung abfragt – dafür wird das Ergebnis in der Lernkartei eingetragen. Eine Abwandlung oder ein Stellvertreter
 * (`of`) zählt für ihren Satz, ein bunter Satz in seinem Teil (`free`) für keinen: Sie bringen Abwechslung, aber keinen
 * eigenen Eintrag, der fällig würde.
 */
export function itemsOf(e: Exercise): ItemId[] {
  switch (e.kind) {
    case 'word-choice':
    case 'type':
      return [wordItem(e.key)]
    case 'pairs':
      return e.keys.map(wordItem)
    case 'build':
    case 'translate':
    case 'type-sentence':
      return e.free ? [] : [sentenceItem(e.of ?? e.id)]
    case 'gap':
      return [sentenceItem(e.id)]
    // Gegenüberstellungen zählen für den passenden Satz und den Zielsatz: wer daneben lag, bekommt ihn bald wieder
    case 'fits':
    case 'reshape':
      return [sentenceItem(e.of ?? e.id)]
    default:
      return []
  }
}

/**
 * Für die Wiederholung nach einem Fehler: Antworten (Wortabfrage, Übersetzung, Lücke, Welcher Satz passt?) und
 * Bausteine (Satzbau, Umformen) neu
 * gemischt, so dass keine an ihrer alten Stelle bleibt. Sonst merkt man sich die Stelle statt der Antwort. Beim Tippen
 * mischt ein neuer Startwert die Leiste neu. Die stille Fassung einer Hörübung wird mitgemischt; alles andere bleibt,
 * wie es ist.
 */
export function remixed(e: Exercise, rng: Rng): Exercise {
  const silent = 'silent' in e && e.silent ? { silent: remixed(e.silent, rng) } : {}
  switch (e.kind) {
    case 'word-choice':
    case 'translate':
    case 'gap':
      return { ...e, options: deranged(e.options, rng), ...silent }
    case 'fits':
      return { ...e, options: deranged(e.options, rng) }
    case 'reshape':
      return { ...e, tiles: deranged(e.tiles, rng) }
    case 'complete':
      return { ...e, options: deranged(e.options, rng) }
    case 'build':
      return { ...e, tiles: deranged(e.tiles, rng), ...silent }
    case 'type':
      return { ...e, seed: e.seed + 1, ...silent }
    case 'type-sentence':
      return { ...e, seed: e.seed + 1 }
    default:
      return e
  }
}

/** neue Reihenfolge, in der kein Element an seiner alten Stelle steht (bei einem Element unverändert) */
export function deranged<T>(items: readonly T[], rng: Rng): T[] {
  const n = items.length
  if (n < 2) return [...items]
  // Stellen zufällig mischen, bis keine an ihrem Platz bleibt (bei n ≥ 2 im Mittel nach knapp drei Versuchen)
  for (let attempt = 0; attempt < 50; attempt++) {
    const order = shuffle([...items.keys()], rng)
    if (order.every((from, to) => from !== to)) return order.map((i) => items[i])
  }
  // sicherer Rückfall: alles um eine Stelle verschieben
  return items.map((_, i) => items[(i + 1) % n])
}

// Momos Hinweise: wann welcher dran ist (Texte: content/momo.json, Prüfung: scripts/content/momo-rules.ts, Anzeige:
// components/momo/MomoLayer.svelte, Zustand: lib/momo/momo.svelte.ts). Momo kommt nur, wenn etwas zum ersten Mal
// drankommt, und zeigt jeden Hinweis einmal:
//   hallo         allererstes Öffnen, oben im Lernpfad (greetDue): Momo stellt sich kurz vor und winkt, die Karte
//                 „Neu im Chinesischen?“ bleibt scharf; sonst geht es gleich mit Lektion 1 los. Keine Einführungstour.
//   grammatik     erste Grammatikkarte (keine Kultur-Karte)
//   lena          Lena wird zum ersten Mal vorgestellt (Wort `word` des Hinweises); ihre Karte bleibt scharf
//   lesen         erste Geschichte, sobald der Text kommt; der Zähler der Worthilfen bleibt scharf
//   pruefung      Startseite des ersten Abschlusstests (zwei Seiten)
//   pinyin        Stufe „Automatisch“: erste Übung, in der über einem Wort das Pinyin fehlt
//   sprechen      erste Sprechübung
//   zeichen       erster Zeichen-Knoten im Lernpfad, erste Karte (zwei Seiten): wie Schreiben geht, und dass man
//                 unter „Zeichen üben“ selbst weiterübt
//   zeichenueben  erstes Öffnen von „Zeichen üben“: was man dort tut
//   woerterbuch   Suche unter „Zeichen üben“: Schalter „Auch im Wörterbuch suchen“ zum ersten Mal eingeschaltet;
//                 Treffer aus HanDeDict sind ungeprüft und haben keine Aussprache
//   einstieg      auf Wunsch: Tipp auf die Karte „Neu im Chinesischen?“ oben im Lernpfad (nur bis 3 Lektionen
//                 geschafft sind), jedes Mal: Zeichen, Pinyin zuerst lernen, Töne; auf der zweiten Seite bleibt der
//                 Tab „Üben“ scharf
// Bei den Hinweisen unter „Zeichen üben“ (zeichen, zeichenueben, woerterbuch) bleibt nichts scharf, der ganze
// Hintergrund ist unscharf.
// pinyin und sprechen kommen immer wieder vor; sie warten, bis Momo sich vorgestellt hat (beim ersten Öffnen, auf
// Geräten von früher bei der ersten Grammatikkarte), und lassen den einmaligen
// Momenten (erste Grammatikkarte, Lena) den Vortritt. Höchstens ein Hinweis auf einmal, in einer Lektionsrunde höchstens
// einer (Lesson.svelte); er kommt, wenn eine Übung erscheint, nie mitten in einer Antwort.
// Ausschalten lässt Momo sich nicht: Ein Tipp schließt den Hinweis, und er kommt nicht wieder. Zum Testen kommt er mit
// `always` (Optionen: „Momo jedes Mal zeigen“) bei jedem Anlass, weiter höchstens einmal je Runde.
// Platzhalter halten Zahlen in den Texten aktuell: {lektion:<Grammatik-ID>} (Nummer der Lektion mit diesem
// Grammatikpunkt), {sprechpause} (Minuten Pause nach „Gerade nicht“), {bestehen} (Prozent zum Bestehen des
// Abschlusstests), {stufe} (HSK-Stufe des Abschlusstests, nennt die Seite).
// Reine Rechenlogik ohne Svelte-Zustand.
import type { Reviewed } from '../content.ts'
import type { Exercise } from '../lesson/exercises.ts'
import type { MomoPose } from './figure.ts'

export const MOMO_HINTS = [
  'hallo',
  'grammatik',
  'lena',
  'lesen',
  'pruefung',
  'pinyin',
  'sprechen',
  'zeichen',
  'zeichenueben',
  'woerterbuch',
  'einstieg',
] as const

export type MomoHintId = (typeof MOMO_HINTS)[number]

/**
 * Hinweise, nach denen Momo sich vorgestellt hat: beim ersten Öffnen (hallo); wer ihn kennt, seit er sich noch bei der
 * ersten Grammatikkarte vorstellte, bekommt hallo nicht mehr (greetDue)
 */
export const INTRO_HINTS: ReadonlySet<MomoHintId> = new Set<MomoHintId>(['hallo', 'grammatik'])

/** Stellt Momo sich jetzt vor? Nur, solange er noch gar keinen Hinweis gezeigt hat (auch nach „zurücksetzen“) */
export function greetDue(seen: ReadonlySet<string>): boolean {
  return seen.size === 0
}

/**
 * Hinweise, deren Anlass immer wieder kommt (Sprechübung, fehlendes Pinyin): Sie warten, bis Momo sich vorgestellt hat,
 * und lassen einem einmaligen Moment in derselben Runde den Vortritt (roundHints).
 */
export const RECURRING: ReadonlySet<MomoHintId> = new Set<MomoHintId>(['pinyin', 'sprechen'])

/** Hinweise, die man selbst aufruft (Karte „Neu im Chinesischen?“): Sie kommen bei jedem Tipp, nicht nur einmal */
export const ON_DEMAND: ReadonlySet<MomoHintId> = new Set<MomoHintId>(['einstieg'])

/** Platzhalter in den Texten; `lektion` braucht eine Grammatik-ID, `stufe` nennt die Seite, die den Hinweis zeigt */
export const PLACEHOLDERS = ['lektion', 'sprechpause', 'bestehen', 'stufe'] as const

export const PLACEHOLDER = /\{([a-z]+)(?::([^{}\s]*))?\}/g

export interface MomoPage {
  /** Überschrift (auf der ersten Seite Pflicht) */
  title?: string
  text: string
  /** Haltung auf dieser Seite, sonst die des Hinweises */
  pose?: MomoPose
}

export interface MomoHint {
  id: MomoHintId
  /** wo und wann der Hinweis kommt (für die Durchsicht) */
  where: string
  pose: MomoPose
  /** winkt beim Landen (nur beim ersten Hinweis) */
  wave?: boolean
  /** lena: das Wort, bei dessen Vorstellung Momo kommt */
  word?: string
  /** eine oder zwei Seiten */
  pages: MomoPage[]
}

export interface MomoFile {
  reviewed?: Reviewed
  hints: MomoHint[]
}

/**
 * Darf der Hinweis jetzt kommen? Noch nicht gezeigt, und Momo hat sich vorgestellt, wo das nötig ist; zum Testen
 * (`always`) bei jedem Anlass. Selbst aufgerufene Hinweise (ON_DEMAND) kommen immer.
 */
export function hintDue(id: MomoHintId, seen: ReadonlySet<string>, always = false): boolean {
  return always || ON_DEMAND.has(id) || (!seen.has(id) && (!RECURRING.has(id) || [...INTRO_HINTS].some((x) => seen.has(x))))
}

/**
 * Platzhalter ersetzen; `fact(name, arg)` liefert den Wert oder undefined. Ergebnis null, wenn ein Platzhalter offen
 * bleibt: Dann kommt der Hinweis lieber gar nicht als mit einer Lücke.
 */
export function fillText(text: string, fact: (name: string, arg?: string) => string | undefined): string | null {
  let ok = true
  const out = text.replace(PLACEHOLDER, (_: string, name: string, arg?: string) => {
    const v = fact(name, arg || undefined)
    if (v === undefined) ok = false
    return v ?? ''
  })
  return ok ? out : null
}

/** Nummer der Lektion, die den Grammatikpunkt `id` einführt (erste neue Lektion im Pfad mit diesem Punkt) */
export function lessonOfGrammar(
  path: readonly { kind: string; number: number; grammar?: readonly string[] }[],
  id: string,
): number | undefined {
  return path.find((l) => l.kind === 'neu' && l.grammar?.includes(id))?.number
}

/** Wörter, über denen eine Übung Pinyin zeigt, wenn die Pinyin-Stufe es zulässt (Vorstellen und Erklären: immer) */
export function shownWords(ex: Exercise, sentenceWords: (id: string) => readonly string[] | undefined): string[] {
  switch (ex.kind) {
    // Antworten zeigen Pinyin, wenn das gefragte Wort es zeigt (WordChoice)
    case 'word-choice':
    case 'speak':
      return [ex.key]
    case 'pairs':
      return [...ex.keys]
    case 'build':
      return [...ex.tiles]
    case 'translate':
      return ex.prompt === 'zh' ? [...(sentenceWords(ex.id) ?? [])] : []
    case 'gap':
      return [...(sentenceWords(ex.id) ?? []), ...ex.options]
    default:
      return []
  }
}

export interface ExerciseContext {
  /** Kultur-Einschub statt Grammatik? */
  culture: (grammarId: string) => boolean
  /** Wort, bei dessen Vorstellung Momo Lena vorstellt */
  lenaWord?: string
  /** fehlt über einem dieser Wörter das Pinyin (nur Stufe „Automatisch“)? */
  pinyinMissing: (keys: readonly string[]) => boolean
  /** Wörter eines Lernsatzes */
  sentenceWords: (id: string) => readonly string[] | undefined
}

/** einmaliger Moment einer Übung: die Grammatikkarte (keine Kultur-Karte), Lenas Vorstellung */
function momentHint(ex: Exercise, ctx: ExerciseContext): MomoHintId | undefined {
  if (ex.kind === 'grammar') return ctx.culture(ex.id) ? undefined : 'grammatik'
  if (ex.kind === 'word-intro' && ctx.lenaWord && ex.key === ctx.lenaWord) return 'lena'
  return undefined
}

/** Hinweise, die zu einer Übung passen, wichtigster zuerst (ob einer schon kam, entscheidet momo.svelte.ts) */
export function hintsForExercise(ex: Exercise, ctx: ExerciseContext): MomoHintId[] {
  if (ex.kind === 'grammar' || ex.kind === 'word-intro') {
    const id = momentHint(ex, ctx)
    return id ? [id] : []
  }
  const out: MomoHintId[] = []
  if (ex.kind === 'speak') out.push('sprechen')
  if (ctx.pinyinMissing(shownWords(ex, ctx.sentenceWords))) out.push('pinyin')
  return out
}

/**
 * Hinweise für die Übung, die gerade erscheint, wenn in der Runde höchstens einer kommen soll: Steht in der Runde
 * (`later`: die Übungen danach) noch ein einmaliger Moment mit fälligem Hinweis an, warten die wiederkehrenden
 * Hinweise auf eine spätere Runde, damit etwa die erste Sprechübung Lenas Vorstellung nicht verdrängt.
 */
export function roundHints(
  ex: Exercise,
  later: readonly Exercise[],
  ctx: ExerciseContext,
  due: (id: MomoHintId) => boolean,
): MomoHintId[] {
  const ids = hintsForExercise(ex, ctx)
  if (!ids.some((id) => RECURRING.has(id))) return ids
  const moment = later.some((next) => {
    const id = momentHint(next, ctx)
    return id !== undefined && due(id)
  })
  return moment ? ids.filter((id) => !RECURRING.has(id)) : ids
}

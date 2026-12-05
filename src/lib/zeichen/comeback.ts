// Bewertung einer Karte unter „Zeichen üben“ und wann sie danach ungefähr wiederkommt: für die kleine Zeile unter den
// Bewertungstasten, wie in Anki („gleich“, „morgen“, „3 Tage“, „1,5 Monate“; Wunsch des Nutzers vom 5.12.2026). Reine
// Rechenlogik ohne Datenbank (Tests: comeback.test.ts); srs.ts speichert mit `rated`.
//
// Die Zeile stimmt genau, weil sie mit derselben Rechnung entsteht, mit der rateCard die Karte danach speichert
// (`rated`), und zum selben Zeitpunkt: Die Runde (Practice.svelte) merkt sich, wann die Karte erschien, und bewertet zu
// diesem Zeitpunkt. FSRS streut die Abstände ein wenig (fuzz, ab 3 Tagen), und die Streuung hängt am Zeitpunkt auf die
// Millisekunde; mit dem Zeitpunkt des Tippens käme oft ein Tag mehr oder weniger heraus, als die Taste zeigt.
// Eingerechnet ist auch, dass Töne und Pinyin nach fehlerfreiem Schreiben später kommen (dueOf in plan.ts). Nicht
// eingerechnet ist „Schreiben plus eine weitere“ (pickForWord): Eine Karte, die noch warten kann, kommt manchmal einen
// Tag später, wenn an ihrem Tag schon eine andere Abfrage desselben Wortes dran war.
import { State } from 'ts-fsrs'
import { dayDiff, dueOf, startOfDay } from './plan.ts'
import { GRADES, nextCard, type Grade4 } from './scheduler.ts'
import type { CardRecord, QuizType } from './types.ts'

export interface Rating {
  /** die Karte vor der Bewertung (undefined: gibt es noch nicht) */
  existing: CardRecord | undefined
  id: string
  wordKey: string
  type: QuizType
  grade: Grade4
  /** Zeitpunkt der Bewertung */
  at: Date
  /** Übung: Wiederholung nach „Nochmal“ oder zweites Schreiben im Zeichen-Knoten (schedules in order.ts) */
  practice: boolean
  /** nur Schreiben: ohne Fehler, Tipp und Lösung geschrieben (ohne Strichdaten nicht messbar: true) */
  flawless: boolean
}

/**
 * Karte nach einer Bewertung, so wie rateCard sie speichert: nächster Termin nach scheduler.ts (FSRS, „Schwer“ nach dem
 * halben Abstand), die Bewertung selbst (`grade`) und beim Schreiben, ob es fehlerfrei mit Gut oder Leicht war
 * (`clean`: dann kommen Töne und Pinyin später, plan.ts). undefined: Die Karte bleibt, wie sie ist, weil die Antwort
 * Übung war und die Karte schon einmal bewertet ist. Eine noch nie bewertete Karte plant auch eine Übung.
 */
export function rated(r: Rating): CardRecord | undefined {
  if (r.practice && r.existing && r.existing.fsrs.state !== State.New) return undefined
  const record: CardRecord = {
    id: r.id,
    wordKey: r.wordKey,
    type: r.type,
    fsrs: nextCard(r.existing?.fsrs, r.at, r.grade),
    createdAt: r.existing?.createdAt ?? r.at.getTime(),
    grade: r.grade,
  }
  if (r.type === 'write') record.clean = r.grade >= 3 && r.flawless
  return record
}

/** 'soon': gleich, in dieser Runde (nach „Nochmal“); sonst in so vielen Tagen (Gerätezeit: 0 heute, 1 morgen) */
export type Comeback = 'soon' | number

export interface ComebackInput {
  /** die Karte vor der Bewertung (undefined: gibt es noch nicht) */
  card: CardRecord | undefined
  type: QuizType
  /** Zeitpunkt, zu dem auch bewertet wird (ms) */
  at: number
  practice: boolean
  /** die Schreib-Karte des Wortes, wenn Schreiben eingeschaltet ist (Töne und Pinyin kommen danach später, dueOf) */
  write?: CardRecord
}

/**
 * Wann kommt die Karte nach der Bewertung `grade` wieder? Nach „Nochmal“ gleich in dieser Runde (die Runde hängt sie
 * immer wieder an, Practice.svelte). Sonst am Tag ihres Termins, so wie plan.ts ihn zählt (isDue): Eine heute
 * bewertete Karte ist frühestens morgen wieder dran, auch wenn die Zeitumstellung ihren Termin auf heute legt.
 */
export function comeback(o: ComebackInput, grade: Grade4): Comeback {
  if (grade === 1) return 'soon'
  // Name und Schlüssel braucht nur das Speichern
  const next = rated({ existing: o.card, id: '', wordKey: '', type: o.type, grade, at: new Date(o.at), practice: o.practice, flawless: true }) ?? o.card!
  const days = dayDiff(o.at, dueOf(next, o.write))
  const last = next.fsrs.last_review ? new Date(next.fsrs.last_review).getTime() : -Infinity
  if (next.fsrs.state === State.Review && last >= startOfDay(o.at)) return Math.max(1, days)
  return Math.max(0, days)
}

/** für alle vier Bewertungen (die Tasten unter einer Abfrage) */
export function comebacks(o: ComebackInput): Record<Grade4, Comeback> {
  return Object.fromEntries(GRADES.map((g) => [g, comeback(o, g)])) as Record<Grade4, Comeback>
}

const MONTH_DAYS = 365.25 / 12

/**
 * in halben Monaten (1, 1,5, 2 …), ab etwa 10 in ganzen, ab 12 ein Jahr: Mehr Genauigkeit gibt der Plan bei so langen
 * Abständen nicht her, und die Zeile passt so auch am schmalen Handy unter eine der vier Tasten („9,5 Monate“)
 */
function months(days: number): number {
  const m = days / MONTH_DAYS
  return m >= 9.75 ? Math.round(m) : Math.round(m * 2) / 2
}

const decimal = (x: number) => String(x).replace('.', ',')

/** kurz, für die Zeile unter einer Bewertungstaste: „gleich“, „heute“, „morgen“, „3 Tage“, „1 Monat“, „1,5 Monate“, „1 Jahr“ */
export function comebackShort(c: Comeback): string {
  if (c === 'soon') return 'gleich'
  if (c <= 0) return 'heute'
  if (c === 1) return 'morgen'
  if (c < 31) return `${c} Tage`
  const m = months(c)
  if (m >= 12) return '1 Jahr'
  return m === 1 ? '1 Monat' : `${decimal(m)} Monate`
}

/** als Satz, unter „Weiter“, wo die App selbst bewertet hat: „kommt gleich wieder“, „kommt in 3 Tagen wieder“ … */
export function comebackLong(c: Comeback): string {
  if (c === 'soon') return 'kommt gleich wieder'
  if (c <= 0) return 'kommt heute wieder'
  if (c === 1) return 'kommt morgen wieder'
  if (c < 31) return `kommt in ${c} Tagen wieder`
  const m = months(c)
  if (m >= 12) return 'kommt in einem Jahr wieder'
  return m === 1 ? 'kommt in einem Monat wieder' : `kommt in ${decimal(m)} Monaten wieder`
}

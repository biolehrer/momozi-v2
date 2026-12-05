// FSRS-Planer für „Zeichen üben“ (ts-fsrs): vier Bewertungen wie in Anki, ohne Lernschritte in Minuten. Reine
// Rechenlogik ohne Datenbank (Tests: scheduler.test.ts); srs.ts speichert, plan.ts entscheidet, was heute dran ist.
//
// Warum ohne Lernschritte: ts-fsrs plant von sich aus eine neue Karte nach „Gut“ erst in 10 Minuten wieder ein. So kam
// jede Abfrage eines neuen Wortes in einer zweiten Runde am selben Tag noch einmal, und mit vier Abfragearten und dem
// Zeichen-Knoten im Lernpfad wurde ein leichtes Wort wie 你好 an einem Tag zehnmal und öfter abgefragt (Rückmeldung
// des Nutzers vom 5.12.2026). Eine Wiederholung nach ein paar Minuten prüft vor allem das Kurzzeitgedächtnis; fürs
// Behalten zählt der Abstand von Tagen. Hier plant jede Bewertung mindestens einen Tag. Nur „Nochmal“ holt die Karte in
// derselben Runde noch einmal, und diese Wiederholung ist Übung, die die Karte nicht neu plant (order.ts, schedules).
//
// „Schwer“ holt eine Karte nach vorne: Sie kommt nach dem halben Abstand seit der letzten Bewertung wieder, höchstens so
// spät, wie FSRS sie für „Schwer“ planen würde. FSRS zählt „Schwer“ als knapp gewusst und verlängert den Abstand
// trotzdem (nach 163 Tagen Pause auf ein Jahr); der Nutzer wollte, dass ein gekonntes Wort nach „Schwer“ früher
// wiederkommt (5.12.2026). Stabilität und Schwierigkeit rechnet FSRS wie gewohnt, die Karte kommt nur früher; dass die
// nächste Wiederholung dann früh kommt, rechnet FSRS bei ihr ein (kleinerer Zuwachs).
import { createEmptyCard, default_w, fsrs, type Card, type Grade } from 'ts-fsrs'

/** 1 Nochmal (nicht gewusst), 2 Schwer (gewusst, mit Mühe), 3 Gut, 4 Leicht (sofort und mühelos) */
export type Grade4 = 1 | 2 | 3 | 4

export const GRADES: readonly Grade4[] = [1, 2, 3, 4]

export const GRADE_LABEL: Record<Grade4, string> = { 1: 'Nochmal', 2: 'Schwer', 3: 'Gut', 4: 'Leicht' }

/** Ziel: so wahrscheinlich weiß man eine Karte noch, wenn sie wieder drankommt (FSRS-Standard) */
export const RETENTION = 0.9

/** höchstens so viele Tage Pause, auch nach mehrmals „Leicht“ (wie bei Skritter: Zeichen schreiben verlernt sich leicht) */
export const MAX_INTERVAL_DAYS = 365

export const scheduler = fsrs({
  enable_fuzz: true,
  request_retention: RETENTION,
  maximum_interval: MAX_INTERVAL_DAYS,
  learning_steps: [],
  relearning_steps: [],
})

const DAY = 24 * 60 * 60 * 1000

/** Karte nach einer Bewertung (neue Karte, wenn es noch keine gibt); „Schwer“ nach dem halben Abstand (siehe oben) */
export function nextCard(card: Card | undefined, now: Date, grade: Grade4): Card {
  const prev = card ?? createEmptyCard(now)
  const next = scheduler.next(prev, now, grade as Grade).card
  if (grade !== 2) return next
  const elapsed = prev.last_review ? calendarDays(new Date(prev.last_review).getTime(), now.getTime()) : 0
  const days = Math.max(1, Math.round(elapsed / 2))
  const due = new Date(now.getTime() + days * DAY)
  return due.getTime() < new Date(next.due).getTime() ? { ...next, due, scheduled_days: days } : next
}
/** FSRS-6-Vergessenskurve: R(t) = (1 + f·t/S)^(−d), so geformt, dass R(S) = 90 % */
const DECAY = -default_w[20]
const FACTOR = Math.pow(0.9, 1 / DECAY) - 1

/** Wahrscheinlichkeit, eine Karte mit Stabilität `stability` nach `days` Tagen noch zu wissen */
export function recall(days: number, stability: number): number {
  if (stability <= 0) return 0
  return Math.pow(1 + (FACTOR * Math.max(0, days)) / stability, DECAY)
}

/**
 * Abstand in Tagen, nach dem man eine Karte mit Stabilität `stability` nur noch mit der Wahrscheinlichkeit `retention`
 * weiß: dieselbe Formel, mit der FSRS plant (ts-fsrs next_interval), mindestens ein Tag, höchstens MAX_INTERVAL_DAYS,
 * ohne Streuung
 */
export function intervalAt(stability: number, retention: number): number {
  const days = Math.round((stability / FACTOR) * (Math.pow(retention, 1 / DECAY) - 1))
  return Math.min(MAX_INTERVAL_DAYS, Math.max(1, days))
}

/** Kalendertage zwischen zwei Zeitpunkten, wie ts-fsrs sie für eine Bewertung zählt (nach UTC-Datum) */
export function calendarDays(from: number, to: number): number {
  const a = new Date(from)
  const b = new Date(to)
  return Math.floor((Date.UTC(b.getUTCFullYear(), b.getUTCMonth(), b.getUTCDate()) - Date.UTC(a.getUTCFullYear(), a.getUTCMonth(), a.getUTCDate())) / DAY)
}

/**
 * Wie wahrscheinlich man die Karte zum Zeitpunkt `at` noch weiß, so gezählt, wie FSRS eine Bewertung dann einrechnen
 * würde (ganze Kalendertage seit der letzten Bewertung). Neue Karten: 0.
 */
export function recallAt(card: Card, at: number): number {
  if (!card.last_review || card.stability <= 0) return 0
  return recall(calendarDays(new Date(card.last_review).getTime(), at), card.stability)
}

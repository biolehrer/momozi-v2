// Tagesserie: Tage in Folge mit mindestens einer abgeschlossenen Lektion oder Übung (Tageswechsel um Mitternacht, Gerätezeit).
// Gleiche Logik wie in Momozi; ab 23:30 ein kleiner roter Punkt, wenn heute noch nicht gelernt wurde – keine Mitteilung.
import { db } from './db'

const WARN_FROM = 23 * 60 + 30

export const streak = $state({ days: 0, today: false, warn: false })

let learned = new Set<string>()

export function dayKey(t: number | Date): string {
  const d = new Date(t)
  return `${d.getFullYear()}-${d.getMonth() + 1}-${d.getDate()}`
}

/** Tagesserie aus den Lerntagen (Schlüssel wie dayKey) berechnen – ohne Speicher, damit sie sich testen lässt */
export function computeStreak(learned: ReadonlySet<string>, now: Date): { days: number; today: boolean; warn: boolean } {
  const today = learned.has(dayKey(now))
  // rückwärts zählen, je Tag zur Mittagszeit – unempfindlich gegen die Zeitumstellung
  const d = new Date(now)
  d.setHours(12, 0, 0, 0)
  if (!today) d.setDate(d.getDate() - 1)
  let days = 0
  while (learned.has(dayKey(d))) {
    days++
    d.setDate(d.getDate() - 1)
  }
  const warn = days > 0 && !today && now.getHours() * 60 + now.getMinutes() >= WARN_FROM
  return { days, today, warn }
}

/**
 * Abschluss der ersten Übung des Tages: Serie vorher und nachher, damit die Zahl sichtbar hochzählt. Stimmt auch,
 * solange „heute gelernt“ noch nicht gespeichert ist (der Abschluss erscheint manchmal schon vorher).
 */
export function streakStep(s: { days: number; today: boolean }): { from: number; to: number } {
  return s.today ? { from: s.days - 1, to: s.days } : { from: s.days, to: s.days + 1 }
}

/**
 * Anzeige oben im Lernpfad: Ist die Serie gewachsen, seit die Anzeige sie zuletzt zeigte (etwa nach der ersten Lektion
 * des Tages), dann der alte Wert, von dem die Zahl einmal hochzählt; sonst nichts.
 */
export function streakRiseFrom(lastShown: number | undefined, days: number): number | undefined {
  return lastShown !== undefined && days > lastShown ? lastShown : undefined
}

function recompute(now = new Date()) {
  Object.assign(streak, computeStreak(learned, now))
}

export async function refreshStreak() {
  learned = new Set((await (await db()).getAllKeys('days')) as string[])
  recompute()
}

/** nach einer Lektion oder Übung: heute zählt */
export async function learnedNow() {
  const day = dayKey(new Date())
  if (!learned.has(day)) await (await db()).put('days', { day, at: Date.now() })
  learned.add(day)
  recompute()
}

let clock = 0
export function startStreakClock() {
  clearInterval(clock)
  clock = window.setInterval(() => recompute(), 30_000)
  document.addEventListener('visibilitychange', () => {
    if (!document.hidden) recompute()
  })
}

// Bilder der kurzen Pfade unter „Töne“ und „Pinyin“ (UI-Bericht vom 6.12.2026: Jeder Bereich bekommt ein Bild aus
// seinem Inhalt, nicht den Listen-Pfad und nicht die Rolle des Lernpfads). Reine Rechenlogik, gezeichnet von
// components/stages/ToneStaff.svelte (Tonleiter) und components/stages/SyllableBoard.svelte (Silbentafel).
//
// Tonleiter: Jeder Teil ist eine Notenzeile mit fünf Tonhöhen (5 oben, 1 unten, wie die Tonziffern nach Chao). Die
// Etappen sitzen darauf wie Noten, der Weg zwischen ihnen folgt einem echten Tonverlauf: gleich hoch wie der 1. Ton,
// aufwärts wie der 2., aus der Tiefe mit Senke wie der 3., abwärts wie der 4.
//
// Silbentafel: Die Etappen der Anlaute sind Spalten, die der Auslaute Zeilen; jede Zelle zeigt Silben, die aus beiden
// entstehen. Eine geschaffte Etappe färbt ihren Streifen, sind beide geschafft, ist die Zelle voll.
import { cellOf, syllableAt, TABLE_FINALS } from './pinyin-table.ts'
import type { ToneNumber } from './tones.ts'

/** Tonhöhen der Etappen der Reihe nach über den ganzen Pfad (auf diese Melodie verteilt, ab da wiederholt) */
const MELODY = [3, 5, 1, 4, 5, 5, 3] as const

/** Tonhöhe 1–5 der Etappe Nummer `i` im ganzen Pfad (ab 0) */
export const staffLevel = (i: number): number => MELODY[i % MELODY.length]

/** Tonverlauf des Wegs von Tonhöhe `from` zu `to`: gleich 1. Ton, aus der Tiefe (1–2) aufwärts 3., sonst aufwärts 2., abwärts 4. */
export function staffLink(from: number, to: number): ToneNumber {
  if (from === to) return 1
  if (to < from) return 4
  return from <= 2 ? 3 : 2
}

/** Farbe einer Etappe nach ihrer Tonhöhe (hoch rot wie der 1. Ton, mittel grün, unten blau, 4 lila) */
export function staffTone(level: number): ToneNumber {
  return level >= 5 ? 1 : level === 4 ? 4 : level === 3 ? 2 : 3
}

/** Fläche einer Notenzeile (SVG-Einheiten): so breit wie hoch mal drei */
export const STAFF_W = 300
export const STAFF_H = 120
const TOP = 16
const STEP = 22

/** senkrechte Lage einer Tonhöhe in der Notenzeile */
export const staffY = (level: number): number => TOP + (5 - level) * STEP

/** waagrechte Lage der Etappe `i` von `n` in einer Notenzeile */
export const staffX = (i: number, n: number): number => ((i + 0.5) / n) * STAFF_W

/** Weg zwischen zwei Noten als SVG-Pfad, geformt wie sein Tonverlauf */
export function staffPath(x1: number, y1: number, x2: number, y2: number, tone: ToneNumber): string {
  const dx = x2 - x1
  const f = (n: number) => Math.round(n * 10) / 10
  if (tone === 1) return `M${f(x1)} ${f(y1)} L${f(x2)} ${f(y2)}`
  if (tone === 2) return `M${f(x1)} ${f(y1)} C${f(x1 + dx * 0.5)} ${f(y1)} ${f(x2 - dx * 0.35)} ${f(y2)} ${f(x2)} ${f(y2)}`
  if (tone === 4) return `M${f(x1)} ${f(y1)} C${f(x1 + dx * 0.3)} ${f(y1 - 8)} ${f(x1 + dx * 0.55)} ${f(y2)} ${f(x2)} ${f(y2)}`
  // 3. Ton: erst noch tiefer, dann hinauf
  const low = Math.min(STAFF_H - 4, Math.max(y1, y2) + 14)
  return `M${f(x1)} ${f(y1)} C${f(x1 + dx * 0.3)} ${f(low)} ${f(x1 + dx * 0.55)} ${f(low)} ${f(x2)} ${f(y2)}`
}

/** Anlaute und Auslaute (ids wie TABLE_FINALS) einer Etappe aus ihren Lauten */
export function stageParts(sounds: readonly { sound: string }[], focus: 'initial' | 'final'): string[] {
  if (focus === 'initial') return sounds.map((s) => s.sound)
  return sounds.map((s) => TABLE_FINALS.find((f) => f.label === s.sound)?.id ?? s.sound.replace(/ü/g, 'v'))
}

/**
 * Silben einer Zelle der Silbentafel: aus den Anlauten einer Spalte und den Auslauten einer Zeile, in der Reihenfolge
 * der Auslaute, je Auslaut der erste Anlaut, mit dem es die Silbe gibt (so stehen verschiedene Klänge nebeneinander).
 * Höchstens `max`, ü als v wie in pinyin-table.ts.
 */
export function boardCell(initials: readonly string[], finals: readonly string[], max = 3): string[] {
  const out: string[] = []
  for (const fin of finals) {
    for (const ini of initials) {
      const s = syllableAt(ini, fin)
      if (s && cellOf(s).final === fin) {
        out.push(s)
        break
      }
    }
    if (out.length >= max) break
  }
  return out
}

/** Etappen, die seit dem letzten Blick neu geschafft sind (beim ersten Blick nach dem Start: keine) */
export function newlyDone(before: ReadonlySet<string> | undefined, now: Iterable<string>): Set<string> {
  if (!before) return new Set()
  return new Set([...now].filter((id) => !before.has(id)))
}

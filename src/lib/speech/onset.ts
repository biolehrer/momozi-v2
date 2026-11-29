// Behauchung am Wortanfang: p, t, k, q, c, ch werden mit einem kräftigen Hauch gesprochen, b, d, g, j, z, zh ohne.
// Messbar ohne KI an der Dauer des stimmlosen, aber hörbaren Stücks vor dem ersten stimmhaften Messpunkt.
// Gemessen an echten Einsilbern (scripts/speech/eval-sounds.ts): bei b/d/g höchstens etwa 50 ms, bei p/t/k meist
// 100–150 ms; bei j/z/zh 70–140 ms (Reibung), bei q/c/ch 130–200 ms. Geprüft wird nur, ob ein behauchter Anlaut zu
// kurz geraten ist (t → d) – die Gegenrichtung stört Hall und Atemgeräusch zu leicht.
import type { PitchTrack } from './pitch.ts'
import { parseSyllable } from './syllable.ts'

/** so weit über dem Grundrauschen (dB) zählt ein Messpunkt als hörbar */
const ABOVE_FLOOR = 8
/** so viele leisere Messpunkte in Folge darf der Vorlauf enthalten */
const MAX_DIP = 2
/** Mindestabstand Sprache zu Grundrauschen (dB); darunter wird nicht geprüft */
const MIN_SNR = 20
/** darunter (dB) ist es digitale Stille, kein Raumgeräusch */
const DIGITAL_SILENCE = -100

/**
 * Höchster Vorlauf (Messpunkte à 10 ms), der bei diesem Anlaut noch als unbehaucht gilt. Bei Verschlusslauten
 * trennt sich das klar, bei q/c/ch überlappt es mit j/z/zh: Dort ist die Grenze so gewählt, dass richtig gesprochene
 * Silben nicht abgelehnt werden, und erkennt nur einen Teil der Fehler.
 */
export const UNASPIRATED_MAX: Readonly<Record<string, number>> = { p: 5, t: 5, k: 5, q: 9, c: 9, ch: 9 }

const toDb = (v: number) => 20 * Math.log10(v + 1e-9)

/**
 * Stimmloser Vorlauf vor dem Messpunkt `start` (erster stimmhafter Punkt der Silbe): wie viele Messpunkte davor
 * hörbar sind (Lautstärke im vollen Band über Grundrauschen + 8 dB, kurze Täler überbrückt). null, wenn die
 * Aufnahme zu verrauscht ist.
 */
export function unvoicedLead(track: Pick<PitchTrack, 'level'>, start: number): number | null {
  const db = Array.from(track.level, toDb)
  // digitale Stille (Mikrofon-Anlauf, aufgefüllte Dateien) zählt nicht zum Grundrauschen
  const sorted = db.filter((v) => v > DIGITAL_SILENCE).sort((a, b) => a - b)
  if (!sorted.length) return null
  const floor = sorted[Math.floor(sorted.length * 0.1)]
  if (sorted[sorted.length - 1] - floor < MIN_SNR) return null
  const threshold = floor + ABOVE_FLOOR
  let first = start
  let below = 0
  for (let i = start - 1; i >= 0; i--) {
    if (db[i] >= threshold) {
      first = i
      below = 0
    } else if (++below > MAX_DIP) break
  }
  return start - first
}

/**
 * Behauchung des Anlauts prüfen. `start`: erster stimmhafter Messpunkt der (ersten) Silbe. 'weak': zu kurz für
 * einen behauchten Anlaut (klang eher wie b/d/g/j/z/zh); undefined: Silbe hat keinen behauchten Anlaut oder die
 * Aufnahme ist zu verrauscht.
 */
export function checkAspiration(track: Pick<PitchTrack, 'level'>, start: number, syllable: string): 'ok' | 'weak' | undefined {
  const max = UNASPIRATED_MAX[parseSyllable(syllable).initial]
  if (max === undefined) return undefined
  const lead = unvoicedLead(track, start)
  if (lead === null) return undefined
  return lead <= max ? 'weak' : 'ok'
}

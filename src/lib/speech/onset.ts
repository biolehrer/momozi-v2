// Behauchung am Wortanfang: p, t, k, q, c, ch werden mit einem kräftigen Hauch gesprochen, b, d, g, j, z, zh ohne.
// Messbar ohne KI an der Dauer des stimmlosen, aber hörbaren Stücks vor dem ersten stimmhaften Messpunkt.
// Gemessen an echten Einsilbern (scripts/speech/eval-sounds.ts): bei b/d/g höchstens etwa 50 ms, bei p/t/k meist
// 100–150 ms; bei j/z/zh 70–140 ms (Reibung), bei q/c/ch 130–200 ms. Geprüft wird nur, ob ein behauchter Anlaut zu
// kurz geraten ist (t → d) – die Gegenrichtung stört Hall und Atemgeräusch zu leicht.
//
// Bei q und ch kommt dazu, wie lange nach dem lautesten Punkt der Reibung noch Hauch folgt (`aspirationTail`): Bei j
// und zh setzt die Stimme kurz nach dem Höhepunkt der Reibung ein, bei q und ch folgt erst ein Hauch. Gemessen am
// Hochton-Anteil (über 3 kHz), unabhängig davon, wie laut das Mikrofon die Höhen aufnimmt.
import { decimate, type PitchTrack } from './pitch.ts'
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

/**
 * Mit Hochton-Messung (`high`): höchster Wert von Vorlauf plus Hauch nach der Reibung (Messpunkte), der bei q und ch
 * noch als unbehaucht gilt. Gemessen mit scripts/speech/eval-sounds.ts an echten Ein- und Zweisilbern (Yue Tan, auch
 * mit Handy-Klang, tieferer Stimme und 16 kHz wie bei Bluetooth-Headsets; Lingua Libre): Richtig gesprochenes q/ch
 * wird höchstens in 1 % der Fälle abgelehnt, wie vorher (bei der männlichen KI-Stimme 9–10 % statt 10–16 %); j statt
 * q fällt je nach Klang in 41–88 % statt 11–52 % der Fälle auf, zh statt ch in 60–88 % statt 14–50 %. Bei c trennt
 * der Hauch nach der Reibung z und c nicht besser als der Vorlauf allein; dort bleibt es bei UNASPIRATED_MAX.
 */
export const AFFRICATE_MAX: Readonly<Record<string, number>> = { q: 15, ch: 15 }

/** Grenze des hohen Bands (Hz) und Fensterlänge (s) für `highBand` */
const HIGH_HZ = 3000
const HIGH_WIN = 0.025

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

/** Hochpass zweiter Ordnung (Butterworth, bilinear), zweimal hintereinander */
function highpass(x: Float32Array, rate: number, cutoff: number): Float32Array {
  const w = Math.tan((Math.PI * cutoff) / rate)
  const q = Math.SQRT1_2
  const n = 1 / (1 + w / q + w * w)
  const b0 = n
  const b1 = -2 * n
  const a1 = 2 * (w * w - 1) * n
  const a2 = (1 - w / q + w * w) * n
  let y = x
  for (let pass = 0; pass < 2; pass++) {
    const src = y
    const out = new Float32Array(src.length)
    let x1 = 0
    let x2 = 0
    let y1 = 0
    let y2 = 0
    for (let i = 0; i < src.length; i++) {
      const v = b0 * src[i] + b1 * x1 + b0 * x2 - a1 * y1 - a2 * y2
      x2 = x1
      x1 = src[i]
      y2 = y1
      y1 = v
      out[i] = v
    }
    y = out
  }
  return y
}

/**
 * Lautstärke im hohen Band (über 3 kHz) je Messpunkt der Tonhöhenmessung (`times`: Mitte jedes Messpunkts in
 * Sekunden), je 25 ms um die Mitte. Leer, wenn die Abtastrate keine Töne über 3 kHz fasst (unter 6,6 kHz); dann
 * prüft `checkAspiration` nur den Vorlauf.
 */
export function highBand(samples: Float32Array, sampleRate: number, times: ArrayLike<number>): Float32Array {
  const { data, rate } = decimate(samples, sampleRate, 16000)
  if (rate < 2.2 * HIGH_HZ) return new Float32Array(0)
  const out = new Float32Array(times.length)
  const hp = highpass(data, rate, HIGH_HZ)
  // laufende Summe der Quadrate für schnelle Fenster
  const acc = new Float64Array(hp.length + 1)
  for (let i = 0; i < hp.length; i++) acc[i + 1] = acc[i] + hp[i] * hp[i]
  const half = Math.round((HIGH_WIN * rate) / 2)
  for (let i = 0; i < times.length; i++) {
    const c = Math.round(times[i] * rate)
    const a = Math.max(0, c - half)
    const b = Math.min(hp.length, c + half)
    out[i] = b > a ? Math.sqrt((acc[b] - acc[a]) / (b - a)) : 0
  }
  return out
}

/**
 * Hauch nach der Reibung: Messpunkte vom lautesten Punkt im hohen Band (innerhalb des Vorlaufs `lead` vor `start`)
 * bis zum Einsatz der Stimme.
 */
export function aspirationTail(high: ArrayLike<number>, start: number, lead: number): number {
  let peak = start
  let max = -1
  for (let i = Math.max(0, start - lead); i < start; i++) {
    if (high[i] > max) {
      max = high[i]
      peak = i
    }
  }
  return start - peak
}

/**
 * Behauchung des Anlauts prüfen. `start`: erster stimmhafter Messpunkt der (ersten) Silbe. `high`: Lautstärke im
 * hohen Band (`highBand`), macht die Prüfung bei q und ch genauer. 'weak': zu kurz für einen behauchten Anlaut (klang
 * eher wie b/d/g/j/z/zh); undefined: Silbe hat keinen behauchten Anlaut oder die Aufnahme ist zu verrauscht.
 */
export function checkAspiration(
  track: Pick<PitchTrack, 'level'>,
  start: number,
  syllable: string,
  high?: ArrayLike<number> | null,
): 'ok' | 'weak' | undefined {
  const initial = parseSyllable(syllable).initial
  const max = UNASPIRATED_MAX[initial]
  if (max === undefined) return undefined
  const lead = unvoicedLead(track, start)
  if (lead === null) return undefined
  const both = AFFRICATE_MAX[initial]
  if (both !== undefined && high?.length) return lead + aspirationTail(high, start, lead) <= both ? 'weak' : 'ok'
  return lead <= max ? 'weak' : 'ok'
}

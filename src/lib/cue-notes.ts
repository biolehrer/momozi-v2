// Klänge für richtig und falsch (lib/cues.ts): sehr kurz und leise, damit sie die Aussprache danach nicht überdecken.
// Erzeugt mit Web Audio (lib/audio.svelte.ts, playNotes), ohne eigene Tondateien. Reine Daten.

export type Cue = 'good' | 'bad'

/** ein Ton: Frequenz (Hz, gleitet auf `to`), Beginn und Dauer (s) ab dem Klang, Lautstärke (0–1), Klangfarbe */
export interface CueNote {
  f: number
  to?: number
  at: number
  dur: number
  gain: number
  wave: OscillatorType
}

/** länger nicht (s): Die Aussprache danach soll nicht spürbar warten */
export const CUE_MAX = 0.15

export const CUE_NOTES: Record<Cue, readonly CueNote[]> = {
  // zwei helle, steigende Töne (A5, dann E6)
  good: [
    { f: 880, at: 0, dur: 0.07, gain: 0.09, wave: 'sine' },
    { f: 1318.5, at: 0.055, dur: 0.085, gain: 0.08, wave: 'sine' },
  ],
  // ein dumpfer, leicht fallender Ton (G3 nach E3)
  bad: [{ f: 196, to: 164.8, at: 0, dur: 0.13, gain: 0.12, wave: 'triangle' }],
}

/** Länge eines Klangs (s) */
export function cueLength(notes: readonly CueNote[]): number {
  return Math.max(0, ...notes.map((n) => n.at + n.dur))
}

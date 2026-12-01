// Klänge für richtig und falsch (lib/cues.ts): sehr kurz, damit die Aussprache danach nicht wartet, und etwas leiser als
// die Aussprache, nur als dezente Rückmeldung (Wunsch des Nutzers: etwa 20–30 % leiser als die Stimme). Die ersten waren
// am Handy bei halber Lautstärke kaum zu hören, die zweiten etwa so laut wie die Stimme und damit zu laut.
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
    { f: 880, at: 0, dur: 0.07, gain: 0.2, wave: 'sine' },
    { f: 1318.5, at: 0.055, dur: 0.085, gain: 0.17, wave: 'sine' },
  ],
  // ein dumpfer, leicht fallender Ton (D4 nach B♭3), dazu leise die Oktave darüber: Handy-Lautsprecher geben tiefe Töne
  // kaum wieder
  bad: [
    { f: 293.7, to: 233.1, at: 0, dur: 0.14, gain: 0.26, wave: 'triangle' },
    { f: 587.3, to: 466.2, at: 0, dur: 0.14, gain: 0.08, wave: 'sine' },
  ],
}

/** höchste Lautstärke, wenn alle Töne eines Klangs zugleich klängen (darf nicht übersteuern) */
export function cueHeadroom(notes: readonly CueNote[]): number {
  return notes.reduce((sum, n) => sum + n.gain, 0)
}

/** Länge eines Klangs (s) */
export function cueLength(notes: readonly CueNote[]): number {
  return Math.max(0, ...notes.map((n) => n.at + n.dur))
}

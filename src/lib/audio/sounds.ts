// Klänge der App aus lib/audio/sfx.ts, vom Nutzer am 6.12.2026 aus Hörproben gewählt (die alten Sinustöne klangen „billig, wie
// ein Levelup in einem Spiel“): Holz für richtig und falsch, Seide beim Auf- und Einrollen der Schriftrolle, Gummistempel
// fürs Siegel. Reine Daten. Lautstärke beim Rendern mit OfflineAudioContext gemessen: richtig und falsch rund −23,5 LUFS
// (etwas leiser als die alten Töne; Wunsch vom 1.12.: 20–30 % leiser als die Stimme, die bei etwa −17 liegt), Rolle und
// Siegel leiser im Hintergrund (rund −27); Spitzen höchstens 0,56.
import type { Layer, Mode, Noise, Sfx } from './sfx'

// ——— Bausteine ———

/** kurzes Anschlagsgeräusch (Klöppel, Kante) */
const click = (at: number, f: number, gain: number, dur = 0.012): Layer => ({
  kind: 'noise',
  at,
  dur,
  gain,
  filters: [{ type: 'bandpass', f, q: 1.1 }],
  env: [
    [0.08, 1],
    [1, 0],
  ],
  seed: 3,
})

/** ab hier darf die Aussprache nach richtig oder falsch beginnen (s); länger nicht, sonst wartet sie spürbar */
export const CUE_MAX = 0.15

/** hohler Holzblock / Bambus */
const WOOD: Mode[] = [
  { r: 1, g: 1, t60: 0.16 },
  { r: 2.71, g: 0.32, t60: 0.06 },
  { r: 4.63, g: 0.12, t60: 0.035 },
]

/** dumpfes, gedämpftes Holz */
const WOOD_DULL: Mode[] = [
  { r: 1, g: 1, t60: 0.11 },
  { r: 2.32, g: 0.22, t60: 0.045 },
  { r: 3.9, g: 0.06, t60: 0.025 },
]

const wood = (at: number, f: number, gain: number, modes = WOOD): Layer[] => [
  { kind: 'strike', at, f, gain, modes },
  click(at, Math.min(f * 3, 6000), gain * 0.9),
]

// ——— richtig / falsch ———

export const CUES: Record<'good' | 'bad', Sfx> = {
  // zwei leichte Holzschläge, eine Quarte aufwärts (A5, D6)
  good: { gain: 0.375, room: 0.14, hold: 0.12, layers: [...wood(0, 880, 0.55), ...wood(0.075, 1174.66, 0.7)] },
  // ein dumpfer, tiefer Holzschlag
  bad: { gain: 0.5, room: 0.12, hold: 0.12, layers: wood(0, 262, 0.9, WOOD_DULL) },
}

// ——— Schriftrolle ———

/** Geschwindigkeit der Rolle beim Auf- und Einrollen (Ableitung von easeInOut in lib/path/roll.ts), 0–1 */
export function rollSpeed(t: number): number {
  const c = Math.min(1, Math.max(0, t))
  return c < 0.5 ? 4 * c * c : 4 * (1 - c) * (1 - c)
}

/** Stab kommt an: weiches Holz, das Papier legt sich */
const landing = (at: number, gain: number): Layer[] => [
  { kind: 'strike', at, f: 196, gain: gain * 0.8, modes: WOOD_DULL },
  click(at, 700, gain * 0.5, 0.02),
  {
    kind: 'noise',
    at,
    dur: 0.07,
    gain: gain * 0.25,
    filters: [{ type: 'bandpass', f: 1800, q: 0.7 }],
    env: [
      [0.1, 1],
      [1, 0],
    ],
    seed: 9,
  },
]

/** Auf- oder Einrollen über `dur` Sekunden: weiches Rauschen wie Seide, so laut, wie schnell die Rolle gerade läuft */
export function rollSfx(dur: number): Sfx {
  const env = Array.from({ length: 25 }, (_, i) => [i / 24, Math.pow(rollSpeed(i / 24), 0.8)] as const)
  return {
    gain: 0.35,
    room: 0.12,
    hold: 0,
    layers: [
      {
        kind: 'noise',
        at: 0,
        dur,
        gain: 0.42,
        seed: 13,
        filters: [
          { type: 'bandpass', f: 800, q: 0.6, to: 1900 },
          { type: 'lowpass', f: 4500, q: 0.5 },
        ],
        env,
      },
      ...landing(dur - 0.01, 0.4),
    ],
  }
}

// ——— Siegel ———

/** kurzes Rauschen mit raschem Anschlag und Abklingen */
const burst = (at: number, dur: number, gain: number, filters: Noise['filters'], seed: number, attack = 0.08): Layer => ({
  kind: 'noise',
  at,
  dur,
  gain,
  filters,
  env: [
    [attack, 1],
    [0.35, 0.35],
    [1, 0],
  ],
  seed,
})

/**
 * Gummistempel mit Holzgriff (gewählt am 6.12.2026; ein erster Entwurf mit tiefem Ton klang „wie eine Trommel“): dumpfer
 * Druck durchs Papier auf den Tisch ohne Ton, der Gummi klatscht, ein leises Klacken des Griffs, beim Abheben löst er sich
 */
export const STAMP: Sfx = {
  gain: 2.1,
  room: 0.05,
  hold: 0,
  layers: [
    burst(0, 0.035, 0.7, [{ type: 'lowpass', f: 380, q: 0.6 }, { type: 'highpass', f: 70, q: 0.7 }], 51, 0.06),
    burst(0.002, 0.028, 0.45, [{ type: 'bandpass', f: 1300, q: 0.9 }], 52, 0.05),
    { kind: 'strike', at: 0, f: 900, gain: 0.08, modes: [{ r: 1, g: 1, t60: 0.018 }, { r: 1.71, g: 0.6, t60: 0.0126 }, { r: 2.83, g: 0.35, t60: 0.009 }] },
    burst(0.3, 0.06, 0.07, [{ type: 'highpass', f: 2500, q: 0.7 }, { type: 'lowpass', f: 7000, q: 0.7 }], 53, 0.5),
  ],
}

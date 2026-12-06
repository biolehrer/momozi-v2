// Die Klänge der App (Maschine: lib/sfx.ts), vom Nutzer am 6.12.2026 aus Hörproben gewählt. Reine Daten.
// Lautstärke: richtig und falsch etwas leiser als die alten Sinustöne (Wunsch vom 1.12.: 20–30 % leiser als die Stimme;
// gemessen rund −23,5 LUFS gegen etwa −17 bei der Stimme), Rolle und Siegel noch leiser im Hintergrund.
import type { Layer, Mode, Sfx } from './sfx'

/** ab hier darf die Aussprache nach richtig oder falsch beginnen (s); länger nicht, sonst wartet sie spürbar */
export const CUE_MAX = 0.15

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

/** dumpfes, gedämpftes Holz */
const WOOD_DULL: Mode[] = [
  { r: 1, g: 1, t60: 0.11 },
  { r: 2.32, g: 0.22, t60: 0.045 },
  { r: 3.9, g: 0.06, t60: 0.025 },
]

/** Muyu (木鱼): hohler Holzfisch, runder „bok“ mit kurzem Absacken der Tonhöhe */
const MUYU: Mode[] = [
  { r: 1, g: 1, t60: 0.22 },
  { r: 1.58, g: 0.25, t60: 0.09 },
  { r: 2.94, g: 0.12, t60: 0.05 },
]
const muyu = (at: number, f: number, gain: number): Layer[] => [
  { kind: 'strike', at, f, gain, modes: MUYU, bend: 35, bendTime: 0.03 },
  {
    kind: 'noise',
    at,
    dur: 0.01,
    gain: gain * 0.5,
    filters: [{ type: 'bandpass', f: f * 2, q: 1.4 }],
    env: [
      [0.1, 1],
      [1, 0],
    ],
    seed: 31,
  },
]

// ——— richtig / falsch ———

export const CUES: Record<'good' | 'bad', Sfx> = {
  // zwei Schläge auf den Holzfisch, eine Quarte aufwärts (E5, A5)
  good: { gain: 0.364, room: 0.16, hold: 0.12, layers: [...muyu(0, 659.26, 0.55), ...muyu(0.09, 880, 0.7)] },
  // ein großer, tiefer Holzfisch
  bad: { gain: 0.39, room: 0.12, hold: 0.12, layers: muyu(0, 247, 0.9) },
}

// ——— Schriftrolle ———

/** Geschwindigkeit der Rolle beim Auf- und Einrollen (Ableitung von easeInOut in lib/roll.ts), 0–1 */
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

// Momo lebt: kleine Leerlauf-Gesten, die er ab und zu zeigt, und Reaktionen beim Antippen (immer erst ein Hüpfer,
// dann reihum Winken, Freuen, Herz, Pirouette). Abgespielt mit der Web Animations API in components/momo/LiveMomo.svelte;
// hier stehen nur die Daten und die Auswahl, ohne DOM. Ziele sind Klassen der Zeichnung (lib/momo/figure.ts), dazu
// `self` (die ganze Figur) und `heart` (ein kleines Herz über dem Kopf). Ursprünge in Einheiten der viewBox 120 × 120.
// Bei „Bewegung reduzieren“ gibt es keine Leerlauf-Gesten; Antippen wechselt nur kurz die Haltung (`still`).

import type { FigurePose } from './figure'

export type IdleTrick = 'ohren' | 'schwanz' | 'umschauen' | 'kopf' | 'strecken'
export type TapTrick = 'winken' | 'freuen' | 'herz' | 'drehen'

export const IDLE_TRICKS: readonly IdleTrick[] = ['ohren', 'schwanz', 'umschauen', 'kopf', 'strecken']
/** Reihenfolge beim Antippen: das erste Mal winkt er immer */
export const TAP_TRICKS: readonly TapTrick[] = ['winken', 'freuen', 'herz', 'drehen']

export type Frame = Record<string, string | number>

export interface Move {
  /** Klasse in der Zeichnung (ohne Punkt), `self` oder `heart` */
  target: string
  /** transform-origin; fehlt er, gilt der Ursprung des Ziels (TARGET_ORIGIN) */
  origin?: string
  frames: Frame[]
  ms: number
  delay?: number
  easing?: string
  iterations?: number
}

export interface Trick {
  /** Haltung während der Geste; sonst bleibt die Haltung */
  pose?: FigurePose
  /** Haltung bei „Bewegung reduzieren“ (dann ohne Bewegung) */
  still?: FigurePose
  /** Dauer, bis die Haltung zurückwechselt und die nächste Geste darf */
  ms: number
  moves: Move[]
}

/** Drehpunkte der Teile (viewBox-Einheiten); der Schwanz hängt von der Haltung ab (tailOrigin) */
export const TARGET_ORIGIN: Record<string, string> = {
  self: '50% 100%',
  heart: '50% 100%',
  'ear-l': '34px 31px',
  'ear-r': '86px 31px',
  tuft: '60px 17px',
  'g-head': '60px 74px',
  eyes: '60px 52px',
  'g-wave': '80px 80px',
  'g-arms-up': '60px 78px',
}

/** beim Erklären liegt der Schwanz gespiegelt links */
export function tailOrigin(pose: FigurePose): string {
  return pose === 'erklaert' ? '36px 106px' : '84px 106px'
}

const rot = (...deg: number[]): Frame[] => deg.map((d) => ({ transform: `rotate(${d}deg)` }))

/** Hüpfer der ganzen Figur: kurz in die Knie, hoch, landen und nachfedern */
const HOP: Move = {
  target: 'self',
  ms: 560,
  easing: 'ease-out',
  frames: [
    { transform: 'none', offset: 0 },
    { transform: 'translateY(0) scale(1.07, 0.92)', offset: 0.14 },
    { transform: 'translateY(-24%) scale(0.95, 1.06)', offset: 0.44 },
    { transform: 'translateY(0) scale(1.08, 0.91)', offset: 0.72 },
    { transform: 'translateY(-3%) scale(0.99, 1.01)', offset: 0.86 },
    { transform: 'none', offset: 1 },
  ],
}

/** Ohren federn nach (nach jedem Hüpfer) */
const EARS_LAND: Move[] = [
  { target: 'ear-l', ms: 640, delay: 380, easing: 'ease-out', frames: rot(0, -13, 6, -2, 0) },
  { target: 'ear-r', ms: 640, delay: 380, easing: 'ease-out', frames: rot(0, 13, -6, 2, 0) },
  { target: 'tuft', ms: 700, delay: 360, easing: 'ease-out', frames: rot(0, -22, 12, -4, 0) },
]

export const IDLE: Record<IdleTrick, Trick> = {
  /** ein Ohr zuckt, das andere ein wenig hinterher */
  ohren: {
    ms: 1100,
    moves: [
      { target: 'ear-r', ms: 720, easing: 'ease-in-out', frames: rot(0, 17, -5, 9, 0) },
      { target: 'ear-l', ms: 600, delay: 260, easing: 'ease-in-out', frames: rot(0, -9, 3, 0) },
    ],
  },
  /** der Pinselschwanz wedelt */
  schwanz: {
    ms: 1500,
    moves: [{ target: 'g-tail', ms: 1400, easing: 'ease-in-out', frames: rot(0, 8, -5, 6, -2, 0) }],
  },
  /** schaut nach links, dann nach rechts */
  umschauen: {
    ms: 2300,
    moves: [
      {
        target: 'eyes',
        ms: 2200,
        easing: 'ease-in-out',
        frames: [
          { transform: 'none', offset: 0 },
          { transform: 'translate(-2.6px, 0.3px)', offset: 0.14 },
          { transform: 'translate(-2.6px, 0.3px)', offset: 0.4 },
          { transform: 'translate(2.6px, 0.3px)', offset: 0.54 },
          { transform: 'translate(2.6px, 0.3px)', offset: 0.82 },
          { transform: 'none', offset: 1 },
        ],
      },
      {
        target: 'g-head',
        ms: 2200,
        easing: 'ease-in-out',
        frames: [
          { transform: 'none', offset: 0 },
          { transform: 'rotate(-3deg)', offset: 0.16 },
          { transform: 'rotate(-3deg)', offset: 0.4 },
          { transform: 'rotate(3deg)', offset: 0.56 },
          { transform: 'rotate(3deg)', offset: 0.82 },
          { transform: 'none', offset: 1 },
        ],
      },
    ],
  },
  /** legt neugierig den Kopf schief */
  kopf: {
    ms: 1700,
    moves: [
      {
        target: 'g-head',
        ms: 1600,
        easing: 'ease-in-out',
        frames: [
          { transform: 'none', offset: 0 },
          { transform: 'rotate(10deg)', offset: 0.25 },
          { transform: 'rotate(8deg)', offset: 0.7 },
          { transform: 'none', offset: 1 },
        ],
      },
      { target: 'tuft', ms: 700, delay: 200, easing: 'ease-out', frames: rot(0, 14, -6, 2, 0) },
    ],
  },
  /** reckt sich kurz und federt zurück */
  strecken: {
    ms: 1300,
    moves: [
      {
        target: 'self',
        ms: 1100,
        easing: 'ease-in-out',
        frames: [
          { transform: 'none', offset: 0 },
          { transform: 'scale(1.05, 0.95)', offset: 0.2 },
          { transform: 'scale(0.96, 1.07)', offset: 0.5 },
          { transform: 'scale(1.02, 0.98)', offset: 0.78 },
          { transform: 'none', offset: 1 },
        ],
      },
      { target: 'ear-l', ms: 600, delay: 420, frames: rot(0, -8, 0) },
      { target: 'ear-r', ms: 600, delay: 420, frames: rot(0, 8, 0) },
    ],
  },
}

export const TAP: Record<TapTrick, Trick> = {
  /** hüpft und winkt mit der rechten Pfote */
  winken: {
    pose: 'winkt',
    still: 'winkt',
    ms: 1750,
    moves: [
      HOP,
      ...EARS_LAND,
      { target: 'g-wave', ms: 1350, delay: 300, easing: 'ease-in-out', frames: rot(0, -20, 8, -20, 8, -14, 0) },
      { target: 'g-tail', ms: 1200, delay: 400, easing: 'ease-in-out', frames: rot(0, 7, -4, 4, 0) },
    ],
  },
  /** freut sich: zwei Hüpfer, Arme hoch */
  freuen: {
    pose: 'freut',
    still: 'freut',
    ms: 1650,
    moves: [
      { ...HOP, iterations: 2 },
      ...EARS_LAND.map((m) => ({ ...m, delay: (m.delay ?? 0) + 560 })),
      {
        target: 'g-arms-up',
        ms: 280,
        iterations: 4,
        easing: 'ease-in-out',
        frames: [{ transform: 'none' }, { transform: 'translateY(-2.4px)' }, { transform: 'none' }],
      },
    ],
  },
  /** hüpft, legt den Kopf schief, ein Herz steigt auf */
  herz: {
    pose: 'winkt',
    still: 'freut',
    ms: 1800,
    moves: [
      HOP,
      ...EARS_LAND,
      {
        target: 'g-head',
        ms: 1400,
        delay: 300,
        easing: 'ease-in-out',
        frames: [
          { transform: 'none', offset: 0 },
          { transform: 'rotate(-8deg)', offset: 0.25 },
          { transform: 'rotate(-7deg)', offset: 0.75 },
          { transform: 'none', offset: 1 },
        ],
      },
      { target: 'g-wave', ms: 500, delay: 260, easing: 'ease-out', frames: rot(0, -12, 0) },
      {
        target: 'heart',
        ms: 1300,
        delay: 260,
        easing: 'ease-out',
        frames: [
          { opacity: 0, transform: 'translateY(10%) scale(0.3)', offset: 0 },
          { opacity: 1, transform: 'translateY(-10%) scale(1.15)', offset: 0.22 },
          { opacity: 1, transform: 'translateY(-30%) scale(1)', offset: 0.6 },
          { opacity: 0, transform: 'translateY(-70%) scale(0.9)', offset: 1 },
        ],
      },
    ],
  },
  /** springt hoch und dreht sich einmal um sich selbst */
  drehen: {
    pose: 'freut',
    still: 'freut',
    ms: 1400,
    moves: [
      {
        target: 'self',
        ms: 900,
        easing: 'ease-in-out',
        frames: [
          { transform: 'perspective(400px) translateY(0) rotateY(0deg) scale(1)', offset: 0 },
          { transform: 'perspective(400px) translateY(0) rotateY(0deg) scale(1.07, 0.92)', offset: 0.12 },
          { transform: 'perspective(400px) translateY(-30%) rotateY(180deg) scale(1)', offset: 0.45 },
          { transform: 'perspective(400px) translateY(0) rotateY(360deg) scale(1.08, 0.91)', offset: 0.78 },
          { transform: 'perspective(400px) translateY(-3%) rotateY(360deg) scale(1)', offset: 0.9 },
          { transform: 'perspective(400px) translateY(0) rotateY(360deg) scale(1)', offset: 1 },
        ],
      },
      ...EARS_LAND.map((m) => ({ ...m, delay: (m.delay ?? 0) + 340 })),
    ],
  },
}

/** nächste Leerlauf-Geste: zufällig, aber nie zweimal dieselbe hintereinander; `rnd` in [0, 1) */
export function nextIdle(prev: IdleTrick | null, rnd: number): IdleTrick {
  const pool = IDLE_TRICKS.filter((t) => t !== prev)
  return pool[Math.min(pool.length - 1, Math.floor(rnd * pool.length))]
}

/** Wartezeit bis zur nächsten Geste in ms: die erste nach 4–8 s, danach alle 10–20 s (selten, nicht nervig) */
export function idleDelay(rnd: number, first: boolean): number {
  return Math.round(first ? 4000 + rnd * 4000 : 10000 + rnd * 10000)
}

/** Reaktion auf das `n`-te Antippen (ab 0), reihum */
export function tapTrick(n: number): TapTrick {
  return TAP_TRICKS[((n % TAP_TRICKS.length) + TAP_TRICKS.length) % TAP_TRICKS.length]
}

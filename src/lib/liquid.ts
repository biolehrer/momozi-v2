// Ein Tropfen als Markierung: die gleitende Pille in Auswahlfeldern und der Menüleiste (lib/glide.ts) und der Knopf des
// Schriftgrößen-Reglers. Statt einer festen Kurve rechnet hier eine kleine Physik, Bild für Bild:
//   x      Mitte, folgt dem Ziel mit einer Feder (beim Gleiten weich mit leichtem Nachschwingen, am Finger straff)
//   w      Breite, folgt der Breite des Ziels
//   d      Verformung: Wer schnell ist, zieht sich in Fahrtrichtung lang und wird dabei flacher. Bremst er, schwingt
//          die Verformung über die Ruhe hinaus (kurz gestaucht) und wabbelt aus wie Gelee.
//   lift   angehoben (0 bis 1): Unter dem Finger und unterwegs zu einem neuen Ziel wächst der Tropfen etwas über
//          die Leiste hinaus und setzt sich beim Ankommen wieder.
// An den Enden stehen Wände (lo, hi): Wer mit Schwung anstößt, prallt ab und staucht sich; zieht der Finger über das
// Ende hinaus, bleibt der Tropfen an der Wand und wird gegen sie gedrückt (press).
// Hier nur die Rechnung und die Schleife, ohne DOM.
import { still } from './motion'

export interface Drop {
  x: number
  v: number
  w: number
  vw: number
  d: number
  vd: number
  lift: number
  vl: number
  /** schon an die Wand geprallt (bis er sich wieder von ihr löst): zielt dann nicht mehr hinter sie */
  hit?: boolean
}

export interface DropTarget {
  /** Mitte und Breite des Ziels (px) */
  x: number
  w: number
  /** angehoben? */
  lift: number
  /** am Finger: folgt straff statt weich */
  held: boolean
  /** Wände: so weit darf die Mitte (die Plätze ganz außen); wer mit Schwung anstößt, prallt ab und staucht sich */
  lo?: number
  hi?: number
  /** gegen eine Wand gedrückt (Finger über das Ende hinaus): so stark gestaucht (0 bis SQUASH_MAX), + rechts, − links */
  press?: number
}

/** Federn als Antwortzeit (s) und Nachschwingen (0 bis 1), wie in lib/motion.ts */
export const LIQUID = {
  glide: { response: 0.42, bounce: 0.24 },
  held: { response: 0.1, bounce: 0 },
  width: { response: 0.32, bounce: 0.15 },
  jelly: { response: 0.3, bounce: 0.55 },
  lift: { response: 0.3, bounce: 0.3 },
  /** Dehnung je px/s, höchstens stretchMax */
  stretch: 0.00024,
  stretchMax: 0.42,
  /** so viel größer (Anteil) ist der Tropfen angehoben */
  grow: 0.25,
  /** wie stark er beim Dehnen flacher wird */
  flatten: 0.55,
  /** unterwegs setzt er sich, wenn dieser Anteil des Wegs übrig ist */
  landAt: 0.3,
  /** Anprall an der Wand: so viel Geschwindigkeit bleibt (zurück), so stark staucht er sich je px/s */
  restitution: 0.35,
  impact: 0.012,
  /** höchstens so viel Stauch-Schwung (je s) bei einem Aufprall */
  impactMax: 8,
  /** so weit (Anteil seiner Breite) zielt er auf dem Weg zur Wand hinter sie */
  aimPast: 0.35,
  /** höchstens so stark gestaucht, wenn der Finger ihn gegen die Wand drückt */
  squashMax: 0.32,
}

type SpringSpec = { response: number; bounce: number }

/** Ein Schritt einer Feder (Masse 1) um dt Sekunden: neue Lage und Geschwindigkeit */
export function springStep(x: number, v: number, to: number, s: SpringSpec, dt: number): [number, number] {
  const w = (2 * Math.PI) / s.response
  const k = w * w
  const c = 2 * (1 - s.bounce) * w
  const a = -k * (x - to) - c * v
  const nv = v + a * dt
  return [x + nv * dt, nv]
}

/** Tropfen in Ruhe am Ziel */
export function restAt(t: Pick<DropTarget, 'x' | 'w'>): Drop {
  return { x: t.x, v: 0, w: t.w, vw: 0, d: 1, vd: 0, lift: 0, vl: 0 }
}

/** Dehnung, die zur Geschwindigkeit gehört */
export function stretchFor(v: number): number {
  return 1 + Math.min(LIQUID.stretchMax, Math.abs(v) * LIQUID.stretch)
}

/** Den Tropfen um dt Sekunden weiterrechnen (in kleinen Schritten, damit die straffen Federn stabil bleiben) */
export function advance(b: Drop, t: DropTarget, dt: number): Drop {
  const n = Math.max(1, Math.ceil(dt / (1 / 480)))
  const h = dt / n
  const lo = t.lo ?? -Infinity
  const hi = t.hi ?? Infinity
  const to = Math.max(lo, Math.min(hi, t.x))
  const squash = Math.min(LIQUID.squashMax, Math.abs(t.press ?? 0))
  let { x, v, w, vw, d, vd, lift, vl, hit = false } = b
  for (let i = 0; i < n; i++) {
    // liegt das Ziel an der Wand, zielt er auf dem Hinweg etwas hinter sie: So kommt er mit Schwung an und prallt
    // einmal ab, statt vorher sanft abzubremsen
    const past = !t.held && !hit ? t.w * LIQUID.aimPast : 0
    const aim = to >= hi && v >= 0 ? hi + past : to <= lo && v <= 0 ? lo - past : to
    ;[x, v] = springStep(x, v, aim, t.held ? LIQUID.held : LIQUID.glide, h)
    // an der Wand: zurückprallen; die Dehnung der Fahrt fängt die Wand ab, der Schwung drückt ihn platt, und die
    // Gelee-Feder schwingt danach aus
    if ((x > hi && v > 0) || (x < lo && v < 0)) {
      d = Math.min(d, 1)
      vd = Math.min(vd, 0) - Math.min(LIQUID.impactMax, Math.abs(v) * LIQUID.impact)
      v = -v * LIQUID.restitution
      hit = true
    }
    x = Math.max(lo, Math.min(hi, x))
    if (Math.abs(x - to) > t.w * 0.5) hit = false
    ;[w, vw] = springStep(w, vw, t.w, LIQUID.width, h)
    ;[d, vd] = springStep(d, vd, stretchFor(v) - squash, LIQUID.jelly, h)
    ;[lift, vl] = springStep(lift, vl, t.lift, LIQUID.lift, h)
  }
  return { x, v, w, vw, d, vd, lift, vl, hit }
}

/**
 * Gegen die Wand gedrückt: Wie stark staucht sich der Tropfen, wenn der Finger `over` px über das Ende hinaus zieht
 * (Tropfen `w` breit)? Mit dem Vorzeichen der Seite.
 */
export function pressFor(over: number, w: number): number {
  if (!over || w <= 0) return 0
  return Math.sign(over) * LIQUID.squashMax * (1 - 1 / (1 + (Math.abs(over) / w) * 1.6))
}

/**
 * An der Wand bleibt die Kante des Tropfens, wo sie ohne Anheben und Verformung wäre (`slot`: so breit wäre er dann):
 * angehoben wächst er nach innen statt über die Leiste hinaus, gestaucht bleibt er an der Wand kleben. Um so viel
 * rückt seine Mitte (`shown`: gezeichnete Breite); weich eingeblendet auf dem letzten halben Platz vor der Wand.
 */
export function wallShift(b: Drop, t: DropTarget, shown: number, slot: number): number {
  if (slot <= 0) return 0
  const near = (gap: number) => Math.max(0, Math.min(1, 1 - gap / (slot * 0.5)))
  const r = t.hi !== undefined ? near(t.hi - b.x) : 0
  const l = t.lo !== undefined ? near(b.x - t.lo) : 0
  return ((r - l) * (slot - shown)) / 2 + 0
}

/** Steht der Tropfen still am Ziel? */
export function resting(b: Drop, t: DropTarget): boolean {
  return (
    Math.abs(b.x - t.x) < 0.1 &&
    Math.abs(b.v) < 3 &&
    Math.abs(b.w - t.w) < 0.1 &&
    Math.abs(b.vw) < 3 &&
    Math.abs(b.d - 1) < 0.002 &&
    Math.abs(b.vd) < 0.02 &&
    Math.abs(b.lift - t.lift) < 0.004 &&
    Math.abs(b.vl) < 0.02
  )
}

/** Was zu zeichnen ist: Mitte, Breite und Höhe (bei Ruhehöhe h) und die Faktoren dazu */
export function shapeOf(b: Drop, h: number) {
  const grow = 1 + LIQUID.grow * Math.max(0, b.lift)
  const sx = grow * b.d
  const sy = grow * (1 - LIQUID.flatten * (b.d - 1))
  return { x: b.x, w: b.w * sx, h: h * sy, sx, sy }
}

/** Wo landet der losgelassene Tropfen? Am nächsten Platz zu der Stelle, zu der ihn sein Schwung noch trüge */
export function pickIndex(centers: number[], x: number, v: number): number {
  const aim = x + v * 0.1
  let best = 0
  for (let i = 1; i < centers.length; i++) if (Math.abs(centers[i] - aim) < Math.abs(centers[best] - aim)) best = i
  return best
}

export interface Liquid {
  /** neues Ziel; `jump` setzt ihn ohne Bewegung dorthin */
  set(t: Partial<DropTarget>, jump?: boolean): void
  readonly body: Drop | null
  readonly target: DropTarget
  stop(): void
}

/**
 * Die Schleife: rechnet je Bild weiter und ruft `draw`, bis der Tropfen ruht. Bekommt er ein neues Ziel, ohne am
 * Finger zu hängen, hebt er sich und setzt sich auf dem letzten Stück wieder (`landed` mit seiner Geschwindigkeit).
 */
export function liquid(draw: (b: Drop) => void, landed?: (v: number) => void): Liquid {
  let b: Drop | null = null
  const target: DropTarget = { x: 0, w: 0, lift: 0, held: false }
  let raf = 0
  let last = 0
  /** unterwegs zu einem neuen Ziel: Länge des Wegs */
  let travel = 0

  const frame = (now: number) => {
    raf = 0
    if (!b) return
    const dt = Math.min(1 / 30, Math.max(0, (now - last) / 1000))
    last = now
    b = advance(b, target, dt)
    if (travel && Math.abs(target.x - b.x) <= travel * LIQUID.landAt) {
      travel = 0
      target.lift = 0
      landed?.(b.v)
    }
    if (resting(b, target)) b = { ...restAt({ x: Math.max(target.lo ?? -Infinity, Math.min(target.hi ?? Infinity, target.x)), w: target.w }), lift: target.lift }
    draw(b)
    if (!resting(b, target) || travel) schedule()
  }
  const schedule = () => {
    if (raf) return
    last = performance.now()
    raf = requestAnimationFrame(frame)
  }

  return {
    set(t, jump = false) {
      const was = target.x
      const wasHeld = target.held
      Object.assign(target, t)
      if (!b || jump || still()) {
        // ohne Bewegung an die Stelle: ein Anheben unterwegs endet damit (sonst bliebe er angehoben stehen)
        if (t.lift === undefined && !target.held) target.lift = 0
        b = { ...restAt(target), lift: still() ? 0 : target.lift }
        travel = 0
        draw(b)
        return
      }
      if (target.held) travel = 0
      else if (t.x !== undefined && (wasHeld || Math.abs(t.x - was) > 1)) {
        // neues Ziel oder losgelassen: angehoben hinüber, auf dem letzten Stück setzt er sich
        const far = Math.abs(target.x - b.x)
        if (far > 4) {
          travel = far
          target.lift = 1
        } else if (wasHeld) {
          travel = 0
          target.lift = 0
          landed?.(b.v)
        }
      }
      schedule()
    },
    get body() {
      return b
    },
    target,
    stop() {
      if (raf) cancelAnimationFrame(raf)
      raf = 0
    },
  }
}

/** Lupe: so viel größer (Anteil) erscheint, was mitten unter dem angehobenen Tropfen liegt */
export const LENS = 0.16

/**
 * Vergrößerung eines Knopfs unter dem Tropfen: voll in der Mitte, weich auslaufend bis zum Rand des Tropfens (`reach`,
 * halbe Breite), mal wie weit er angehoben ist.
 */
export function lensScale(dist: number, reach: number, lift: number): number {
  if (reach <= 0 || lift <= 0) return 1
  const u = Math.max(0, 1 - Math.abs(dist) / reach)
  return 1 + LENS * Math.min(1, lift) * u * u * (3 - 2 * u)
}

/**
 * Die Leiste selbst gibt nach: Gedrückt wird sie etwas größer, über ihr Ende hinausgezogen dehnt sie sich in diese
 * Richtung (`over` px über der Mitte des äußersten Platzes, Leiste `width` breit) und wird dabei etwas flacher.
 * Gibt die Faktoren und die Seite zurück, an der sie festhält.
 */
export function frameStretch(over: number, width: number, lift: number) {
  const swell = 0.015 * Math.max(0, Math.min(1, lift))
  const pull = width > 0 ? Math.min(0.12, (Math.abs(over) / width) * 0.6) : 0
  return { sx: 1 + swell + pull, sy: 1 + swell - pull * 0.45, anchor: over > 0 ? 'left' : over < 0 ? 'right' : 'center' }
}

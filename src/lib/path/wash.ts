// Malweise der großen Rolle: Die Formen einer Landschaft (scenery.ts) werden in Schichten gelegt, die Path.svelte mit
// einem SVG-Filter wie lavierte Tusche malt (weiche, leicht unruhige Ränder; die Ferne verschwimmt stärker). Dazu
// stehen die fernen Berge höher, hinter jeder Rolle liegt eine blasse Bergkette, und Sonne oder Mond stehen vor der
// Ferne, damit gestreckte Berge sie nicht verdecken. Rein rechnend.

import type { InkClass, InkShape } from './ink'
import { f } from './ink'
import { rollRng } from './roll'

/** Schicht einer Rolle: `far` wird stark verwischt, `near` leicht, `plain` (Nebel, Himmelslichter) bleibt glatt */
export type WashKind = 'far' | 'near' | 'plain'

export interface WashShape extends InkShape {
  /** SVG-transform, wenn die Form gestreckt wird */
  t?: string
  /** eigene Deckkraft (die blasse Bergkette) */
  o?: number
}

export interface WashLayer {
  kind: WashKind
  shapes: WashShape[]
}

const FAR: ReadonlySet<InkClass> = new Set<InkClass>(['far2', 'far', 'farline', 'cloud', 'dusk', 'arch-far'])
const PLAIN: ReadonlySet<InkClass> = new Set<InkClass>(['mist', 'sun', 'moon', 'star', 'glow', 'halo'])

export function washKind(c: InkClass): WashKind {
  return FAR.has(c) ? 'far' : PLAIN.has(c) ? 'plain' : 'near'
}

/** Kleinste und größte y-Koordinate eines Pfads (End- und Kontrollpunkte, absolute und relative Befehle) */
export function pathYRange(d: string): [number, number] | null {
  const tokens = d.match(/[A-Za-z]|-?(?:\d+\.?\d*|\.\d+)(?:e[-+]?\d+)?/g) ?? []
  let x = 0
  let y = 0
  let sx = 0
  let sy = 0
  let lo = Infinity
  let hi = -Infinity
  const see = (v: number) => {
    if (v < lo) lo = v
    if (v > hi) hi = v
  }
  // Zahlen je Befehl; bei den Zahlenpaaren steht y an ungerader Stelle
  const ARGS: Record<string, number> = { M: 2, L: 2, T: 2, H: 1, V: 1, C: 6, S: 4, Q: 4, A: 7, Z: 0 }
  let cmd = ''
  let i = 0
  while (i < tokens.length) {
    const tk = tokens[i]
    if (/[A-Za-z]/.test(tk)) {
      cmd = tk
      i++
      if (cmd === 'Z' || cmd === 'z') {
        x = sx
        y = sy
      }
      continue
    }
    const up = cmd.toUpperCase()
    const n = ARGS[up]
    if (!n) {
      i++
      continue
    }
    const a = tokens.slice(i, i + n).map(Number)
    if (a.length < n || a.some((v) => Number.isNaN(v))) break
    i += n
    const rel = cmd !== up
    const bx = rel ? x : 0
    const by = rel ? y : 0
    if (up === 'H') x = bx + a[0]
    else if (up === 'V') y = by + a[0]
    else if (up === 'A') {
      x = bx + a[5]
      y = by + a[6]
    } else {
      for (let k = 1; k < n - 2; k += 2) see(by + a[k])
      x = bx + a[n - 2]
      y = by + a[n - 1]
    }
    see(y)
    if (up === 'M') {
      sx = x
      sy = y
      // weitere Paare nach M gelten als L
      cmd = rel ? 'l' : 'L'
    }
  }
  return lo === Infinity ? null : [lo, hi]
}

/** Blasse Bergkette über die ganze Breite, hinter allem: auch Stadtrollen bekommen eine Ferne */
export function distantRidge(W: number, H: number, seed: number): string {
  const r = rollRng(seed)
  let d = `M-4 ${f(H * 0.6)} L-4 ${f(H * 0.3)}`
  let x = -4
  while (x < W + 40) {
    const w = 120 + r() * 200
    const top = H * (0.12 + r() * 0.14)
    d += ` Q${f(x + w * 0.35)} ${f(top)} ${f(x + w * 0.55)} ${f(top + H * 0.02)} T${f(x + w)} ${f(H * (0.26 + r() * 0.06))}`
    x += w
  }
  return `${d} L${f(W + 4)} ${f(H * 0.6)} Z`
}

/** Höchstens so viel höher werden ferne Berge, und ihr Gipfel bleibt unter 5 % der Höhe */
const STRETCH = 1.5

/**
 * Legt die Formen einer Landschaft in Schichten zum Malen. Die Reihenfolge der Formen bleibt, nur Sonne und Mond rücken
 * hinter die fernen Schichten vor der ersten nahen; vorn kommt die blasse Bergkette dazu.
 */
export function washLayers(shapes: readonly InkShape[], W: number, H: number, seed = 1): WashLayer[] {
  const list: WashShape[] = shapes.map((s) => {
    if (s.c !== 'far' && s.c !== 'far2') return s
    const yr = pathYRange(s.d)
    if (!yr) return s
    const [top, bot] = yr
    if (bot - top < H * 0.08) return s
    const k = Math.max(1, Math.min(STRETCH, (bot - H * 0.05) / (bot - top)))
    if (k <= 1.001) return s
    return { ...s, t: `translate(0 ${f(bot)}) scale(1 ${Math.round(k * 1000) / 1000}) translate(0 ${f(-bot)})` }
  })
  const lights = list.filter((s) => s.c === 'sun' || s.c === 'moon')
  const rest = list.filter((s) => s.c !== 'sun' && s.c !== 'moon')
  const firstNear = rest.findIndex((s) => washKind(s.c) === 'near')
  let at = firstNear < 0 ? rest.length : firstNear
  while (at > 0 && washKind(rest[at - 1].c) !== 'far') at--
  const ordered: WashShape[] = [{ c: 'far2', d: distantRidge(W, H, seed), o: 0.7 }, ...rest.slice(0, at), ...lights, ...rest.slice(at)]
  const out: WashLayer[] = []
  for (const s of ordered) {
    const kind = washKind(s.c)
    const last = out[out.length - 1]
    if (last && last.kind === kind) last.shapes.push(s)
    else out.push({ kind, shapes: [s] })
  }
  return out
}

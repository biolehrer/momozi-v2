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
/** Großes Licht (Abendschein, Lichtfeld) verläuft weich wie die Ferne, statt mit scharfer Kante über der Rolle zu liegen */
function broadLight(s: WashShape, H: number): boolean {
  if (s.c !== 'halo' && s.c !== 'glow') return false
  let x0 = Infinity
  let x1 = -Infinity
  for (const sub of absoluteSubpaths(s.d))
    for (const g of sub) {
      const x = g.cmd === 'A' ? g.a[5] : g.a[g.a.length - 2]
      if (x === undefined) continue
      x0 = Math.min(x0, x)
      x1 = Math.max(x1, x)
    }
  return x1 - x0 > H * 0.5
}

export function washLayers(shapes: readonly InkShape[], W: number, H: number, seed = 1): WashLayer[] {
  const list: WashShape[] = undulate(shapes, W, H, seed).map((s) => {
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
    const kind = broadLight(s, H) ? 'far' : washKind(s.c)
    const last = out[out.length - 1]
    if (last && last.kind === kind) last.shapes.push(s)
    else out.push({ kind, shapes: [s] })
  }
  return out
}

type Seg = { cmd: string; a: number[] }

/** Zerlegt einen Pfad in Teilpfade mit absoluten Befehlen (M L C Q T S H V A Z) */
export function absoluteSubpaths(d: string): Seg[][] {
  const tokens = d.match(/[A-Za-z]|-?(?:\d+\.?\d*|\.\d+)(?:e[-+]?\d+)?/g) ?? []
  const ARGS: Record<string, number> = { M: 2, L: 2, T: 2, H: 1, V: 1, C: 6, S: 4, Q: 4, A: 7, Z: 0 }
  const subs: Seg[][] = []
  let cur: Seg[] = []
  let x = 0
  let y = 0
  let sx = 0
  let sy = 0
  let cmd = ''
  let i = 0
  while (i < tokens.length) {
    const tk = tokens[i]
    if (/[A-Za-z]/.test(tk)) {
      cmd = tk
      i++
      if (cmd === 'Z' || cmd === 'z') {
        cur.push({ cmd: 'Z', a: [] })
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
    if (up === 'H') {
      x = (rel ? x : 0) + a[0]
      cur.push({ cmd: 'L', a: [x, y] })
    } else if (up === 'V') {
      y = (rel ? y : 0) + a[0]
      cur.push({ cmd: 'L', a: [x, y] })
    } else if (up === 'A') {
      const ex = (rel ? x : 0) + a[5]
      const ey = (rel ? y : 0) + a[6]
      cur.push({ cmd: 'A', a: [a[0], a[1], a[2], a[3], a[4], ex, ey] })
      x = ex
      y = ey
    } else {
      const b = a.map((v, k) => v + (rel ? (k % 2 ? y : x) : 0))
      if (up === 'M') {
        if (cur.length) subs.push(cur)
        cur = []
        sx = b[0]
        sy = b[1]
        cmd = rel ? 'l' : 'L'
      }
      cur.push({ cmd: up, a: b })
      x = b[n - 2]
      y = b[n - 1]
    }
  }
  if (cur.length) subs.push(cur)
  return subs
}

/** Was die Welle nicht biegt: Sonne, Mond und Sterne bleiben am Himmel stehen */
const STILL = new Set(['sun', 'moon', 'star'])

/**
 * Bricht gerade Reihen: Der obere Teil der nahen Schicht wird mit einer sanften, langen Welle verbogen, so wie Häuser
 * am Hang stehen. Jeder Punkt rückt nach seiner Stelle auf der Rolle hoch oder tief, darum bleibt, was zusammengehört
 * (Dach und Wand, Fenster und Haus, Baum und Boden), beieinander. Nach unten zu den Stationen und zum Streifen hin
 * läuft die Welle aus.
 */
export function undulate(shapes: readonly WashShape[], W: number, H: number, seed: number, amp = 0.045): WashShape[] {
  const r = rollRng(seed * 7 + 3)
  const waves = [0, 1, 2].map((k) => ({ len: H * (3.2 + k * 2 + r()), ph: r() * Math.PI * 2, a: [0.55, 0.3, 0.15][k] }))
  const dyAt = (x: number) => H * amp * waves.reduce((s, w) => s + w.a * Math.sin((x / w.len) * Math.PI * 2 + w.ph), 0)
  const fade = (y: number) => {
    const t = Math.min(1, Math.max(0, (y - H * 0.5) / (H * 0.2)))
    return 1 - t * t * (3 - 2 * t)
  }
  const warp = (x: number, y: number) => f(y + dyAt(x) * fade(y))
  return shapes.map((s) => {
    // Ferne und Himmel bleiben; 'arch-far' (Wände hinterer Häuser) und 'glow' (Fenster) gehören zu nahen Dächern
    if (washKind(s.c) === 'far' ? s.c !== 'arch-far' : STILL.has(s.c)) return s
    const subs = absoluteSubpaths(s.d)
    let moved = false
    const d = subs
      .map((sub) =>
        sub
          .map((g) => {
            if (g.cmd === 'Z') return 'Z'
            if (g.cmd === 'A') {
              if (g.a[6] < H * 0.7) moved = true
              return `A${g.a.slice(0, 5).join(' ')} ${f(g.a[5])} ${warp(g.a[5], g.a[6])}`
            }
            return (
              g.cmd +
              g.a
                .map((v, k) => {
                  if (k % 2 === 0) return f(v)
                  if (v < H * 0.7) moved = true
                  return warp(g.a[k - 1], v)
                })
                .join(' ')
            )
          })
          .join(''),
      )
      .join('')
    return moved ? { ...s, d } : s
  })
}

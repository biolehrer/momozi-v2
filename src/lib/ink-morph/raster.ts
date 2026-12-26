// Flächen ohne Canvas rastern, damit die Rechnung im Web Worker und in Tests läuft: Umrisse (Linienzüge, SVG-Pfade der
// Strichdaten) werden mit genauem Flächenanteil je Pixel gefüllt (Akkumulation wie font-rs), Regel „nonzero“. Ein Pixel
// x deckt [x, x+1] ab, wie im Canvas.
import type { Pt } from './field'

/** Abbildung wie Canvas setTransform(a, b, c, d, e, f): x' = a·x + c·y + e, y' = b·x + d·y + f */
export type Matrix = [number, number, number, number, number, number]

/** sammelt Kanten und füllt sie in ein Raster S·S */
export class Coverage {
  readonly S: number
  private readonly W: number
  private readonly acc: Float32Array

  constructor(S: number) {
    this.S = S
    this.W = S + 2
    this.acc = new Float32Array(this.W * S + 4)
  }

  /** gerichtete Kante (Pixelkoordinaten); geschlossene Umrisse bestehen aus solchen Kanten */
  line(ax: number, ay: number, bx: number, by: number) {
    const S = this.S
    const W = this.W
    const a = this.acc
    const cx = (v: number) => (v < 0 ? 0 : v > S ? S : v)
    let x0 = cx(ax)
    let x1 = cx(bx)
    let y0 = ay
    let y1 = by
    if (Math.abs(y0 - y1) <= 1e-9) return
    let dir = 1
    if (y0 > y1) {
      dir = -1
      ;[x0, x1] = [x1, x0]
      ;[y0, y1] = [y1, y0]
    }
    const dxdy = (x1 - x0) / (y1 - y0)
    let x = x0
    if (y0 < 0) x -= y0 * dxdy
    const yStart = Math.max(0, Math.floor(y0))
    const yEnd = Math.min(S, Math.ceil(y1))
    for (let y = yStart; y < yEnd; y++) {
      const ls = y * W
      const dy = Math.min(y + 1, y1) - Math.max(y, y0)
      const xnext = x + dxdy * dy
      const d = dy * dir
      const lo = x < xnext ? x : xnext
      const hi = x < xnext ? xnext : x
      const lof = Math.floor(lo)
      const loi = lof
      const hic = Math.ceil(hi)
      const hii = hic
      if (hii <= loi + 1) {
        const xmf = 0.5 * (x + xnext) - lof
        a[ls + loi] += d - d * xmf
        a[ls + loi + 1] += d * xmf
      } else {
        const s = 1 / (hi - lo)
        const x0f = lo - lof
        const a0 = 0.5 * s * (1 - x0f) * (1 - x0f)
        const x1f = hi - hic + 1
        const am = 0.5 * s * x1f * x1f
        a[ls + loi] += d * a0
        if (hii === loi + 2) a[ls + loi + 1] += d * (1 - a0 - am)
        else {
          const a1 = s * (1.5 - x0f)
          a[ls + loi + 1] += d * (a1 - a0)
          for (let xi = loi + 2; xi < hii - 1; xi++) a[ls + xi] += d * s
          const a2 = a1 + (hii - loi - 3) * s
          a[ls + hii - 1] += d * (1 - a2 - am)
        }
        a[ls + hii] += d * am
      }
      x = xnext
    }
  }

  /** geschlossener Linienzug */
  polygon(q: readonly Pt[]) {
    for (let i = 0; i < q.length; i++) {
      const p = q[i]
      const r = q[(i + 1) % q.length]
      this.line(p[0], p[1], r[0], r[1])
    }
  }

  /** Deckung 0…1 je Pixel; leert die Kanten für die nächste Fläche */
  take(out = new Float32Array(this.S * this.S)): Float32Array {
    const S = this.S
    const W = this.W
    const a = this.acc
    for (let y = 0; y < S; y++) {
      let s = 0
      for (let x = 0; x < W; x++) {
        s += a[y * W + x]
        if (x < S) out[y * S + x] = Math.min(1, Math.abs(s))
      }
    }
    a.fill(0)
    return out
  }
}

/** SVG-Pfad (M L H V Q C Z, groß und klein) in geschlossene Linienzüge, Kurven in `steps` Stücken */
export function pathPolygons(d: string, m: Matrix, steps = 10): Pt[][] {
  const tok = d.match(/[A-Za-z]|-?\d*\.?\d+(?:e[-+]?\d+)?/g) ?? []
  const out: Pt[][] = []
  let cur: Pt[] = []
  let x = 0
  let y = 0
  let sx = 0
  let sy = 0
  let cmd = ''
  let i = 0
  const num = () => Number(tok[i++])
  const put = (px: number, py: number) => cur.push([m[0] * px + m[2] * py + m[4], m[1] * px + m[3] * py + m[5]])
  const close = () => {
    if (cur.length > 2) out.push(cur)
    cur = []
  }
  while (i < tok.length) {
    if (/[A-Za-z]/.test(tok[i])) cmd = tok[i++]
    const rel = cmd === cmd.toLowerCase()
    const ox = rel ? x : 0
    const oy = rel ? y : 0
    switch (cmd.toUpperCase()) {
      case 'M': {
        close()
        x = ox + num()
        y = oy + num()
        sx = x
        sy = y
        put(x, y)
        cmd = rel ? 'l' : 'L'
        break
      }
      case 'L':
        x = ox + num()
        y = oy + num()
        put(x, y)
        break
      case 'H':
        x = ox + num()
        put(x, y)
        break
      case 'V':
        y = oy + num()
        put(x, y)
        break
      case 'Q': {
        const cx = ox + num()
        const cy = oy + num()
        const ex = ox + num()
        const ey = oy + num()
        for (let k = 1; k <= steps; k++) {
          const t = k / steps
          const u = 1 - t
          put(u * u * x + 2 * u * t * cx + t * t * ex, u * u * y + 2 * u * t * cy + t * t * ey)
        }
        x = ex
        y = ey
        break
      }
      case 'C': {
        const c1x = ox + num()
        const c1y = oy + num()
        const c2x = ox + num()
        const c2y = oy + num()
        const ex = ox + num()
        const ey = oy + num()
        for (let k = 1; k <= steps; k++) {
          const t = k / steps
          const u = 1 - t
          put(
            u * u * u * x + 3 * u * u * t * c1x + 3 * u * t * t * c2x + t * t * t * ex,
            u * u * u * y + 3 * u * u * t * c1y + 3 * u * t * t * c2y + t * t * t * ey,
          )
        }
        x = ex
        y = ey
        break
      }
      case 'Z':
        x = sx
        y = sy
        close()
        break
      default:
        i++
    }
  }
  close()
  return out
}

/** Deckung eines SVG-Pfads (Strich aus den Strichdaten) */
export function fillPath(d: string, m: Matrix, S: number, cov = new Coverage(S)): Float32Array {
  for (const q of pathPolygons(d, m)) cov.polygon(q)
  return cov.take()
}

/**
 * Deckung eines Linienzugs mit runden Enden und Ecken (Breite `width`), Kante 1 px weich. Wie ein Canvas-Strich mit
 * lineCap/lineJoin „round“.
 */
export function strokeLine(pts: readonly Pt[], width: number, S: number): Float32Array {
  const out = new Float32Array(S * S)
  const r = width / 2
  const reach = r + 1
  const seg = (ax: number, ay: number, bx: number, by: number) => {
    const X0 = Math.max(0, Math.floor(Math.min(ax, bx) - reach))
    const X1 = Math.min(S - 1, Math.ceil(Math.max(ax, bx) + reach))
    const Y0 = Math.max(0, Math.floor(Math.min(ay, by) - reach))
    const Y1 = Math.min(S - 1, Math.ceil(Math.max(ay, by) + reach))
    const vx = bx - ax
    const vy = by - ay
    const l2 = vx * vx + vy * vy
    for (let y = Y0; y <= Y1; y++)
      for (let x = X0; x <= X1; x++) {
        const px = x + 0.5
        const py = y + 0.5
        let t = l2 > 0 ? ((px - ax) * vx + (py - ay) * vy) / l2 : 0
        t = t < 0 ? 0 : t > 1 ? 1 : t
        const d = Math.hypot(px - ax - vx * t, py - ay - vy * t)
        const a = Math.min(1, Math.max(0, r + 0.5 - d))
        const i = y * S + x
        if (a > out[i]) out[i] = a
      }
  }
  if (pts.length === 1) seg(pts[0][0], pts[0][1], pts[0][0], pts[0][1])
  for (let k = 1; k < pts.length; k++) seg(pts[k - 1][0], pts[k - 1][1], pts[k][0], pts[k][1])
  return out
}

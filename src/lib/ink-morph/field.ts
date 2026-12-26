// Abstandsfelder und Verschiebungsfelder auf einem quadratischen Raster (S·S Pixel, Zeile für Zeile). Ein Abstandsfeld
// (signed distance field) ist negativ in der Tinte, positiv außerhalb, in Pixeln; die Kante liegt bei 0.

const INF = 1e20

export type Field = Float32Array
export type Pt = [number, number]

/** quadrierter euklidischer Abstand, eindimensional (Felzenszwalb & Huttenlocher) */
function edt1d(grid: Float32Array, offset: number, stride: number, length: number, f: Float32Array, v: Uint16Array, z: Float32Array) {
  // ohne endliche Werte bleibt alles unendlich, nur aus Nullen bleibt alles 0 (bei einzelnen Strichen die meisten Zeilen)
  let finite = false
  let zero = true
  for (let q = 0; q < length; q++) {
    const g = grid[offset + q * stride]
    f[q] = g
    if (g < INF) finite = true
    if (g !== 0) zero = false
  }
  if (!finite || zero) return
  v[0] = 0
  z[0] = -INF
  z[1] = INF
  for (let q = 1, k = 0, s = 0; q < length; q++) {
    do {
      const r = v[k]
      s = (f[q] - f[r] + q * q - r * r) / (q - r) / 2
    } while (s <= z[k] && --k > -1)
    k++
    v[k] = q
    z[k] = s
    z[k + 1] = INF
  }
  for (let q = 0, k = 0; q < length; q++) {
    while (z[k + 1] < q) k++
    const r = v[k]
    const qr = q - r
    grid[offset + q * stride] = f[r] + qr * qr
  }
}

function edt(grid: Float32Array, w: number, h: number, tmp: { f: Float32Array; v: Uint16Array; z: Float32Array }) {
  for (let x = 0; x < w; x++) edt1d(grid, x, w, h, tmp.f, tmp.v, tmp.z)
  for (let y = 0; y < h; y++) edt1d(grid, y * w, 1, w, tmp.f, tmp.v, tmp.z)
}

/**
 * Abstandsfeld aus Deckung (0…1 je Pixel). Kantenpixel zählen mit ihrem Anteil (wie Mapbox tiny-sdf), damit die Kante
 * weich bleibt.
 */
export function sdf(alpha: ArrayLike<number>, S: number): Field {
  const n = S * S
  const outer = new Float32Array(n)
  const inner = new Float32Array(n)
  for (let i = 0; i < n; i++) {
    const a = alpha[i]
    if (a >= 0.999) {
      outer[i] = 0
      inner[i] = INF
    } else if (a <= 0.001) {
      outer[i] = INF
      inner[i] = 0
    } else {
      const d = 0.5 - a
      outer[i] = d > 0 ? d * d : 0
      inner[i] = d < 0 ? d * d : 0
    }
  }
  const tmp = { f: new Float32Array(S), v: new Uint16Array(S), z: new Float32Array(S + 1) }
  edt(outer, S, S, tmp)
  edt(inner, S, S, tmp)
  const out = new Float32Array(n)
  for (let i = 0; i < n; i++) out[i] = Math.sqrt(outer[i]) - Math.sqrt(inner[i])
  return out
}

/** Deckung aus einem Abstandsfeld (Kante 1 px weich) */
export function coverOf(f: Field, out = new Float32Array(f.length)): Float32Array {
  for (let i = 0; i < f.length; i++) out[i] = Math.min(1, Math.max(0, 0.5 - f[i]))
  return out
}

/** bilinear aus einem Feld (w·h) lesen; außerhalb: Randwert plus Abstand zum Rand */
export function sample(f: ArrayLike<number>, w: number, h: number, x: number, y: number): number {
  if (x < 0 || y < 0 || x > w - 1 || y > h - 1) {
    const cx = x < 0 ? 0 : x > w - 1 ? w - 1 : x
    const cy = y < 0 ? 0 : y > h - 1 ? h - 1 : y
    return sample(f, w, h, cx, cy) + Math.hypot(x - cx, y - cy)
  }
  const x0 = Math.floor(x)
  const y0 = Math.floor(y)
  const x1 = Math.min(w - 1, x0 + 1)
  const y1 = Math.min(h - 1, y0 + 1)
  const fx = x - x0
  const fy = y - y0
  const a = f[y0 * w + x0]
  const b = f[y0 * w + x1]
  const c = f[y1 * w + x0]
  const d = f[y1 * w + x1]
  return (a + (b - a) * fx) * (1 - fy) + (c + (d - c) * fx) * fy
}

/** bilinear lesen, Koordinaten auf das Raster begrenzt (ohne Abstandszuschlag) */
export function sampleClamped(f: ArrayLike<number>, S: number, x: number, y: number): number {
  const X = Math.max(0, Math.min(S - 1.001, x))
  const Y = Math.max(0, Math.min(S - 1.001, y))
  const x0 = Math.floor(X)
  const y0 = Math.floor(Y)
  const fx = X - x0
  const fy = Y - y0
  const i = y0 * S + x0
  return (f[i] * (1 - fx) + f[i + 1] * fx) * (1 - fy) + (f[i + S] * (1 - fx) + f[i + S + 1] * fx) * fy
}

/** Wert am nächsten Pixel (begrenzt) */
export function nearest(f: ArrayLike<number>, S: number, x: number, y: number): number {
  const X = Math.max(0, Math.min(S - 1, Math.round(x)))
  const Y = Math.max(0, Math.min(S - 1, Math.round(y)))
  return f[Y * S + X]
}

/** Verschiebungsfeld auf einem groben Gitter g·g */
export interface Warp {
  g: number
  vx: Float32Array
  vy: Float32Array
}

/** Verschiebung an Pixel (x, y) */
export function warpAt(r: Warp, S: number, x: number, y: number): Pt {
  const cell = S / r.g
  const gx = (x + 0.5) / cell - 0.5
  const gy = (y + 0.5) / cell - 0.5
  return [sample(r.vx, r.g, r.g, gx, gy), sample(r.vy, r.g, r.g, gx, gy)]
}

/**
 * Verschiebungsfeld: zu jedem Punkt der Druckform der passende Punkt der geschriebenen Form (x + v). Gefunden wie bei
 * der „Demons“-Registrierung medizinischer Bilder: Die Abstandsfelder schieben sich Schritt für Schritt aufeinander zu,
 * das Feld wird nach jedem Schritt geglättet. Erst grob, dann fein.
 */
export function register(
  dW: Field,
  dP: Field,
  S: number,
  { levels = [16, 32, 64], iters = 40, band = 0.12, sigma = 1.2 }: { levels?: number[]; iters?: number; band?: number; sigma?: number } = {},
): Warp {
  let g = levels[0]
  let vx = new Float32Array(g * g)
  let vy = new Float32Array(g * g)
  const bandPx = band * S
  for (const G of levels) {
    if (G !== g) {
      const nx = new Float32Array(G * G)
      const ny = new Float32Array(G * G)
      for (let j = 0; j < G; j++)
        for (let i = 0; i < G; i++) {
          const sx = ((i + 0.5) / G) * g - 0.5
          const sy = ((j + 0.5) / G) * g - 0.5
          nx[j * G + i] = sample(vx, g, g, sx, sy)
          ny[j * G + i] = sample(vy, g, g, sx, sy)
        }
      vx = nx
      vy = ny
      g = G
    }
    const cell = S / g
    const tx = new Float32Array(g * g)
    const ty = new Float32Array(g * g)
    for (let it = 0; it < iters; it++) {
      for (let j = 0; j < g; j++)
        for (let i = 0; i < g; i++) {
          const k = j * g + i
          const px = (i + 0.5) * cell - 0.5
          const py = (j + 0.5) * cell - 0.5
          const b = sample(dP, S, S, px, py)
          const qx = px + vx[k]
          const qy = py + vy[k]
          const a = sample(dW, S, S, qx, qy)
          if (Math.min(Math.abs(a), Math.abs(b)) > bandPx) continue
          const e = 0.75 * cell
          const gx = (sample(dW, S, S, qx + e, qy) - sample(dW, S, S, qx - e, qy)) / (2 * e)
          const gy = (sample(dW, S, S, qx, qy + e) - sample(dW, S, S, qx, qy - e)) / (2 * e)
          const diff = a - b
          const den = gx * gx + gy * gy + (diff * diff) / (cell * cell)
          if (den < 1e-6) continue
          vx[k] -= (diff * gx) / den
          vy[k] -= (diff * gy) / den
        }
      blur(vx, g, sigma, tx)
      blur(vy, g, sigma, ty)
    }
  }
  return { g, vx, vy }
}

/** Gauß ungefähr über zweimal Kastenfilter (Radius aus sigma), an Ort und Stelle */
function blur(f: Float32Array, g: number, sigma: number, tmp: Float32Array) {
  const r = Math.max(1, Math.round(sigma))
  for (let pass = 0; pass < 2; pass++) {
    for (let j = 0; j < g; j++)
      for (let i = 0; i < g; i++) {
        let s = 0
        let n = 0
        for (let d = -r; d <= r; d++) {
          const ii = i + d
          if (ii >= 0 && ii < g) {
            s += f[j * g + ii]
            n++
          }
        }
        tmp[j * g + i] = s / n
      }
    for (let j = 0; j < g; j++)
      for (let i = 0; i < g; i++) {
        let s = 0
        let n = 0
        for (let d = -r; d <= r; d++) {
          const jj = j + d
          if (jj >= 0 && jj < g) {
            s += tmp[jj * g + i]
            n++
          }
        }
        f[j * g + i] = s / n
      }
  }
}

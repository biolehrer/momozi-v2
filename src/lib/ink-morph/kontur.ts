// Morph je Strich als Umriss: Der Umriss jedes geschriebenen Strichs und der seines Stücks der Druckform werden an
// Anfang und Ende des Strichs in zwei Seiten geteilt, jede mit N Punkten; Punkt i wandert zu Punkt i. Alle Umrisse
// zusammen werden zu einer Fläche gefüllt. So verformt sich jeder Strich in sich, nichts wird überblendet.
import { coverOf, nearest, register, sampleClamped, sdf, warpAt, type Field, type Pt, type Warp } from './field'
import { pathLength, polyArea, resampleOpen } from './lines'
import { Coverage, strokeLine } from './raster'

/** Punkte je Seite eines Umrisses */
export const SIDE_N = 96

/** Daten eines Strichs, wie prepare.ts sie liefert */
export interface StrokeIn {
  /** Abstandsfeld des geschriebenen Strichs */
  dW: Field
  /** Abstandsfeld seines Teils der Druckform aus der Zuordnung über die Skelette */
  dP: Field
  /** Mittellinien, geschrieben und gedruckt (gleich viele Punkte) */
  wp: Pt[]
  pp: Pt[]
}

export interface Side {
  A: Pt[]
  B: Pt[]
}

export interface StrokeShape {
  w: Side
  p: Side
  /** Schwerpunkte beider Umrisse */
  cw: Pt
  cp: Pt
  /** ohne Gegenstück in der Druckform (zieht sich zu einem Punkt zusammen) */
  collapsed: boolean
}

/** Umrisse einer Deckung (Marching Squares bei 0,5): geschlossene Linienzüge in Pixelkoordinaten */
export function contours(a: Float32Array, S: number, thr = 0.5): Pt[][] {
  const W = S + 2
  const at = (x: number, y: number) => (x < 1 || y < 1 || x > S || y > S ? 0 : a[(y - 1) * S + (x - 1)])
  const pos = new Map<number, Pt>()
  const adj = new Map<number, number[]>()
  const key = (kind: number, x: number, y: number) => (y * W + x) * 2 + kind
  const pt = (kind: number, x: number, y: number) => {
    const k = key(kind, x, y)
    if (!pos.has(k)) {
      const a0 = at(x, y)
      const a1 = kind ? at(x, y + 1) : at(x + 1, y)
      const t = Math.min(1, Math.max(0, (thr - a0) / (a1 - a0 || 1e-9)))
      pos.set(k, kind ? [x - 0.5, y + t - 0.5] : [x + t - 0.5, y - 0.5])
    }
    return k
  }
  const link = (u: number, v: number) => {
    ;(adj.get(u) ?? adj.set(u, []).get(u)!).push(v)
    ;(adj.get(v) ?? adj.set(v, []).get(v)!).push(u)
  }
  for (let y = 0; y < W - 1; y++)
    for (let x = 0; x < W - 1; x++) {
      const tl = at(x, y) >= thr
      const tr = at(x + 1, y) >= thr
      const br = at(x + 1, y + 1) >= thr
      const bl = at(x, y + 1) >= thr
      const cs = (tl ? 8 : 0) | (tr ? 4 : 0) | (br ? 2 : 0) | (bl ? 1 : 0)
      if (cs === 0 || cs === 15) continue
      const T = () => pt(0, x, y)
      const B = () => pt(0, x, y + 1)
      const L = () => pt(1, x, y)
      const R = () => pt(1, x + 1, y)
      const mid = (at(x, y) + at(x + 1, y) + at(x + 1, y + 1) + at(x, y + 1)) / 4 >= thr
      switch (cs) {
        case 1:
        case 14:
          link(L(), B())
          break
        case 2:
        case 13:
          link(B(), R())
          break
        case 3:
        case 12:
          link(L(), R())
          break
        case 4:
        case 11:
          link(T(), R())
          break
        case 6:
        case 9:
          link(T(), B())
          break
        case 7:
        case 8:
          link(L(), T())
          break
        case 5:
          if (mid) {
            link(L(), T())
            link(B(), R())
          } else {
            link(T(), R())
            link(L(), B())
          }
          break
        case 10:
          if (mid) {
            link(T(), R())
            link(L(), B())
          } else {
            link(L(), T())
            link(B(), R())
          }
          break
      }
    }
  const seen = new Set<number>()
  const loops: Pt[][] = []
  for (const s of adj.keys()) {
    if (seen.has(s)) continue
    const loop: Pt[] = []
    let prev = -1
    let cur: number | undefined = s
    while (cur !== undefined && !seen.has(cur)) {
      seen.add(cur)
      loop.push(pos.get(cur)!)
      const n: number[] = adj.get(cur)!
      const nx: number = n[0] !== prev ? n[0] : n[1]
      prev = cur
      cur = nx
    }
    if (loop.length > 2) loops.push(loop)
  }
  return loops
}

/**
 * Umriss eines Strichs als zwei Seiten (Anfang → Ende, Ende → Anfang) mit je n Punkten. Anfang und Ende: der
 * Umrisspunkt, der an dem Ende der Mittellinie C am weitesten hinausragt.
 */
export function strokeSides(alpha: Float32Array, S: number, C: readonly Pt[], n: number): Side | null {
  const loops = contours(alpha, S)
  if (!loops.length) return null
  let q = loops.reduce((x, y) => (Math.abs(polyArea(y)) > Math.abs(polyArea(x)) ? y : x))
  if (polyArea(q) < 0) q = q.slice().reverse()
  const K = C.length
  const anchor = (k0: number, k1: number) => {
    const e = C[k0]
    const d = C[k1]
    let tx = e[0] - d[0]
    let ty = e[1] - d[1]
    const l = Math.hypot(tx, ty) || 1
    tx /= l
    ty /= l
    // nur Umrisspunkte nahe dem Ende zählen (sonst gewinnt bei einem Haken, der zurückläuft, der Anfang des Strichs)
    let bi = 0
    let bv = -Infinity
    let ni = 0
    let nd = Infinity
    q.forEach((p, i) => {
      const dd = Math.hypot(p[0] - e[0], p[1] - e[1])
      if (dd < nd) {
        nd = dd
        ni = i
      }
    })
    const R = nd + (10 * S) / 256
    q.forEach((p, i) => {
      const dx = p[0] - e[0]
      const dy = p[1] - e[1]
      if (Math.hypot(dx, dy) > R) return
      const v = dx * tx + dy * ty - 0.7 * Math.abs(-dx * ty + dy * tx)
      if (v > bv) {
        bv = v
        bi = i
      }
    })
    return bv > -Infinity ? bi : ni
  }
  const a0 = anchor(0, Math.min(K - 1, 4))
  const a1 = anchor(K - 1, Math.max(0, K - 5))
  const chain = (i: number, j: number) => {
    const o: Pt[] = []
    for (let k = i; ; k = (k + 1) % q.length) {
      o.push(q[k])
      if (k === j) break
    }
    return o
  }
  const A = chain(a0, a1)
  const B = chain(a1, a0)
  if (A.length < 2 || B.length < 2) return null
  return { A: resampleOpen(A, n), B: resampleOpen(B, n) }
}

/** Zahl der Tintenstücke (≥ 4 Pixel, 8er-Nachbarschaft) eines Abstandsfelds */
export function inkParts(f: Field, S: number): number {
  const n = S * S
  const seen = new Uint8Array(n)
  const st: number[] = []
  let comps = 0
  for (let i0 = 0; i0 < n; i0++) {
    if (f[i0] >= 0 || seen[i0]) continue
    seen[i0] = 1
    st.push(i0)
    let sz = 0
    while (st.length) {
      const i = st.pop()!
      sz++
      const x = i % S
      const y = (i / S) | 0
      for (let dy = -1; dy <= 1; dy++)
        for (let dx = -1; dx <= 1; dx++) {
          const X = x + dx
          const Y = y + dy
          if (X < 0 || Y < 0 || X >= S || Y >= S) continue
          const j = Y * S + X
          if (f[j] < 0 && !seen[j]) {
            seen[j] = 1
            st.push(j)
          }
        }
    }
    if (sz >= 4) comps++
  }
  return comps
}

/**
 * Druckform über die feine Registrierung des ganzen Zeichens je Strich: jeder Pixel der Druckform geht an den Strich,
 * dessen Tinte nach der Verschiebung dort liegt. lab: Strich je Pixel (−1 außerhalb), val: Abstandswert je Strich.
 */
function regLabel(dW: Field, dP: Field, strokes: readonly StrokeIn[], S: number) {
  const n = strokes.length
  const r: Warp = register(dW, dP, S, { levels: [16, 32, 64], sigma: 1.2 })
  const lab = new Int16Array(S * S).fill(-1)
  const val = strokes.map(() => new Float32Array(S * S))
  for (let i = 0; i < S * S; i++) {
    const x = i % S
    const y = (i - x) / S
    const [vx, vy] = warpAt(r, S, x, y)
    let bs = -1
    let bv = Infinity
    for (let s = 0; s < n; s++) {
      const v = sampleClamped(strokes[s].dW, S, x + vx, y + vy)
      val[s][i] = v
      if (v < bv) {
        bv = v
        bs = s
      }
    }
    if (dP[i] < 0.5) lab[i] = bs
  }
  // kein Strich geht leer aus: bekommt einer über die Registrierung kaum Tinte, erhält er seinen Teil aus der Zuordnung
  // über die Skelette
  const area = new Float32Array(n)
  const own = new Float32Array(n)
  for (let i = 0; i < S * S; i++) {
    if (lab[i] >= 0) area[lab[i]]++
    for (let s = 0; s < n; s++) if (strokes[s].dP[i] < 0) own[s]++
  }
  for (let s = 0; s < n; s++)
    if (own[s] > 0 && area[s] < 0.5 * own[s])
      for (let i = 0; i < S * S; i++)
        if (strokes[s].dP[i] < 0) {
          lab[i] = s
          val[s][i] = Math.min(val[s][i], -1)
        }
  return { lab, val, reg: r }
}

/**
 * Abgetrennte Krümel eines Stücks (nur die größte Schleife wird Umriss) gehen an das Nachbarstück, an dem sie am längsten
 * anliegen; sonst tauchten sie erst am Ende als Spitze auf.
 */
export function adoptOrphans(P: Float32Array[], S: number) {
  const n = P.length
  const comp = new Int32Array(S * S)
  const st: number[] = []
  const N8 = [
    [1, 0],
    [-1, 0],
    [0, 1],
    [0, -1],
    [1, 1],
    [-1, -1],
    [1, -1],
    [-1, 1],
  ]
  for (let s = 0; s < n; s++) {
    comp.fill(0)
    const sizes = [0]
    for (let i0 = 0; i0 < S * S; i0++) {
      if (P[s][i0] <= 0.5 || comp[i0]) continue
      const id = sizes.length
      let sz = 0
      comp[i0] = id
      st.push(i0)
      while (st.length) {
        const i = st.pop()!
        sz++
        const x = i % S
        const y = (i / S) | 0
        for (const [dx, dy] of N8) {
          const X = x + dx
          const Y = y + dy
          if (X < 0 || Y < 0 || X >= S || Y >= S) continue
          const j = Y * S + X
          if (P[s][j] > 0.5 && !comp[j]) {
            comp[j] = id
            st.push(j)
          }
        }
      }
      sizes.push(sz)
    }
    if (sizes.length <= 2) continue
    let big = 1
    for (let k = 2; k < sizes.length; k++) if (sizes[k] > sizes[big]) big = k
    for (let k = 1; k < sizes.length; k++) {
      if (k === big) continue
      const touch = new Float32Array(n)
      for (let i = 0; i < S * S; i++) {
        if (comp[i] !== k) continue
        const x = i % S
        const y = (i / S) | 0
        for (let dy = -1; dy <= 1; dy++)
          for (let dx = -1; dx <= 1; dx++) {
            const X = x + dx
            const Y = y + dy
            if (X < 0 || Y < 0 || X >= S || Y >= S) continue
            const j = Y * S + X
            for (let t = 0; t < n; t++) if (t !== s && P[t][j] > 0.5) touch[t]++
          }
      }
      let bt = -1
      for (let t = 0; t < n; t++) if (touch[t] > 0 && (bt < 0 || touch[t] > touch[bt])) bt = t
      if (bt < 0) continue
      for (let i = 0; i < S * S; i++)
        if (comp[i] === k) {
          P[bt][i] = Math.max(P[bt][i], P[s][i])
          P[s][i] = 0
        }
      // weiche Randpixel des Krümels mitnehmen
      for (let i = 0; i < S * S; i++)
        if (P[s][i] > 0 && P[s][i] <= 0.5) {
          const x = i % S
          const y = (i / S) | 0
          let near = false
          for (let dy = -1; dy <= 1 && !near; dy++)
            for (let dx = -1; dx <= 1; dx++) {
              const X = x + dx
              const Y = y + dy
              if (X >= 0 && Y >= 0 && X < S && Y < S && comp[Y * S + X] === k) {
                near = true
                break
              }
            }
          if (near) P[bt][i] = Math.max(P[bt][i], P[s][i])
        }
    }
  }
}

const centroidOf = (side: Side): Pt => {
  let x = 0
  let y = 0
  let n = 0
  for (const q of side.A.concat(side.B)) {
    x += q[0]
    y += q[1]
    n++
  }
  return [x / n, y / n]
}

/**
 * Umrisse je Strich. pick 0: Druckform nach der getragenen Mittellinie aufteilen; pick 1: je Strich die Linie wählen
 * (getragen, Skelett, geschrieben), die dem geschriebenen Strich am ähnlichsten ist.
 */
export function shapes(dW: Field, dP: Field, strokes: readonly StrokeIn[], S: number, pick: 0 | 1): (StrokeShape | null)[] {
  const n = strokes.length
  const cl = (v: number) => Math.min(1, Math.max(0, v))
  const { lab, val, reg } = regLabel(dW, dP, strokes, S)
  const labReg = lab.slice()
  const lineOf = (b: StrokeIn) =>
    b.wp.map(([x, y]): Pt => {
      let px = x
      let py = y
      for (let i = 0; i < 12; i++) {
        const [vx, vy] = warpAt(reg, S, px, py)
        px = x - vx
        py = y - vy
      }
      return [px, py]
    })
  const inkFrac = (L: readonly Pt[]) => L.filter(([u, v]) => nearest(dP, S, u, v) < 0).length / L.length
  // Ähnlichkeit zum geschriebenen Strich: in der Tinte, ähnlich lang, ähnliche Richtung, ähnliche Lage
  const cost = (L: readonly Pt[], W: readonly Pt[]) => {
    const lw = Math.max(pathLength(W), 1)
    const lr = Math.abs(Math.log(Math.max(pathLength(L), 1) / lw))
    const aw = Math.atan2(W[W.length - 1][1] - W[0][1], W[W.length - 1][0] - W[0][0])
    const al = Math.atan2(L[L.length - 1][1] - L[0][1], L[L.length - 1][0] - L[0][0])
    let da = Math.abs(aw - al)
    if (da > Math.PI) da = 2 * Math.PI - da
    const mw = W[W.length >> 1]
    const ml = L[L.length >> 1]
    const dm = Math.hypot(mw[0] - ml[0], mw[1] - ml[1]) / S
    return lr + (lw > (12 * S) / 256 ? da / 0.6 : 0) + 2 * (1 - inkFrac(L)) + dm / 0.12
  }
  // Tinte nach der nächsten getragenen Mittellinie zuordnen: die Linien laufen durch Kreuzungen hindurch weiter, so
  // bleibt ein Strich hinter einer Kreuzung bei sich (戈 in 我), auch wo die Registrierung Pixel vertauscht
  const lines = strokes.map((b) => {
    const L1 = lineOf(b)
    if (!pick) return L1
    const cand: [Pt[], number][] = [
      [L1, cost(L1, b.wp)],
      [b.pp, cost(b.pp, b.wp) + 0.15],
      [b.wp, cost(b.wp, b.wp) + 0.6],
    ]
    cand.sort((x, y) => x[1] - y[1])
    return cand[0][0]
  })
  const hw: number[] = []
  const dist = lines.map((L) => {
    const dd = L.map(([u, v]) => Math.max(0, -nearest(dP, S, u, v))).sort((x, y) => x - y)
    hw.push(dd[dd.length >> 1])
    return sdf(strokeLine(L, 1.5, S), S)
  })
  for (let i = 0; i < S * S; i++) {
    if (dP[i] >= 0.5) continue
    let bs = 0
    let bv = Infinity
    for (let s = 0; s < n; s++)
      if (dist[s][i] < bv) {
        bv = dist[s][i]
        bs = s
      }
    lab[i] = bs
    // Kreuzung: liegt das Pixel auch im Kern eines anderen Strichs, gehört es beiden
    for (let s = 0; s < n; s++) val[s][i] = s === bs ? -1 : dist[s][i] < hw[s] + 0.5 ? -1 : 1
  }
  const area = new Float32Array(n)
  const own = new Float32Array(n)
  for (let i = 0; i < S * S; i++) {
    if (lab[i] >= 0) area[lab[i]]++
    for (let s = 0; s < n; s++) if (strokes[s].dP[i] < 0) own[s]++
  }
  const thr = 20 * (S / 256) ** 2
  const ownLine = new Set<number>()
  for (let s = 0; s < n; s++)
    if (area[s] < thr && own[s] < thr) {
      // weder getragene Linie noch Skelett treffen eigene Tinte (Druckschrift legt den Strich mit einem Nachbarn zusammen,
      // 除 unten links in Song): zuerst, was die feine Registrierung ihm gibt, sonst die Tinte nächst seiner Linie
      let rn = 0
      for (let i = 0; i < S * S; i++) if (dP[i] < 0 && labReg[i] === s) rn++
      if (rn >= thr) {
        for (let i = 0; i < S * S; i++) if (dP[i] < 0 && labReg[i] === s) val[s][i] = -1
      } else {
        let dmin = Infinity
        for (let i = 0; i < S * S; i++) if (dP[i] < 0) dmin = Math.min(dmin, dist[s][i])
        const r = dmin + (Math.max(3, 2 * hw[s]) * S) / 256
        for (let i = 0; i < S * S; i++) if (dP[i] < 0 && dist[s][i] < r) val[s][i] = -1
      }
      ownLine.add(s)
    }
  // getragene Linie verlaufen (kaum Tinte, auch gemessen an Länge × Breite der Linie): Teil aus den Skeletten nehmen
  const expect = (s: number) => pathLength(lines[s]) * 2 * Math.max(hw[s], 2)
  for (let s = 0; s < n; s++)
    if (own[s] >= thr && area[s] < Math.max(thr, 0.15 * own[s]) && area[s] < 0.3 * expect(s)) {
      for (let i = 0; i < S * S; i++)
        if (strokes[s].dP[i] < 0) {
          lab[i] = s
          for (let t = 0; t < n; t++) val[t][i] = t === s ? -1 : 1
        }
      ownLine.add(s)
    }
  // ein Stück reicht etwas in die Nachbartinte hinein: Nachbarstücke überlappen an ihrer Naht, damit sich dort
  // unterwegs keine helle Fuge öffnet
  const grow = (2.5 * S) / 256
  const P = strokes.map((_, s) => {
    const m = new Float32Array(S * S)
    for (let i = 0; i < S * S; i++) if (lab[i] === s || (lab[i] >= 0 && val[s][i] < 0.5)) m[i] = 1
    const d = sdf(m, S)
    const a = new Float32Array(S * S)
    for (let i = 0; i < S * S; i++) if (d[i] < grow) a[i] = cl(0.5 - dP[i])
    return a
  })
  adoptOrphans(P, S)
  return strokes.map((b, s) => {
    const w = strokeSides(coverOf(b.dW), S, b.wp, SIDE_N)
    if (!w) return null
    const q = strokeSides(P[s], S, ownLine.has(s) ? b.pp : lines[s], SIDE_N)
    if (!q) {
      const m = b.pp[b.pp.length >> 1]
      const p = { A: w.A.map((): Pt => [m[0], m[1]]), B: w.B.map((): Pt => [m[0], m[1]]) }
      return { w, p, cw: centroidOf(w), cp: centroidOf(p), collapsed: true }
    }
    return { w, p: q, cw: centroidOf(w), cp: centroidOf(q), collapsed: false }
  })
}

/** Verlauf von Lage (g, federt) und Form (gs, ohne Überschwingen) zur Zeit */
export interface Timing {
  g: number
  gs: number
}

/**
 * Abstandsfeld des Morphs: alle Strich-Umrisse zwischen geschriebener und gedruckter Form, unterwegs geglättet und an
 * Berührungen geschlossen. cov: wiederverwendbares Raster.
 */
export function shapeField(list: readonly (StrokeShape | null)[], { g, gs }: Timing, S: number, cov = new Coverage(S)): Field {
  const gc = Math.min(1, Math.max(0, gs))
  // Taubin-Glätten (schrumpft nicht): Ecken der einen Form, die auf glatte Stellen der anderen treffen, stechen sonst
  // als Zacken heraus
  const wt = 4 * gc * (1 - gc)
  for (const k of list) {
    if (!k) continue
    // Lage (Schwerpunkt) federt, Form läuft ohne Überschwingen mit
    const ox = (k.cp[0] - k.cw[0]) * (g - gs)
    const oy = (k.cp[1] - k.cw[1]) * (g - gs)
    const lerp = (P: Pt[], Q: Pt[]) => P.map((a, i): Pt => [a[0] + (Q[i][0] - a[0]) * gs + ox, a[1] + (Q[i][1] - a[1]) * gs + oy])
    const A = lerp(k.w.A, k.p.A)
    const B = lerp(k.w.B, k.p.B)
    let Q = A.concat(B.slice(1, -1))
    if (wt > 0.01)
      for (let it = 0; it < 2; it++)
        for (const f of [0.5 * wt, -0.53 * wt]) {
          const m = Q.length
          Q = Q.map((q, i): Pt => {
            const a = Q[(i + m - 1) % m]
            const b = Q[(i + 1) % m]
            return [q[0] + f * ((a[0] + b[0]) / 2 - q[0]), q[1] + f * ((a[1] + b[1]) / 2 - q[1])]
          })
        }
    cov.polygon(Q)
  }
  const field = sdf(cov.take(), S)
  // schließen: wo sich zwei Striche berühren, laufen ihre Umrisse nicht ganz gleich, dazwischen blitzen sonst Haarspalten
  const r = 1.5 * (S / 156) * Math.min(1, 6 * gc * (1 - gc))
  if (r > 0.05) {
    const dil = new Float32Array(S * S)
    for (let i = 0; i < field.length; i++) dil[i] = Math.min(1, Math.max(0, 0.5 - (field[i] - r)))
    const e = sdf(dil, S)
    for (let i = 0; i < field.length; i++) field[i] = Math.min(field[i], e[i] + r)
  }
  return field
}

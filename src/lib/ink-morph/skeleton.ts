// Welcher Teil der Druckform zu welchem geschriebenen Strich gehört, über die Mittellinien: Das Skelett der Druckform
// wird in Äste zerlegt, die Mittellinien der Striche (aus den Strichdaten) beanspruchen sie per optimalem Transport
// (Sinkhorn), so zählt die Länge eines Strichs, nicht seine Dicke (Song: dünne Waagerechte, dicke Senkrechte).
import type { Pt } from './field'

/** Skelett einer Maske (Zhang-Suen) */
export function thin(mask: Uint8Array, w: number, h: number): Uint8Array {
  const m = mask.slice()
  const del: number[] = []
  let changed = true
  const P = (x: number, y: number) => (x < 0 || y < 0 || x >= w || y >= h ? 0 : m[y * w + x])
  while (changed) {
    changed = false
    for (let step = 0; step < 2; step++) {
      del.length = 0
      for (let y = 0; y < h; y++)
        for (let x = 0; x < w; x++) {
          if (!m[y * w + x]) continue
          const p2 = P(x, y - 1)
          const p3 = P(x + 1, y - 1)
          const p4 = P(x + 1, y)
          const p5 = P(x + 1, y + 1)
          const p6 = P(x, y + 1)
          const p7 = P(x - 1, y + 1)
          const p8 = P(x - 1, y)
          const p9 = P(x - 1, y - 1)
          const B = p2 + p3 + p4 + p5 + p6 + p7 + p8 + p9
          if (B < 2 || B > 6) continue
          const seq = [p2, p3, p4, p5, p6, p7, p8, p9, p2]
          let A = 0
          for (let i = 0; i < 8; i++) if (!seq[i] && seq[i + 1]) A++
          if (A !== 1) continue
          if (step === 0 ? p2 * p4 * p6 || p4 * p6 * p8 : p2 * p4 * p8 || p2 * p6 * p8) continue
          del.push(y * w + x)
        }
      for (const i of del) m[i] = 0
      if (del.length) changed = true
    }
  }
  return m
}

const NB8 = [
  [1, 0],
  [-1, 0],
  [0, 1],
  [0, -1],
  [1, 1],
  [1, -1],
  [-1, 1],
  [-1, -1],
] as const

/** Abstand innerhalb der Maske von den Startpixeln (Chamfer 1/√2, Eimer-Warteschlange) */
function geodesic(start: readonly number[], mask: Uint8Array, w: number, h: number): Float32Array {
  const d = new Float32Array(w * h).fill(Infinity)
  if (!start.length) return d
  const buckets: number[][] = []
  const push = (i: number, v: number) => {
    const k = Math.round(v * 2)
    ;(buckets[k] ??= []).push(i)
  }
  for (const i of start) {
    d[i] = 0
    push(i, 0)
  }
  const nb = [
    [1, 0, 1],
    [-1, 0, 1],
    [0, 1, 1],
    [0, -1, 1],
    [1, 1, Math.SQRT2],
    [1, -1, Math.SQRT2],
    [-1, 1, Math.SQRT2],
    [-1, -1, Math.SQRT2],
  ] as const
  for (let k = 0; k < buckets.length; k++) {
    const list = buckets[k]
    if (!list) continue
    for (let q = 0; q < list.length; q++) {
      const i = list[q]
      const di = d[i]
      if (Math.round(di * 2) !== k) continue
      const x = i % w
      const y = (i - x) / w
      for (const [dx, dy, c] of nb) {
        const X = x + dx
        const Y = y + dy
        if (X < 0 || Y < 0 || X >= w || Y >= h) continue
        const r = Y * w + X
        if (!mask[r]) continue
        const nd = di + c
        if (nd < d[r] - 1e-6) {
          d[r] = nd
          push(r, nd)
        }
      }
    }
  }
  return d
}

/** ungarische Methode: zu jeder Zeile die Spalte, Summe der Kosten minimal (quadratische Matrix) */
export function hungarian(a: number[][]): number[] {
  const n = a.length
  const u = new Float64Array(n + 1)
  const v = new Float64Array(n + 1)
  const p = new Int32Array(n + 1)
  const way = new Int32Array(n + 1)
  for (let i = 1; i <= n; i++) {
    p[0] = i
    let j0 = 0
    const minv = new Float64Array(n + 1).fill(Infinity)
    const used = new Uint8Array(n + 1)
    do {
      used[j0] = 1
      const i0 = p[j0]
      let delta = Infinity
      let j1 = 0
      for (let j = 1; j <= n; j++)
        if (!used[j]) {
          const cur = a[i0 - 1][j - 1] - u[i0] - v[j]
          if (cur < minv[j]) {
            minv[j] = cur
            way[j] = j0
          }
          if (minv[j] < delta) {
            delta = minv[j]
            j1 = j
          }
        }
      for (let j = 0; j <= n; j++)
        if (used[j]) {
          u[p[j]] += delta
          v[j] -= delta
        } else minv[j] -= delta
      j0 = j1
    } while (p[j0] !== 0)
    do {
      const j1 = way[j0]
      p[j0] = p[j1]
      j0 = j1
    } while (j0)
  }
  const res = new Array<number>(n)
  for (let j = 1; j <= n; j++) if (p[j]) res[p[j] - 1] = j - 1
  return res
}

interface Seg {
  px: number[]
  label: number
  acc: Float64Array
  nodes: number[]
}

/**
 * Teile der Druckform je Strich. medians: Mittellinien der Striche in Pixeln, print: Deckung der Druckform,
 * strokeAlphas: Deckung je Strich (wer sich berührt, bildet eine Gruppe). Ergebnis: Deckung je Strich (Pixel der
 * Druckform, deren nächster Ast auf dem Weg durch die Tinte dem Strich gehört) und seine Skelettpixel (seeds).
 */
export function assignByMedians(
  medians: readonly (readonly Pt[])[],
  print: Float32Array,
  S: number,
  strokeAlphas: readonly Float32Array[],
  { step = 2, eps = 0.0018, dirWeight = 0.004, iters = 150, share = 1.5 } = {},
): { parts: Float32Array[]; seeds: number[][] } {
  const w = S
  const h = S
  const N = medians.length
  const mask = new Uint8Array(w * h)
  for (let i = 0; i < w * h; i++) mask[i] = print[i] > 0.5 ? 1 : 0
  const sk = thin(mask, w, h)
  // Skelettpunkte, ausgedünnt auf etwa `step` Abstand, mit Richtung aus den Skelettpixeln in der Nähe
  const cols = Math.ceil(w / step)
  const taken = new Uint8Array(cols * Math.ceil(h / step))
  const B: { x: number; y: number; tx: number; ty: number; i: number }[] = []
  for (let y = 0; y < h; y++)
    for (let x = 0; x < w; x++) {
      if (!sk[y * w + x]) continue
      const c = Math.floor(y / step) * cols + Math.floor(x / step)
      if (taken[c]) continue
      taken[c] = 1
      let sxx = 0
      let syy = 0
      let sxy = 0
      for (let dy = -4; dy <= 4; dy++)
        for (let dx = -4; dx <= 4; dx++) {
          const X = x + dx
          const Y = y + dy
          if (X < 0 || Y < 0 || X >= w || Y >= h || !sk[Y * w + X]) continue
          sxx += dx * dx
          syy += dy * dy
          sxy += dx * dy
        }
      const ang = 0.5 * Math.atan2(2 * sxy, sxx - syy)
      B.push({ x, y, tx: Math.cos(ang), ty: Math.sin(ang), i: y * w + x })
    }
  // Mittellinien gleichmäßig abtasten
  const A: { x: number; y: number; tx: number; ty: number; s: number }[] = []
  medians.forEach((pts, s) => {
    for (let k = 1; k < pts.length; k++) {
      const [x0, y0] = pts[k - 1]
      const [x1, y1] = pts[k]
      const len = Math.hypot(x1 - x0, y1 - y0)
      const n = Math.max(1, Math.round(len / step))
      for (let j = 0; j < n; j++) {
        const t = (j + 0.5) / n
        A.push({ x: x0 + (x1 - x0) * t, y: y0 + (y1 - y0) * t, tx: (x1 - x0) / (len || 1), ty: (y1 - y0) / (len || 1), s })
      }
    }
  })
  const na = A.length
  const nb = B.length
  // Transportkern exp(−E/eps), dünn besetzt: ein Paar zählt, wenn es für seinen Punkt oder seinen Skelettpunkt nicht mehr
  // als e^−40 hinter dem besten liegt (alles andere trägt nichts bei, die Rechnung wird um ein Vielfaches schneller)
  const E = new Float32Array(na * nb)
  const rowMin = new Float64Array(na).fill(Infinity)
  const colMin = new Float64Array(nb).fill(Infinity)
  for (let i = 0; i < na; i++)
    for (let j = 0; j < nb; j++) {
      const dx = (A[i].x - B[j].x) / w
      const dy = (A[i].y - B[j].y) / w
      const cos = Math.abs(A[i].tx * B[j].tx + A[i].ty * B[j].ty)
      const e = (dx * dx + dy * dy + dirWeight * (1 - cos)) / eps
      E[i * nb + j] = e
      if (e < rowMin[i]) rowMin[i] = e
      if (e < colMin[j]) colMin[j] = e
    }
  const start = new Int32Array(na + 1)
  const colIdx: number[] = []
  const kv: number[] = []
  for (let i = 0; i < na; i++) {
    for (let j = 0; j < nb; j++) {
      const e = E[i * nb + j]
      if (e < rowMin[i] + 40 || e < colMin[j] + 40) {
        colIdx.push(j)
        kv.push(Math.exp(-e))
      }
    }
    start[i + 1] = colIdx.length
  }
  const col = Int32Array.from(colIdx)
  const K = Float64Array.from(kv)
  const u = new Float64Array(na).fill(1)
  const v = new Float64Array(nb).fill(1)
  const cs = new Float64Array(nb)
  const a = 1 / na
  const b = 1 / nb
  for (let it = 0; it < iters; it++) {
    for (let i = 0; i < na; i++) {
      let s = 0
      for (let q = start[i]; q < start[i + 1]; q++) s += K[q] * v[col[q]]
      u[i] = a / (s + 1e-300)
    }
    cs.fill(0)
    for (let i = 0; i < na; i++) for (let q = start[i]; q < start[i + 1]; q++) cs[col[q]] += K[q] * u[i]
    for (let j = 0; j < nb; j++) v[j] = b / (cs[j] + 1e-300)
  }
  // Anspruch der Striche je Skelettpunkt
  const accs = Array.from({ length: nb }, () => new Float64Array(N))
  for (let i = 0; i < na; i++) for (let q = start[i]; q < start[i + 1]; q++) accs[col[q]][A[i].s] += u[i] * K[q]
  const claim = new Map<number, Float64Array>()
  for (let j = 0; j < nb; j++) claim.set(B[j].i, accs[j])
  // Skelett in Äste zerlegen (an Kreuzungen getrennt); jeder Ast gehört ganz einem Strich, so zerfällt kein Punkt
  const deg = (i: number) => {
    const x = i % w
    const y = (i - x) / w
    let n = 0
    for (const [dx, dy] of NB8) {
      const X = x + dx
      const Y = y + dy
      if (X >= 0 && Y >= 0 && X < w && Y < h && sk[Y * w + X]) n++
    }
    return n
  }
  const junction = new Uint8Array(w * h)
  for (let i = 0; i < w * h; i++) if (sk[i] && deg(i) >= 3) junction[i] = 1
  const flood = (start: number, ok: (r: number) => boolean, id: number, lab: Int32Array) => {
    const st = [start]
    const px: number[] = []
    lab[start] = id
    while (st.length) {
      const q = st.pop()!
      px.push(q)
      const x = q % w
      const y = (q - x) / w
      for (const [dx, dy] of NB8) {
        const X = x + dx
        const Y = y + dy
        if (X < 0 || Y < 0 || X >= w || Y >= h) continue
        const r = Y * w + X
        if (lab[r] < 0 && ok(r)) {
          lab[r] = id
          st.push(r)
        }
      }
    }
    return px
  }
  const segOf = new Int32Array(w * h).fill(-1)
  const segs: Seg[] = []
  for (let i = 0; i < w * h; i++)
    if (sk[i] && !junction[i] && segOf[i] < 0)
      segs.push({ px: flood(i, (r) => !!sk[r] && !junction[r], segs.length, segOf), label: -1, acc: new Float64Array(N), nodes: [] })
  const nodeOf = new Int32Array(w * h).fill(-1)
  const nodes: { px: number[]; segs: Set<number> }[] = []
  for (let i = 0; i < w * h; i++)
    if (junction[i] && nodeOf[i] < 0) nodes.push({ px: flood(i, (r) => !!junction[r], nodes.length, nodeOf), segs: new Set() })
  for (const nd of nodes)
    for (const q of nd.px) {
      const x = q % w
      const y = (q - x) / w
      for (const [dx, dy] of NB8) {
        const X = x + dx
        const Y = y + dy
        if (X >= 0 && Y >= 0 && X < w && Y < h && segOf[Y * w + X] >= 0) nd.segs.add(segOf[Y * w + X])
      }
    }
  // Zusammenhängende Teile der Druckform und Gruppen sich berührender Striche eins zu eins zuordnen (nach dem Anspruch
  // aus dem Transport). Ein Teil, der zu einem einzelnen Strich gehört, geht ganz an ihn; sonst entscheiden die Äste.
  const compOf = new Int32Array(w * h).fill(-1)
  const comps: { px: number[] }[] = []
  for (let i = 0; i < w * h; i++) if (mask[i] && compOf[i] < 0) comps.push({ px: flood(i, (r) => !!mask[r], comps.length, compOf) })
  const parent = Array.from({ length: N }, (_, k) => k)
  const find = (k: number): number => (parent[k] === k ? k : (parent[k] = find(parent[k])))
  for (let p1 = 0; p1 < N; p1++)
    for (let p2 = p1 + 1; p2 < N; p2++) {
      const A1 = strokeAlphas[p1]
      const A2 = strokeAlphas[p2]
      let touch = false
      for (let i = 0; i < w * h && !touch; i++) if (A1[i] > 0.3 && A2[i] > 0.3) touch = true
      if (touch) parent[find(p1)] = find(p2)
    }
  const groupIds = [...new Set(Array.from({ length: N }, (_, k) => find(k)))]
  const groups = groupIds.map((r) => Array.from({ length: N }, (_, k) => k).filter((k) => find(k) === r))
  const Q = groups.map(() => new Float64Array(comps.length))
  for (const [i, c] of claim) {
    const ci = compOf[i]
    if (ci < 0) continue
    groups.forEach((g, gi) => {
      for (const k of g) Q[gi][ci] += c[k]
    })
  }
  const rowSum = Q.map((r) => r.reduce((x, y) => x + y, 0))
  const colSum = comps.map((_, ci) => Q.reduce((x, r) => x + r[ci], 0))
  const G = groups.length
  const C = comps.length
  const n = Math.max(G, C)
  const cost = Array.from({ length: n }, (_, gi) =>
    Array.from({ length: n }, (_, ci) => {
      if (gi >= G || ci >= C || !(Q[gi][ci] > 0)) return 0
      return -(Q[gi][ci] / rowSum[gi] + Q[gi][ci] / colSum[ci])
    }),
  )
  const match = hungarian(cost)
  const compCand = new Map<number, number[]>()
  match.forEach((ci, gi) => {
    if (gi < G && ci < C && cost[gi][ci] < -0.3) compCand.set(ci, groups[gi])
  })
  // eine Gruppe ohne eigenes Teil (in der Druckform mit einem Nachbarn verschmolzen) bietet im Teil mit, auf das sie den
  // größten Anspruch hat
  const matchedG = new Set([...compCand.values()])
  groups.forEach((g, gi) => {
    if (matchedG.has(g)) return
    let best = -1
    for (let ci = 0; ci < C; ci++) if (Q[gi][ci] > 0 && (best < 0 || Q[gi][ci] > Q[gi][best])) best = ci
    if (best >= 0 && compCand.has(best)) compCand.set(best, [...compCand.get(best)!, ...g])
  })
  for (const sg of segs) {
    const acc = new Float64Array(N)
    for (const q of sg.px) {
      const c = claim.get(q)
      if (c) for (let k = 0; k < N; k++) acc[k] += c[k]
    }
    const cand = compCand.get(compOf[sg.px[0]])
    let best = -1
    for (let k = 0; k < N; k++) {
      if (cand && !cand.includes(k)) continue
      if (best < 0 || acc[k] > acc[best]) best = k
    }
    if (cand && cand.length === 1) best = cand[0]
    sg.label = best >= 0 && (acc[best] > 0 || (cand && cand.length === 1)) ? best : -1
    sg.acc = acc
    sg.nodes = []
  }
  nodes.forEach((nd, ni) => nd.segs.forEach((si) => segs[si].nodes.push(ni)))
  // kurze Sporne (Serifen der Song-Schrift) gehören zum längsten Ast an ihrer Kreuzung
  const minLen = 0.05 * w
  for (const sg of segs) {
    if (sg.px.length >= minLen || sg.nodes.length !== 1) continue
    let best: Seg | null = null
    for (const si of nodes[sg.nodes[0]].segs) {
      const o = segs[si]
      if (o !== sg && o.px.length >= minLen && (!best || o.px.length > best.px.length)) best = o
    }
    if (best && best.label >= 0) sg.label = best.label
  }
  // kein Strich geht leer aus: ein Strich ohne Ast bekommt den Ast, auf den er am meisten Anspruch hat, sofern dessen
  // Besitzer noch einen anderen behält
  const owned = new Int32Array(N)
  for (const sg of segs) if (sg.label >= 0 && sg.px.length >= minLen / 2) owned[sg.label]++
  for (let k = 0; k < N; k++) {
    if (owned[k]) continue
    let pick: Seg | null = null
    for (const sg of segs) {
      if (sg.px.length < minLen / 2 || sg.label < 0 || owned[sg.label] < 2) continue
      if (!pick || sg.acc[k] > pick.acc[k]) pick = sg
    }
    if (pick && pick.acc[k] > 0) {
      owned[pick.label]--
      pick.label = k
      owned[k]++
    }
  }
  // ein Strich besteht aus zusammenhängenden Ästen: abgelegene Splitter gehen an den Nachbarast
  for (let k = 0; k < N; k++) {
    const mine = segs.filter((sg) => sg.label === k)
    if (mine.length < 2) continue
    const cl = new Map<Seg, number>()
    let next = 0
    for (const sg of mine) {
      if (cl.has(sg)) continue
      const st = [sg]
      cl.set(sg, next)
      while (st.length) {
        const x = st.pop()!
        for (const ni of x.nodes)
          for (const si of nodes[ni].segs) {
            const o = segs[si]
            if (o.label === k && !cl.has(o)) {
              cl.set(o, next)
              st.push(o)
            }
          }
      }
      next++
    }
    const len = new Float64Array(next)
    for (const [sg, c] of cl) len[c] += sg.px.length
    let main = 0
    for (let c = 1; c < next; c++) if (len[c] > len[main]) main = c
    for (const [sg, c] of cl) {
      if (c === main) continue
      let best: Seg | null = null
      for (const ni of sg.nodes)
        for (const si of nodes[ni].segs) {
          const o = segs[si]
          if (o.label >= 0 && o.label !== k && (!best || o.px.length > best.px.length)) best = o
        }
      if (best) sg.label = best.label
    }
  }
  const seeds = Array.from({ length: N }, () => [] as number[])
  for (const sg of segs) if (sg.label >= 0) for (const q of sg.px) seeds[sg.label].push(q)
  // je Strich: Weg durch die Tinte von seinen Skelettpunkten; jeder Pixel geht an den nächsten (nahezu gleich nah: an alle)
  const ink = new Uint8Array(w * h)
  for (let i = 0; i < w * h; i++) ink[i] = print[i] > 0.02 ? 1 : 0
  const dist = seeds.map((list) => geodesic(list, ink, w, h))
  const out = Array.from({ length: N }, () => new Float32Array(w * h))
  for (let i = 0; i < w * h; i++) {
    if (!ink[i]) continue
    let m = Infinity
    for (let s = 0; s < N; s++) if (dist[s][i] < m) m = dist[s][i]
    if (!Number.isFinite(m)) continue
    for (let s = 0; s < N; s++) if (dist[s][i] <= m + share) out[s][i] = print[i]
  }
  return { parts: out, seeds }
}

/**
 * Mittellinie eines Teils der Druckform in der Reihenfolge des geschriebenen Strichs: Jedes Skelettpixel des Teils
 * zählt zum nächsten Punkt der (auf den Teil verschobenen) Mittellinie aus den Strichdaten; je Punkt der Mittelwert,
 * Lücken dazwischen linear.
 */
export function orderedCenterline(med: readonly Pt[], seeds: readonly number[], w: number): Pt[] | null {
  const K = med.length
  if (!seeds.length) return null
  let mx = 0
  let my = 0
  let sx = 0
  let sy = 0
  for (const [x, y] of med) {
    mx += x
    my += y
  }
  mx /= K
  my /= K
  for (const i of seeds) {
    sx += i % w
    sy += Math.floor(i / w)
  }
  sx /= seeds.length
  sy /= seeds.length
  const ox = sx - mx
  const oy = sy - my
  const acc = Array.from({ length: K }, () => [0, 0, 0])
  for (const i of seeds) {
    const x = i % w
    const y = Math.floor(i / w)
    let best = 0
    let bd = Infinity
    for (let k = 0; k < K; k++) {
      const d = (med[k][0] + ox - x) ** 2 + (med[k][1] + oy - y) ** 2
      if (d < bd) {
        bd = d
        best = k
      }
    }
    acc[best][0] += x
    acc[best][1] += y
    acc[best][2]++
  }
  const have: number[] = []
  for (let k = 0; k < K; k++) if (acc[k][2]) have.push(k)
  if (!have.length) return null
  const at = (k: number): Pt => [acc[k][0] / acc[k][2], acc[k][1] / acc[k][2]]
  const out: Pt[] = []
  for (let k = 0; k < K; k++) {
    if (acc[k][2]) {
      out.push(at(k))
      continue
    }
    let a = -1
    let b = -1
    for (const hh of have) {
      if (hh < k) a = hh
      if (hh > k && b < 0) b = hh
    }
    if (a < 0) out.push(at(b))
    else if (b < 0) out.push(at(a))
    else {
      const f = (k - a) / (b - a)
      const pa = at(a)
      const pb = at(b)
      out.push([pa[0] + (pb[0] - pa[0]) * f, pa[1] + (pb[1] - pa[1]) * f])
    }
  }
  return out.filter((p, i) => i === 0 || Math.hypot(p[0] - out[i - 1][0], p[1] - out[i - 1][1]) > 0.01)
}

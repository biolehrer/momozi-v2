// Linienzüge: gleichmäßig abtasten, glätten, Länge
import type { Pt } from './field'

/** Punktfolge nach Bogenlänge gleichmäßig auf K Punkte bringen */
export function resample(pts: readonly Pt[], K: number): Pt[] {
  if (pts.length === 1) return Array.from({ length: K }, () => [pts[0][0], pts[0][1]] as Pt)
  const L = [0]
  for (let i = 1; i < pts.length; i++) L.push(L[i - 1] + Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]))
  const tot = L[L.length - 1] || 1
  const out: Pt[] = []
  let j = 0
  for (let k = 0; k < K; k++) {
    const s = (k / (K - 1)) * tot
    while (j < pts.length - 2 && L[j + 1] < s) j++
    const f = (s - L[j]) / (L[j + 1] - L[j] || 1)
    out.push([pts[j][0] + (pts[j + 1][0] - pts[j][0]) * f, pts[j][1] + (pts[j + 1][1] - pts[j][1]) * f])
  }
  return out
}

/** offener Linienzug nach Bogenlänge auf n Punkte (Enden bleiben genau) */
export function resampleOpen(q: readonly Pt[], n: number): Pt[] {
  const d = [0]
  for (let i = 1; i < q.length; i++) d.push(d[i - 1] + Math.hypot(q[i][0] - q[i - 1][0], q[i][1] - q[i - 1][1]))
  const L = d[d.length - 1] || 1
  const out: Pt[] = []
  let j = 0
  for (let k = 0; k < n; k++) {
    const s = (L * k) / (n - 1)
    while (j < q.length - 2 && d[j + 1] < s) j++
    const t = d[j + 1] > d[j] ? (s - d[j]) / (d[j + 1] - d[j]) : 0
    out.push([q[j][0] + (q[j + 1][0] - q[j][0]) * t, q[j][1] + (q[j + 1][1] - q[j][1]) * t])
  }
  return out
}

/** gleitender Mittelwert über eine Punktfolge (Treppen des Pixel-Skeletts glätten), Enden bleiben */
export function smoothPath(pts: readonly Pt[], r = 2): Pt[] {
  return pts.map((p, i) => {
    if (i < r || i >= pts.length - r) return p
    let x = 0
    let y = 0
    for (let k = -r; k <= r; k++) {
      x += pts[i + k][0]
      y += pts[i + k][1]
    }
    return [x / (2 * r + 1), y / (2 * r + 1)] as Pt
  })
}

export function pathLength(L: readonly Pt[]): number {
  let s = 0
  for (let k = 1; k < L.length; k++) s += Math.hypot(L[k][0] - L[k - 1][0], L[k][1] - L[k - 1][1])
  return s
}

/** Fläche eines geschlossenen Linienzugs (Vorzeichen: Umlaufsinn) */
export function polyArea(q: readonly Pt[]): number {
  let s = 0
  for (let i = 0; i < q.length; i++) {
    const a = q[i]
    const b = q[(i + 1) % q.length]
    s += a[0] * b[1] - b[0] * a[1]
  }
  return s / 2
}

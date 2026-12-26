// Mittellinie je Strich, geschrieben (wp, aus den Strichdaten) und gedruckt (pp, in der Druckform). Beide mit gleich
// vielen Punkten in Schreibrichtung; die gedruckte entsteht aus der geschriebenen, über ein grobes Verschiebungsfeld des
// ganzen Zeichens in die Druckform getragen und an das Skelett des eigenen Teils gezogen.
import { sampleClamped, warpAt, type Field, type Pt, type Warp } from './field'
import { orderedCenterline } from './skeleton'
import { resample, smoothPath } from './lines'

/** Punkte je Mittellinie */
export const KB = 48
/** so weit (Anteil der Rastergröße) zieht das Skelett eine getragene Linie an */
const SNAP = 0.08
/** Punkte außerhalb der Tinte höchstens so weit (Anteil) hineinschieben */
const PROJ_MAX = 0.05

const tidy = (pts: readonly Pt[]) => resample(smoothPath(smoothPath(resample(pts, KB), 2), 2), KB)

/** bis zum Rand der Tinte geradeaus verlängern, damit die Linie den ganzen Strich trägt */
function extend(pts: Pt[], f: Field, S: number): Pt[] {
  const out = pts.slice()
  for (const end of [0, 1]) {
    const a = end ? out[out.length - 1] : out[0]
    const b = end ? out[out.length - 4] : out[3]
    let dx = a[0] - b[0]
    let dy = a[1] - b[1]
    const l = Math.hypot(dx, dy) || 1
    dx /= l
    dy /= l
    let x = a[0]
    let y = a[1]
    let n = 0
    while (n < 4 * S && sampleClamped(f, S, x + dx * 0.5, y + dy * 0.5) < -0.3) {
      x += dx * 0.5
      y += dy * 0.5
      n++
    }
    if (end) out.push([x, y])
    else out.unshift([x, y])
  }
  return tidy(out)
}

/**
 * Enden entlang des Tintenkamms verlängern: Schritt längs der Richtung, dann quer zur Mitte des Strichs ziehen, Richtung
 * langsam nachführen; Schluss, wo die Tinte endet oder eine Kreuzung ohne Fortsetzung kommt. Ein leicht schräger
 * Haarstrich (Song) wird so ganz erfasst.
 */
function ridgeExtend(pts: Pt[], f: Field, S: number): Pt[] {
  const valS = (x: number, y: number) => sampleClamped(f, S, x, y)
  const out = pts.slice()
  let len = 0
  for (let k = 1; k < pts.length; k++) len += Math.hypot(pts[k][0] - pts[k - 1][0], pts[k][1] - pts[k - 1][1])
  for (const end of [0, 1]) {
    const a = end ? out[out.length - 1] : out[0]
    const b = end ? out[out.length - 4] : out[3]
    let dx = a[0] - b[0]
    let dy = a[1] - b[1]
    const l = Math.hypot(dx, dy) || 1
    dx /= l
    dy /= l
    let x = a[0]
    let y = a[1]
    let walked = 0
    // übliche Halbbreite: Median über das innere Stück (das Ende kann schon in einer Kreuzung liegen)
    const inner = pts
      .slice(Math.floor(pts.length * 0.25), Math.ceil(pts.length * 0.75))
      .map(([u, v]) => -valS(u, v))
      .filter((v) => v > 0)
      .sort((u, v) => u - v)
    const add: Pt[] = []
    const d0x = dx
    const d0y = dy
    const w0 = Math.max(1, inner.length ? inner[inner.length >> 1] : -valS(x, y))
    const reach = Math.min(3, w0 + 1)
    while (walked < len * 0.6 + 4) {
      let nx = x + dx
      let ny = y + dy
      let bo = 0
      let bv = valS(nx, ny)
      if (!(-bv > w0 * 1.7 + 1))
        for (let o = -reach; o <= reach; o += 0.5) {
          const v = valS(nx - dy * o, ny + dx * o)
          if (v < bv - 0.05) {
            bv = v
            bo = o
          }
        }
      if (bv > -0.3) break
      if (dx * d0x + dy * d0y < 0.9) break
      if (-bv > w0 * 1.7 + 1) {
        // Kreuzung: geradeaus weiter, solange der Strich danach mit alter Breite weiterläuft, sonst hier Schluss
        let cx = x
        let cy = y
        let k = 0
        let ok = false
        while (k < 6 * w0 + 16) {
          cx += dx
          cy += dy
          k++
          const v = valS(cx, cy)
          if (v > -0.3) break
          if (-v <= w0 * 1.3 + 1) {
            ok = true
            break
          }
        }
        if (!ok) break
        for (let j = 1; j <= k; j++) if (j % 2 === 0) add.push([x + dx * j, y + dy * j])
        x = cx
        y = cy
        walked += k
        continue
      }
      nx -= dy * bo * 0.5
      ny += dx * bo * 0.5
      const tx = nx - x
      const ty = ny - y
      const tl = Math.hypot(tx, ty) || 1
      dx = 0.8 * dx + 0.2 * (tx / tl)
      dy = 0.8 * dy + 0.2 * (ty / tl)
      const dl = Math.hypot(dx, dy) || 1
      dx /= dl
      dy /= dl
      x = nx
      y = ny
      walked += 1
      if (walked % 2 === 0) add.push([x, y])
    }
    add.push([x, y])
    if (end) out.push(...add)
    else out.unshift(...add.reverse())
  }
  return tidy(out)
}

/** Gesamtdrehung eines Linienzugs (Biegung), zum Vergleich der Form zweier Linien */
function turn(pts: readonly Pt[]): number {
  const q = resample(pts, KB)
  let s = 0
  for (let k = 3; k + 3 < q.length; k += 3) {
    const ax = q[k][0] - q[k - 3][0]
    const ay = q[k][1] - q[k - 3][1]
    const bx = q[k + 3][0] - q[k][0]
    const by = q[k + 3][1] - q[k][1]
    s += Math.atan2(ax * by - ay * bx, ax * bx + ay * by)
  }
  return s
}

/**
 * Mittellinien eines Strichs. med: Mittellinie aus den Strichdaten (Pixel), seeds: Skelettpixel seines Teils der
 * Druckform (leer, wenn er keinen hat), sdW: Abstandsfeld des Strichs, dP: der ganzen Druckform, greg: grobes
 * Verschiebungsfeld des ganzen Zeichens.
 */
export function centerlines(med: readonly Pt[], seeds: readonly number[] | null, sdW: Field, sdP: Field, dP: Field, greg: Warp, S: number): { wp: Pt[]; pp: Pt[] } {
  const valS = (f: Field, x: number, y: number) => sampleClamped(f, S, x, y)
  const wp = extend(tidy(med), sdW, S)
  // in die Druckform tragen (Umkehrung des Feldes durch Fixpunkt-Iteration)
  const mappedPlain = wp.map(([x, y]): Pt => {
    let px = x
    let py = y
    for (let i = 0; i < 12; i++) {
      const [vx, vy] = warpAt(greg, S, px, py)
      px = x - vx
      py = y - vy
    }
    return [px, py]
  })
  // Kandidaten: so getragen und zusätzlich auf den Schwerpunkt des eigenen Teils geschoben; genommen wird, was am
  // meisten in der eigenen Tinte liegt
  const cands = [mappedPlain]
  if (seeds && seeds.length) {
    let ax = 0
    let ay = 0
    let sx = 0
    let sy = 0
    for (const [x, y] of mappedPlain) {
      ax += x
      ay += y
    }
    for (const i of seeds) {
      sx += i % S
      sy += Math.floor(i / S)
    }
    const dx = sx / seeds.length - ax / mappedPlain.length
    const dy = sy / seeds.length - ay / mappedPlain.length
    cands.push(mappedPlain.map(([x, y]): Pt => [x + dx, y + dy]))
  }
  const inside = (pts: readonly Pt[]) => pts.reduce((n, [x, y]) => n + (valS(sdP, x, y) < 1.5 ? 1 : 0), 0) / pts.length
  let mapped = mappedPlain
  let bs = inside(mappedPlain) + 0.05
  for (const c of cands.slice(1)) {
    const sc = inside(c)
    if (sc > bs) {
      bs = sc
      mapped = c
    }
  }
  // an das Skelett des eigenen Teils ziehen
  const R2 = (SNAP * S) ** 2
  let path = mapped.map(([px, py]): Pt => {
    if (seeds && seeds.length) {
      let bd = R2
      let bx = px
      let by = py
      for (const i of seeds) {
        const sx = i % S
        const sy = (i - sx) / S
        const d = (sx - px) ** 2 + (sy - py) ** 2
        if (d < bd) {
          bd = d
          bx = sx
          by = sy
        }
      }
      px = bx
      py = by
    }
    return [px, py]
  })
  // Punkte neben der Tinte in die Druckform schieben (Gefälle des Abstandsfelds), sonst bleibt ein Geiststrich
  const project = (pts: readonly Pt[]) =>
    pts.map(([x, y]): Pt => {
      for (let i = 0; i < 8; i++) {
        const v = valS(dP, x, y)
        if (v < -1 || v > PROJ_MAX * S) break
        const gx = (valS(dP, x + 1, y) - valS(dP, x - 1, y)) / 2
        const gy = (valS(dP, x, y + 1) - valS(dP, x, y - 1)) / 2
        const gl = Math.hypot(gx, gy) || 1
        x -= (gx / gl) * (v + 1.5)
        y -= (gy / gl) * (v + 1.5)
      }
      return [x, y]
    })
  path = project(path)
  // Prüfung: liegt die an das Skelett gezogene Linie deutlich schlechter in der Tinte als die nur getragene (falsche
  // Zuordnung) oder biegt sie anders ab als der geschriebene Strich, gilt die getragene
  const plain = project(mappedPlain)
  const ink = (pts: readonly Pt[]) => {
    const q = resample(pts, KB)
    return q.reduce((n, [x, y]) => n + (valS(dP, x, y) < 0 ? 1 : 0), 0) / q.length
  }
  const a = ink(path)
  const b = ink(plain)
  const tw = turn(wp)
  if (b > a + 0.15 || (b > a - 0.1 && Math.abs(turn(plain) - tw) + 0.35 < Math.abs(turn(path) - tw))) path = plain
  let q = tidy(path)
  for (let i = 0; i < 2; i++) q = smoothPath(q, 3)
  // Enden außerhalb der Druckform abschneiden: der Strich wird kürzer, statt an der Spitze dünn zu verlaufen
  q = resample(q, 4 * KB)
  let lo = 0
  let hi = q.length - 1
  while (lo < hi - 3 && valS(dP, q[lo][0], q[lo][1]) > 0.5) lo++
  while (hi > lo + 3 && valS(dP, q[hi][0], q[hi][1]) > 0.5) hi--
  q = q.slice(lo, hi + 1)
  return { wp, pp: ridgeExtend(resample(q, KB), dP, S) }
}

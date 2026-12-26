// Vorbereitung eines Zeichens: beide Fassungen rastern, Abstandsfelder, Zuordnung der Druckform zu den Strichen,
// Mittellinien je Strich.
import { register, sdf, type Field, type Pt } from './field'
import { centerlines } from './centerlines'
import { fillPath, type Matrix } from './raster'
import { assignByMedians } from './skeleton'
import type { StrokeIn } from './kontur'

export interface MorphInput {
  /** Rechengröße (Pixel je Seite); die Werte sind auf 256 abgestimmt, die Schriftgröße auf 0,86 · S */
  S: number
  /** Umrisse der Striche aus den Strichdaten (SVG, 1024er-Raster, y nach oben) */
  strokes: readonly string[]
  /** Mittellinien der Striche im selben Raster */
  medians: readonly (readonly (readonly [number, number])[])[]
  /** Abbildung der Strichdaten ins Rechenraster */
  m: Matrix
  /** Deckung des gedruckten Zeichens im Rechenraster (0…1) */
  print: Float32Array
}

export interface Prepared {
  S: number
  dW: Field
  dP: Field
  strokes: StrokeIn[]
}

export function prepare({ S, strokes, medians, m, print }: MorphInput): Prepared {
  const alphas = strokes.map((d) => fillPath(d, m, S))
  // ganzes geschriebenes Zeichen: Striche übereinander wie im Canvas (deckend)
  const written = new Float32Array(S * S)
  for (const a of alphas) for (let i = 0; i < written.length; i++) written[i] += a[i] * (1 - written[i])
  const dW = sdf(written, S)
  const dP = sdf(print, S)
  const greg = register(dW, dP, S, { levels: [8, 16, 32], sigma: 1.5 })
  const medPx = medians.map((md) => md.map(([x, y]): Pt => [m[0] * x + m[2] * y + m[4], m[1] * x + m[3] * y + m[5]]))
  const asg = assignByMedians(medPx, print, S, alphas)
  const list = alphas.map((al, s): StrokeIn => {
    const own = new Float32Array(S * S)
    let cp = 0
    for (let i = 0; i < S * S; i++)
      if (print[i] && asg.parts[s][i]) {
        own[i] = print[i]
        cp += print[i]
      }
    const sdW = sdf(al, S)
    const sdP = cp > 0 ? sdf(own, S) : new Float32Array(S * S).fill(S * 0.05)
    const { wp, pp } = centerlines(medPx[s], cp > 0 ? asg.seeds[s] : null, sdW, sdP, dP, greg, S)
    return { dW: sdW, dP: sdP, wp, pp }
  })
  return { S, dW, dP, strokes: list }
}

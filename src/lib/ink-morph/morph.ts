// Ablauf des Morphs vom geschriebenen zum gedruckten Zeichen: Lage federt mit BOUNCY, die Form gleitet ohne
// Überschwingen bis zum Scheitel der Feder auf 1, im letzten Viertel geht das Feld gleitend in das genaue Feld der
// Druckschrift über (am Ende springt nichts). Jedes Bild wird vorab gerechnet und geprüft: Zerfällt ein Bild in mehr
// Tintenstücke als Anfang und Ende haben (ein Strich reißt durch), fehlt am Ende Drucktinte oder findet ein Strich kein
// Gegenstück, wird eine zweite Zuordnung versucht; hält auch die nicht, bleibt es beim Überblenden.
import { BOUNCY } from '../motion'
import type { Field } from './field'
import { inkParts, shapeField, shapes, type StrokeShape, type Timing } from './kontur'
import { prepare, type MorphInput, type Prepared } from './prepare'
import { Coverage } from './raster'

/** Dauer des Morphs (ms); BOUNCY ist darauf gedehnt */
export const MORPH_MS = 620
/** Anteil am Ende, in dem das Feld in die genaue Druckform übergeht */
const LAND = 0.25
/** Bilder je Sekunde der vorab gerechneten Folge (dazwischen mischt die Anzeige) */
const FPS = 60

const smooth = (t: number) => (t <= 0 ? 0 : t >= 1 ? 1 : t * t * (3 - 2 * t))

let peak = 0
let runMax: Float32Array | null = null
const STEPS = 1000

/** Form-Verlauf: wie BOUNCY bis kurz vor 1, dann ohne Überschwingen genau zum Scheitel der Feder (Steigung 0) */
export function shapeEase(p: number): number {
  if (!runMax) {
    runMax = new Float32Array(STEPS + 1)
    let m = 0
    for (let k = 0; k <= STEPS; k++) {
      m = Math.max(m, BOUNCY.ease(k / STEPS))
      runMax[k] = m
    }
    peak = Math.max(m, 1.0001)
  }
  const q = Math.min(1, Math.max(0, p))
  const m = Math.max(runMax[Math.floor(q * STEPS)], BOUNCY.ease(q))
  const a = 2 - peak
  if (m <= a) return m
  const d = Math.min(m, peak) - a
  return a + d - (d * d) / (2 * (peak - a))
}

export function timing(p: number): Timing {
  return { g: BOUNCY.ease(p), gs: shapeEase(p) }
}

/** Zahl der Bilder der Folge (erstes: geschrieben, letztes: gedruckt) */
export function frameCount(ms = MORPH_MS): number {
  return Math.round((ms / 1000) * FPS) + 1
}

/** Feld zur Zeit p (0…1) wie angezeigt */
export function fieldAt(list: readonly (StrokeShape | null)[], prep: Prepared, p: number, cov?: Coverage): Field {
  const { S, dP } = prep
  const f = shapeField(list, timing(p), S, cov)
  const w = smooth((p - (1 - LAND)) / LAND)
  if (w > 0) for (let i = 0; i < f.length; i++) f[i] += w * (dP[i] - f[i])
  return f
}

export interface MorphResult {
  ok: boolean
  /** warum eine Zuordnung verworfen wurde, je Versuch ('' = gut) */
  tried: string[]
  /** Abstandsfelder je Bild (nur wenn ok) */
  frames: Field[]
}

/** Folge prüfen; '' wenn gut, sonst der Grund */
export function check(list: readonly (StrokeShape | null)[], prep: Prepared, frames: readonly Field[]): string {
  const { S, dW, dP } = prep
  if (list.some((k) => !k || k.collapsed)) return 'leer'
  const base = Math.max(inkParts(dW, S), inkParts(dP, S))
  for (let j = 1; j < frames.length - 1; j++) if (inkParts(frames[j], S) > base) return `schnitt@${j}`
  const end = shapeField(list, timing(1), S)
  let miss = 0
  for (let i = 0; i < S * S; i++) if (dP[i] < -0.7 && end[i] >= 0) miss++
  if (miss > 15 * (S / 256) ** 2) return `fehlt${miss}`
  return ''
}

/** Zeichen vorbereiten, Bilder rechnen und prüfen */
export function buildMorph(input: MorphInput, count = frameCount()): MorphResult {
  const prep = prepare(input)
  const tried: string[] = []
  const cov = new Coverage(prep.S)
  for (const pick of [0, 1] as const) {
    const list = shapes(prep.dW, prep.dP, prep.strokes, prep.S, pick)
    let frames: Field[] = []
    if (!list.some((k) => !k || k.collapsed))
      frames = Array.from({ length: count }, (_, j) => (j === 0 ? prep.dW : j === count - 1 ? prep.dP : fieldAt(list, prep, j / (count - 1), cov)))
    const why = check(list, prep, frames)
    tried.push(why)
    if (!why) return { ok: true, tried, frames }
  }
  return { ok: false, tried, frames: [] }
}

/** Kachelspalten im Bildatlas */
export const ATLAS_COLS = 8
/** Stufen je Pixel Abstand in den 8-Bit-Bildern (128 = Kante) */
export const SDF_STEPS = 16

/** Bilder als 8-Bit-Abstandsfelder in einem Atlas (ATLAS_COLS Kacheln je Zeile), für die Anzeige als Textur */
export function packAtlas(frames: readonly Field[], S: number): { data: Uint8Array; width: number; height: number } {
  const rows = Math.ceil(frames.length / ATLAS_COLS)
  const width = ATLAS_COLS * S
  const height = rows * S
  const data = new Uint8Array(width * height)
  frames.forEach((f, j) => {
    const ox = (j % ATLAS_COLS) * S
    const oy = Math.floor(j / ATLAS_COLS) * S
    for (let y = 0; y < S; y++)
      for (let x = 0; x < S; x++) {
        const v = Math.round(128 - f[y * S + x] * SDF_STEPS)
        data[(oy + y) * width + ox + x] = v < 0 ? 0 : v > 255 ? 255 : v
      }
  })
  return { data, width, height }
}

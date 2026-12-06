// Momo, das Maskottchen der App: ein Roter Panda im Aufkleber-Stil, mit Pinselschwanz (Entwurf G der zweiten Runde,
// vom Nutzer am 30.11.2026 gewählt). Die Figur entsteht als SVG-Text: viewBox 120 × 120, Momo sitzt von vorn.
// Farben kommen über Klassen (components/momo/Momo.svelte, Farben --m2-* in app.css). Drei Lagen von hinten nach vorn:
// heller Rand (nur im dunklen Schema zu sehen), kräftiger Umriss, Flächen mit feiner Kontur. Jede Gruppe hat außen eine
// Klasse für kleine Bewegungen (Ohren, Haarbüschel, Schwanz, winkender Arm; components/momo/MomoLayer.svelte), innen die
// Haltung der Pose. Clip-Pfade tragen die ID der Figur, damit mehrere Figuren auf einer Seite sich nicht stören.
// Reine Rechenlogik ohne DOM.

/** Haltungen für Hinweise (content/momo.json) */
export type MomoPose = 'sitzt' | 'erklaert' | 'freut'

export const MOMO_POSES: readonly MomoPose[] = ['sitzt', 'erklaert', 'freut']

/** alle Haltungen der Zeichnung; `winkt` (rechter Arm hoch, lacht) nur als Reaktion beim Antippen (lib/momo/alive.ts) */
export type FigurePose = MomoPose | 'winkt'

export const FIGURE_POSES: readonly FigurePose[] = [...MOMO_POSES, 'winkt']

type Pt = readonly [number, number]
type Seg = readonly [Pt, Pt, Pt]

const r2 = (n: number) => Math.round(n * 100) / 100
const P = (x: number, y: number) => `${r2(x)} ${r2(y)}`
/** an der Mittelachse gespiegelt (Schwanz beim Erklären auf der anderen Seite) */
const FLIP = 'matrix(-1 0 0 1 120 0)'

/** symmetrische Form aus der rechten Hälfte: Start oben in der Mitte, im Uhrzeigersinn bis unten in der Mitte */
function sym(start: Pt, segs: readonly Seg[]): string {
  let d = `M${P(...start)}`
  for (const [a, b, c] of segs) d += `C${P(...a)} ${P(...b)} ${P(...c)}`
  const pts: Pt[] = [start, ...segs.map((s) => s[2])]
  for (let i = segs.length - 1; i >= 0; i--) {
    const [a, b] = segs[i]
    const p0 = pts[i]
    d += `C${P(120 - b[0], b[1])} ${P(120 - a[0], a[1])} ${P(120 - p0[0], p0[1])}`
  }
  return d + 'Z'
}

/** Ellipse als Pfad aus vier Kurven, gedreht um `rot` Grad; beginnt oben */
export function ell(cx: number, cy: number, rx: number, ry: number, rot = 0): string {
  const k = 0.5523
  const a = (rot * Math.PI) / 180
  const c = Math.cos(a)
  const s = Math.sin(a)
  const T = (x: number, y: number) => P(cx + x * c - y * s, cy + x * s + y * c)
  return (
    `M${T(0, -ry)}C${T(k * rx, -ry)} ${T(rx, -k * ry)} ${T(rx, 0)}` +
    `C${T(rx, k * ry)} ${T(k * rx, ry)} ${T(0, ry)}` +
    `C${T(-k * rx, ry)} ${T(-rx, k * ry)} ${T(-rx, 0)}` +
    `C${T(-rx, -k * ry)} ${T(-k * rx, -ry)} ${T(0, -ry)}Z`
  )
}

/** Pfad an der Mittelachse spiegeln (nur absolute M, L, C, Q, Z) */
export function mirror(d: string): string {
  return d.replace(/[MLCQ][^MLCQZ]*/g, (seg) => {
    const nums = seg.slice(1).trim().split(/[\s,]+/).filter(Boolean).map(Number)
    const out: string[] = []
    for (let i = 0; i < nums.length; i += 2) out.push(P(120 - nums[i], nums[i + 1]))
    return seg[0] + out.join(' ')
  })
}

// ---------- Grundform ----------
const HEAD = sym(
  [60, 15.2],
  [
    [[77.4, 15.2], [91.8, 22.2], [97.2, 34.6]],
    [[99.5, 40], [100.7, 45], [101.7, 49.4]],
    [[103.3, 51.1], [105.7, 52.3], [107.7, 53.1]],
    [[105.5, 55.3], [104.5, 57.3], [104.7, 59.5]],
    [[105.7, 60.5], [106.5, 61.5], [106.9, 62.5]],
    [[103.7, 63.8], [101.5, 66.4], [97.5, 69.6]],
    [[89.1, 75.8], [76.5, 78.1], [60, 78.1]],
  ],
)
const EAR_R = 'M73.2 22C75 12.6 84.6 6.2 92.8 6.4C99.6 6.6 102.6 12.6 101.4 21.2C100.6 27.4 98.2 32.6 95.2 36.4Z'
const EAR_R_IN = 'M78.4 22.6C80.2 15.8 86.8 11.2 92.6 11.3C96.6 11.4 98.2 15.2 97.5 20.8C97 25.2 95.4 28.8 93.4 31.6Z'
const TUFT = 'M57.4 17C56 12.2 58.4 8.3 63 8.4C60.8 10.2 60.2 13.2 61.8 16.4Z'
const CHEEK_R = 'M79.8 59.6C84.2 55.7 92.8 53.4 101.8 54.2L113 56L113 82L86 82C82.6 76.4 79.6 68.6 79.8 59.6Z'
const MUZZLE = 'M60 54.8C68.7 54.8 74.5 60.2 74.5 66.8C74.5 73.4 68 79 60 79C52 79 45.5 73.4 45.5 66.8C45.5 60.2 51.3 54.8 60 54.8Z'
const BROW_L = ell(43.4, 38.8, 5.6, 3.6, -12)
const BROW_R = ell(76.6, 38.8, 5.6, 3.6, 12)
const NOSE = 'M56.6 58.3Q60 56.7 63.4 58.3Q62.8 61.5 60 62Q57.2 61.5 56.6 58.3Z'
const MOUTH = 'M60 62V63.3M56.3 63.1Q58.15 65.6 60 63.3Q61.85 65.6 63.7 63.1'
const MOUTH_TALK = 'M57 63.4Q60 62.6 63 63.4Q62.6 67.4 60 67.6Q57.4 67.4 57 63.4Z'
const TONGUE_TALK = 'M58.2 66.1Q60 65 61.8 66.1Q61.2 67.3 60 67.4Q58.8 67.3 58.2 66.1Z'
const MOUTH_OPEN = 'M56 63.2Q60 62 64 63.2Q63.4 69.4 60 69.6Q56.6 69.4 56 63.2Z'
const TONGUE_OPEN = 'M57.6 67.2Q60 65.4 62.4 67.2Q61.6 69.3 60 69.4Q58.4 69.3 57.6 67.2Z'
const BODY = 'M60 67C78 67 87.6 79.5 87.6 93C87.6 106.6 77 113.4 60 113.4C43 113.4 32.4 106.6 32.4 93C32.4 79.5 42 67 60 67Z'
const NECK = 'M44 72Q60 80 76 72L76 66L44 66Z'
// Arme kurz, die Pfoten ruhen vorn auf dem Bauch; erhoben zum Winken und Freuen
const ARM_L =
  'M39.4 74.2C35 78.2 33.4 84.4 34.6 89.4C35.8 94.4 40.6 97.2 45.6 96.8C49.6 96.4 52.6 94.2 52.4 91.4C52.2 88.8 49.4 88 46.8 88.2C43.8 88.4 41.8 86.4 41.8 83C41.8 79.6 43.4 76.6 45.6 74.4Z'
const ARM_R_UP =
  'M76.2 76.6C82.4 75.6 88.4 72.6 92.8 68.2C95.4 65.6 99.4 63.8 102.6 65.4C105.8 67 106 71 103.6 74.2C99.4 79.6 91.8 84.2 84.4 85.8C80.6 86.6 77 82 76.2 76.6Z'
const PAD_R_UP = ell(101.4, 69.4, 2.6, 2.2, -30)
const PAD_L_UP = ell(18.6, 69.4, 2.6, 2.2, 30)
const FOOT_L = ell(46.2, 107.8, 10.4, 7.1)
const FOOT_R = ell(73.8, 107.8, 10.4, 7.1)
const PADS_L = [ell(46.2, 109.8, 4.5, 3.2), ell(40.8, 105, 1.7, 1.6), ell(44.8, 103.1, 1.7, 1.6), ell(49, 103.7, 1.7, 1.6)]
// Schwanz rechts hinter dem Körper, buschig und nach oben gebogen; die Spitze ist zum Tuschpinsel zusammengedreht
const TAIL =
  'M80 108.4C93 112.6 107.4 109.6 113.6 100.2C118.6 92.8 119.8 83.4 118.4 74.8C117.6 69.6 116.4 64.4 114.8 59.8C113.8 57 113.2 54 113.4 50.6C111.4 53.4 109.6 56.4 109 60.4C108.4 64.8 109.4 70.4 109.2 75.6C108.8 87.6 100.4 97.6 87 99.8Z'
const RINGS = ['M94.6 96.4Q98.6 104.6 97.6 113.6', 'M105.4 88.4Q112.4 90.6 121.4 98.6', 'M105.8 79.2Q113.6 77.6 122.6 80.6']
const INK_TIP = 'M104 69.6Q110 66 116.6 68.6T126 65L126 40L104 40Z'

/** Umriss-Formen (für Tests: die Figur bleibt im Bild) */
export const OUTLINE = { head: HEAD, body: BODY, tail: TAIL } as const

// ---------- Augen und Mund ----------
function eyesGlanz(dx: number, dy: number): string {
  return [45.4, 74.6]
    .map(
      (x) =>
        `<path class="eye" d="${ell(x, 52, 5.1, 6.1)}"/>` +
        `<path class="hi" d="${ell(x - 1.6 + dx, 49.7 + dy, 1.95, 1.95)}"/>` +
        `<path class="hi" d="${ell(x + 1.7 + dx * 0.5, 54.5 + dy * 0.5, 0.9, 0.9)}"/>`,
    )
    .join('')
}
const EYES_HAPPY = '<path class="lid" d="M40.4 53.4Q45.4 46.8 50.4 53.4"/><path class="lid" d="M69.6 53.4Q74.6 46.8 79.6 53.4"/>'

// ---------- Aufbau ----------
interface Part {
  d?: string
  /** Klassen der Fläche */
  c?: string
  /** gehört zum Umriss (Rand und kräftige Kontur) */
  o?: boolean
  /** Clip-Pfad: head, body oder tail */
  clip?: 'head' | 'body' | 'tail'
  /** Untergruppe für kleine Bewegungen (Ohren, Haarbüschel) */
  g?: string
  /** fertiges SVG (Augen, Mund, Brauen) */
  raw?: string
}
interface Group {
  name: string
  /** Haltung der Pose */
  t?: string
  parts: Part[]
}

function build(pose: FigurePose): Group[] {
  const tail: Group = {
    name: 'tail',
    t: pose === 'erklaert' ? FLIP : undefined,
    parts: [
      { d: TAIL, c: 'fur', o: true },
      ...RINGS.map((d): Part => ({ d, c: 'ring-band', clip: 'tail' })),
      { d: INK_TIP, c: 'ink', clip: 'tail' },
    ],
  }
  const body: Group = {
    name: 'body',
    parts: [
      { d: BODY, c: 'fur body-fur', o: true },
      { d: NECK, c: 'neck', clip: 'body' },
    ],
  }
  const down = pose === 'sitzt' ? [ARM_L, mirror(ARM_L)] : pose === 'freut' ? [] : [ARM_L]
  const arms: Group = { name: 'arms', parts: down.map((d) => ({ d, c: 'dk', o: true })) }
  const feet: Group = {
    name: 'feet',
    parts: [
      { d: FOOT_L, c: 'dk', o: true },
      { d: FOOT_R, c: 'dk', o: true },
      ...PADS_L.map((d): Part => ({ d, c: 'pad' })),
      ...PADS_L.map((d): Part => ({ d: mirror(d), c: 'pad' })),
    ],
  }
  const eyes = pose === 'freut' ? EYES_HAPPY : pose === 'erklaert' ? eyesGlanz(0.4, -0.3) : pose === 'winkt' ? eyesGlanz(-0.3, -0.4) : eyesGlanz(0, 0)
  const mouth =
    pose === 'freut' || pose === 'winkt'
      ? `<path class="mouth-in" d="${MOUTH_OPEN}"/><path class="tongue" d="${TONGUE_OPEN}"/>`
      : pose === 'erklaert'
        ? `<path class="mouth-in" d="${MOUTH_TALK}"/><path class="tongue" d="${TONGUE_TALK}"/>`
        : `<path class="mouth" d="${MOUTH}"/>`
  const brows = `<g class="brows"${pose === 'sitzt' ? '' : ' transform="translate(0 -1.4)"'}><path class="cream" d="${BROW_L}"/><path class="cream" d="${BROW_R}"/></g>`
  const head: Group = {
    name: 'head',
    t: pose === 'erklaert' ? 'rotate(5 60 74)' : pose === 'freut' || pose === 'winkt' ? 'rotate(-3 60 74)' : undefined,
    parts: [
      { d: TUFT, c: 'fur', o: true, g: 'tuft' },
      { d: mirror(EAR_R), c: 'cream', o: true, g: 'ear-l' },
      { d: mirror(EAR_R_IN), c: 'dk', g: 'ear-l' },
      { d: EAR_R, c: 'cream', o: true, g: 'ear-r' },
      { d: EAR_R_IN, c: 'dk', g: 'ear-r' },
      { d: HEAD, c: 'fur', o: true },
      { d: mirror(CHEEK_R), c: 'cream', clip: 'head' },
      { d: CHEEK_R, c: 'cream', clip: 'head' },
      { d: MUZZLE, c: 'cream', clip: 'head' },
      { raw: brows },
      { raw: `<path class="blush" d="${ell(34.6, 62.4, 5.2, 3.1)}"/><path class="blush" d="${ell(85.4, 62.4, 5.2, 3.1)}"/>` },
      { raw: `<g class="eyes">${eyes}</g>` },
      { raw: `<path class="nose" d="${NOSE}"/>${mouth}` },
    ],
  }
  const groups = [tail, body, arms, feet, head]
  if (pose === 'erklaert' || pose === 'winkt') groups.push({ name: 'wave', parts: [{ d: ARM_R_UP, c: 'dk', o: true }, { d: PAD_R_UP, c: 'pad' }] })
  if (pose === 'freut')
    groups.push({
      name: 'arms-up',
      parts: [
        { d: mirror(ARM_R_UP), c: 'dk', o: true },
        { d: PAD_L_UP, c: 'pad' },
        { d: ARM_R_UP, c: 'dk', o: true },
        { d: PAD_R_UP, c: 'pad' },
      ],
    })
  return groups
}

/** ein Durchgang über alle Gruppen: rim (heller Rand), sil (kräftiger Umriss) oder fill (Flächen) */
function pass(groups: readonly Group[], mode: 'rim' | 'sil' | 'fill', uid: string): string {
  return groups
    .map((g) => {
      let html = ''
      let sub: string | undefined
      let buf = ''
      const flush = () => {
        if (buf) html += sub ? `<g class="${sub}">${buf}</g>` : buf
        buf = ''
      }
      for (const p of g.parts) {
        if (p.g !== sub) {
          flush()
          sub = p.g
        }
        if (mode !== 'fill') {
          if (p.o) buf += `<path class="${mode}" d="${p.d}"/>`
        } else if (p.raw) buf += p.raw
        else buf += `<path class="${p.c}${p.o ? ' o' : ''}" d="${p.d}"${p.clip ? ` clip-path="url(#${uid}-${p.clip})"` : ''}/>`
      }
      flush()
      if (!html) return ''
      // außen die Gruppe für kleine Bewegungen (CSS), innen die Haltung der Pose
      return `<g class="g-${g.name}">${g.t ? `<g transform="${g.t}">${html}</g>` : html}</g>`
    })
    .join('')
}

/** Momo als SVG-Text; `uid`: eindeutige ID der Figur auf der Seite (Buchstaben, Ziffern, Bindestrich) */
export function momoSvg(pose: FigurePose, uid: string): string {
  const groups = build(pose)
  const clip = (name: string, d: string) => `<clipPath id="${uid}-${name}"><path d="${d}"/></clipPath>`
  return (
    `<svg class="m2 pose-${pose}" viewBox="0 0 120 120" aria-hidden="true" focusable="false">` +
    `<defs>${clip('head', HEAD)}${clip('body', BODY)}${clip('tail', TAIL)}</defs>` +
    `<g class="rim-layer">${pass(groups, 'rim', uid)}</g>` +
    `<g class="sil-layer">${pass(groups, 'sil', uid)}</g>` +
    `<g class="fill-layer">${pass(groups, 'fill', uid)}</g>` +
    `</svg>`
  )
}

// Inhalt in Lesereihenfolge zeigen: Zeile für Zeile von oben nach unten, jede von links nach rechts mit weicher Kante,
// die nächste Zeile beginnt, während die vorige noch läuft. Gebraucht beim Aufklappen (lib/disclose.ts).
// Umgesetzt als CSS-Maske über dem Element: je Textzeile ein Verlauf, der von links aufzieht; Flächen mit Hintergrund
// (Karten, Kreise, Symbole) blenden mit ihrer ersten Zeile ein, Trennlinien ziehen wie Text auf. Was in keinem Stück
// liegt, bleibt bis zum Ende verborgen, danach fällt die Maske ganz weg.

/** Ein sichtbares Stück, in px relativ zur linken oberen Ecke des Elements */
export interface Piece {
  x: number
  y: number
  w: number
  h: number
  /** Fläche (Hintergrund, Bild): blendet als Ganzes ein statt aufzuziehen */
  block?: boolean
}

export interface Row {
  /** Beginn (ms nach dem Start) */
  at: number
  pieces: Piece[]
}

/** Abstand, mit dem die nächste Zeile beginnt (ms); bei vielen Zeilen kürzer, damit es nicht zieht */
const STAGGER_MS = 55
/** so lange braucht die Kante über die ganze Breite (ms) */
export const SWEEP_MS = 260
/** weiche Kante (px) */
export const SOFT_PX = 48
/** Flächen blenden so lange ein (ms) */
const BLOCK_MS = 240
/** spätestens dann beginnt die letzte Zeile (ms) */
const LAST_ROW_MS = 520

/**
 * Stücke zu Zeilen ordnen, von oben nach unten: Ein Stück gehört zur Zeile, mit der es sich in der Höhe deutlich
 * überschneidet. Flächen gehören zur Zeile, in der ihr oberer Rand liegt.
 */
export function rowsOf(pieces: readonly Piece[], seen = Infinity): Row[] {
  const lines = pieces.filter((p) => !p.block).sort((a, b) => a.y - b.y || a.x - b.x)
  const bands: { top: number; bottom: number; pieces: Piece[] }[] = []
  for (const p of lines) {
    const band = bands.find(
      (b) => Math.min(b.bottom, p.y + p.h) - Math.max(b.top, p.y) > Math.min(p.h, b.bottom - b.top) / 2,
    )
    if (band) {
      band.pieces.push(p)
      band.top = Math.min(band.top, p.y)
      band.bottom = Math.max(band.bottom, p.y + p.h)
    } else bands.push({ top: p.y, bottom: p.y + p.h, pieces: [p] })
  }
  bands.sort((a, b) => a.top - b.top)
  for (const p of pieces.filter((q) => q.block)) {
    const band = bands.find((b) => b.bottom > p.y + 2) ?? bands.at(-1)
    if (band) band.pieces.push(p)
    else bands.push({ top: p.y, bottom: p.y + p.h, pieces: [p] })
  }
  // Zeilen unterhalb von `seen` (außerhalb des Bildschirms) kommen mit der letzten sichtbaren, damit sie das Tempo
  // der sichtbaren nicht bremsen
  const shown = Math.max(1, bands.filter((b) => b.top < seen).length)
  const step = shown > 1 ? Math.min(STAGGER_MS, LAST_ROW_MS / (shown - 1)) : 0
  return bands.map((b, i) => ({ at: Math.min(i, shown - 1) * step, pieces: b.pieces }))
}

/** Wann alles steht (ms) */
export function revealMs(rows: readonly Row[]): number {
  return rows.length ? Math.max(rows.at(-1)!.at + SWEEP_MS, rows.at(-1)!.at + BLOCK_MS) : 0
}

/**
 * Maske zum Zeitpunkt `t` (ms): je Stück eine Ebene. Die Kante einer Zeile wandert über die Breite `width`; ein Stück
 * ist bis `edge` deckend, danach läuft es über SOFT_PX aus.
 */
export function maskAt(rows: readonly Row[], t: number, width: number): string {
  const layers: string[] = []
  for (const row of rows) {
    const local = t - row.at
    // Kante in px vom linken Rand des Elements, beginnt links außerhalb der weichen Zone
    const front = (local / SWEEP_MS) * (width + SOFT_PX) - SOFT_PX
    for (const p of row.pieces) {
      const pos = `${r(p.x)}px ${r(p.y)}px / ${r(p.w)}px ${r(p.h)}px no-repeat`
      if (p.block) {
        const a = Math.min(1, Math.max(0, local / BLOCK_MS))
        if (a > 0) layers.push(`linear-gradient(rgb(0 0 0 / ${a.toFixed(3)}), rgb(0 0 0 / ${a.toFixed(3)})) ${pos}`)
        continue
      }
      const edge = front - p.x
      if (edge <= -SOFT_PX) continue
      if (edge >= p.w) layers.push(`linear-gradient(#000, #000) ${pos}`)
      else layers.push(`linear-gradient(to right, #000 ${r(edge)}px, transparent ${r(edge + SOFT_PX)}px) ${pos}`)
    }
  }
  // ohne Ebene wäre die Maske „none“ und alles sichtbar: eine leere Ebene hält alles verborgen
  return layers.length ? layers.join(', ') : 'linear-gradient(transparent, transparent)'
}

const r = (v: number) => Math.round(v * 10) / 10

const TEXT_SKIP = new Set(['SCRIPT', 'STYLE', 'TEMPLATE'])
const BLOCK_TAGS = new Set(['IMG', 'SVG', 'CANVAS', 'VIDEO', 'INPUT', 'TEXTAREA', 'SELECT', 'PROGRESS', 'METER'])

/** sichtbare Stücke unter `root`: Textzeilen, Flächen, Ränder */
export function piecesOf(root: HTMLElement): Piece[] {
  const box = root.getBoundingClientRect()
  const out: Piece[] = []
  const add = (rc: { left: number; top: number; width: number; height: number }, block = false) => {
    if (rc.width < 0.5 || rc.height < 0.5) return
    out.push({ x: rc.left - box.left, y: rc.top - box.top, w: rc.width, h: rc.height, block })
  }
  const range = document.createRange()
  // `under`: Farbe, auf der das Element liegt. Eine Fläche in derselben Farbe sieht man nicht; sie ist kein Stück,
  // sonst erschiene alles darauf auf einmal
  const walk = (el: Element, under: string) => {
    for (const node of el.childNodes) {
      if (node.nodeType === Node.TEXT_NODE) {
        if (!node.textContent?.trim()) continue
        range.selectNodeContents(node)
        for (const rc of range.getClientRects()) add(rc)
      } else if (node instanceof Element && !TEXT_SKIP.has(node.tagName)) {
        // Inhalt eines zugeklappten <details> ist nicht zu sehen, misst aber trotzdem
        if (el instanceof HTMLDetailsElement && !el.open && node.tagName !== 'SUMMARY') continue
        const s = getComputedStyle(node)
        if (s.display === 'none' || s.visibility === 'hidden') continue
        const rc = node.getBoundingClientRect()
        if (BLOCK_TAGS.has(node.tagName.toUpperCase())) {
          add(rc, true)
          continue
        }
        const own = fill(s)
        if (own && own !== under) add(rc, true)
        else edges(s, rc).forEach((e) => add(e))
        walk(node, own ?? under)
      }
    }
  }
  walk(root, backdrop(root))
  return out
}

/** Farbe unter dem Element: die erste Fläche von ihm aus nach außen */
function backdrop(el: Element): string {
  for (let e: Element | null = el; e; e = e.parentElement) {
    const f = fill(getComputedStyle(e))
    if (f) return f
  }
  return ''
}

/** sichtbare Fläche (Farbe, bei Bildern ihr Verlauf) oder null, wenn durchsichtig */
function fill(s: CSSStyleDeclaration): string | null {
  if (s.backgroundImage && s.backgroundImage !== 'none') return s.backgroundImage
  const c = s.backgroundColor.trim()
  // durchsichtig: „transparent“ oder Deckkraft 0 am Ende (rgba(…, 0), oklch(… / 0))
  return c === '' || c === 'transparent' || /[,/]\s*0(\.0*)?\s*\)$/.test(c) ? null : c
}

/** Ränder als schmale Streifen (Trennlinien ziehen wie Text auf) */
function edges(s: CSSStyleDeclaration, rc: DOMRect) {
  const out: { left: number; top: number; width: number; height: number }[] = []
  const t = parseFloat(s.borderTopWidth) || 0
  const b = parseFloat(s.borderBottomWidth) || 0
  const l = parseFloat(s.borderLeftWidth) || 0
  const rr = parseFloat(s.borderRightWidth) || 0
  const shown = (side: string) => s.getPropertyValue(`border-${side}-style`) !== 'none'
  if (t && shown('top')) out.push({ left: rc.left, top: rc.top, width: rc.width, height: t })
  if (b && shown('bottom')) out.push({ left: rc.left, top: rc.bottom - b, width: rc.width, height: b })
  if (l && shown('left')) out.push({ left: rc.left, top: rc.top, width: l, height: rc.height })
  if (rr && shown('right')) out.push({ left: rc.right - rr, top: rc.top, width: rr, height: rc.height })
  return out
}

function setMask(el: HTMLElement, mask: string) {
  el.style.setProperty('-webkit-mask', mask)
  el.style.setProperty('mask', mask)
}

/**
 * `el` in Lesereihenfolge zeigen, beginnend nach `delay` ms. `stop()` hält das Bild an (etwa beim Zuklappen mittendrin,
 * dann blendet es von dort aus); `clear()` nimmt die Maske weg.
 */
export function reveal(el: HTMLElement, delay = 0): { stop(): void; clear(): void } {
  const top = el.getBoundingClientRect().top
  const rows = rowsOf(piecesOf(el), innerHeight - top)
  const width = el.getBoundingClientRect().width
  const end = revealMs(rows)
  const start = performance.now() + delay
  let frame = 0
  const clear = () => {
    cancelAnimationFrame(frame)
    el.style.removeProperty('-webkit-mask')
    el.style.removeProperty('mask')
  }
  const draw = () => {
    const t = performance.now() - start
    if (t >= end) return clear()
    setMask(el, maskAt(rows, t, width))
    frame = requestAnimationFrame(draw)
  }
  setMask(el, maskAt(rows, -delay, width))
  frame = requestAnimationFrame(draw)
  return { stop: () => cancelAnimationFrame(frame), clear }
}

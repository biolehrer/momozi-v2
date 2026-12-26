// Inhalt in Lesereihenfolge zeigen, wie die Menüs auf Apples Seiten: Zeile für Zeile von oben nach unten blendet jede
// als Ganzes weich ein, die nächste beginnt kurz nach der vorigen; dabei sinkt der Inhalt ein paar Pixel an seinen Platz.
// Gebraucht beim Aufklappen (lib/disclose.ts).
// Umgesetzt als CSS-Maske über dem Element: je Zeile eine Ebene mit wachsender Deckkraft; Flächen mit eigener Farbe
// (Kreise, Symbole) kommen mit ihrer Zeile, Trennlinien wie Text. Was in keinem Stück liegt, bleibt bis zum Ende
// verborgen, danach fällt die Maske ganz weg.

import { bezier } from './motion'

/** Ein sichtbares Stück, in px relativ zur linken oberen Ecke des Elements */
export interface Piece {
  x: number
  y: number
  w: number
  h: number
  /** Fläche (Hintergrund, Bild): gehört zur Zeile, in der ihr oberer Rand liegt */
  block?: boolean
}

export interface Row {
  /** Beginn (ms nach dem Start) */
  at: number
  pieces: Piece[]
}

/** Abstand, mit dem die nächste Zeile beginnt (ms); bei vielen Zeilen kürzer, damit es nicht zieht */
const STAGGER_MS = 28
/** so lange blendet eine Zeile ein (ms) */
export const FADE_IN_MS = 260
/** spätestens dann beginnt die letzte sichtbare Zeile (ms) */
const LAST_ROW_MS = 360
/** so weit sinkt der Inhalt an seinen Platz (px) */
const SETTLE_PX = 4
/** Verlauf einer Zeile (wie Apples Menüs: sanft an, sanft aus) */
const ease = bezier(0.4, 0, 0.6, 1)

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
  return rows.length ? rows.at(-1)!.at + FADE_IN_MS : 0
}

/** Deckkraft einer Zeile zum Zeitpunkt `t` (ms) */
export function rowAlpha(row: Row, t: number): number {
  return ease(Math.min(1, Math.max(0, (t - row.at) / FADE_IN_MS)))
}

/**
 * Maske zum Zeitpunkt `t` (ms). Damit sie auch mit vielen Zeilen billig zu zeichnen bleibt, hat sie wenige Ebenen:
 * Was oben schon ganz steht, ist eine Ebene über die volle Breite; jede laufende Zeile eine für ihren Text und je eine
 * für ihre Flächen. Am Ende ist alles eine Ebene.
 */
export function maskAt(rows: readonly Row[], t: number): string {
  const layers: string[] = []
  const layer = (color: string, x: number, y: number, w: number, h: number) =>
    layers.push(`linear-gradient(${color}, ${color}) ${r(x)}px ${r(y)}px / ${r(w)}px ${r(h)}px no-repeat`)
  let done = rows.findIndex((row) => rowAlpha(row, t) < 1)
  if (done < 0) done = rows.length
  const rest = rows.slice(done)
  if (done > 0) {
    if (!rest.length) return 'linear-gradient(#000, #000)'
    // bis dahin, wo das erste noch nicht fertige Stück beginnt
    const cut = Math.min(...rest.flatMap((row) => row.pieces.map((p) => p.y)))
    if (cut > 0) layers.push(`linear-gradient(#000, #000) 0 0 / 100% ${r(cut)}px no-repeat`)
    for (const row of rows.slice(0, done))
      for (const p of row.pieces) if (p.y + p.h > cut) layer('#000', p.x, p.y, p.w, p.h)
  }
  for (const row of rest) {
    const a = rowAlpha(row, t)
    if (a <= 0) continue
    const color = `rgb(0 0 0 / ${a.toFixed(3)})`
    const text = row.pieces.filter((p) => !p.block)
    if (text.length) {
      const x = Math.min(...text.map((p) => p.x))
      const y = Math.min(...text.map((p) => p.y))
      layer(color, x, y, Math.max(...text.map((p) => p.x + p.w)) - x, Math.max(...text.map((p) => p.y + p.h)) - y)
    }
    for (const p of row.pieces) if (p.block) layer(color, p.x, p.y, p.w, p.h)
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
  const end = revealMs(rows)
  const start = performance.now() + delay
  let frame = 0
  // ein paar Pixel von oben an den Platz sinken, so lange wie die Zeilen kommen
  const settle =
    typeof el.animate === 'function'
      ? el.animate([{ translate: `0 ${-SETTLE_PX}px` }, { translate: '0 0' }], {
          duration: end,
          delay,
          easing: 'cubic-bezier(0.2, 0, 0.2, 1)',
          fill: 'backwards',
        })
      : null
  const clear = () => {
    cancelAnimationFrame(frame)
    settle?.cancel()
    el.style.removeProperty('-webkit-mask')
    el.style.removeProperty('mask')
  }
  const draw = () => {
    const t = performance.now() - start
    if (t >= end) return clear()
    setMask(el, maskAt(rows, t))
    frame = requestAnimationFrame(draw)
  }
  setMask(el, maskAt(rows, -delay))
  frame = requestAnimationFrame(draw)
  return {
    stop: () => {
      cancelAnimationFrame(frame)
      settle?.pause()
    },
    clear,
  }
}

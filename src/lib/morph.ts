// Ein Fenster morpht aus dem Knopf, der es öffnet: Am Anfang hat es genau Lage, Größe und Ecken des Knopfs, dann wächst
// die Form fließend zum Fenster, und der Inhalt blendet beim Wachsen ein (wie Kacheln im Kontrollzentrum von iOS).
//
// Damit es auch auf schwächeren Geräten ohne Ruckeln läuft, bewegt sich fast nur, was die Grafikkarte allein kann
// (transform, opacity): Das Fenster selbst ist die Form und wird ungleichmäßig skaliert (vom Knopf zum Fenster), sein
// Inhalt steckt in einer inneren Ebene, die die Verzerrung wieder aufhebt und gleichmäßig wächst. Nur die Ecken
// (border-radius, elliptisch gegen die Verzerrung) zeichnet der Browser je Bild neu, und das ist bloß die leere Fläche
// des Fensters. Hier nur die Rechnung, ohne DOM; Popup.svelte erzeugt daraus Keyframes.

export interface Box {
  left: number
  top: number
  width: number
  height: number
}

/** Eckenradius aus CSS (`12px`, `50%`, `999px`) für ein Kästchen der Größe w × h */
export function cornerRadius(css: string, w: number, h: number): number {
  const v = parseFloat(css) || 0
  const r = css.trim().endsWith('%') ? (v / 100) * Math.min(w, h) : v
  return Math.max(0, Math.min(r, Math.min(w, h) / 2))
}

/** Ausgangslage: der Knopf, gemessen am fertigen Fenster */
export interface MorphStart {
  /** Breite und Höhe des Knopfs im Verhältnis zum Fenster */
  sx: number
  sy: number
  /** Versatz der Mitte (px, auf dem Bildschirm) */
  dx: number
  dy: number
  /** Eckenradius des Knopfs und des Fensters (px) */
  fromRadius: number
  toRadius: number
}

export function morphStart(from: Box, to: Box, fromRadius: number, toRadius: number): MorphStart {
  const min = 0.02
  return {
    sx: Math.max(min, from.width / to.width),
    sy: Math.max(min, from.height / to.height),
    dx: from.left + from.width / 2 - (to.left + to.width / 2),
    dy: from.top + from.height / 2 - (to.top + to.height / 2),
    fromRadius,
    toRadius,
  }
}

/** so deckend bleibt der Knopf, solange sein Fenster offen ist: er verschwindet nicht, er tritt zurück */
export const BUTTON_DIM = 0.6

const ramp = (x: number, from: number, to: number) => Math.min(1, Math.max(0, (x - from) / (to - from)))
const round = (x: number) => Math.round(x * 1e4) / 1e4 + 0

/**
 * Bild bei Fortschritt `p` (0 Knopf, 1 Fenster, darf bei einer Feder kurz über 1 hinaus):
 * - `x`, `y`, `sx`, `sy`: Verschiebung und Skalierung des Fensters (die Form)
 * - `rx`, `ry`: Eckenradius des Fensters in seinen eigenen px, so gewählt, dass er nach der Skalierung rund aussieht
 * - `cx`, `cy`: Skalierung der inneren Ebene, die die Verzerrung aufhebt: Der Inhalt wächst gleichmäßig mit der
 *   kleineren der beiden Seiten, passt also immer in die Form und wächst aus dem Knopf heraus (mit der größeren käme
 *   er bei einem breiten Knopf, etwa einer Listenzeile, übergroß herein und schrumpfte von außen ins Fenster)
 * - `content`: Deckkraft des Inhalts (blendet in der zweiten Hälfte ein), `skin`: Deckkraft der Haut in der Farbe des
 *   Knopfs (verblasst in der ersten)
 * - `shell`, `button`: Deckkraft des ganzen Fensters und des Knopfs: Der Knopf bleibt stehen und wird nur gedämpft
 *   (BUTTON_DIM), während das Fenster aus ihm wächst; ganz am Anfang blendet das Fenster ein, damit nichts aufflackert
 */
export function morphAt(p: number, s: MorphStart) {
  const q = 1 - p
  const sx = s.sx + (1 - s.sx) * p
  const sy = s.sy + (1 - s.sy) * p
  const uniform = Math.min(sx, sy)
  const r = Math.max(0, s.fromRadius * q + s.toRadius * p)
  return {
    x: round(s.dx * q),
    y: round(s.dy * q),
    sx: round(sx),
    sy: round(sy),
    rx: round(r / sx),
    ry: round(r / sy),
    cx: round(uniform / sx),
    cy: round(uniform / sy),
    content: round(ramp(p, 0.3, 0.75)),
    skin: round(1 - ramp(p, 0, 0.45)),
    shell: round(ramp(p, 0, 0.18)),
    button: round(1 - (1 - BUTTON_DIM) * ramp(p, 0, 0.3)),
  }
}

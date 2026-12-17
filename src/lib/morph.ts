// Ein Fenster morpht aus dem Knopf, der es öffnet: Am Anfang hat es genau Lage, Größe und Ecken des Knopfs, dann wächst
// die Form fließend zum Fenster, und der Inhalt blendet beim Wachsen ein (wie Kacheln im Kontrollzentrum von iOS).
// Technisch: Das Fenster wird gleichmäßig verkleinert (scale), auf den Knopf geschoben (translate) und per clip-path auf
// das Seitenverhältnis und die Ecken des Knopfs beschnitten. Alle drei laufen mit demselben Fortschritt p zurück.
// Hier nur die Rechnung, ohne DOM; Popup.svelte setzt sie um.

export interface Box {
  left: number
  top: number
  width: number
  height: number
}

/** Ausgangslage: wie das fertige Fenster verkleinert, verschoben und beschnitten sein muss, damit es der Knopf ist */
export interface MorphStart {
  /** Verkleinerung des Fensters */
  scale: number
  /** Versatz der Mitte (px, auf dem Bildschirm) */
  dx: number
  dy: number
  /** Beschnitt links/rechts und oben/unten in px des Fensters (vor dem Verkleinern) */
  insetX: number
  insetY: number
  /** Eckenradius des Beschnitts in px des Fensters */
  radius: number
}

/** Eckenradius aus CSS (`12px`, `50%`, `999px`) für ein Kästchen der Größe w × h */
export function cornerRadius(css: string, w: number, h: number): number {
  const v = parseFloat(css) || 0
  const r = css.trim().endsWith('%') ? (v / 100) * Math.min(w, h) : v
  return Math.max(0, Math.min(r, Math.min(w, h) / 2))
}

/**
 * Ausgangslage für das Fenster `to` aus dem Knopf `from` (Eckenradius `fromRadius`). Das Fenster wird so verkleinert,
 * dass es den Knopf in beiden Richtungen eben bedeckt; den Überstand schneidet der Beschnitt weg.
 */
export function morphStart(from: Box, to: Box, fromRadius: number): MorphStart {
  const scale = Math.max(from.width / to.width, from.height / to.height, 0.02)
  return {
    scale,
    dx: from.left + from.width / 2 - (to.left + to.width / 2),
    dy: from.top + from.height / 2 - (to.top + to.height / 2),
    insetX: Math.max(0, (to.width - from.width / scale) / 2),
    insetY: Math.max(0, (to.height - from.height / scale) / 2),
    radius: fromRadius / scale,
  }
}

/** Lage bei Fortschritt `p` (0 Knopf, 1 Fenster); die Ecken gehen vom Knopf zu `toRadius` über */
export function morphAt(p: number, s: MorphStart, toRadius: number) {
  const q = 1 - p
  const r = (x: number) => Math.round(x * 100) / 100 + 0
  return {
    scale: r(s.scale + (1 - s.scale) * p),
    x: r(s.dx * q),
    y: r(s.dy * q),
    insetX: r(Math.max(0, s.insetX * q)),
    insetY: r(Math.max(0, s.insetY * q)),
    radius: r(Math.max(0, s.radius * q + toRadius * p)),
  }
}

/**
 * Schatten des Fensters ohne Deckkraft (gleiche Liste, alle Farben durchsichtig): Der Beschnitt beim Morphen schneidet
 * den Schatten ab, darum blendet er danach von hier aus ein
 */
export function clearShadow(css: string): string {
  return css.replace(/rgba?\(([^,()]+),([^,()]+),([^,()]+)(?:,[^()]*)?\)/g, 'rgba($1,$2,$3, 0)')
}

// Das große Zeichen der Karte „Neues Wort“ schreibt sich mit Hanzi Writer selbst und geht danach weich in die
// Druckschrift über (components/lesson/IntroHanzi.svelte). Damit es dabei nicht springt, legt die App das
// geschriebene Zeichen genau auf das gedruckte: Sie misst den Tintenrahmen beider Fassungen und rechnet, wie weit sie
// das geschriebene verschieben und vergrößern muss. Schriftarten unterscheiden sich (Kaiti auf Apple-Geräten, sonst
// oft Noto), die Strichdaten (Make Me a Hanzi) nicht. Reine Rechenlogik.

/** Rechteck in Pixeln, y nach unten */
export interface Box {
  x0: number
  y0: number
  x1: number
  y1: number
}

/** Verschiebung und Vergrößerung: Punkt (x, y) landet bei (tx + k·x, ty + k·y) */
export interface Fit {
  k: number
  tx: number
  ty: number
}

/** Grenzen der Vergrößerung: weicht eine Schrift stärker ab, ist eher die Messung falsch */
export const MIN_K = 0.75
export const MAX_K = 1.3

/**
 * Tintenrahmen aus den Strichdaten (Umrisse im 1024er-Raster, y nach oben, Oberkante bei 900), als Anteil der
 * Kästchengröße mit y nach unten, so wie Hanzi Writer das Zeichen ohne Rand zeichnet. Die Kontrollpunkte der Kurven
 * zählen mit; sie liegen bei diesen Daten dicht an der Linie.
 */
export function strokeInk(strokes: readonly string[]): Box | null {
  let x0 = Infinity
  let y0 = Infinity
  let x1 = -Infinity
  let y1 = -Infinity
  for (const d of strokes) {
    const nums = d.match(/-?\d+(?:\.\d+)?/g)?.map(Number) ?? []
    for (let i = 0; i + 1 < nums.length; i += 2) {
      const x = nums[i] / 1024
      const y = (900 - nums[i + 1]) / 1024
      if (x < x0) x0 = x
      if (x > x1) x1 = x
      if (y < y0) y0 = y
      if (y > y1) y1 = y
    }
  }
  return x1 > x0 && y1 >= y0 ? { x0, y0, x1, y1 } : null
}

/** Rahmen um den Faktor `k` vergrößern (vom Ursprung aus) */
export function scaleBox(b: Box, k: number): Box {
  return { x0: b.x0 * k, y0: b.y0 * k, x1: b.x1 * k, y1: b.y1 * k }
}

/**
 * Wie das geschriebene Zeichen (Rahmen `from`) auf das gedruckte (`to`) kommt: gleiche Mitte, Größe nach der längeren
 * Seite. So passen auch flache Zeichen wie 一, deren Höhe nur die Strichdicke ist und von Schrift zu Schrift stark
 * schwankt.
 */
export function fitInk(from: Box, to: Box): Fit {
  const fw = from.x1 - from.x0
  const fh = from.y1 - from.y0
  const tw = to.x1 - to.x0
  const th = to.y1 - to.y0
  const raw = Math.max(tw, th) / Math.max(fw, fh)
  const k = Number.isFinite(raw) && raw > 0 ? Math.min(MAX_K, Math.max(MIN_K, raw)) : 1
  return {
    k,
    tx: (to.x0 + to.x1) / 2 - k * ((from.x0 + from.x1) / 2),
    ty: (to.y0 + to.y1) / 2 - k * ((from.y0 + from.y1) / 2),
  }
}

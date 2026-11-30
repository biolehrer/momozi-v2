// Was Momo erklärt, bleibt scharf: Der unscharfe Schleier hinter seinem Hinweis bekommt dort ein Loch mit runden Ecken
// (clip-path mit evenodd), darum liegt ein heller Ring (components/momo/MomoLayer.svelte). Reine Rechenlogik.

export interface Rect {
  x: number
  y: number
  w: number
  h: number
}

/**
 * Bereich um ein Element (getBoundingClientRect) mit etwas Luft, auf den Bildschirm beschränkt; null, wenn nichts zu
 * sehen ist (auch bei einem Element ohne eigene Fläche, etwa mit display: contents)
 */
export function spotRect(
  r: { left: number; top: number; width: number; height: number },
  vw: number,
  vh: number,
  pad = 8,
): Rect | null {
  if (r.width <= 0 || r.height <= 0) return null
  const x = Math.max(0, r.left - pad)
  const y = Math.max(0, r.top - pad)
  const x2 = Math.min(vw, r.left + r.width + pad)
  const y2 = Math.min(vh, r.top + r.height + pad)
  if (x2 - x < 4 || y2 - y < 4) return null
  return { x, y, w: x2 - x, h: y2 - y }
}

/** clip-path für den Schleier (Bildschirm vw × vh): die ganze Fläche ohne das abgerundete Rechteck `s` */
export function holeClip(vw: number, vh: number, s: Rect, radius = 16): string {
  const n = (v: number) => Math.round(v * 10) / 10
  const k = n(Math.max(0, Math.min(radius, s.w / 2, s.h / 2)))
  const [x, y, x2, y2] = [n(s.x), n(s.y), n(s.x + s.w), n(s.y + s.h)]
  const arc = (ex: number, ey: number) => `A${k} ${k} 0 0 1 ${n(ex)} ${n(ey)}`
  const hole =
    `M${n(x + k)} ${y}H${n(x2 - k)}${arc(x2, y + k)}V${n(y2 - k)}${arc(x2 - k, y2)}` +
    `H${n(x + k)}${arc(x, y2 - k)}V${n(y + k)}${arc(x + k, y)}Z`
  return `path(evenodd, "M0 0H${n(vw)}V${n(vh)}H0Z${hole}")`
}

// Bausteine im Antwortfeld per Ziehen umsortieren (components/lesson/BuildSentence.svelte): wohin ein gezogener
// Baustein fällt und wie die Reihe danach aussieht. Reine Rechenlogik ohne DOM, damit sie sich testen lässt.

export interface Box {
  left: number
  top: number
  width: number
  height: number
}

/**
 * Stelle, an der ein Baustein landet, wenn seine Mitte bei (x, y) steht: Die Bausteine stehen zeilenweise von links
 * nach rechts (`boxes` in dieser Reihenfolge, ohne den gezogenen). Es zählt die Zeile, deren Mitte am nächsten liegt,
 * auch wenn der Punkt über oder unter dem Feld ist; in ihr landet er vor dem ersten Baustein, dessen Mitte rechts vom
 * Punkt liegt, sonst hinter ihrem letzten. So muss man beim Dazwischenschieben nicht genau die Höhe der Zeile treffen.
 */
export function dropIndex(boxes: readonly Box[], x: number, y: number): number {
  if (!boxes.length) return 0
  // Zeilen: aufeinanderfolgende Bausteine, deren Oberkanten nah beieinander liegen
  const rows: { from: number; to: number; mid: number }[] = []
  boxes.forEach((b, i) => {
    const row = rows[rows.length - 1]
    if (row && Math.abs(b.top - boxes[row.from].top) < b.height / 2) row.to = i
    else rows.push({ from: i, to: i, mid: b.top + b.height / 2 })
  })
  let row = rows[0]
  for (const r of rows) if (Math.abs(y - r.mid) < Math.abs(y - row.mid)) row = r
  for (let i = row.from; i <= row.to; i++) if (x < boxes[i].left + boxes[i].width / 2) return i
  return row.to + 1
}

/** Reihe, in der das Element an Stelle `from` an Stelle `to` steht (`to` gezählt in der Reihe ohne das Element) */
export function moved<T>(items: readonly T[], from: number, to: number): T[] {
  if (from < 0 || from >= items.length) return [...items]
  const rest = items.filter((_, i) => i !== from)
  const at = Math.max(0, Math.min(to, rest.length))
  return [...rest.slice(0, at), items[from], ...rest.slice(at)]
}

/**
 * Gefühlte Dauer (s, `response` der Feder in lib/motion.ts), in der ein Baustein an seinen Platz gleitet: kurze Wege
 * kurz, lange etwas länger, nie träge. Eine echte Feder statt einer gestauchten Kurve: Sie läuft weich an und aus.
 */
export function glideResponse(distance: number): number {
  return Math.round(Math.min(0.42, Math.max(0.3, 0.28 + distance * 0.0003)) * 1000) / 1000
}

/** Punkt der Fingerbahn beim Ziehen (t in ms) */
export interface Sample {
  t: number
  x: number
  y: number
}

/**
 * Wer beim Antippen wackelt oder ein Stück rutscht, hat trotzdem getippt: Bis zu diesem Abstand zwischen Aufsetzen
 * und Loslassen (px) und dieser Dauer (ms) zählt es als Tipp, auch wenn der Baustein schon kurz mitgezogen wurde.
 */
export const TAP_SLOP = 24
export const TAP_MS = 500

export function isTap(distance: number, ms: number): boolean {
  return distance < TAP_SLOP && ms < TAP_MS
}

/** Geschwindigkeit (px/ms) beim Loslassen, gemessen über die letzten `span` ms der Fingerbahn */
export function releaseVelocity(samples: readonly Sample[], span = 80): { vx: number; vy: number } {
  const last = samples[samples.length - 1]
  const first = samples.find((s) => s.t >= last?.t - span)
  if (!last || !first || last.t - first.t <= 0) return { vx: 0, vy: 0 }
  const dt = last.t - first.t
  return { vx: (last.x - first.x) / dt, vy: (last.y - first.y) / dt }
}

/** ab dieser Geschwindigkeit (px/ms, also 300 px/s) ist Loslassen ein Schnipsen */
export const FLING_SPEED = 0.3
/** so weit (Grad) darf die Richtung vom Weg zum Ziel abweichen */
const FLING_ANGLE = 50

/**
 * Schnipst der Finger den Baustein von `from` aus auf das Feld `target` zu? Gemessen wird die Richtung zum nächsten
 * Punkt des Felds, nicht zu seiner Mitte: Nach oben geschnipst trifft man ein breites Feld darüber auch vom Rand aus.
 */
export function flungToward(v: { vx: number; vy: number }, from: { x: number; y: number }, target: Box): boolean {
  const speed = Math.hypot(v.vx, v.vy)
  if (speed < FLING_SPEED) return false
  const nx = Math.min(Math.max(from.x, target.left), target.left + target.width) - from.x
  const ny = Math.min(Math.max(from.y, target.top), target.top + target.height) - from.y
  const d = Math.hypot(nx, ny)
  if (d < 1) return false
  return (v.vx * nx + v.vy * ny) / (speed * d) >= Math.cos((FLING_ANGLE * Math.PI) / 180)
}

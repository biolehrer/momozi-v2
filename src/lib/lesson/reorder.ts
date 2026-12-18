// Bausteine im Antwortfeld per Ziehen umsortieren (components/lesson/BuildSentence.svelte): wohin ein gezogener
// Baustein fällt und wie die Reihe danach aussieht. Reine Rechenlogik ohne DOM, damit sie sich testen lässt.

export interface Box {
  left: number
  top: number
  width: number
  height: number
}

/**
 * Stelle, an der ein Baustein landet, wenn er bei (x, y) losgelassen wird: vor dem ersten Baustein, der nach dieser
 * Stelle kommt. Die Bausteine stehen zeilenweise von links nach rechts (`boxes` in dieser Reihenfolge, ohne den
 * gezogenen). Liegt der Punkt über einer Zeile, zählt die Mitte jedes Bausteins; liegt er darüber, kommt er davor.
 */
export function dropIndex(boxes: readonly Box[], x: number, y: number): number {
  for (let i = 0; i < boxes.length; i++) {
    const b = boxes[i]
    if (y < b.top) return i
    if (y <= b.top + b.height && x < b.left + b.width / 2) return i
  }
  return boxes.length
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

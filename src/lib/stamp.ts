// Kleiner Stempel an geschafften Lektionen im Lernpfad (views/Path.svelte): als Bestätigung und kleines Sammeln, wie
// der große Stempel am Ende einer Lektion (好 im Siegelrot). Damit die Reihe nicht wie gedruckt aussieht, sitzt jeder
// Stempel etwas anders: gedreht und um ein paar Pixel versetzt, je Lektion fest (aus ihrer id), also bei jedem Öffnen
// gleich. Reine Rechenlogik.

export interface StampPose {
  /** Drehung in Grad, nie fast gerade (mindestens MIN_TURN) */
  rot: number
  /** Versatz in px */
  dx: number
  dy: number
}

export const MAX_TURN = 16
export const MIN_TURN = 5
export const MAX_SHIFT = 3

/** FNV-1a über die Zeichen der id */
function hash(id: string): number {
  let h = 0x811c9dc5
  for (const ch of id) {
    h ^= ch.codePointAt(0)!
    h = Math.imul(h, 0x01000193)
  }
  return h >>> 0
}

export function stampPose(id: string): StampPose {
  const h = hash(id)
  const part = (shift: number) => ((h >>> shift) & 0xff) / 255
  const turn = MIN_TURN + Math.round((MAX_TURN - MIN_TURN) * part(0))
  return {
    rot: (h & 0x1000000 ? 1 : -1) * turn,
    dx: Math.round(-MAX_SHIFT + 2 * MAX_SHIFT * part(8)),
    dy: Math.round(-MAX_SHIFT + 2 * MAX_SHIFT * part(16)),
  }
}

// Kleiner Stempel 好 im Siegelrot im Lernpfad (views/Path.svelte), sparsam: nur am bestandenen Test am Ende einer
// Einheit und am bestandenen Abschlusstest, also einmal je Einheit. Ein Stempel an jeder geschafften Lektion war dem
// Nutzer zu viel (1.12.2026). Damit die Stempel nicht wie gedruckt aussehen, sitzt jeder etwas anders: gedreht und um
// ein paar Pixel versetzt, je Knoten fest (aus seiner id), also bei jedem Öffnen gleich. Reine Rechenlogik.

/** Knoten, die geschafft einen Stempel tragen: der Test einer Einheit und der Abschlusstest der Stufe */
export const STAMP_KINDS = ['wiederholung', 'test'] as const

/** trägt ein geschaffter Knoten dieser Art einen Stempel? */
export function hasStamp(kind: string): boolean {
  return (STAMP_KINDS as readonly string[]).includes(kind)
}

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

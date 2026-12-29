// Landschaften der HSK-6-Rollen 28–36 (Lenas fünftes Jahr), gezeichnet mit dem Werkzeugkasten aus ink.ts; Liste,
// Zusammenführung und Regeln in scenery-hsk6.ts.

import { add, type Ctx, hills, mist, mountains, sky } from './ink'
import type { MiniKit } from './scenery-hsk4'

export const SCENES_HSK6_4 = ['fruehlingsgarten', 'fruehstueck', 'pruefungszellen', 'tianqiao', 'kohle', 'speicherstadt', 'leuchtfeuer', 'ehrenbogen', 'mittelachse'] as const
type Scene = (typeof SCENES_HSK6_4)[number]

/** Vorzeichnung: nur Himmel, Berge, Nebel, Hügel und Boden */
function sketch(c: Ctx) {
  const { W, H, r, out } = c
  sky(c, W * 0.2 + r() * 100)
  mountains(c, 'far', 'sanft', { base: 0.46, top: 0.2, vary: 0.08, wide: [1, 1.6], gap: [-0.2, 0.4], shoulders: 2 })
  mist(c, 0.42, 0.18)
  add(out, 'mid', hills(r, W, H * 0.76, H * 0.012, 240, H))
  add(out, 'ground', hills(r, W, H * 0.94, H * 0.006, 240, H))
}

export const DRAW_HSK6_4: Record<Scene, (c: Ctx) => void> = {
  fruehlingsgarten: sketch,
  fruehstueck: sketch,
  pruefungszellen: sketch,
  tianqiao: sketch,
  kohle: sketch,
  speicherstadt: sketch,
  leuchtfeuer: sketch,
  ehrenbogen: sketch,
  mittelachse: sketch,
}

/** Kleines Bild der Rollen 28–36 für „Alle Rollen“; false, wenn `kind` nicht hierher gehört */
export function miniHsk6_4(kind: string, k: MiniKit): boolean {
  const { hills2, ground } = k
  if (!(SCENES_HSK6_4 as readonly string[]).includes(kind)) return false
  hills2(0.7, 'sanft', 0.36, [44, 66], [-8, 6])
  add(k.out, 'arch', `M20 ${k.H * 0.86} h30 v-8 h-30 Z`)
  ground(0.86)
  return true
}

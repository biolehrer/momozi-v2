// Landschaften der 36 Rollen von HSK 6 (Lenas fünftes Jahr in Peking): Teil 1 sind die Rollen 1–18 (Januar bis Juni),
// Teil 2 die Rollen 19–36 (Juli bis Dezember). Gezeichnet in vier Dateien (Rollen 1–10, 11–18, 19–27, 28–36), hier zu
// einer Liste zusammengeführt. Regeln wie in HSK 1–5: jede Landschaft klar chinesisch, ein Hauptmotiv, das keine frühere
// Stufe zeigt, nichts hängt frei in der Luft und nichts schwebt; Hauptreihe auf gemeinsamer Grundlinie in Gruppen mit
// Lücken, mehrere Bauarten und Baumformen gemischt, unten sparsam und nur dort ein gerader Streifen, wo er Mauer, Straße
// oder Ufer ist.

import { DRAW_HSK6_1, miniHsk6_1, SCENES_HSK6_1 } from './scenery-hsk6-1'
import { DRAW_HSK6_2, miniHsk6_2, SCENES_HSK6_2 } from './scenery-hsk6-2'
import { DRAW_HSK6_3, miniHsk6_3, SCENES_HSK6_3 } from './scenery-hsk6-3'
import { DRAW_HSK6_4, miniHsk6_4, SCENES_HSK6_4 } from './scenery-hsk6-4'
import type { MiniKit } from './scenery-hsk4'

export const SCENES_HSK6 = [...SCENES_HSK6_1, ...SCENES_HSK6_2, ...SCENES_HSK6_3, ...SCENES_HSK6_4] as const
export type Hsk6Scene = (typeof SCENES_HSK6)[number]

export const DRAW_HSK6 = { ...DRAW_HSK6_1, ...DRAW_HSK6_2, ...DRAW_HSK6_3, ...DRAW_HSK6_4 }

/** Rollen, die schon gezeichnet sind; die übrigen zeigen bis dahin wie bisher Bilder aus HSK 1 */
export const HSK6_DRAWN = SCENES_HSK6_1.length

const SET = new Set<string>(SCENES_HSK6)
export const isHsk6Scene = (kind: string): kind is Hsk6Scene => SET.has(kind)

/** Kleines Bild einer HSK-6-Rolle für „Alle Rollen“ */
export function miniHsk6(kind: Hsk6Scene, k: MiniKit) {
  if (!miniHsk6_1(kind, k) && !miniHsk6_2(kind, k) && !miniHsk6_3(kind, k)) miniHsk6_4(kind, k)
}

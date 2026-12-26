// Landschaften der 32 Rollen von HSK 5 (Lenas viertes Jahr in Peking): Teil 1 sind die Rollen 1–16 (Januar bis Juni),
// Teil 2 die Rollen 17–32 (Juli bis Dezember). Gezeichnet in vier Dateien zu je acht Rollen, hier zu einer Liste
// zusammengeführt. Regeln wie in HSK 1–4: jede Landschaft klar chinesisch, ein Hauptmotiv, das keine frühere Stufe
// zeigt, nichts hängt frei in der Luft; Hauptreihe auf gemeinsamer Grundlinie in Gruppen mit Lücken, mehrere Bauarten
// und Baumformen gemischt, unten sparsam.

import { DRAW_HSK5_1, miniHsk5_1, SCENES_HSK5_1 } from './scenery-hsk5-1'
import { DRAW_HSK5_2, miniHsk5_2, SCENES_HSK5_2 } from './scenery-hsk5-2'
import { DRAW_HSK5_3, miniHsk5_3, SCENES_HSK5_3 } from './scenery-hsk5-3'
import { DRAW_HSK5_4, miniHsk5_4, SCENES_HSK5_4 } from './scenery-hsk5-4'
import type { MiniKit } from './scenery-hsk4'

export const SCENES_HSK5 = [...SCENES_HSK5_1, ...SCENES_HSK5_2, ...SCENES_HSK5_3, ...SCENES_HSK5_4] as const
export type Hsk5Scene = (typeof SCENES_HSK5)[number]

export const DRAW_HSK5 = { ...DRAW_HSK5_1, ...DRAW_HSK5_2, ...DRAW_HSK5_3, ...DRAW_HSK5_4 }

const SET = new Set<string>(SCENES_HSK5)
export const isHsk5Scene = (kind: string): kind is Hsk5Scene => SET.has(kind)

/** Kleines Bild einer HSK-5-Rolle für „Alle Rollen“ */
export function miniHsk5(kind: Hsk5Scene, k: MiniKit) {
  if (!miniHsk5_1(kind, k) && !miniHsk5_2(kind, k) && !miniHsk5_3(kind, k)) miniHsk5_4(kind, k)
}

// Landschaften der HSK-5-Rollen 1–8 (Lenas viertes Jahr), gezeichnet mit dem Werkzeugkasten aus ink.ts; Liste,
// Zusammenführung und Regeln in scenery-hsk5.ts. Noch Vorzeichnungen: Himmel, Berge, Nebel und Boden ohne Hauptmotiv.

import { add, type Ctx, f, hills, mist, mountains, sky } from './ink'
import type { MiniKit } from './scenery-hsk4'

export const SCENES_HSK5_1 = ['bahnhof', 'wohnheim', 'hofhaus', 'tierlaternen', 'aprikosen', 'baugeruest', 'loewentanz', 'flieder'] as const
type Scene = (typeof SCENES_HSK5_1)[number]

/** Vorzeichnung: nur Himmel, Berge, Nebel, Hügel und Boden */
function sketch(c: Ctx) {
  const { W, H, r, out } = c
  sky(c, W * 0.2 + r() * 100)
  mountains(c, 'far', 'sanft', { base: 0.46, top: 0.2, vary: 0.08, wide: [1, 1.6], gap: [-0.2, 0.4], shoulders: 2 })
  mist(c, 0.42, 0.18)
  add(out, 'mid', hills(r, W, H * 0.76, H * 0.012, 240, H))
  add(out, 'ground', hills(r, W, H * 0.94, H * 0.006, 240, H))
}

/** HSK 5, Rolle 1, Wiedersehen mit Xinyi: Vorzeichnung */
function bahnhof(c: Ctx) {
  sketch(c)
}

/** HSK 5, Rolle 2, Nächte für die Hausarbeit: Vorzeichnung */
function wohnheim(c: Ctx) {
  sketch(c)
}

/** HSK 5, Rolle 3, Xiaoyu bei Haorans Eltern: Vorzeichnung */
function hofhaus(c: Ctx) {
  sketch(c)
}

/** HSK 5, Rolle 4, Neujahr und die zwölf Tiere: Vorzeichnung */
function tierlaternen(c: Ctx) {
  sketch(c)
}

/** HSK 5, Rolle 5, Haoran will kündigen: Vorzeichnung */
function aprikosen(c: Ctx) {
  sketch(c)
}

/** HSK 5, Rolle 6, Mietvertrag für den Baozi-Laden: Vorzeichnung */
function baugeruest(c: Ctx) {
  sketch(c)
}

/** HSK 5, Rolle 7, Eröffnung mit Löwentanz: Vorzeichnung */
function loewentanz(c: Ctx) {
  sketch(c)
}

/** HSK 5, Rolle 8, Rechnen im Baozi-Laden: Vorzeichnung */
function flieder(c: Ctx) {
  sketch(c)
}

export const DRAW_HSK5_1: Record<Scene, (c: Ctx) => void> = {
  bahnhof,
  wohnheim,
  hofhaus,
  tierlaternen,
  aprikosen,
  baugeruest,
  loewentanz,
  flieder,
}

/** Kleines Bild der Rollen 1–8 für „Alle Rollen“; false, wenn `kind` nicht hierher gehört */
export function miniHsk5_1(kind: string, k: MiniKit): boolean {
  const { out, H, hills2, ground } = k
  switch (kind as Scene) {
    case 'bahnhof':
      hills2(0.7, 'sanft', 0.42, [50, 70], [-8, 6])
      ground(0.84)
      add(out, 'accent', `M40 ${f(H * 0.84)} h8 v-8 h-8 Z`)
      return true
    case 'wohnheim':
      hills2(0.7, 'sanft', 0.42, [50, 70], [-8, 6])
      ground(0.84)
      add(out, 'accent', `M40 ${f(H * 0.84)} h8 v-8 h-8 Z`)
      return true
    case 'hofhaus':
      hills2(0.7, 'sanft', 0.42, [50, 70], [-8, 6])
      ground(0.84)
      add(out, 'accent', `M40 ${f(H * 0.84)} h8 v-8 h-8 Z`)
      return true
    case 'tierlaternen':
      hills2(0.7, 'sanft', 0.42, [50, 70], [-8, 6])
      ground(0.84)
      add(out, 'accent', `M40 ${f(H * 0.84)} h8 v-8 h-8 Z`)
      return true
    case 'aprikosen':
      hills2(0.7, 'sanft', 0.42, [50, 70], [-8, 6])
      ground(0.84)
      add(out, 'accent', `M40 ${f(H * 0.84)} h8 v-8 h-8 Z`)
      return true
    case 'baugeruest':
      hills2(0.7, 'sanft', 0.42, [50, 70], [-8, 6])
      ground(0.84)
      add(out, 'accent', `M40 ${f(H * 0.84)} h8 v-8 h-8 Z`)
      return true
    case 'loewentanz':
      hills2(0.7, 'sanft', 0.42, [50, 70], [-8, 6])
      ground(0.84)
      add(out, 'accent', `M40 ${f(H * 0.84)} h8 v-8 h-8 Z`)
      return true
    case 'flieder':
      hills2(0.7, 'sanft', 0.42, [50, 70], [-8, 6])
      ground(0.84)
      add(out, 'accent', `M40 ${f(H * 0.84)} h8 v-8 h-8 Z`)
      return true
  }
  return false
}

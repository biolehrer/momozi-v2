// Landschaften der HSK-5-Rollen 9–16 (Lenas viertes Jahr), gezeichnet mit dem Werkzeugkasten aus ink.ts; Liste,
// Zusammenführung und Regeln in scenery-hsk5.ts. Noch Vorzeichnungen: Himmel, Berge, Nebel und Boden ohne Hauptmotiv.

import { add, type Ctx, f, hills, mist, mountains, sky } from './ink'
import type { MiniKit } from './scenery-hsk4'

export const SCENES_HSK5_2 = ['morgengymnastik', 'birnbluete', 'heilkunde', 'yamen', 'olympiapark', 'akademie', 'drachenboot', 'flohmarkt'] as const
type Scene = (typeof SCENES_HSK5_2)[number]

/** Vorzeichnung: nur Himmel, Berge, Nebel, Hügel und Boden */
function sketch(c: Ctx) {
  const { W, H, r, out } = c
  sky(c, W * 0.2 + r() * 100)
  mountains(c, 'far', 'sanft', { base: 0.46, top: 0.2, vary: 0.08, wide: [1, 1.6], gap: [-0.2, 0.4], shoulders: 2 })
  mist(c, 0.42, 0.18)
  add(out, 'mid', hills(r, W, H * 0.76, H * 0.012, 240, H))
  add(out, 'ground', hills(r, W, H * 0.94, H * 0.006, 240, H))
}

/** HSK 5, Rolle 9, Lenas frecher Schüler: Vorzeichnung */
function morgengymnastik(c: Ctx) {
  sketch(c)
}

/** HSK 5, Rolle 10, Säen bei Xinyis Opa: Vorzeichnung */
function birnbluete(c: Ctx) {
  sketch(c)
}

/** HSK 5, Rolle 11, Unfall und Notaufnahme: Vorzeichnung */
function heilkunde(c: Ctx) {
  sketch(c)
}

/** HSK 5, Rolle 12, Polizei und Versicherung: Vorzeichnung */
function yamen(c: Ctx) {
  sketch(c)
}

/** HSK 5, Rolle 13, Das E-Bike auf der Messe: Vorzeichnung */
function olympiapark(c: Ctx) {
  sketch(c)
}

/** HSK 5, Rolle 14, Lenas erster Vortrag: Vorzeichnung */
function akademie(c: Ctx) {
  sketch(c)
}

/** HSK 5, Rolle 15, Der Podcast geht live: Vorzeichnung */
function drachenboot(c: Ctx) {
  sketch(c)
}

/** HSK 5, Rolle 16, Bewerbung für Hamburg: Vorzeichnung */
function flohmarkt(c: Ctx) {
  sketch(c)
}

export const DRAW_HSK5_2: Record<Scene, (c: Ctx) => void> = {
  morgengymnastik,
  birnbluete,
  heilkunde,
  yamen,
  olympiapark,
  akademie,
  drachenboot,
  flohmarkt,
}

/** Kleines Bild der Rollen 9–16 für „Alle Rollen“; false, wenn `kind` nicht hierher gehört */
export function miniHsk5_2(kind: string, k: MiniKit): boolean {
  const { out, H, hills2, ground } = k
  switch (kind as Scene) {
    case 'morgengymnastik':
      hills2(0.7, 'sanft', 0.42, [50, 70], [-8, 6])
      ground(0.84)
      add(out, 'accent', `M40 ${f(H * 0.84)} h8 v-8 h-8 Z`)
      return true
    case 'birnbluete':
      hills2(0.7, 'sanft', 0.42, [50, 70], [-8, 6])
      ground(0.84)
      add(out, 'accent', `M40 ${f(H * 0.84)} h8 v-8 h-8 Z`)
      return true
    case 'heilkunde':
      hills2(0.7, 'sanft', 0.42, [50, 70], [-8, 6])
      ground(0.84)
      add(out, 'accent', `M40 ${f(H * 0.84)} h8 v-8 h-8 Z`)
      return true
    case 'yamen':
      hills2(0.7, 'sanft', 0.42, [50, 70], [-8, 6])
      ground(0.84)
      add(out, 'accent', `M40 ${f(H * 0.84)} h8 v-8 h-8 Z`)
      return true
    case 'olympiapark':
      hills2(0.7, 'sanft', 0.42, [50, 70], [-8, 6])
      ground(0.84)
      add(out, 'accent', `M40 ${f(H * 0.84)} h8 v-8 h-8 Z`)
      return true
    case 'akademie':
      hills2(0.7, 'sanft', 0.42, [50, 70], [-8, 6])
      ground(0.84)
      add(out, 'accent', `M40 ${f(H * 0.84)} h8 v-8 h-8 Z`)
      return true
    case 'drachenboot':
      hills2(0.7, 'sanft', 0.42, [50, 70], [-8, 6])
      ground(0.84)
      add(out, 'accent', `M40 ${f(H * 0.84)} h8 v-8 h-8 Z`)
      return true
    case 'flohmarkt':
      hills2(0.7, 'sanft', 0.42, [50, 70], [-8, 6])
      ground(0.84)
      add(out, 'accent', `M40 ${f(H * 0.84)} h8 v-8 h-8 Z`)
      return true
  }
  return false
}

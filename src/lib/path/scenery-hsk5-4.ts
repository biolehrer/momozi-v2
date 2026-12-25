// Landschaften der HSK-5-Rollen 25–32 (Lenas viertes Jahr), gezeichnet mit dem Werkzeugkasten aus ink.ts; Liste,
// Zusammenführung und Regeln in scenery-hsk5.ts. Noch Vorzeichnungen: Himmel, Berge, Nebel und Boden ohne Hauptmotiv.

import { add, type Ctx, f, hills, mist, mountains, sky } from './ink'
import type { MiniKit } from './scenery-hsk4'

export const SCENES_HSK5_4 = ['theaterbuehne', 'leitern', 'raureif', 'westsee', 'taishan', 'wunschbaum', 'himmelsaltar', 'glocke'] as const
type Scene = (typeof SCENES_HSK5_4)[number]

/** Vorzeichnung: nur Himmel, Berge, Nebel, Hügel und Boden */
function sketch(c: Ctx) {
  const { W, H, r, out } = c
  sky(c, W * 0.2 + r() * 100)
  mountains(c, 'far', 'sanft', { base: 0.46, top: 0.2, vary: 0.08, wide: [1, 1.6], gap: [-0.2, 0.4], shoulders: 2 })
  mist(c, 0.42, 0.18)
  add(out, 'mid', hills(r, W, H * 0.76, H * 0.012, 240, H))
  add(out, 'ground', hills(r, W, H * 0.94, H * 0.006, 240, H))
}

/** HSK 5, Rolle 25, Theater und Wushu an der Uni: Vorzeichnung */
function theaterbuehne(c: Ctx) {
  sketch(c)
}

/** HSK 5, Rolle 26, Freiwillig an der Bergschule: Vorzeichnung */
function leitern(c: Ctx) {
  sketch(c)
}

/** HSK 5, Rolle 27, Betrug am Telefon: Vorzeichnung */
function raureif(c: Ctx) {
  sketch(c)
}

/** HSK 5, Rolle 28, Wofür wir Geld ausgeben: Vorzeichnung */
function westsee(c: Ctx) {
  sketch(c)
}

/** HSK 5, Rolle 29, Beamtenprüfung oder eigener Weg: Vorzeichnung */
function taishan(c: Ctx) {
  sketch(c)
}

/** HSK 5, Rolle 30, Haorans Heiratsantrag: Vorzeichnung */
function wunschbaum(c: Ctx) {
  sketch(c)
}

/** HSK 5, Rolle 31, Alte Fotos zur Wintersonnenwende: Vorzeichnung */
function himmelsaltar(c: Ctx) {
  sketch(c)
}

/** HSK 5, Rolle 32, Rückblick und Xinyis Zusage: Vorzeichnung */
function glocke(c: Ctx) {
  sketch(c)
}

export const DRAW_HSK5_4: Record<Scene, (c: Ctx) => void> = {
  theaterbuehne,
  leitern,
  raureif,
  westsee,
  taishan,
  wunschbaum,
  himmelsaltar,
  glocke,
}

/** Kleines Bild der Rollen 25–32 für „Alle Rollen“; false, wenn `kind` nicht hierher gehört */
export function miniHsk5_4(kind: string, k: MiniKit): boolean {
  const { out, H, hills2, ground } = k
  switch (kind as Scene) {
    case 'theaterbuehne':
      hills2(0.7, 'sanft', 0.42, [50, 70], [-8, 6])
      ground(0.84)
      add(out, 'accent', `M40 ${f(H * 0.84)} h8 v-8 h-8 Z`)
      return true
    case 'leitern':
      hills2(0.7, 'sanft', 0.42, [50, 70], [-8, 6])
      ground(0.84)
      add(out, 'accent', `M40 ${f(H * 0.84)} h8 v-8 h-8 Z`)
      return true
    case 'raureif':
      hills2(0.7, 'sanft', 0.42, [50, 70], [-8, 6])
      ground(0.84)
      add(out, 'accent', `M40 ${f(H * 0.84)} h8 v-8 h-8 Z`)
      return true
    case 'westsee':
      hills2(0.7, 'sanft', 0.42, [50, 70], [-8, 6])
      ground(0.84)
      add(out, 'accent', `M40 ${f(H * 0.84)} h8 v-8 h-8 Z`)
      return true
    case 'taishan':
      hills2(0.7, 'sanft', 0.42, [50, 70], [-8, 6])
      ground(0.84)
      add(out, 'accent', `M40 ${f(H * 0.84)} h8 v-8 h-8 Z`)
      return true
    case 'wunschbaum':
      hills2(0.7, 'sanft', 0.42, [50, 70], [-8, 6])
      ground(0.84)
      add(out, 'accent', `M40 ${f(H * 0.84)} h8 v-8 h-8 Z`)
      return true
    case 'himmelsaltar':
      hills2(0.7, 'sanft', 0.42, [50, 70], [-8, 6])
      ground(0.84)
      add(out, 'accent', `M40 ${f(H * 0.84)} h8 v-8 h-8 Z`)
      return true
    case 'glocke':
      hills2(0.7, 'sanft', 0.42, [50, 70], [-8, 6])
      ground(0.84)
      add(out, 'accent', `M40 ${f(H * 0.84)} h8 v-8 h-8 Z`)
      return true
  }
  return false
}

// Landschaften der HSK-5-Rollen 17–24 (Lenas viertes Jahr), gezeichnet mit dem Werkzeugkasten aus ink.ts; Liste,
// Zusammenführung und Regeln in scenery-hsk5.ts. Noch Vorzeichnungen: Himmel, Berge, Nebel und Boden ohne Hauptmotiv.

import { add, type Ctx, f, hills, mist, mountains, sky } from './ink'
import type { MiniKit } from './scenery-hsk4'

export const SCENES_HSK5_3 = ['nachtmarkt', 'tonkrieger', 'dunhuang', 'dampfkoerbe', 'liulichang', 'tauben', 'marathon', 'sternwarte'] as const
type Scene = (typeof SCENES_HSK5_3)[number]

/** Vorzeichnung: nur Himmel, Berge, Nebel, Hügel und Boden */
function sketch(c: Ctx) {
  const { W, H, r, out } = c
  sky(c, W * 0.2 + r() * 100)
  mountains(c, 'far', 'sanft', { base: 0.46, top: 0.2, vary: 0.08, wide: [1, 1.6], gap: [-0.2, 0.4], shoulders: 2 })
  mist(c, 0.42, 0.18)
  add(out, 'mid', hills(r, W, H * 0.76, H * 0.012, 240, H))
  add(out, 'ground', hills(r, W, H * 0.94, H * 0.006, 240, H))
}

/** HSK 5, Rolle 17, Lenas Schwester in Peking: Vorzeichnung */
function nachtmarkt(c: Ctx) {
  sketch(c)
}

/** HSK 5, Rolle 18, Die Tonkrieger in Xi’an: Vorzeichnung */
function tonkrieger(c: Ctx) {
  sketch(c)
}

/** HSK 5, Rolle 19, Sterne über Dunhuang: Vorzeichnung */
function dunhuang(c: Ctx) {
  sketch(c)
}

/** HSK 5, Rolle 20, Kontrolle im Baozi-Laden: Vorzeichnung */
function dampfkoerbe(c: Ctx) {
  sketch(c)
}

/** HSK 5, Rolle 21, Praktikum im Verlag: Vorzeichnung */
function liulichang(c: Ctx) {
  sketch(c)
}

/** HSK 5, Rolle 22, Das Hutong wird erneuert: Vorzeichnung */
function tauben(c: Ctx) {
  sketch(c)
}

/** HSK 5, Rolle 23, Haorans erster Marathon: Vorzeichnung */
function marathon(c: Ctx) {
  sketch(c)
}

/** HSK 5, Rolle 24, Ein Experiment mit Pauls Kindern: Vorzeichnung */
function sternwarte(c: Ctx) {
  sketch(c)
}

export const DRAW_HSK5_3: Record<Scene, (c: Ctx) => void> = {
  nachtmarkt,
  tonkrieger,
  dunhuang,
  dampfkoerbe,
  liulichang,
  tauben,
  marathon,
  sternwarte,
}

/** Kleines Bild der Rollen 17–24 für „Alle Rollen“; false, wenn `kind` nicht hierher gehört */
export function miniHsk5_3(kind: string, k: MiniKit): boolean {
  const { out, H, hills2, ground } = k
  switch (kind as Scene) {
    case 'nachtmarkt':
      hills2(0.7, 'sanft', 0.42, [50, 70], [-8, 6])
      ground(0.84)
      add(out, 'accent', `M40 ${f(H * 0.84)} h8 v-8 h-8 Z`)
      return true
    case 'tonkrieger':
      hills2(0.7, 'sanft', 0.42, [50, 70], [-8, 6])
      ground(0.84)
      add(out, 'accent', `M40 ${f(H * 0.84)} h8 v-8 h-8 Z`)
      return true
    case 'dunhuang':
      hills2(0.7, 'sanft', 0.42, [50, 70], [-8, 6])
      ground(0.84)
      add(out, 'accent', `M40 ${f(H * 0.84)} h8 v-8 h-8 Z`)
      return true
    case 'dampfkoerbe':
      hills2(0.7, 'sanft', 0.42, [50, 70], [-8, 6])
      ground(0.84)
      add(out, 'accent', `M40 ${f(H * 0.84)} h8 v-8 h-8 Z`)
      return true
    case 'liulichang':
      hills2(0.7, 'sanft', 0.42, [50, 70], [-8, 6])
      ground(0.84)
      add(out, 'accent', `M40 ${f(H * 0.84)} h8 v-8 h-8 Z`)
      return true
    case 'tauben':
      hills2(0.7, 'sanft', 0.42, [50, 70], [-8, 6])
      ground(0.84)
      add(out, 'accent', `M40 ${f(H * 0.84)} h8 v-8 h-8 Z`)
      return true
    case 'marathon':
      hills2(0.7, 'sanft', 0.42, [50, 70], [-8, 6])
      ground(0.84)
      add(out, 'accent', `M40 ${f(H * 0.84)} h8 v-8 h-8 Z`)
      return true
    case 'sternwarte':
      hills2(0.7, 'sanft', 0.42, [50, 70], [-8, 6])
      ground(0.84)
      add(out, 'accent', `M40 ${f(H * 0.84)} h8 v-8 h-8 Z`)
      return true
  }
  return false
}

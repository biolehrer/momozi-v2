// Wischen zwischen den Reitern von „Zeichen üben“ (Schreiben ↔ Decks), „Pinyin üben“ (Etappen ↔ Tabelle) und „Töne“
// (Etappen ↔ Übersicht), ohne Svelte-Zustand (Tests: swipe.test.ts). Die Seite folgt dem Finger, sobald er deutlich
// waagerecht zieht; senkrechtes Scrollen bleibt unberührt. Beim Loslassen zählt, wie weit und wie schnell zuletzt: ein
// kurzer, schneller Wisch wechselt genauso wie ein langsamer, weiter Zug; wer zurückzieht, bricht ab. Wo kein Nachbar
// ist, gibt die Seite nur gedämpft nach. Gewechselt wird nur innerhalb eines Bereichs. Die Gesten selbst:
// lib/zeichen/tab-drag.ts.

/** Reiter in ihrer Reihenfolge von links nach rechts (wie in ZeichenNav.svelte) */
export const SWIPE_TABS = ['/zeichen', '/zeichen/decks'] as const
/** Reiter von „Pinyin üben“ (wie in views/pinyin/PinyinNav.svelte) */
export const PINYIN_TABS = ['/pinyin', '/pinyin/tabelle'] as const

/** Reiter von „Töne“ (views/tones/ToneArea.svelte) */
export const TONE_TABS = ['/toene', '/toene/uebersicht'] as const

const GROUPS: readonly (readonly string[])[] = [SWIPE_TABS, PINYIN_TABS, TONE_TABS]

/** Reiter des Bereichs, zu dem `path` gehört */
export function tabGroup(path: string): readonly string[] | undefined {
  return GROUPS.find((g) => g.includes(path))
}

/** am Rand beginnende Wische gehören dem System (Zurück-Geste in Safari) */
export const EDGE = 24
/** so weit (px) muss der Finger wandern, bevor feststeht, ob er waagerecht zieht oder scrollt */
export const AXIS_SLOP = 12
/** waagerecht mindestens so viel mal weiter als senkrecht, sonst ist es Scrollen */
const STEEPNESS = 1.6
/** so weit (Anteil der Breite) gezogen, wechselt auch ein langsamer Zug; ein beiläufiger Wisch soll nicht wechseln */
export const COMMIT_SHARE = 0.45
/** so schnell (px/ms) beim Loslassen in Zugrichtung, genügt ein kurzer Weg … */
export const FLICK_SPEED = 0.7
/** … von mindestens so viel (px) */
export const FLICK_MIN = 60
/** Trackpad am Rechner: so weit (px) seitlich gewischt, wechselt der Reiter */
export const WHEEL_STEP = 50
/** ohne Nachbarn gibt die Seite höchstens so weit (px) nach */
export const RUBBER_MAX = 48

/** Stelle des Reiters in seinem Bereich, -1: kein Reiter */
export function tabIndex(path: string): number {
  return tabGroup(path)?.indexOf(path) ?? -1
}

/** Nachbar-Reiter: `dir` 1 rechts (Wisch nach links), -1 links; null, wenn es dort keinen gibt */
export function neighborTab(path: string, dir: 1 | -1, shown: (tab: string) => boolean = () => true): string | null {
  const group = tabGroup(path)
  if (!group) return null
  const to = group[group.indexOf(path) + dir]
  return to && shown(to) ? to : null
}

/** Nach den ersten Pixeln: zieht der Finger waagerecht ('x'), scrollt er ('y'), oder steht es noch nicht fest (null)? */
export function dragAxis(dx: number, dy: number): 'x' | 'y' | null {
  if (Math.hypot(dx, dy) < AXIS_SLOP) return null
  return Math.abs(dx) > STEEPNESS * Math.abs(dy) ? 'x' : 'y'
}

/** Wie weit die Seite dem Finger folgt: mit Nachbar in Zugrichtung ganz, sonst gedämpft wie ein Gummiband */
export function dragOffset(dx: number, hasNeighbor: boolean): number {
  if (hasNeighbor || dx === 0) return dx
  const a = Math.abs(dx)
  return Math.sign(dx) * ((RUBBER_MAX * a) / (a + RUBBER_MAX * 1.6))
}

/**
 * Wechselt der Reiter beim Loslassen? `dx`: gezogen (px, nach links negativ), `v`: Geschwindigkeit beim Loslassen
 * (px/ms), `width`: Breite der Seite. Zieht der Finger zuletzt zurück, bricht der Wechsel ab.
 */
export function dragCommits(dx: number, v: number, width: number, hasNeighbor: boolean): boolean {
  if (!hasNeighbor || dx === 0) return false
  const along = v * Math.sign(dx)
  if (along < -0.1) return false
  if (Math.abs(dx) >= COMMIT_SHARE * width) return true
  return Math.abs(dx) >= FLICK_MIN && along >= FLICK_SPEED
}

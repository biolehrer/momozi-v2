// Zufall mit Startwert: Dieselbe Lektion mit demselben Startwert ergibt dieselben Übungen. So lassen sich die
// Übungen testen, und eine unterbrochene Sitzung ließe sich genau wiederherstellen.

export type Rng = () => number

/** Mulberry32: kleiner, schneller Zufallsgenerator mit Startwert; liefert Zahlen in [0, 1) */
export function makeRng(seed: number): Rng {
  let a = seed >>> 0
  return () => {
    a = (a + 0x6d2b79f5) >>> 0
    let t = a
    t = Math.imul(t ^ (t >>> 15), t | 1)
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61)
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

/** Startwert aus einem Text (z. B. Lektions-ID + Datum) */
export function seedFrom(text: string): number {
  let h = 2166136261
  for (let i = 0; i < text.length; i++) {
    h ^= text.charCodeAt(i)
    h = Math.imul(h, 16777619)
  }
  return h >>> 0
}

/** neue, gemischte Liste (Fisher-Yates); die Eingabe bleibt unverändert */
export function shuffle<T>(items: readonly T[], rng: Rng): T[] {
  const out = [...items]
  for (let i = out.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1))
    ;[out[i], out[j]] = [out[j], out[i]]
  }
  return out
}

/** bis zu n verschiedene Elemente in zufälliger Reihenfolge */
export function sample<T>(items: readonly T[], n: number, rng: Rng): T[] {
  return shuffle(items, rng).slice(0, Math.max(0, n))
}

/** ein zufälliges Element (undefined bei leerer Liste) */
export function pick<T>(items: readonly T[], rng: Rng): T | undefined {
  return items.length ? items[Math.floor(rng() * items.length)] : undefined
}

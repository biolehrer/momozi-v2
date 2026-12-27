// Welche HSK-Stufen der Kurs beim Start gleich ganz lädt (lib/course.svelte.ts, loadCourse): die höchste Stufe des
// Lernstands, deren Pfad man sieht, und die nächste, in die er übergeht. Der Lernpfad braucht von den übrigen nur die
// kleinen Dateien; ihre Sätze und Texte (für Wiederholen und Üben) folgen gleich danach im Hintergrund.

/** Stufe einer ID nach der Regel hN-… (Lektionen, Knoten, Einheiten) */
export const levelOfId = (id: string | undefined): number => Number(/^h(\d+)-/.exec(id ?? '')?.[1] ?? 0)

/**
 * `hash`: Adresse beim Start (#/…). undefined: alles auf einmal laden, weil die erste Seite nicht der Lernpfad ist (sie
 * bräuchte ohnehin alles) oder weil alles freigeschaltet ist.
 */
export function firstLevels(opts: {
  hash: string
  /** Stufen der geschafften Lektionen */
  done: Iterable<number>
  /** Einheit, zu der man zuletzt gesprungen ist */
  jump?: string
  unlockAll?: boolean
}): Set<number> | undefined {
  if (opts.unlockAll) return undefined
  const [path, query = ''] = opts.hash.replace(/^#/, '').split('?')
  if (path && path !== '/') return undefined
  let top = Math.max(1, levelOfId(opts.jump), Number(new URLSearchParams(query).get('hsk')) || 0)
  for (const l of opts.done) top = Math.max(top, l)
  return new Set([top, top + 1])
}

// Rückkehr in den Lernpfad: Was hat sich seit dem letzten Besuch getan? Der Pfad merkt sich beim Verlassen, wie weit
// man war (nur im Speicher, nicht gespeichert), und vergleicht beim nächsten Öffnen. Neu geschaffte Teile füllen ihren
// Abschnitt im Ring, ein neu bestandener Test bekommt seinen Stempel (lib/stamp.ts), dann tuscht sich der Weg bis zum
// nächsten Knoten, und der springt kurz auf (views/Path.svelte). Ist eine Einheit neu geschafft, bekommt ihre Rolle das
// Siegel, wird eingerollt, und die nächste rollt sich auf (lib/roll.ts). Ist eine Rolle neu gemeistert (lib/mastery.ts),
// malt sie sich in Farbe. Beim ersten Öffnen nach dem Start der App gibt es
// nichts zu vergleichen, da bleibt alles still. Reine Rechenlogik, dazu die Merkstelle.

export interface PathSnapshot {
  /** geschaffte Teile je Lektion mit mehreren Teilen */
  parts: ReadonlyMap<string, number>
  /** Schritte, bis zu denen der Weg dunkel ist (bis zum nächsten Knoten) */
  reached: ReadonlySet<string>
  /** geschaffte Knoten mit Stempel (Tests, lib/stamp.ts) */
  done: ReadonlySet<string>
  /** geschaffte Einheiten (Unit.id, lib/progress.ts unitsDone) */
  sealed?: ReadonlySet<string>
  /** gemeisterte Einheiten (lib/mastery.ts) */
  mastered?: ReadonlySet<string>
}

export interface PathChanges {
  /** Lektion → Zahl der Teile beim letzten Besuch (nur, wo es jetzt mehr sind) */
  ringFrom: ReadonlyMap<string, number>
  /** Schritte, bis zu denen der Weg jetzt neu dunkel ist */
  walked: ReadonlySet<string>
  /** neu geschaffte Knoten mit Stempel */
  stamped: ReadonlySet<string>
  /** der nächste Knoten, wenn der Weg neu bei ihm angekommen ist */
  popped: string | null
  /** neu geschaffte Einheiten: ihre Rolle bekommt das Siegel und wird eingerollt */
  sealed: ReadonlySet<string>
  /** neu gemeisterte Einheiten: ihre Rolle malt sich in Farbe */
  mastered: ReadonlySet<string>
}

export const NO_CHANGES: PathChanges = {
  ringFrom: new Map(),
  walked: new Set(),
  stamped: new Set(),
  popped: null,
  sealed: new Set(),
  mastered: new Set(),
}

/** so viele Abschnitte tuscht der Weg höchstens nacheinander; mehr (etwa nach „Alles freischalten“) bleiben still */
export const MAX_WALK = 3
/** so lange tuscht sich ein Abschnitt (s) */
export const WALK_S = 0.6

/** Unterschied zwischen dem letzten Besuch (`prev`) und jetzt; `current`: der nächste Knoten */
export function pathChanges(prev: PathSnapshot | null, now: PathSnapshot, current: string | null): PathChanges {
  if (!prev) return NO_CHANGES
  const ringFrom = new Map<string, number>()
  for (const [id, n] of now.parts) {
    const before = prev.parts.get(id) ?? 0
    if (n > before) ringFrom.set(id, before)
  }
  let walked = new Set([...now.reached].filter((id) => !prev.reached.has(id)))
  if (walked.size > MAX_WALK) walked = new Set()
  const stamped = new Set([...now.done].filter((id) => !prev.done.has(id)))
  // ohne Siegel in der Merkstelle (älterer Stand) lässt sich nichts vergleichen: dann rollt nichts
  const before = prev.sealed
  const sealed = new Set(before ? [...(now.sealed ?? [])].filter((id) => !before.has(id)) : [])
  const was = prev.mastered
  const mastered = new Set(was ? [...(now.mastered ?? [])].filter((id) => !was.has(id)) : [])
  return { ringFrom, walked, stamped, popped: current && walked.has(current) ? current : null, sealed, mastered }
}

/** Zeitplan der Bewegungen beim Zurückkommen (Sekunden ab dem Öffnen) */
export interface ReturnTimeline {
  ring: number
  stamp: number
  trail: number
  pop: number
}

/** erst der Ring (falls einer sich füllt), dann der Stempel, dann der Weg, zuletzt springt der nächste Knoten auf */
export function returnTimeline(c: PathChanges): ReturnTimeline {
  const ring = 0.3
  const stamp = c.ringFrom.size ? ring + 0.6 : ring
  const trail = stamp + (c.stamped.size ? 0.25 : 0)
  return { ring, stamp, trail, pop: trail + WALK_S * c.walked.size }
}

let memo: PathSnapshot | null = null

/** Stand beim Verlassen des Pfads merken */
export function rememberPath(s: PathSnapshot) {
  memo = s
}

/** Stand vom letzten Besuch (null nach dem Start der App) */
export function lastPath(): PathSnapshot | null {
  return memo
}

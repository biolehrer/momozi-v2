// Rückkehr in den Lernpfad: Was hat sich seit dem letzten Besuch getan? Der Pfad merkt sich beim Verlassen, wie weit
// man war (nur im Speicher, nicht gespeichert), und vergleicht beim nächsten Öffnen. Neu geschaffte Teile füllen ihren
// Abschnitt im Ring, ein neu bestandener Test bekommt seinen Stempel (lib/stamp.ts), dann tuscht sich der Weg bis zum
// nächsten Knoten, und der springt kurz auf (views/Path.svelte). Ist eine Station neu ganz geschafft (Wunsch des Nutzers
// vom 6.12.2026), steht man zuerst bei ihr: Ihr Ring schließt sich zum vollen Kreis, pulsiert einmal leicht und fällt in
// den Knoten, der sich damit ganz füllt; erst dann hüpft Momo weiter. Ist eine Einheit neu geschafft, bekommt ihre Rolle das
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
  /** alle geschafften Schritte */
  finished?: ReadonlySet<string>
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
  /** die eine Station, die seit dem letzten Besuch ganz geschafft ist: ihr Ring schließt sich und fällt in den Knoten */
  closed: string | null
}

export const NO_CHANGES: PathChanges = {
  ringFrom: new Map(),
  walked: new Set(),
  stamped: new Set(),
  popped: null,
  sealed: new Set(),
  mastered: new Set(),
  closed: null,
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
  // nur genau eine neu geschaffte Station schließt sich sichtbar (mehrere auf einmal, etwa nach einem Sprung, bleiben still)
  const had = prev.finished
  const newly = had ? [...(now.finished ?? [])].filter((id) => !had.has(id)) : []
  const closed = newly.length === 1 ? newly[0] : null
  return { ringFrom, walked, stamped, popped: current && walked.has(current) ? current : null, sealed, mastered, closed }
}

/** Zeitplan der Bewegungen beim Zurückkommen (Sekunden ab dem Öffnen) */
export interface ReturnTimeline {
  /** neue Abschnitte im Ring wachsen (0,6 s, beim Schließen einer Station GROW_S) */
  ring: number
  /** die Lücken im Ring der geschafften Station schließen sich, er wird ein voller Kreis (JOIN_S) */
  join: number
  /** er holt Luft, dehnt sich elastisch auf und wird in den Knoten gesogen (SINK_S) */
  pulse: number
  /** der Knoten füllt sich, während der Ring in ihm verschwindet (FILL_S) */
  fall: number
  /** Knoten ganz gefüllt */
  filled: number
  stamp: number
  trail: number
  pop: number
}

/** Dauer der Schritte beim Schließen einer Station (s); sie gehen ineinander über, damit es eine Bewegung bleibt */
export const GROW_S = 0.4
export const JOIN_S = 0.2
export const SINK_S = 0.6
export const FILL_S = 0.26

/**
 * erst der Ring (falls einer sich füllt), dann schließt sich die geschaffte Station (Lücken zu, leicht heben, in den
 * Knoten sinken, Knoten füllt sich), dann der Stempel, dann der Weg, zuletzt springt der nächste Knoten auf
 */
export function returnTimeline(c: PathChanges): ReturnTimeline {
  if (!c.closed) {
    const ring = 0.3
    const grown = c.ringFrom.size ? ring + 0.6 : ring
    const trail = grown + (c.stamped.size ? 0.25 : 0)
    return { ring, join: grown, pulse: grown, fall: grown, filled: grown, stamp: grown, trail, pop: trail + WALK_S * c.walked.size }
  }
  // geschaffte Station: rascher, ein kräftiger Impuls (Wunsch des Nutzers vom 6.12.2026)
  const ring = 0.2
  const join = ring + GROW_S - 0.08
  const pulse = join + 0.02
  const fall = pulse + SINK_S * 0.66
  const filled = fall + FILL_S
  const trail = filled + (c.stamped.size ? 0.25 : 0)
  return { ring, join, pulse, fall, filled, stamp: filled, trail, pop: trail + WALK_S * c.walked.size }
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

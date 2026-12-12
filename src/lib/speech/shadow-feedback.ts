// Rückmeldung zum Satzvergleich (shadow.ts) in kurzen Zeilen. Reine Textlogik, damit sie sich testen lässt.
// Grundsatz wie bei den Wörtern: konkret sagen, was anders war, nicht werten; lieber eine Stelle zu wenig nennen.
import type { Move, ShadowResult } from './shadow.ts'

/** so viele Wörter mit anderer Melodie nennt die Rückmeldung höchstens */
export const MAX_MELODY_LINES = 3

const REF_MOVE: Record<Move, string> = {
  rise: 'steigt',
  fall: 'fällt',
  dip: 'sinkt und steigt wieder',
  peak: 'steigt und fällt',
  high: 'bleibt hoch',
  low: 'bleibt tief',
  level: 'bleibt in der Mitte',
}
const OWN_MOVE: Record<Move, string> = {
  rise: 'du steigst',
  fall: 'du fällst',
  dip: 'du sinkst und steigst wieder',
  peak: 'du steigst und fällst',
  high: 'du bleibst hoch',
  low: 'du bleibst tief',
  level: 'du bleibst in der Mitte',
}

export interface ShadowFeedback {
  /** good: nichts aufgefallen, hint: Stellen genannt, bad: anderer Satz, none: nichts auszuwerten */
  kind: 'good' | 'hint' | 'bad' | 'none'
  head: string
  /** Zeilen zu einzelnen Wörtern */
  lines: string[]
  /** Hinweise zum ganzen Satz (Melodie flach, Tempo) */
  notes: string[]
  /** Wörter, die in der Anzeige markiert werden (Index im Satz) */
  marked: number[]
}

const list = (labels: string[]) => labels.join(', ')

/** Tempo als kurzer Hinweis: eigene Dauer im Verhältnis zur Vorlage */
export function tempoNote(tempo: number): string {
  if (!tempo) return ''
  if (tempo < 0.8) return 'Etwas schneller als die Vorlage.'
  if (tempo <= 1.25) return 'Tempo wie die Vorlage.'
  return `Langsamer als die Vorlage (etwa ${tempo.toLocaleString('de-DE', { maximumFractionDigits: 1, minimumFractionDigits: 1 })}-mal so lang).`
}

/** Rückmeldung zu einem Satzvergleich. `labels`: die Zeichen jedes Worts, in der Reihenfolge der Wortzeiten */
export function shadowFeedback(r: ShadowResult, labels: readonly string[]): ShadowFeedback {
  const none = (head: string): ShadowFeedback => ({
    kind: 'none',
    head,
    lines: [],
    notes: [],
    marked: [],
  })
  if (r.status === 'silent') return none('Keine Stimme erkannt. Etwas lauter oder näher ans Mikrofon.')
  if (r.status === 'short') return none('Zu kurz. Sprich den ganzen Satz nach.')
  if (r.status === 'other')
    return {
      kind: 'bad',
      head: 'Das klang nach einem anderen Satz.',
      lines: ['Hör dir die Vorlage noch einmal an und sprich den ganzen Satz nach.'],
      notes: [],
      marked: [],
    }
  const label = (i: number) => labels[i] ?? `Wort ${i + 1}`
  const missing = r.words.flatMap((w, i) => (w.verdict === 'missing' ? [i] : []))
  const sound = r.words.flatMap((w, i) => (w.verdict === 'sound' ? [i] : []))
  // Melodie: die stärksten Abweichungen zuerst
  const melody = r.words
    .flatMap((w, i) => (w.verdict === 'melody' ? [i] : []))
    .sort((a, b) => (r.words[b].shape ?? 0) + Math.abs(r.words[b].level ?? 0) - ((r.words[a].shape ?? 0) + Math.abs(r.words[a].level ?? 0)))
    .slice(0, MAX_MELODY_LINES)
    .sort((a, b) => a - b)
  const lines: string[] = []
  if (missing.length) lines.push(`Nicht gehört: ${list(missing.map(label))}`)
  if (sound.length) lines.push(`Klang anders als die Vorlage: ${list(sound.map(label))}`)
  for (const i of melody) {
    const w = r.words[i]
    if (w.refMove && w.ownMove && w.refMove !== w.ownMove) lines.push(`${label(i)}: Vorlage ${REF_MOVE[w.refMove]}, ${OWN_MOVE[w.ownMove]}.`)
    else lines.push(`${label(i)}: bei dir deutlich ${(w.level ?? 0) > 0 ? 'höher' : 'tiefer'} als in der Vorlage.`)
  }
  const notes: string[] = []
  if (r.flat) notes.push('Deine Stimme bewegt sich weniger als die Vorlage. Die Töne ruhig deutlicher machen.')
  const tempo = tempoNote(r.tempo)
  if (tempo) notes.push(tempo)
  const marked = [...missing, ...sound, ...melody].sort((a, b) => a - b)
  if (!marked.length)
    return {
      kind: 'good',
      head: 'Ganzer Satz, Melodie nah an der Vorlage',
      lines,
      notes,
      marked,
    }
  const n = marked.length
  return {
    kind: 'hint',
    head: n === 1 ? 'Eine Stelle klang anders' : `${n} Stellen klangen anders`,
    lines,
    notes,
    marked,
  }
}

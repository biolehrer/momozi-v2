// Schwächen bei „Bausteine üben“ (meta „bausteine-schwaechen“, Rechenlogik in baustein-quiz.ts noteAnswer): je Baustein
// ein Wert von 0 bis WEAK_MAX, nach jeder Runde einmal gespeichert; wandert beim Abgleich mit (lib/sync). Hier nur Laden,
// Halten und Speichern.
import { getMeta, setMeta } from '../db'
import { noteAnswer, type BausteinWeak } from './baustein-quiz'

export const BAUSTEIN_WEAK_META = 'bausteine-schwaechen'

let weak = $state.raw<BausteinWeak>({})
let loading: Promise<void> | null = null

export const bausteinWeak = {
  get value(): BausteinWeak {
    return weak
  },
}

export function loadBausteinWeak(): Promise<void> {
  loading ??= getMeta<BausteinWeak>(BAUSTEIN_WEAK_META)
    .then((w) => {
      if (w && typeof w === 'object') weak = w
    })
    .catch(() => {
      loading = null
    })
  return loading
}

/** Antworten einer Runde (je Aufgabe der erste Versuch) einrechnen und speichern */
export async function recordBausteinAnswers(answers: readonly { part: string; correct: boolean }[]) {
  if (!answers.length) return
  await loadBausteinWeak()
  weak = answers.reduce<BausteinWeak>((w, a) => noteAnswer(w, a.part, a.correct), weak)
  await setMeta(BAUSTEIN_WEAK_META, weak)
}

/** nach einem Abgleich (lib/sync/auto.svelte.ts): neu lesen, falls schon geladen */
export async function reloadBausteinWeak() {
  if (loading) {
    loading = null
    await loadBausteinWeak()
  }
}

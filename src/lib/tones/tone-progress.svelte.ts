// Lernstand unter „Töne“: welche Etappen geschafft sind (meta „toene-etappen“ in IndexedDB, Rechenlogik in
// pinyin-course.ts, gemeinsam mit „Pinyin üben“) und welche Töne oft verwechselt werden (unten). Hier nur Laden,
// Halten und Speichern.
import { getMeta, setMeta } from '../db'
import { emptyProgress, markStage, type PinyinProgress } from '../pinyin/pinyin-course'
import { noteAnswers, type ConfusionStats, type ToneAnswer } from './tone-confusions'

export const TONE_STAGES_META = 'toene-etappen'
const KEY = TONE_STAGES_META

let state = $state.raw<PinyinProgress>(emptyProgress())
let loading: Promise<void> | null = null

export const toneProgress = {
  get value(): PinyinProgress {
    return state
  },
}

/** einmal laden (jeder weitere Aufruf wartet nur auf das erste Laden) */
export function loadToneProgress(): Promise<void> {
  loading ??= getMeta<PinyinProgress>(KEY)
    .then((p) => {
      if (p?.stages) state = p
    })
    .catch(() => {
      loading = null
    })
  return loading
}

/** Etappe als geschafft speichern; `score`: Anteil richtig beim ersten Versuch */
export async function finishToneStage(id: string, score: number) {
  await loadToneProgress()
  state = markStage(state, id, score, Date.now())
  await setMeta(KEY, state)
}

// Verwechslungen (meta „toene-verwechslungen“, Rechenlogik in tone-confusions.ts): Zählstand je Tonpaar, nach jeder
// Hörrunde einmal gespeichert.
export const CONFUSIONS_KEY = 'toene-verwechslungen'
let confusions = $state.raw<ConfusionStats>({})
let loadingConfusions: Promise<void> | null = null

export const toneConfusions = {
  get value(): ConfusionStats {
    return confusions
  },
}

export function loadToneConfusions(): Promise<void> {
  loadingConfusions ??= getMeta<ConfusionStats>(CONFUSIONS_KEY)
    .then((c) => {
      if (c && typeof c === 'object') confusions = c
    })
    .catch(() => {
      loadingConfusions = null
    })
  return loadingConfusions
}

/** Antworten einer Runde einrechnen und speichern */
export async function recordToneAnswers(answers: readonly ToneAnswer[]) {
  if (!answers.length) return
  await loadToneConfusions()
  confusions = noteAnswers(confusions, answers)
  await setMeta(CONFUSIONS_KEY, confusions)
}

/** nach einem Abgleich (lib/sync/auto.svelte.ts): neu lesen, falls schon geladen */
export async function reloadToneProgress() {
  if (loading) {
    loading = null
    await loadToneProgress()
  }
  if (loadingConfusions) {
    loadingConfusions = null
    await loadToneConfusions()
  }
}

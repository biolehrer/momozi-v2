// Lernstand von „Pinyin üben“: welche Etappen geschafft sind (meta „pinyin“ in IndexedDB). Rechenlogik in
// pinyin-course.ts; hier nur Laden, Halten und Speichern.
import { getMeta, setMeta } from '../db'
import { emptyProgress, markStage, type PinyinProgress } from './pinyin-course'

export const PINYIN_STAGES_META = 'pinyin'
const KEY = PINYIN_STAGES_META

let state = $state.raw<PinyinProgress>(emptyProgress())
let loading: Promise<void> | null = null

export const pinyinProgress = {
  get value(): PinyinProgress {
    return state
  },
}

/** einmal laden (jeder weitere Aufruf wartet nur auf das erste Laden) */
export function loadPinyinProgress(): Promise<void> {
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
export async function finishStage(id: string, score: number) {
  await loadPinyinProgress()
  state = markStage(state, id, score, Date.now())
  await setMeta(KEY, state)
}

/** nach einem Abgleich (lib/sync/auto.svelte.ts): neu lesen, falls schon geladen */
export async function reloadPinyinProgress() {
  if (loading) {
    loading = null
    await loadPinyinProgress()
  }
}

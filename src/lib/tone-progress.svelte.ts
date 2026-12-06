// Lernstand des Pfads unter „Töne“: welche Etappen geschafft sind (meta „toene-etappen“ in IndexedDB). Rechenlogik in
// pinyin-course.ts (gemeinsam mit „Pinyin üben“); hier nur Laden, Halten und Speichern.
import { getMeta, setMeta } from './db'
import { emptyProgress, markStage, type PinyinProgress } from './pinyin-course'

const KEY = 'toene-etappen'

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

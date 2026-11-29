// Zustand der Sprechübungen in Lektionen: die Pause nach „Ich kann gerade nicht sprechen“. Einen Schalter gibt es
// bewusst nicht. Die Pause gilt nur auf diesem Gerät und liegt im Browser (localStorage); geht sie verloren, kommen
// Sprechübungen einfach früher wieder. Regeln: lib/lesson/speak.ts.
import { pauseUntil, speakingAllowed } from './lesson/speak'
import { micSupported } from './speech/mic.svelte'

const KEY = 'm2-sprechen-pause'

function read(): number {
  try {
    return Number(localStorage.getItem(KEY) ?? 0) || 0
  } catch {
    return 0
  }
}

function write(until: number) {
  try {
    if (until) localStorage.setItem(KEY, String(until))
    else localStorage.removeItem(KEY)
  } catch {
    /* privater Modus: Pause nur für diese Sitzung */
  }
}

export const speakPause = $state({ until: read() })

/** Kommen gerade Sprechübungen? */
export function speakingNow(now = Date.now()): boolean {
  return speakingAllowed({ supported: micSupported(), pausedUntil: speakPause.until }, now)
}

/** „Ich kann gerade nicht sprechen“ */
export function pauseSpeaking(now = Date.now()) {
  speakPause.until = pauseUntil(now)
  write(speakPause.until)
}

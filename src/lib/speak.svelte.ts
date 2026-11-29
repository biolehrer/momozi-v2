// Zustand der Sprechübungen in Lektionen: Schalter in den Optionen (app.settings.speak) und die Pause nach „Ich kann
// gerade nicht sprechen“. Die Pause gilt nur auf diesem Gerät und liegt im Browser (localStorage); geht sie
// verloren, kommen Sprechübungen einfach früher wieder. Regeln: lib/lesson/speak.ts.
import { pauseUntil, speakingAllowed } from './lesson/speak'
import { micSupported } from './speech/mic.svelte'
import { app, saveSettings } from './state.svelte'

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
  return speakingAllowed({ on: app.settings.speak, supported: micSupported(), pausedUntil: speakPause.until }, now)
}

/** „Ich kann gerade nicht sprechen“ */
export function pauseSpeaking(now = Date.now()) {
  speakPause.until = pauseUntil(now)
  write(speakPause.until)
}

/** Pause vorzeitig beenden */
export function resumeSpeaking() {
  speakPause.until = 0
  write(0)
}

/** läuft gerade eine Pause? */
export function speakPaused(now = Date.now()): boolean {
  return speakPause.until > now
}

/** Ende der Pause in Ortszeit, etwa „14:35“ */
export function pauseEndLabel(): string {
  return new Date(speakPause.until).toLocaleTimeString('de-DE', { hour: '2-digit', minute: '2-digit' })
}

export async function setSpeaking(on: boolean) {
  app.settings.speak = on
  if (on) resumeSpeaking()
  await saveSettings()
}

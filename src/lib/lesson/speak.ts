// Sprechübungen in Lektionen: ab und zu ein einzelnes Wort nachsprechen, verstreut zwischen den übrigen Übungen. Keine
// eigene Sprech-Einheit, nichts davon zählt als Fehler (nur still als Schwäche in der Lernkartei, damit die Wiederholung
// schwierige Wörter wieder nachsprechen lässt): Sprechen darf man so oft man will, nach zwei Fehlversuchen kommt
// als Ausweg „Trotzdem weiter“ dazu, und „Gerade nicht“ („Ich kann gerade nicht sprechen“) blendet Sprechübungen eine
// Weile aus (Bus, Bahn, Büro). Einen Schalter zum dauerhaften Ausschalten gibt es bewusst nicht. Geht das Mikrofon nicht
// (gesperrt, keins da), lässt sich die Übung überspringen, und bis zur nächsten gelungenen Aufnahme kommen keine mehr.
// Geprüft wird auf dem Gerät (lib/speech/word-check.ts, Urteil lessonOk). Reine Rechenlogik ohne Svelte-Zustand.
import type { Rng } from '../rng.ts'
import { tonesOfKey } from '../speech/word-check.ts'
import type { Exercise } from './exercises.ts'

/** höchstens so viele Sprechübungen je Runde (Teil einer Lektion, Training, Wiederholung) */
export const SPEAK_PER_ROUND = 3
/** nach so vielen Fehlversuchen gibt es „Trotzdem weiter“ (das Mikrofon bleibt frei) */
export const SPEAK_TRIES = 2
/** „Ich kann gerade nicht sprechen“: so lange (Minuten) keine Sprechübungen */
export const SPEAK_PAUSE_MINUTES = 20

/** Wörter mit einer oder zwei Silben: Längere prüft der Wort-Check nicht */
export function speakable(key: string): boolean {
  const n = tonesOfKey(key).length
  return n >= 1 && n <= 2
}

/**
 * Sprechübungen einstreuen: Die Runde wird in `max` gleich lange Abschnitte geteilt, in jedem kommt höchstens eine
 * Sprechübung dazu, direkt nach einer Wortabfrage, deren Wort `canSpeak` erlaubt. So hat man das Wort gerade gesehen
 * und meist auch gehört. Jedes Wort höchstens einmal je Runde. Ohne passende Wortabfrage bleibt die Runde, wie sie ist.
 * `need`: wie schwer ein Wort zuletzt beim Nachsprechen fiel (Lernkartei, MemoryItem.weak); im Abschnitt kommt das
 * Wort mit dem größten Wert dran, ohne bekannte Schwäche ein zufälliges.
 */
export function addSpeaking(
  plan: readonly Exercise[],
  canSpeak: (key: string) => boolean,
  rng: Rng,
  max = SPEAK_PER_ROUND,
  need: (key: string) => number = () => 0,
): Exercise[] {
  const candidates: { at: number; key: string }[] = []
  plan.forEach((e, at) => {
    if (e.kind === 'word-choice' && canSpeak(e.key)) candidates.push({ at, key: e.key })
  })
  const chosen: { at: number; key: string }[] = []
  for (let k = 0; k < max; k++) {
    const from = Math.floor((plan.length * k) / max)
    const to = Math.floor((plan.length * (k + 1)) / max)
    const here = candidates.filter((c) => c.at >= from && c.at < to && !chosen.some((x) => x.key === c.key))
    const most = Math.max(0, ...here.map((c) => need(c.key)))
    const pick = most > 0 ? here.filter((c) => need(c.key) === most) : here
    if (pick.length) chosen.push(pick[Math.floor(rng() * pick.length)])
  }
  const out = [...plan]
  for (const c of chosen.sort((a, b) => b.at - a.at)) out.splice(c.at + 1, 0, { kind: 'speak', key: c.key })
  return out
}

/** Wann Sprechübungen wieder kommen, wenn man jetzt auf „Ich kann gerade nicht sprechen“ tippt */
export function pauseUntil(now: number): number {
  return now + SPEAK_PAUSE_MINUTES * 60_000
}

export interface SpeakState {
  /** Browser erlaubt ein Mikrofon */
  supported: boolean
  /** Pause bis (ms seit 1970), 0 ohne Pause */
  pausedUntil: number
  /** das Mikrofon ging beim letzten Versuch nicht (gesperrt, keins gefunden, Fehler) */
  micFailed?: boolean
}

/** Kommen gerade Sprechübungen? */
export function speakingAllowed(s: SpeakState, now: number): boolean {
  return s.supported && !s.micFailed && s.pausedUntil <= now
}

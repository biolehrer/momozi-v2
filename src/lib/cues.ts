// Rückmeldung auf eine Antwort in Übungen (nicht im Abschlusstest, das verriete die Lösung): kurz vibrieren
// (lib/haptics.ts) und ein sehr kurzer, leiser Klang für richtig oder falsch (lib/cue-notes.ts). Der Klang hat einen
// eigenen Schalter in den Optionen und spielt nur, wenn die Aussprache von selbst spielen darf („Aussprache automatisch
// abspielen“ an, im Zahnrad nicht „Gerade nicht hören“). Spielt danach die Aussprache, wartet sie das Ende des Klangs ab.
import { playNotes } from './audio.svelte'
import { CUE_NOTES } from './cue-notes'
import { haptic } from './haptics'
import { autoplayOn } from './hearing.svelte'
import { app } from './state.svelte'

/** Darf ein Klang für richtig oder falsch spielen? */
export function cuesOn(): boolean {
  return app.settings.cueSounds && autoplayOn()
}

/** Antwort bewertet: vibrieren und (falls erlaubt) Klang */
export function answerCue(correct: boolean) {
  const kind = correct ? 'good' : 'bad'
  haptic(kind)
  if (cuesOn()) playNotes(CUE_NOTES[kind])
}

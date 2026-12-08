// Rückmeldung auf eine Antwort in Übungen (nicht im Abschlusstest, das verriete die Lösung): kurz vibrieren
// (lib/haptics.ts) und ein kurzer, leiser Klang für richtig oder falsch (lib/audio/sounds.ts). Der Klang hat einen
// eigenen Schalter in den Optionen und spielt nur, wenn die Aussprache von selbst spielen darf („Aussprache automatisch
// abspielen“ an, im Zahnrad nicht „Gerade nicht hören“). Spielt danach die Aussprache, wartet sie den Anschlag ab (`hold`).
// Derselbe Schalter gilt für die Klänge der Schriftrolle im Lernpfad und den Stempel des Siegels.
import { playSfx } from './audio/audio.svelte'
import { haptic } from './haptics'
import { autoplayOn } from './audio/hearing.svelte'
import { CUES, STAMP } from './audio/sounds'
import { app } from './state.svelte'

/** Darf ein Klang spielen (richtig, falsch, Schriftrolle, Siegel)? */
export function cuesOn(): boolean {
  return app.settings.cueSounds && autoplayOn()
}

/** Antwort bewertet: vibrieren und (falls erlaubt) Klang */
export function answerCue(correct: boolean) {
  const kind = correct ? 'good' : 'bad'
  haptic(kind)
  if (cuesOn()) playSfx(CUES[kind])
}

/** Siegel wird aufgedrückt (Abschluss eines Teils, geschaffte Rolle): Stempel, `delay` s später, wenn es aufkommt */
export function stampCue(delay = 0) {
  if (cuesOn()) playSfx(STAMP, delay)
}

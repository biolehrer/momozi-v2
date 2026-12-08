// „Gerade nicht hören“ (Zahnrad in der Lektion): gilt nur für die laufende Runde. Die Lektionsseite schaltet es aus,
// wenn eine Runde beginnt und wenn man sie verlässt; dauerhaft (Bus und Bahn) gibt es „Aussprache automatisch
// abspielen“ in den Optionen. Solange es an ist, zeigt die Lektion statt jeder Hörübung ihre stille Fassung
// (withSilent in lib/lesson/plan.ts), und nichts spielt von selbst: nicht beim Erscheinen einer Übung, nicht nach der
// Antwort und nicht beim Antippen von Bausteinen, Paaren und Wörtern. Die Lautsprecher-Tasten spielen weiter.
import { app } from '../state.svelte'

export const hearing = $state({ paused: false })

/** Darf die Aussprache von selbst spielen (beim Erscheinen einer Übung, nach der Antwort)? */
export function autoplayOn(): boolean {
  return app.settings.autoplay && !hearing.paused
}

/** Darf Antippen (Baustein, Paar, Wort im Satz) nebenbei die Aussprache spielen? */
export function tapSounds(): boolean {
  return !hearing.paused
}

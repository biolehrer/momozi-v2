// „Gerade nicht hören“ (Zahnrad in der Lektion): gilt nur für die laufende Runde. Die Lektionsseite schaltet es aus,
// wenn eine Runde beginnt und wenn man sie verlässt; dauerhaft (Bus und Bahn) gibt es „Aussprache automatisch
// abspielen“ in den Optionen. Solange es an ist, zeigt die Lektion statt jeder Hörübung ihre stille Fassung
// (withSilent in lib/lesson/plan.ts), und nichts spielt von selbst: nicht beim Erscheinen einer Übung, nicht nach der
// Antwort und nicht beim Antippen von Bausteinen, Paaren und Wörtern. Die Lautsprecher-Tasten spielen weiter.
import { settled } from '../page-motion'
import { app } from '../state.svelte'

export const hearing = $state({ paused: false })

/** Darf die Aussprache von selbst spielen (beim Erscheinen einer Übung, nach der Antwort)? */
export function autoplayOn(): boolean {
  return app.settings.autoplay && !hearing.paused
}

/**
 * Beim Erscheinen einer Übung von selbst abspielen: erst wenn sie im Bild steht (Seitenwechsel oder hereingleitende
 * Aufgabe durch, lib/page-motion.ts), nicht schon, während sie noch hereinkommt. Gibt das Abbrechen zurück (für
 * onMount: Ist die Übung schon wieder weg, spielt nichts).
 */
export function autoplay(f: () => void): () => void {
  let off = !autoplayOn()
  if (!off)
    void settled().then(() => {
      if (!off && autoplayOn()) f()
    })
  return () => (off = true)
}

/** Darf Antippen (Baustein, Paar, Wort im Satz) nebenbei die Aussprache spielen? */
export function tapSounds(): boolean {
  return !hearing.paused
}

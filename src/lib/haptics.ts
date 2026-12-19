// Kurzes Vibrieren als Rückmeldung (Optionen → Vibration, standardmäßig an): beim Antippen von Bausteinen und Karten, beim
// Umschalten und Auswählen (lib/press.ts), bei richtigen und falschen Antworten. Nur wo der Browser navigator.vibrate
// kennt (Chrome und Firefox auf Android); Safari auf iPhone und iPad erlaubt es Web-Apps nicht (den früheren Umweg über
// einen versteckten Schalter hat iOS 26.5 geschlossen). Dort vibrieren höchstens die Schalter selbst (`switch`), sonst
// tragen Bewegung und Farbe die Rückmeldung.
// Im Abschlusstest nur `tap`: Das Muster für richtig oder falsch würde die Lösung verraten.
import { app } from './state.svelte'

export type Haptic = 'tap' | 'good' | 'bad'

/** Muster in Millisekunden (Vibrieren, Pause, Vibrieren …): kurz und leise, bei Fehlern zweimal */
export const PATTERNS: Record<Haptic, number | number[]> = { tap: 10, good: 18, bad: [20, 60, 20] }

/** Kann dieses Gerät vibrieren? */
export function canVibrate(): boolean {
  return typeof navigator !== 'undefined' && typeof navigator.vibrate === 'function'
}

export function haptic(kind: Haptic) {
  if (!app.settings.haptics || !canVibrate()) return
  try {
    navigator.vibrate(PATTERNS[kind])
  } catch {
    // manche Browser werfen, solange die Seite nicht angetippt wurde; dann eben ohne
  }
}

/** Ein Stoß, so lang wie er stark ist (0 bis 1): Das Gerät kann nur die Dauer ändern, nicht die Kraft */
export function hapticBump(strength: number) {
  if (!app.settings.haptics || !canVibrate() || strength < 0.15) return
  try {
    navigator.vibrate(Math.round(6 + 22 * Math.min(1, strength)))
  } catch {
    // wie oben
  }
}

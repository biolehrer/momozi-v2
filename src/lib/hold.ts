// Gedrückt halten: Ein Knopf, der beim Tippen etwas startet, öffnet beim Halten seine Wahlmöglichkeiten (etwa
// „Wiederholen“ auf der Seite Üben: mit oder ohne Zeichen). Wandert der Finger dabei weg (Scrollen), zählt es nicht;
// nach dem Halten löst der folgende Klick nichts mehr aus. Die Zeitlogik steckt in holdGesture (ohne DOM, getestet),
// das Anhängen an den Knopf in `hold` (Svelte-Anhang).
import type { Attachment } from 'svelte/attachments'
import { haptic } from './haptics'
import { movedAway } from './press'

/** so lange (ms) muss der Finger liegen bleiben */
export const HOLD_MS = 450

export interface HoldGesture {
  down(x: number, y: number): void
  move(x: number, y: number): void
  /** Finger los oder Zug abgebrochen; true, wenn vorher gehalten wurde (dann zählt der Klick nicht) */
  up(): boolean
}

/** Zustand eines Drucks: nach `ms` ohne Wegwandern ruft er `onhold` einmal auf */
export function holdGesture(onhold: () => void, ms = HOLD_MS): HoldGesture {
  let timer: ReturnType<typeof setTimeout> | undefined
  let start = { x: 0, y: 0 }
  let held = false
  const stop = () => {
    clearTimeout(timer)
    timer = undefined
  }
  return {
    down(x, y) {
      stop()
      held = false
      start = { x, y }
      timer = setTimeout(() => {
        timer = undefined
        held = true
        onhold()
      }, ms)
    },
    move(x, y) {
      if (timer && movedAway(x - start.x, y - start.y)) stop()
    },
    up() {
      stop()
      const was = held
      held = false
      return was
    },
  }
}

/** Svelte-Anhang: `{@attach hold(() => …)}` am Knopf; kurzes Vibrieren, wenn das Halten greift */
export function hold(onhold: () => void, ms = HOLD_MS): Attachment<HTMLElement> {
  return (el) => {
    // nach dem Halten den nächsten Klick schlucken, aber nur kurz: Landet das Loslassen neben dem Knopf (Maus), kommt
    // dort kein Klick an, und ein späterer Tipp oder Enter soll wieder zählen
    let swallow = false
    let unswallow: ReturnType<typeof setTimeout> | undefined
    const g = holdGesture(() => {
      haptic('tap')
      onhold()
    }, ms)
    const down = (e: PointerEvent) => {
      swallow = false
      if (e.button === 0) g.down(e.clientX, e.clientY)
    }
    const move = (e: PointerEvent) => g.move(e.clientX, e.clientY)
    const up = () => {
      if (!g.up()) return
      swallow = true
      clearTimeout(unswallow)
      unswallow = setTimeout(() => (swallow = false), 400)
    }
    // der Klick nach dem Halten startet nichts
    const click = (e: MouseEvent) => {
      if (!swallow) return
      swallow = false
      e.preventDefault()
      e.stopImmediatePropagation()
    }
    // langes Drücken öffnet sonst das Kontextmenü (Android, Rechtsklick-Ersatz am Mac)
    const menu = (e: Event) => e.preventDefault()
    el.addEventListener('pointerdown', down)
    el.addEventListener('pointermove', move)
    el.addEventListener('pointerup', up)
    el.addEventListener('pointercancel', up)
    el.addEventListener('pointerleave', up)
    el.addEventListener('click', click, true)
    el.addEventListener('contextmenu', menu)
    return () => {
      g.up()
      clearTimeout(unswallow)
      el.removeEventListener('pointerdown', down)
      el.removeEventListener('pointermove', move)
      el.removeEventListener('pointerup', up)
      el.removeEventListener('pointercancel', up)
      el.removeEventListener('pointerleave', up)
      el.removeEventListener('click', click, true)
      el.removeEventListener('contextmenu', menu)
    }
  }
}

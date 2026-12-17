// Ein Druckzustand für alles Antippbare: Statt :active (das Safari auf iPhone und iPad nur unzuverlässig setzt, beim
// Scrollen kurz aufblitzt und manchmal hängen bleibt) trägt das gedrückte Element die Klasse `pressed`. Wie es darauf
// antwortet, steht in app.css („Druckzustand“): Zeilen tönen sich, Karten und Knöpfe drücken sich ein, Knöpfe mit
// Unterkante sinken ein, hinter Symbolen wächst ein Kreis. Drücken geht schnell, Loslassen klingt weich aus.
//
// Mit dem Finger erst nach einem kurzen Moment (PRESS_DELAY): Wird daraus ein Scrollen, leuchtet nichts auf. Ein
// schneller Tipp, der vorher endet, zeigt den Druck trotzdem kurz. Bewegt sich der Finger weiter als MOVE_SLOP, scrollt
// die Seite oder bricht der Browser die Berührung ab, endet der Druck sofort.
//
// Eine Zeile mit Schalter (label mit input.switch) leuchtet nicht auf: Dort reagiert nur der Schalter. Umschalten und
// Auswählen vibrieren kurz, wo das Gerät es kann (Android, lib/haptics.ts).
import { haptic } from './haptics'

/** was sich drücken lässt */
export const PRESSABLE = 'button, a[href], [role="button"], [role="radio"], [role="tab"], label, summary, [data-press]'
/** Finger: so lange (ms) warten, ob daraus ein Scrollen wird */
export const PRESS_DELAY = 60
/** ein schneller Tipp bleibt so lange (ms) sichtbar gedrückt */
export const TAP_SHOW = 90
/** so weit (px) darf der Finger wandern, ohne dass der Druck endet */
export const MOVE_SLOP = 10
/** so lange (ms) gilt der weiche Übergang nach dem Loslassen */
const RELEASE_MS = 450

/** Hat sich der Finger so weit bewegt, dass es kein Tippen mehr ist? */
export function movedAway(dx: number, dy: number): boolean {
  return dx * dx + dy * dy > MOVE_SLOP * MOVE_SLOP
}

/** Welches Element zeigt den Druck? Bei einer Zeile mit Schalter der Schalter selbst, gesperrte gar keins */
export function pressTarget(from: Element | null): HTMLElement | null {
  const el = from?.closest<HTMLElement>(PRESSABLE)
  if (!el || el.matches(':disabled, [aria-disabled="true"], [inert] *')) return null
  if (el.tagName === 'LABEL') {
    const sw = el.querySelector<HTMLInputElement>('input.switch')
    if (sw) return sw.disabled ? null : sw
  }
  return el
}

let current: HTMLElement | null = null
let start = { x: 0, y: 0, id: -1 }
let timer: ReturnType<typeof setTimeout> | undefined

/** Loslassen: `released` trägt kurz die weiche Rückkehr, wo die Seite selbst keinen Übergang festlegt (app.css) */
function letGo(el: HTMLElement) {
  if (!el.classList.contains('pressed')) return
  el.classList.add('released')
  el.classList.remove('pressed')
  setTimeout(() => el.classList.remove('released'), RELEASE_MS)
}

function release() {
  clearTimeout(timer)
  timer = undefined
  if (current) letGo(current)
  current = null
}

function down(e: PointerEvent) {
  if (!e.isPrimary || e.button !== 0) return
  release()
  const el = pressTarget(e.target as Element)
  if (!el) return
  current = el
  start = { x: e.clientX, y: e.clientY, id: e.pointerId }
  if (e.pointerType === 'touch') timer = setTimeout(() => ((timer = undefined), el.classList.add('pressed')), PRESS_DELAY)
  else el.classList.add('pressed')
}

function moved(e: PointerEvent) {
  if (current && e.pointerId === start.id && movedAway(e.clientX - start.x, e.clientY - start.y)) release()
}

function up(e: PointerEvent) {
  if (!current || e.pointerId !== start.id) return
  if (timer) {
    // schneller Tipp: den Druck kurz zeigen, dann weich zurück
    clearTimeout(timer)
    timer = undefined
    const el = current
    current = null
    el.classList.add('pressed')
    setTimeout(() => letGo(el), TAP_SHOW)
    return
  }
  release()
}

/** Umschalten und Auswählen: kurz vibrieren (nur wo möglich und eingeschaltet) */
function changed(e: Event) {
  const t = e.target as HTMLElement
  if (t instanceof HTMLInputElement && t.classList.contains('switch')) haptic('tap')
}
function clicked(e: MouseEvent) {
  const t = (e.target as HTMLElement).closest?.('.segmented button, [role="radio"]')
  if (t && !t.matches(':disabled')) haptic('tap')
}

/** einmal beim Start (main.ts) */
export function initPress() {
  if (typeof window === 'undefined' || !('PointerEvent' in window)) return
  const opt = { capture: true, passive: true }
  window.addEventListener('pointerdown', down, opt)
  window.addEventListener('pointermove', moved, opt)
  window.addEventListener('pointerup', up, opt)
  window.addEventListener('pointercancel', release, opt)
  // die Seite oder eine Liste scrollt: kein Druck
  window.addEventListener('scroll', release, opt)
  window.addEventListener('blur', release)
  document.addEventListener('visibilitychange', release)
  window.addEventListener('change', changed, true)
  window.addEventListener('click', clicked, true)
}

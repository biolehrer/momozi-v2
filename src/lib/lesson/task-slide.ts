// „Weiter“ in einem Takt (Lektion, Töne und Pinyin üben): Die alte Aufgabe gleitet nach links hinaus, zusammen mit der
// Rückmeldung (components/FeedbackSheet.svelte, alles verlässt den Bildschirm in dieselbe Richtung); die neue kommt kurz
// danach von rechts herein, wenn die alte schon fast weg ist, damit sich beide kaum überdecken. Die Knöpfe unten (.dock)
// sind fest am Bildschirm, ein verschobener Vorfahr würde sie mitnehmen. Darum bewegen sich die Teile der Aufgabe, in
// denen kein .dock steckt, und der Inhalt der Leiste (.dock-inner) für sich. Die alte Aufgabe verlässt sofort den Fluss
// (absolut an ihrem Platz), damit die neue gleich dort steht, wo sie hingehört. Svelte-Übergänge für {#key} in views/Lesson.svelte.
import type { TransitionConfig } from 'svelte/transition'
import { CALM, EXIT_MS, FADE_MS, cssEase, still } from '../motion'
import { holdFor } from '../page-motion'

/** die neue Aufgabe beginnt so viel (ms) nach der alten: wenn die alte gut zwei Drittel ihres Wegs hinter sich hat */
export const IN_DELAY = 120
/** so lange nach ihrem Start steht die neue Aufgabe fast (ruhige Feder bei rund 90 %): dann erst Ton und Strichfolge */
export const SETTLE_MS = 220

/** so lange (ms) blenden die Knöpfe unten von der alten zur neuen Aufgabe über (sie gleiten nicht mit) */
export const DOCK_FADE_MS = 180

/** so weit (px) gleiten die Aufgaben: die halbe Breite, höchstens 240 px */
export function slideDistance(width: number): number {
  return Math.round(Math.min(width / 2, 240))
}

/** Teile der Aufgabe, die sich bewegen dürfen: alles außer .dock, Hüllen mit .dock darin werden aufgeteilt */
function movers(root: Element): HTMLElement[] {
  const out: HTMLElement[] = []
  for (const c of root.children) {
    if (!(c instanceof HTMLElement) || c.matches('.dock')) continue
    if (c.querySelector('.dock')) out.push(...movers(c))
    else out.push(c)
  }
  return out
}

function animateAll(els: HTMLElement[], frames: Keyframe[], opts: KeyframeAnimationOptions) {
  for (const el of els) el.animate(frames, { fill: 'both', ...opts })
}

/** neue Aufgabe: von rechts herein (ruhige Feder) */
export function taskIn(node: HTMLElement): TransitionConfig {
  // die Knöpfe unten (.dock-inner) bleiben, wo der Daumen wartet, und blenden nur über: Ein zweiter schneller Tipp
  // trifft so die neue Taste und nie ins Leere
  const els = movers(node)
  const docks = [...node.querySelectorAll<HTMLElement>('.dock-inner')]
  if (still()) {
    animateAll([...els, ...docks], [{ opacity: 0 }, { opacity: 1 }], { duration: FADE_MS })
    return { duration: FADE_MS }
  }
  animateAll(docks, [{ opacity: 0 }, { opacity: 1 }], { duration: DOCK_FADE_MS, delay: IN_DELAY, easing: 'ease-out' })
  setTimeout(() => docks.forEach((el) => el.getAnimations().forEach((a) => a.cancel())), IN_DELAY + DOCK_FADE_MS + 20)
  const d = slideDistance(node.offsetWidth)
  // Ton und Strichfolge der neuen Aufgabe warten, bis sie fast steht (lib/page-motion.ts, settled)
  holdFor(IN_DELAY + SETTLE_MS)
  // Deckkraft ist schon nach gut einem Drittel des Wegs voll da, die Bewegung federt aus
  animateAll(els, [{ transform: `translateX(${d}px)`, opacity: 0 }, { opacity: 1, offset: 0.35 }, { transform: 'none', opacity: 1 }], {
    duration: CALM.ms,
    // kurz nach der alten, damit sich beide kaum überdecken
    delay: IN_DELAY,
    easing: cssEase(CALM),
  })
  // danach die Animationen lösen, damit nichts dauerhaft eine Ebene bekommt
  setTimeout(() => els.forEach((el) => el.getAnimations().forEach((a) => a.cancel())), IN_DELAY + CALM.ms + 20)
  return { duration: IN_DELAY + CALM.ms }
}

/**
 * Abschluss einer Runde (components/lesson/Done.svelte): blendet nur ein, mit demselben Takt wie eine neue Aufgabe,
 * gleitet aber nicht. So sieht er nicht aus wie die nächste Aufgabe, sondern wie das Ende der Runde.
 */
export function screenIn(node: HTMLElement): TransitionConfig {
  const els = [...movers(node), ...node.querySelectorAll<HTMLElement>('.dock-inner')]
  if (still()) {
    animateAll(els, [{ opacity: 0 }, { opacity: 1 }], { duration: FADE_MS })
    return { duration: FADE_MS }
  }
  holdFor(IN_DELAY + SETTLE_MS)
  animateAll(els, [{ opacity: 0 }, { opacity: 1, offset: 0.35 }, { opacity: 1 }], {
    duration: CALM.ms,
    delay: IN_DELAY,
    easing: cssEase(CALM),
  })
  setTimeout(() => els.forEach((el) => el.getAnimations().forEach((a) => a.cancel())), IN_DELAY + CALM.ms + 20)
  return { duration: IN_DELAY + CALM.ms }
}

/** Kurve des Hinausgleitens: beschleunigt (Aufgabe und Rückmeldung gleich) */
export const OUT_EASE = 'cubic-bezier(0.4, 0, 0.9, 0.5)'

/** alte Aufgabe: verlässt den Fluss und gleitet zügig nach links hinaus; ihre Knöpfe verschwinden sofort */
export function taskOut(node: HTMLElement): TransitionConfig {
  const top = node.offsetTop
  const left = node.offsetLeft
  const width = node.offsetWidth
  // auch die Höhe festhalten: Die Aufgabe füllt per flex die Seite und mittet ihren Inhalt darin. Wenn sie hinausgeht,
  // steht die neue schon daneben im Fluss und teilt sich den Platz mit ihr, darum zählt der ganze freie Platz bis zum
  // unteren Rand; sonst spränge der Inhalt nach oben, bevor er hinausgleitet
  const parent = node.parentElement
  const grows = parent && parseFloat(getComputedStyle(node).flexGrow) > 0
  const height = grows
    ? Math.max(node.offsetHeight, parent.clientHeight - top - parseFloat(getComputedStyle(parent).paddingBottom))
    : node.offsetHeight
  Object.assign(node.style, {
    position: 'absolute',
    top: `${top}px`,
    left: `${left}px`,
    width: `${width}px`,
    height: `${height}px`,
    margin: '0',
    pointerEvents: 'none',
  })
  node.querySelectorAll<HTMLElement>('.dock').forEach((el) => (el.style.visibility = 'hidden'))
  const els = movers(node)
  if (still()) {
    animateAll(els, [{ opacity: 1 }, { opacity: 0 }], { duration: FADE_MS })
    return { duration: FADE_MS }
  }
  const d = slideDistance(width)
  animateAll(els, [{ transform: 'none', opacity: 1 }, { transform: `translateX(${-d}px)`, opacity: 0 }], {
    duration: EXIT_MS,
    easing: OUT_EASE,
  })
  return { duration: EXIT_MS }
}

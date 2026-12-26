// „Weiter“ in einem Takt (Lektion, Töne und Pinyin üben): Die alte Aufgabe gleitet nach links hinaus; die neue kommt kurz
// danach von rechts herein, wenn die alte schon fast weg ist, damit sich beide kaum überdecken. Die Rückmeldung zieht
// sich dabei in ihre Taste zurück, und die Knöpfe unten bleiben, teilen sich oder gehen mit, je nachdem, was die neue
// Aufgabe an derselben Stelle hat (lib/lesson/dock-handoff.ts). Die Knöpfe (.dock) sind fest am Bildschirm, ein
// verschobener Vorfahr würde sie mitnehmen. Darum bewegen sich die Teile der Aufgabe, in denen kein .dock steckt. Die
// alte Aufgabe verlässt sofort den Fluss (absolut an ihrem Platz), damit die neue gleich dort steht, wo sie hingehört.
// Svelte-Übergänge für {#key} in views/Lesson.svelte.
import type { TransitionConfig } from 'svelte/transition'
import { CALM, EXIT_MS, FADE_MS, cssEase, still } from '../motion'
import { holdFor } from '../page-motion'
import { notePageIn, notePageOut } from './dock-handoff'

/** die neue Aufgabe beginnt so viel (ms) nach der alten: wenn die alte gut zwei Drittel ihres Wegs hinter sich hat */
export const IN_DELAY = 120
/** so lange nach ihrem Start steht die neue Aufgabe fast (ruhige Feder bei rund 90 %): dann erst Ton und Strichfolge */
export const SETTLE_MS = 220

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
  const els = movers(node)
  if (still()) {
    animateAll([...els, ...node.querySelectorAll<HTMLElement>('.dock-inner')], [{ opacity: 0 }, { opacity: 1 }], { duration: FADE_MS })
    return { duration: FADE_MS }
  }
  // die Knöpfe unten bleiben, teilen sich oder kommen mit der Aufgabe, je nachdem, was vorher dort stand
  // (lib/lesson/dock-handoff.ts)
  notePageIn(node)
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

/** alte Aufgabe: verlässt den Fluss und gleitet zügig nach links hinaus */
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
  const els = movers(node)
  if (still()) {
    node.querySelectorAll<HTMLElement>('.dock').forEach((el) => (el.style.visibility = 'hidden'))
    animateAll(els, [{ opacity: 1 }, { opacity: 0 }], { duration: FADE_MS })
    return { duration: FADE_MS }
  }
  // die Knöpfe unten gehen mit, bleiben oder teilen sich, je nach nächster Aufgabe (lib/lesson/dock-handoff.ts)
  notePageOut(node)
  const d = slideDistance(width)
  animateAll(els, [{ transform: 'none', opacity: 1 }, { transform: `translateX(${-d}px)`, opacity: 0 }], {
    duration: EXIT_MS,
    easing: OUT_EASE,
  })
  return { duration: EXIT_MS }
}

// „Weiter“ in einem Takt (Lektion): Die alte Aufgabe gleitet nach links hinaus, die neue kommt von rechts herein,
// beides gleichzeitig mit der Rückmeldung, die nach unten wegfährt. Die Knöpfe unten (.dock) bleiben dabei stehen:
// Sie sind fest am Bildschirm, ein verschobener Vorfahr würde sie mitnehmen. Darum bewegen sich nur die Teile der
// Aufgabe, in denen kein .dock steckt, und die alte Aufgabe verlässt sofort den Fluss (absolut an ihrem Platz), damit
// die neue gleich dort steht, wo sie hingehört. Svelte-Übergänge für {#key} in views/Lesson.svelte.
import type { TransitionConfig } from 'svelte/transition'
import { CALM, EXIT_MS, FADE_MS, cssEase, still } from '../motion'

/** die neue Aufgabe beginnt so viel (ms) nach der alten */
const IN_DELAY = 60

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
    animateAll(els, [{ opacity: 0 }, { opacity: 1 }], { duration: FADE_MS })
    return { duration: FADE_MS }
  }
  const d = slideDistance(node.offsetWidth)
  // Deckkraft ist schon nach gut einem Drittel des Wegs voll da, die Bewegung federt aus
  animateAll(els, [{ transform: `translateX(${d}px)`, opacity: 0 }, { opacity: 1, offset: 0.35 }, { transform: 'none', opacity: 1 }], {
    duration: CALM.ms,
    // kurz nach der alten, damit sich beide nicht lange überdecken
    delay: IN_DELAY,
    easing: cssEase(CALM),
  })
  // danach die Animationen lösen, damit nichts dauerhaft eine Ebene bekommt
  setTimeout(() => els.forEach((el) => el.getAnimations().forEach((a) => a.cancel())), IN_DELAY + CALM.ms + 20)
  return { duration: IN_DELAY + CALM.ms }
}

/** alte Aufgabe: verlässt den Fluss und gleitet zügig nach links hinaus; ihre Knöpfe verschwinden sofort */
export function taskOut(node: HTMLElement): TransitionConfig {
  const top = node.offsetTop
  const left = node.offsetLeft
  const width = node.offsetWidth
  Object.assign(node.style, { position: 'absolute', top: `${top}px`, left: `${left}px`, width: `${width}px`, margin: '0', pointerEvents: 'none' })
  node.querySelectorAll<HTMLElement>('.dock').forEach((el) => (el.style.visibility = 'hidden'))
  const els = movers(node)
  if (still()) {
    animateAll(els, [{ opacity: 1 }, { opacity: 0 }], { duration: FADE_MS })
    return { duration: FADE_MS }
  }
  const d = slideDistance(width)
  animateAll(els, [{ transform: 'none', opacity: 1 }, { transform: `translateX(${-d}px)`, opacity: 0 }], {
    duration: EXIT_MS,
    easing: 'cubic-bezier(0.4, 0, 0.9, 0.5)',
  })
  return { duration: EXIT_MS }
}

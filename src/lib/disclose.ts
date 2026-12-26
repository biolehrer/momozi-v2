// Aufklappen wie auf Apples Seiten: Die Höhe gleitet ohne Überschwingen auf, und der Inhalt erscheint dabei in
// Lesereihenfolge, Zeile für Zeile von links nach rechts (lib/reveal.ts), statt auf einen Schlag dazustehen. Beim
// Zuklappen blendet er zuerst aus, dann schließt sich die Höhe ebenso weich. Die Höhe hängt an einem Fortschritt t (0 zu,
// 1 offen): Wird mittendrin umgekehrt, läuft sie von der Stelle aus zurück.
//   <details {@attach disclose}>   ein <details> (Optionen, Lehrplan, Grammatik, Kultur, Abschlusstest …)
//   {#if open}<p transition:unfold>   ein Bereich, der per Knopf erscheint („Weitere Bedeutungen“, „Mehr dazu“ …)
// Ohne Web Animations oder bei „Bewegung reduzieren“ klappt es sofort bzw. blendet nur kurz über.
// Während des Zuklappens ist `open` am <details> noch gesetzt (sonst wäre der Inhalt sofort fort); `data-closing` sagt
// CSS, dass es schon zugeht, etwa damit ein Pfeil gleich zurückdreht: `details[open]:not([data-closing])`.
import type { EasingFunction, TransitionConfig } from 'svelte/transition'
import { FADE_MS, still } from './motion'
import { reveal } from './reveal'

/** Kurve wie CSS cubic-bezier(x1, y1, x2, y2): Weg über der Zeit, beide 0…1 */
export function bezier(x1: number, y1: number, x2: number, y2: number): EasingFunction {
  const at = (a: number, b: number, s: number) => 3 * a * s * (1 - s) ** 2 + 3 * b * s * s * (1 - s) + s ** 3
  const slope = (a: number, b: number, s: number) =>
    3 * a * (1 - s) ** 2 + 6 * (b - a) * s * (1 - s) + 3 * (1 - b) * s * s
  return (p) => {
    if (p <= 0) return 0
    if (p >= 1) return 1
    let s = p
    for (let i = 0; i < 8; i++) {
      const d = slope(x1, x2, s)
      if (Math.abs(d) < 1e-6) break
      s -= (at(x1, x2, s) - p) / d
    }
    // Newton kann an flachen Stellen danebenliegen: dann halbieren
    if (!(s >= 0 && s <= 1) || Math.abs(at(x1, x2, s) - p) > 1e-5) {
      let lo = 0
      let hi = 1
      s = p
      for (let i = 0; i < 40; i++) {
        if (at(x1, x2, s) < p) lo = s
        else hi = s
        s = (lo + hi) / 2
      }
    }
    return at(y1, y2, s)
  }
}

/**
 * Weg der Höhe, auf und zu gleich: beginnt sanft (kein Ruck, wenn der Bereich erscheint) und kommt lang ausrollend
 * an, ohne Überschwingen
 */
export const FOLD_EASE = bezier(0.4, 0, 0.2, 1)
export const FOLD_CSS = 'cubic-bezier(0.4, 0, 0.2, 1)'

/** Inhalt beginnt so viel später als die Höhe (ms): die erste Zeile braucht etwas Platz */
const REVEAL_DELAY = 40

/** beim Zuklappen ist der Inhalt ab diesem Anteil der Höhe schon fort */
const FADE_FROM = 0.3

/** Deckkraft des Inhalts beim Zuklappen über dem Fortschritt t: weich aus, bevor die Höhe ganz zu ist */
export function foldFade(t: number): number {
  const u = Math.min(1, Math.max(0, (t - FADE_FROM) / (1 - FADE_FROM)))
  return u * u * (3 - 2 * u)
}

/** Dauer (ms) für den ganzen Weg über `h` px: kleine Bereiche zügig, große etwas länger, nie träge */
export function foldMs(h: number, opening: boolean): number {
  const ms = Math.min(560, 300 + 9 * Math.sqrt(Math.max(0, h)))
  return Math.round(opening ? ms : ms * 0.8)
}

/** Fortschritt je Bild von `from` nach `to` (für Keyframes ohne eigene Kurve dazwischen) */
export function foldSteps(from: number, to: number, ms: number): number[] {
  const n = Math.max(1, Math.ceil(ms / (1000 / 60)))
  return Array.from({ length: n + 1 }, (_, i) => from + (to - from) * FOLD_EASE(i / n))
}

/** Inhalt eines <details> ohne die Zusammenfassung */
function body(details: HTMLDetailsElement): HTMLElement[] {
  return [...details.children].filter((c): c is HTMLElement => c instanceof HTMLElement && c.tagName !== 'SUMMARY')
}

export function disclose(details: HTMLDetailsElement) {
  const summary = details.querySelector(':scope > summary')
  if (!summary) return
  let anims: Animation[] = []
  let shows: ReturnType<typeof reveal>[] = []
  /** Fortschritt gerade jetzt (läuft mit der Animation) */
  let now: () => number = () => (details.open ? 1 : 0)
  /** gerade am Zuklappen (details.open ist dabei noch an) */
  let closing = false

  const onclick = (e: Event) => {
    if (still() || typeof details.animate !== 'function') return
    e.preventDefault()
    // Ziel aus dem echten Zustand, nicht aus einem gemerkten: Auch von außen geöffnet (etwa „Alles aufklappen“) klappt
    // der nächste Tipp zu
    const opening = !details.open || closing
    const from = anims.length ? now() : opening ? 0 : 1
    for (const a of anims) a.cancel()
    anims = []
    // Zuklappen hält das Aufziehen an und blendet von dort aus; Aufklappen beginnt es neu
    for (const r of shows) opening ? r.clear() : r.stop()
    if (opening) shows = []
    closing = !opening
    details.toggleAttribute('data-closing', closing)
    if (opening) details.open = true
    // zu: nur die Zusammenfassung samt Rand und Innenabstand des <details>
    const ds = getComputedStyle(details)
    const frame = ['paddingTop', 'paddingBottom', 'borderTopWidth', 'borderBottomWidth'] as const
    const closed = (summary as HTMLElement).offsetHeight + frame.reduce((a, k) => a + (parseFloat(ds[k]) || 0), 0)
    // offen: die natürliche Höhe (die laufende Animation ist schon abgebrochen)
    const full = details.offsetHeight
    const to = opening ? 1 : 0
    const ms = foldMs(full - closed, opening) * Math.abs(to - from)
    const steps = foldSteps(from, to, ms)
    details.style.overflow = 'hidden'
    const timing = { duration: ms, easing: 'linear' }
    anims = [
      details.animate(
        steps.map((t) => ({ height: `${closed + (full - closed) * t}px` })),
        timing,
      ),
      // zu: von dort aus ausblenden, wo das Aufziehen gerade steht
      ...(opening
        ? []
        : body(details).map((el) =>
            el.animate(
              steps.map((t) => ({ opacity: foldFade(t) })),
              timing,
            ),
          )),
    ]
    if (opening) shows = body(details).map((el) => reveal(el, REVEAL_DELAY))
    const main = anims[0]
    now = () => {
      const p = Math.min(1, Number(main.currentTime ?? 0) / Math.max(1, ms))
      return from + (to - from) * FOLD_EASE(p)
    }
    main.onfinish = () => {
      if (closing) {
        details.open = false
        for (const r of shows) r.clear()
        shows = []
      }
      closing = false
      details.removeAttribute('data-closing')
      details.style.overflow = ''
      for (const a of anims) a.cancel()
      anims = []
    }
  }
  summary.addEventListener('click', onclick)
  return () => summary.removeEventListener('click', onclick)
}

/**
 * Svelte-Übergang für Bereiche, die per Knopf erscheinen: `{#if open}<div transition:unfold>…</div>{/if}`. Höhe,
 * Innen- und Außenabstand wachsen mit, ebenso der Abstand (`gap`) zum Nachbarn in einer Flex- oder Grid-Spalte, sonst
 * spränge alles darunter am Anfang um diesen Abstand.
 */
export function unfold(node: Element): (o?: { direction?: 'in' | 'out' | 'both' }) => TransitionConfig {
  // einmal messen: Kehrt der Übergang mittendrin um, trägt das Element schon die Zwischenwerte
  let size: ReturnType<typeof measure> | null = null
  let show: ReturnType<typeof reveal> | null = null
  return (o) => {
    if (still()) return { duration: FADE_MS, css: (t) => `opacity: ${t}` }
    const el = node as HTMLElement
    const { h, box, from, to } = (size ??= measure(el))
    const opening = o?.direction !== 'out'
    // herein: Zeile für Zeile aufziehen; hinaus: dort anhalten und ausblenden
    show?.[opening ? 'clear' : 'stop']()
    if (opening) show = reveal(el, REVEAL_DELAY)
    return {
      duration: foldMs(h + box['padding-top'] + box['padding-bottom'], opening),
      easing: FOLD_EASE,
      css: (t) =>
        `overflow: hidden; box-sizing: content-box; min-height: 0; height: ${t * h}px; ` +
        (opening ? '' : `opacity: ${foldFade(t)}; `) +
        Object.entries(box)
          .map(([k, v]) => `${k}: ${t * v}px; `)
          .join('') +
        `margin-top: ${from.top + (to.top - from.top) * t}px; margin-bottom: ${from.bottom + (to.bottom - from.bottom) * t}px;`,
    }
  }
}

function measure(el: HTMLElement) {
  const s = getComputedStyle(el)
  const px = (v: string) => parseFloat(v) || 0
  const box = {
    'padding-top': px(s.paddingTop),
    'padding-bottom': px(s.paddingBottom),
    'border-top-width': px(s.borderTopWidth),
    'border-bottom-width': px(s.borderBottomWidth),
  }
  const h = Math.max(0, el.offsetHeight - Object.values(box).reduce((a, b) => a + b, 0))
  const to = { top: px(s.marginTop), bottom: px(s.marginBottom) }
  const from = { top: 0, bottom: 0 }
  const parent = el.parentElement
  if (parent) {
    const ps = getComputedStyle(parent)
    const column = /flex/.test(ps.display) ? ps.flexDirection.startsWith('column') : /grid/.test(ps.display)
    const gap = column ? px(ps.rowGap) : 0
    // der Abstand zum Nachbarn zählt nur, wo einer ist (vorn, sonst hinten); zu Beginn ist er zurückgenommen
    if (gap && el.previousElementSibling) from.top -= gap
    else if (gap && el.nextElementSibling) from.bottom -= gap
  }
  return { h, box, from, to }
}

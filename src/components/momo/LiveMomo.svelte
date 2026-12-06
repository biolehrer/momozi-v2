<script lang="ts" module>
  /** Antippen zählt über alle Momos hinweg, damit die Reaktionen reihum wechseln */
  let taps = 0
</script>

<script lang="ts">
  // Momo, der lebt (Daten und Auswahl: lib/momo/alive.ts): Er blinzelt, zeigt ab und zu eine kleine Geste (Ohren,
  // Schwanz, Umschauen, Kopf schief, Recken) und reagiert aufs Antippen mit einem Hüpfer und reihum Winken, Freuen,
  // Herz oder Pirouette. Ein Tipp auf ihn gehört nur ihm (stopPropagation: unter einem Hinweis blättert er nicht weiter).
  // Gesten laufen nur, wenn die Seite zu sehen ist; bei „Bewegung reduzieren“ keine Gesten, Antippen wechselt nur kurz
  // die Haltung.
  import { onMount, tick } from 'svelte'
  import Momo from './Momo.svelte'
  import type { FigurePose } from '../../lib/momo/figure'
  import { IDLE, TAP, TARGET_ORIGIN, idleDelay, nextIdle, tailOrigin, tapTrick, type IdleTrick, type TapTrick, type Trick } from '../../lib/momo/alive'

  let {
    pose = 'sitzt',
    size,
    idle = true,
    tappable = true,
  }: { pose?: FigurePose; size?: number; idle?: boolean; tappable?: boolean } = $props()

  let root = $state<HTMLSpanElement | null>(null)
  let body = $state<HTMLSpanElement | null>(null)
  let heart = $state<HTMLSpanElement | null>(null)
  /** Haltung während einer Geste */
  let trickPose = $state<FigurePose | null>(null)
  const shown = $derived(trickPose ?? pose)

  let busy = false
  /** läuft gerade eine Leerlauf-Geste (Antippen bricht sie ab) */
  let idling = false
  let running: Animation[] = []
  let done: ReturnType<typeof setTimeout> | undefined

  const reduce = () => typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches

  function stop() {
    clearTimeout(done)
    running.forEach((a) => a.cancel())
    running = []
    trickPose = null
    busy = idling = false
  }

  async function play(trick: Trick, isIdle = false) {
    if (busy || !root) return
    busy = true
    idling = isIdle
    const still = reduce()
    trickPose = (still ? trick.still : trick.pose) ?? null
    await tick()
    if (!still && root && typeof root.animate === 'function') {
      const p = shown
      for (const m of trick.moves) {
        const els: Element[] =
          m.target === 'self' ? [body!] : m.target === 'heart' ? [heart!] : [...root.querySelectorAll(`.m2 .${m.target}`)]
        const origin = m.origin ?? (m.target === 'g-tail' ? tailOrigin(p) : TARGET_ORIGIN[m.target])
        for (const el of els) {
          if (!el) continue
          if (origin) (el as HTMLElement | SVGElement).style.transformOrigin = origin
          running.push(
            el.animate(m.frames as Keyframe[], {
              duration: m.ms,
              delay: m.delay ?? 0,
              easing: m.easing ?? 'linear',
              iterations: m.iterations ?? 1,
            }),
          )
        }
      }
    }
    done = setTimeout(() => {
      trickPose = null
      running = []
      busy = idling = false
    }, trick.ms)
  }

  /** eine Geste von außen zeigen (Vorschau): Name aus IDLE oder TAP */
  export function perform(name: IdleTrick | TapTrick) {
    if (idling) stop()
    const trick = name in IDLE ? IDLE[name as IdleTrick] : TAP[name as TapTrick]
    void play(trick, name in IDLE)
  }

  function ontap(e: MouseEvent) {
    if (!tappable) return
    e.stopPropagation()
    if (idling) stop()
    if (busy) return
    void play(TAP[tapTrick(taps++)])
  }

  onMount(() => {
    let timer: ReturnType<typeof setTimeout> | undefined
    let last: IdleTrick | null = null
    const schedule = (first: boolean) => {
      timer = setTimeout(() => {
        // nur wenn er zu sehen ist: Seite sichtbar, Figur im Dokument und nicht ausgeblendet
        const visible = document.visibilityState === 'visible' && root?.isConnected && root.getClientRects().length > 0
        if (idle && visible && !busy && !reduce()) {
          last = nextIdle(last, Math.random())
          void play(IDLE[last], true)
        }
        schedule(false)
      }, idleDelay(Math.random(), first))
    }
    schedule(true)
    return () => {
      clearTimeout(timer)
      stop()
    }
  })
</script>

<!-- svelte-ignore a11y_click_events_have_key_events, a11y_no_static_element_interactions -->
<span
  class="live"
  class:tappable
  bind:this={root}
  style:width={size ? `${size}px` : undefined}
  style:height={size ? `${size}px` : undefined}
  onclick={ontap}
>
  <span class="body" bind:this={body}><Momo pose={shown} /></span>
  <span class="heart" bind:this={heart} aria-hidden="true"
    ><svg viewBox="0 0 24 22"><path d="M12 21C5 15.6 1 11.8 1 7.2 1 3.8 3.6 1.2 6.8 1.2c2.1 0 4 1.1 5.2 2.9 1.2-1.8 3.1-2.9 5.2-2.9C20.4 1.2 23 3.8 23 7.2c0 4.6-4 8.4-11 13.8Z" /></svg
    ></span
  >
</span>

<style>
  .live {
    position: relative;
    display: block;
    width: 100%;
    height: 100%;
    flex-shrink: 0;
    -webkit-tap-highlight-color: transparent;
  }
  .live.tappable {
    pointer-events: auto;
    cursor: pointer;
  }
  .body {
    display: block;
    width: 100%;
    height: 100%;
    transform-origin: 50% 100%;
  }
  .heart {
    position: absolute;
    top: -14%;
    right: 2%;
    width: 30%;
    height: 30%;
    opacity: 0;
    pointer-events: none;
  }
  .heart svg {
    display: block;
    width: 100%;
    height: 100%;
    overflow: visible;
  }
  .heart path {
    fill: var(--accent);
    stroke: var(--m2-line);
    stroke-width: 1.6;
    stroke-linejoin: round;
  }
  .live :global(.m2 :is(.ear-l, .ear-r, .tuft, .g-tail, .g-head, .g-wave, .g-arms-up, .eyes)) {
    transform-box: view-box;
  }
  /* Blinzeln, unregelmäßig: einmal, später doppelt */
  .live :global(.m2:not(.pose-freut) .eyes) {
    transform-origin: 60px 52px;
    animation: live-blink 6.4s 1.4s infinite;
  }
  @keyframes live-blink {
    0%,
    44%,
    47%,
    90%,
    92.5%,
    95%,
    100% {
      transform: none;
    }
    45.5%,
    91.2%,
    93.8% {
      transform: scaleY(0.12);
    }
  }
</style>

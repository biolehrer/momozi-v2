<script lang="ts">
  // Hinweis am Rand der Rolle beim Weiterziehen: bildet sich wie ein Wassertropfen aus dem Rand und wird zur Pille
  // mit Pfeil und Text (lib/path/drop.ts). Er folgt dem Finger über eine Feder, darum fließt er auch beim Zurückziehen
  // und Loslassen weich in den Rand zurück. Er ist träge (schnell gezogen länger und dünner), schnellt beim Abreißen
  // des Halses vor und wabbelt nach, und erst gelöst hebt er sich mit Schatten von der Fläche ab. Die Farbe der
  // Einheit läuft vom Rand her in die Pille, so weit, wie schon gezogen ist; voll heißt „Loslassen“.
  import Icon from './Icon.svelte'
  import { CALM, EXIT_MS, exitEase, outEase, still } from '../lib/motion'
  import type { TransitionConfig } from 'svelte/transition'
  import { dropAttached, dropPath, dropShape, dropStretch, springStep } from '../lib/path/drop'

  /** Richtung des Zugs (1 nächste Rolle am rechten Rand, -1 vorige am linken, 0 kein Zug) und Anteil des Wegs */
  let { dir, share }: { dir: -1 | 0 | 1; share: number } = $props()

  const HEIGHT = 44
  const GAP = 12
  let box = $state({ w: 0, h: 0 })
  /** gezeigter Anteil und Breite der Pille, beide hinter dem Finger her gefedert */
  let p = $state(0)
  let width = $state(0)
  let side = $state<1 | -1>(1)
  const ready = $derived(share >= 1)
  const label = $derived(ready ? 'Loslassen' : side === 1 ? 'Nächste Rolle' : 'Vorige Rolle')

  let vp = $state(0)
  let vw = 0
  /** Nachwabbeln nach dem Abriss (px): positiv vorgeschnellt und gestreckt, negativ gestaucht */
  let wob = $state(0)
  let vwob = 0
  let held = false
  let frame = 0
  let last = 0
  function run(now: number) {
    const dt = Math.min(0.05, last ? (now - last) / 1000 : 1 / 60)
    last = now
    const target = dir ? share : 0
    const goal = faceW || width
    if (still()) {
      p = target
      width = goal
      vp = 0
    } else {
      ;({ x: p, v: vp } = springStep(p, vp, target, dt))
      ;({ x: width, v: vw } = springStep(width || goal, vw, goal, dt, 0.3, 0.2))
      ;({ x: wob, v: vwob } = springStep(wob, vwob, 0, dt, WOB.response, WOB.bounce))
      // reißt der Hals, schnellt der Tropfen vor; fließt er wieder an, gibt es einen kleinen Ruck zurück
      const now = dropAttached(base)
      if (held && !now && vp > 0) vwob += WOB.snap
      if (!held && now && vp < 0 && p > 0.3) vwob -= WOB.snap * 0.5
      held = now
    }
    const resting =
      Math.abs(p - target) < 0.001 && Math.abs(vp) < 0.01 && Math.abs(width - goal) < 0.2 && Math.abs(wob) < 0.05 && Math.abs(vwob) < 1
    if (resting && target === 0) p = 0
    frame = resting ? 0 : requestAnimationFrame(run)
  }
  $effect(() => {
    if (dir) side = dir === 1 ? 1 : -1
    void share
    void label
    if (!frame) {
      last = 0
      frame = requestAnimationFrame(run)
    }
  })
  $effect(() => () => cancelAnimationFrame(frame))

  /** Nachwabbeln (Feder) und Stoß beim Abriss (px/s); Trägheit: so viel px länger je Anteil/s Tempo */
  const WOB = { response: 0.42, bounce: 0.55, snap: 220 }
  const LAG = 14
  /** Farbe läuft ab diesem Anteil in die Pille (kurz nach dem Lösen); weiche Kante vorn in px */
  const SOAK = { from: 0.7, edge: 10 }
  const base = $derived(dropShape(p, { width: width || 140, height: HEIGHT, gap: GAP }))
  const shape = $derived(dropStretch(base, Math.max(-8, Math.min(22, vp * LAG)) + 0.6 * wob, 0.5 * wob))
  /** gelöst hebt sich der Tropfen ab: Schatten nur unter der Pille, wachsend mit dem Lösen */
  const lift = $derived(dropAttached(shape) ? 0 : Math.min(1, Math.max(0, (p - 0.6) / 0.2)))
  const d = $derived(box.w ? dropPath(shape, side === 1 ? box.w : 0, side, box.h / 2) : '')
  /**
   * Pfeil und Text tauchen im Tropfen auf, sobald er sich löst: klein, unscharf und blass in seiner Mitte, und wachsen
   * mit ihm, nie größer, als er schon ist
   */
  const body = $derived(2 * shape.r + shape.straight)
  const full = $derived(width || 140)
  const fade = $derived(Math.min(1, Math.max(0, (p - 0.58) / 0.22)))
  const grow = $derived(Math.min(0.7 + 0.3 * fade, body / full, (2 * shape.r) / HEIGHT))
  const at = $derived(shape.near + body / 2 - full / 2)

  /**
   * Farbe: läuft vom Rand her in die Pille, im Gleichschritt mit dem Finger (über p gefedert), voll genau bei
   * „Loslassen“. Vorn eine weiche Kante; die Schrift ist zweimal da und wechselt genau an dieser Kante die Farbe.
   */
  const soak = $derived(Math.min(1, Math.max(0, (p - SOAK.from) / (1 - SOAK.from))))
  const len = $derived(2 * shape.r + shape.straight)
  /** Pille vom Rand (wall) zur Spitze (tip) in Koordinaten der Fläche, und wo die Farbe gerade steht */
  const wall = $derived(side === 1 ? box.w - shape.near : shape.near)
  const tip = $derived(wall - side * len)
  const front = $derived(wall - side * soak * len)
  const edge = $derived(len ? Math.min(0.5, SOAK.edge / len) : 0)
  const reach = $derived(soak * (1 + edge) - edge / 2)
  let faceW = $state(0)
  /** Kante der Farbe im ungestauchten Maß der Schrift, von ihrer linken Kante aus */
  const cut = $derived.by(() => {
    const centre = side === 1 ? box.w - at - faceW / 2 : at + faceW / 2
    return Math.max(-40, Math.min(faceW + 40, (front - centre) / (grow || 1) + faceW / 2))
  })
  const onClip = $derived(side === 1 ? `inset(-8px -8px -8px ${cut}px)` : `inset(-8px ${faceW - cut}px -8px -8px)`)
  const offClip = $derived(side === 1 ? `inset(-8px ${faceW - cut}px -8px -8px)` : `inset(-8px -8px -8px ${cut}px)`)

  /** Wechsel der Beschriftung: die neue taucht weich und unscharf auf, die alte verschwimmt */
  function wordIn(_: Element): TransitionConfig {
    if (still()) return { duration: 0 }
    return { duration: CALM.ms, easing: CALM.ease, css: (t, u) => `opacity: ${Math.min(1, t * 1.6)}; filter: blur(${3 * u}px); scale: ${1 - 0.12 * u}` }
  }
  function wordOut(_: Element): TransitionConfig {
    if (still()) return { duration: 0 }
    return { duration: EXIT_MS, easing: outEase(exitEase), css: (t, u) => `opacity: ${t}; filter: blur(${3 * u}px); scale: ${1 - 0.1 * u}` }
  }
</script>

<div class="pull-drop" class:prev={side === -1} class:ready aria-hidden="true" bind:clientWidth={box.w} bind:clientHeight={box.h}>
  {#if p > 0.001}
    <svg width={box.w} height={box.h}
      ><defs
        ><linearGradient id="pull-drop-soak" gradientUnits="userSpaceOnUse" x1={wall} y1="0" x2={tip} y2="0"
          ><stop offset={Math.max(0, reach - edge / 2)} style:stop-color="var(--u)" /><stop
            offset={Math.max(0, reach + edge / 2)}
            style:stop-color="var(--surface)"
          /></linearGradient
        ></defs
      ><rect
        class="lifted"
        x={side === 1 ? box.w - shape.near - len : shape.near}
        y={box.h / 2 - shape.r}
        width={len}
        height={2 * shape.r}
        rx={shape.r}
        opacity={lift}
        fill="url(#pull-drop-soak)"
      /><path {d} fill="url(#pull-drop-soak)" /></svg
    >
  {/if}
  {#snippet words()}
    <Icon name={side === 1 ? 'chevron' : 'back'} size={20} /><span class="words"
      >{#key label}<span in:wordIn out:wordOut>{label}</span>{/key}</span
    >
  {/snippet}
  {#each [false, true] as on (on)}
    <span
      class="face"
      class:on
      bind:offsetWidth={faceW}
      style:left={side === -1 ? `${at}px` : undefined}
      style:right={side === 1 ? `${at}px` : undefined}
      style:opacity={p > 0.001 ? fade : 0}
      style:scale={grow}
      style:filter={fade < 1 ? `blur(${Math.round((1 - fade) * 40) / 10}px)` : undefined}
      style:clip-path={on ? onClip : offClip}>{@render words()}</span
    >
  {/each}
</div>

<style>
  .pull-drop {
    position: absolute;
    inset: 0;
    z-index: 6;
    pointer-events: none;
    overflow: hidden;
  }
  svg {
    position: absolute;
    inset: 0;
    overflow: visible;
  }
  rect {
    filter: var(--shadow-float-filter);
  }
  /* Pfeil und Text: so breit wie die fertige Pille, gestaucht auf die Größe des Tropfens */
  .face {
    position: absolute;
    top: 50%;
    height: 44px;
    translate: 0 -50%;
    padding: 0 10px 0 16px;
    display: flex;
    flex-direction: row-reverse;
    align-items: center;
    gap: 6px;
    font-weight: 650;
    font-size: 0.95rem;
    white-space: nowrap;
    color: var(--u);
  }
  .face.on {
    color: var(--unit-ink);
  }
  /* alte und neue Beschriftung liegen beim Wechsel übereinander */
  .words {
    display: grid;
    justify-items: center;
  }
  .words > span {
    grid-area: 1 / 1;
  }
  .prev .face {
    flex-direction: row;
    padding: 0 16px 0 10px;
  }
</style>

<script lang="ts">
  // Hinweis am Rand der Rolle beim Weiterziehen: bildet sich wie ein Wassertropfen aus dem Rand und wird zur Pille
  // mit Pfeil und Text (lib/path/drop.ts). Er folgt dem Finger über eine Feder, darum fließt er auch beim Zurückziehen
  // und Loslassen weich in den Rand zurück. Er ist träge (schnell gezogen länger und dünner), schnellt beim Abreißen
  // des Halses vor und wabbelt nach, und erst gelöst hebt er sich mit Schatten von der Fläche ab. Ist weit genug
  // gezogen, läuft die Farbe der Einheit als Welle vom Pfeil aus durch die Pille, die Schrift wird an ihrer Kante hell,
  // aus dem Pfeil wird ein Haken („Loslassen“), und die Pille schwillt kurz an.
  import Icon from './Icon.svelte'
  import { CALM, EXIT_MS, exitEase, outEase, still } from '../lib/motion'
  import type { TransitionConfig } from 'svelte/transition'
  import { dropAttached, dropPath, dropShape, dropStretch, springStep } from '../lib/path/drop'

  /**
   * Richtung des Zugs (1 nächste Rolle am rechten Rand, -1 vorige am linken, 0 kein Zug), Anteil des Wegs und ob
   * Loslassen jetzt weiterblättert (erst nach kurzem ruhigem Halten, lib/path/roll.ts PULL_GUARD)
   */
  let { dir, share, ready: go }: { dir: -1 | 0 | 1; share: number; ready: boolean } = $props()

  const HEIGHT = 44
  const GAP = 12
  let box = $state({ w: 0, h: 0 })
  /** gezeigter Anteil und Breite der Pille, beide hinter dem Finger her gefedert */
  let p = $state(0)
  let width = $state(0)
  let side = $state<1 | -1>(1)
  /**
   * Weit genug gezogen. Nach dem Loslassen bleibt der letzte Stand stehen, solange der Tropfen zurückfließt, auch die
   * Farbe: die nächste Rolle bringt eine andere Einheitsfarbe mit, die er nicht mehr annehmen soll.
   */
  let ready = $state(false)
  let root = $state<HTMLElement>()
  let hue = $state<string>()
  const label = $derived(ready ? 'Loslassen' : side === 1 ? 'Nächste Rolle' : 'Vorige Rolle')

  let vp = $state(0)
  let vw = 0
  /** Nachwabbeln nach dem Abriss (px): positiv vorgeschnellt und gestreckt, negativ gestaucht */
  let wob = $state(0)
  let vwob = 0
  let held = false
  /** kurzes Anschwellen, wenn weit genug gezogen ist (Anteil der Größe) */
  let pop = $state(0)
  let vpop = 0
  let armed = false
  /** Welle der Bestätigung: 0 → 1 gefedert, sobald weit genug gezogen */
  let burst = $state(0)
  let vburst = 0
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
      burst = ready ? 1 : 0
    } else {
      ;({ x: p, v: vp } = springStep(p, vp, target, dt))
      ;({ x: width, v: vw } = springStep(width || goal, vw, goal, dt, 0.3, 0.2))
      ;({ x: wob, v: vwob } = springStep(wob, vwob, 0, dt, WOB.response, WOB.bounce))
      const go = ready && dir !== 0
      if (go && !armed) vpop += POP.kick
      ;({ x: burst, v: vburst } = springStep(burst, vburst, ready ? 1 : 0, dt, WAVE.response, 0))
      armed = go
      ;({ x: pop, v: vpop } = springStep(pop, vpop, 0, dt, POP.response, POP.bounce))
      // reißt der Hals, schnellt der Tropfen vor; fließt er wieder an, gibt es einen kleinen Ruck zurück
      const now = dropAttached(base)
      if (held && !now && vp > 0) vwob += WOB.snap
      if (!held && now && vp < 0 && p > 0.3) vwob -= WOB.snap * 0.5
      held = now
    }
    const resting =
      Math.abs(p - target) < 0.001 && Math.abs(vp) < 0.01 && Math.abs(width - goal) < 0.2 && Math.abs(wob) < 0.05 && Math.abs(vwob) < 1 &&
      Math.abs(pop) < 0.001 && Math.abs(vpop) < 0.01 &&
      Math.abs(burst - (ready ? 1 : 0)) < 0.002
    if (resting && target === 0) p = 0
    frame = resting ? 0 : requestAnimationFrame(run)
  }
  $effect(() => {
    if (dir) {
      side = dir === 1 ? 1 : -1
      ready = go
      if (root?.parentElement) hue = getComputedStyle(root.parentElement).getPropertyValue('--u').trim() || undefined
    }
    void share
    void go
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
  /** Anschwellen bei „Loslassen“: Stoß (Anteil/s) auf eine federnde Größe, gut 5 %; Feder der Farbwelle */
  const POP = { response: 0.35, bounce: 0.5, kick: 1.1 }
  const WAVE = { response: 0.42 }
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

  let faceW = $state(0)
  const len = $derived(2 * shape.r + shape.straight)
  /** Mitte der Pille: von dort aus schwillt sie an */
  const origin = $derived(`${side === 1 ? box.w - shape.near - len / 2 : shape.near + len / 2}px ${box.h / 2}px`)

  const centre = $derived(side === 1 ? box.w - at - faceW / 2 : at + faceW / 2)
  /** Mitte des Pfeils (Haken) in der Schrift und auf der Fläche: von dort aus läuft die Welle */
  const iconAt = $derived(side === 1 ? faceW - 20 : 20)
  const iconX = $derived(centre + (iconAt - faceW / 2) * grow)
  /** Radius der Welle: bei 1 deckt sie die ganze Pille, auch vom Pfeil aus bis zum fernen Ende */
  const wave = $derived(burst * (len + 30))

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

<div
  class="pull-drop"
  class:prev={side === -1}
  aria-hidden="true"
  bind:this={root}
  style:--u={hue}
  bind:clientWidth={box.w} bind:clientHeight={box.h}>
  <div class="body" style:transform-origin={origin} style:scale={pop ? 1 + pop : undefined}>
    {#if p > 0.001}
      <svg width={box.w} height={box.h}
        ><defs><clipPath id="pull-drop-clip"><path {d} /></clipPath></defs
        ><rect
          x={side === 1 ? box.w - shape.near - len : shape.near}
          y={box.h / 2 - shape.r}
          width={len}
          height={2 * shape.r}
          rx={shape.r}
          opacity={lift}
        /><path {d} />{#if burst > 0.001}<circle
            clip-path="url(#pull-drop-clip)"
            cx={iconX}
            cy={box.h / 2}
            r={wave}
          />{/if}</svg
      >
    {/if}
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
        style:clip-path={on ? `circle(${wave / (grow || 1)}px at ${iconAt}px 50%)` : undefined}
        ><span class="stack"
          >{#key ready}<span in:wordIn out:wordOut
              ><Icon name={ready ? 'check' : side === 1 ? 'chevron' : 'back'} size={20} /></span
            >{/key}</span
        ><span class="stack">{#key label}<span in:wordIn out:wordOut>{label}</span>{/key}</span></span
      >
    {/each}
  </div>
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
  .body {
    position: absolute;
    inset: 0;
  }
  rect {
    filter: var(--shadow-float-filter);
  }
  rect,
  path {
    fill: var(--surface);
  }
  circle {
    fill: var(--u);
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
  /* zweite Schrift in der Welle: hell, nur so weit, wie die Welle schon reicht */
  .face.on {
    color: var(--unit-ink);
  }
  /* alte und neue Beschriftung liegen beim Wechsel übereinander */
  .stack {
    display: grid;
    justify-items: center;
    align-items: center;
  }
  .stack > span {
    grid-area: 1 / 1;
    display: flex;
  }
  .prev .face {
    flex-direction: row;
    padding: 0 16px 0 10px;
  }
</style>

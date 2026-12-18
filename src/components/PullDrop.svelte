<script lang="ts">
  // Hinweis am Rand der Rolle beim Weiterziehen: bildet sich wie ein Wassertropfen aus dem Rand und wird zur Pille
  // mit Pfeil und Text (lib/path/drop.ts). Er folgt dem Finger über eine Feder, darum fließt er auch beim Zurückziehen
  // und Loslassen weich in den Rand zurück. Er ist träge (schnell gezogen länger und dünner), schnellt beim Abreißen
  // des Halses vor und wabbelt nach, und erst gelöst hebt er sich mit Schatten von der Fläche ab.
  import Icon from './Icon.svelte'
  import { still } from '../lib/motion'
  import { dropAttached, dropPath, dropShape, dropStretch, springStep } from '../lib/path/drop'

  /** Richtung des Zugs (1 nächste Rolle am rechten Rand, -1 vorige am linken, 0 kein Zug) und Anteil des Wegs */
  let { dir, share }: { dir: -1 | 0 | 1; share: number } = $props()

  const HEIGHT = 44
  const GAP = 12
  let box = $state({ w: 0, h: 0 })
  let face = $state<HTMLElement>()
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
    const goal = face?.offsetWidth ?? width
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
  const base = $derived(dropShape(p, { width: width || 140, height: HEIGHT, gap: GAP }))
  const shape = $derived(dropStretch(base, Math.max(-8, Math.min(22, vp * LAG)) + 0.6 * wob, 0.5 * wob))
  /** gelöst hebt sich der Tropfen ab: Schatten nur unter der Pille, wachsend mit dem Lösen */
  const lift = $derived(dropAttached(shape) ? 0 : Math.min(1, Math.max(0, (p - 0.6) / 0.2)))
  const d = $derived(box.w ? dropPath(shape, side === 1 ? box.w : 0, side, box.h / 2) : '')
  /**
   * Pfeil und Text formen sich mit dem Tropfen: Sie sitzen in seiner Mitte, sind so breit wie er (gestaucht, solange er
   * rund ist) und wachsen mit ihm zur Pille
   */
  const body = $derived(2 * shape.r + shape.straight)
  const full = $derived(width || 140)
  const sx = $derived(Math.min(1, body / full))
  const sy = $derived((shape.r / (HEIGHT / 2)) * Math.sqrt(sx))
  const at = $derived(shape.near + body / 2 - full / 2)
  const fade = $derived(Math.min(1, Math.max(0, (p - 0.5) / 0.16)))
</script>

<div class="pull-drop" class:prev={side === -1} class:ready aria-hidden="true" bind:clientWidth={box.w} bind:clientHeight={box.h}>
  {#if p > 0.001}
    {@const len = 2 * shape.r + shape.straight}
    <svg width={box.w} height={box.h}
      ><rect
        class="lifted"
        x={side === 1 ? box.w - shape.near - len : shape.near}
        y={box.h / 2 - shape.r}
        width={len}
        height={2 * shape.r}
        rx={shape.r}
        opacity={lift}
      /><path {d} /></svg
    >
  {/if}
  <span
    class="face"
    bind:this={face}
    style:left={side === -1 ? `${at}px` : undefined}
    style:right={side === 1 ? `${at}px` : undefined}
    style:opacity={p > 0.001 ? fade : 0}
    style:scale="{sx} {sy}"
    ><Icon name={side === 1 ? 'chevron' : 'back'} size={20} /><span>{label}</span></span
  >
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
  path,
  rect {
    fill: var(--surface);
    transition: fill 0.15s;
  }
  rect {
    filter: var(--shadow-float-filter);
  }
  .ready path,
  .ready rect {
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
    color: var(--u);
    font-weight: 650;
    font-size: 0.95rem;
    white-space: nowrap;
    transition: color 0.15s;
  }
  .prev .face {
    flex-direction: row;
    padding: 0 16px 0 10px;
  }
  .ready .face {
    color: var(--unit-ink);
  }
</style>

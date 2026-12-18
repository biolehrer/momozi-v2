<script lang="ts">
  // Hinweis am Rand der Rolle beim Weiterziehen: bildet sich wie ein Wassertropfen aus dem Rand und wird zur Pille
  // mit Pfeil und Text (lib/path/drop.ts). Er folgt dem Finger über eine Feder, darum fließt er auch beim Zurückziehen
  // und Loslassen weich in den Rand zurück.
  import Icon from './Icon.svelte'
  import { still } from '../lib/motion'
  import { DROP, dropPath, dropShape, springStep } from '../lib/path/drop'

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

  let vp = 0
  let vw = 0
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
    } else {
      ;({ x: p, v: vp } = springStep(p, vp, target, dt))
      ;({ x: width, v: vw } = springStep(width || goal, vw, goal, dt, 0.3, 0.2))
    }
    const resting = Math.abs(p - target) < 0.001 && Math.abs(vp) < 0.01 && Math.abs(width - goal) < 0.2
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

  const shape = $derived(dropShape(p, { width: width || 140, height: HEIGHT, gap: GAP }))
  const d = $derived(box.w ? dropPath(shape, side === 1 ? box.w : 0, side, box.h / 2) : '')
  /** so viel der Pille ist schon da; der Rest des Inhalts ist abgeschnitten */
  const shown = $derived(Math.max(0, 2 * shape.r + shape.straight))
  /** Pfeil und Text erscheinen erst, wenn der Tropfen sich zu strecken beginnt */
  const fade = $derived(Math.min(1, Math.max(0, (p - 0.5) / (DROP.free + 0.06 - 0.5))))
</script>

<div class="pull-drop" class:prev={side === -1} class:ready aria-hidden="true" bind:clientWidth={box.w} bind:clientHeight={box.h}>
  {#if p > 0.001}
    <svg width={box.w} height={box.h}><path {d} /></svg>
  {/if}
  <span
    class="face"
    bind:this={face}
    style:left={side === -1 ? `${shape.near}px` : undefined}
    style:right={side === 1 ? `${shape.near}px` : undefined}
    style:opacity={p > 0.001 ? fade : 0}
    style:clip-path={side === 1
      ? `inset(0 0 0 max(0px, calc(100% - ${shown}px)) round ${HEIGHT / 2}px)`
      : `inset(0 max(0px, calc(100% - ${shown}px)) 0 0 round ${HEIGHT / 2}px)`}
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
    filter: var(--shadow-float-filter);
  }
  path {
    fill: var(--surface);
    transition: fill 0.15s;
  }
  .ready path {
    fill: var(--u);
  }
  /* Pfeil und Text: so breit wie die fertige Pille, sichtbar nur, soweit die Pille schon gewachsen ist */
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

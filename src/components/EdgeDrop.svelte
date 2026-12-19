<script lang="ts">
  // Knopf am Rand der Rolle („Zurück zu Momo“), der sich wie ein Wassertropfen aus dem Rand bildet (lib/path/drop.ts):
  // Der Rand wölbt sich, der Tropfen zieht einen Hals, reißt ab, schnellt vor, wabbelt nach und streckt sich zur Pille;
  // erst dann tauchen Pfeil und Schrift in ihm auf und er hebt sich mit Schatten ab. Wird er nicht mehr gebraucht,
  // fließt er denselben Weg zurück in den Rand. Ein Tipp schickt die Farbe der Einheit als Welle vom Pfeil aus durch
  // die Pille, sie schwillt kurz an, und mit dieser Farbe fließt sie zurück.
  import type { Snippet } from 'svelte'
  import Icon from './Icon.svelte'
  import { still } from '../lib/motion'
  import { dropAttached, dropPath, dropShape, dropStretch, springStep } from '../lib/path/drop'

  let {
    side: want,
    label,
    onclick,
    children,
    height = 34,
    gap = 22,
    bottom = 26,
  }: {
    /** an welchem Rand der Knopf gebraucht wird; null: keiner */
    side: 'left' | 'right' | null
    label: string
    onclick: () => void
    /** Inhalt zwischen Pfeil und Rand der Pille */
    children: Snippet
    height?: number
    gap?: number
    /** Abstand der Pille zur Unterkante der Fläche */
    bottom?: number
  } = $props()

  /** Formung: etwas langsamer als dem Finger hinterher, damit man Wölbung, Hals und Abriss sieht */
  const FORM = { response: 0.75, bounce: 0.12 }
  /** Wölbung flacher als beim großen Tropfen: die Pille sitzt nah an der Unterkante der Rolle */
  const MELT = 2.6
  const WOB = { response: 0.42, bounce: 0.55, snap: 220 }
  const LAG = 14
  const POP = { response: 0.35, bounce: 0.5, kick: 1.1 }
  const WAVE = { response: 0.42 }

  const id = `edge-drop-${Math.random().toString(36).slice(2, 8)}`
  let box = $state({ w: 0, h: 0 })
  /** Rand, an dem der Tropfen gerade sitzt: wechselt erst, wenn er ganz im alten Rand verschwunden ist */
  let at = $state<'left' | 'right'>('left')
  let p = $state(0)
  let vp = 0
  let width = $state(0)
  let vw = 0
  let wob = $state(0)
  let vwob = 0
  let pop = $state(0)
  let vpop = 0
  /** Welle nach dem Tipp: bleibt, bis der Tropfen im Rand verschwunden ist */
  let burst = $state(0)
  let vburst = 0
  let tapped = $state(false)
  let held = false
  let faceW = $state(0)
  let root = $state<HTMLElement>()
  let hue = $state<string>()

  let frame = 0
  let last = 0
  function run(now: number) {
    const dt = Math.min(0.05, last ? (now - last) / 1000 : 1 / 60)
    last = now
    if (want && want !== at && p < 0.01) {
      at = want
      p = 0
      vp = 0
    }
    // nach dem Tipp bleibt er stehen, bis die Welle fast durch ist, und fließt erst dann zurück
    const target = want === at || (tapped && burst < 0.85) ? 1 : 0
    const goal = faceW || width
    if (still()) {
      p = target
      width = goal
      vp = 0
      burst = tapped ? 1 : 0
    } else {
      ;({ x: p, v: vp } = springStep(p, vp, target, dt, FORM.response, FORM.bounce))
      ;({ x: width, v: vw } = springStep(width || goal, vw, goal, dt, 0.3, 0.2))
      ;({ x: wob, v: vwob } = springStep(wob, vwob, 0, dt, WOB.response, WOB.bounce))
      ;({ x: burst, v: vburst } = springStep(burst, vburst, tapped ? 1 : 0, dt, WAVE.response, 0))
      ;({ x: pop, v: vpop } = springStep(pop, vpop, 0, dt, POP.response, POP.bounce))
      // reißt der Hals, schnellt der Tropfen vor; fließt er wieder an, gibt es einen kleinen Ruck zurück
      const now = dropAttached(base)
      if (held && !now && vp > 0) vwob += WOB.snap
      if (!held && now && vp < 0 && p > 0.3) vwob -= WOB.snap * 0.5
      held = now
    }
    if (p < 0.002 && target === 0 && Math.abs(vp) < 0.01) {
      p = 0
      tapped = false
      burst = 0
    }
    const resting =
      Math.abs(p - target) < 0.001 && Math.abs(vp) < 0.01 && Math.abs(width - goal) < 0.2 && Math.abs(wob) < 0.05 &&
      Math.abs(vwob) < 1 && Math.abs(pop) < 0.001 && Math.abs(vpop) < 0.01 && Math.abs(burst - (tapped ? 1 : 0)) < 0.002
    frame = resting ? 0 : requestAnimationFrame(run)
  }
  function wake() {
    if (frame) return
    last = 0
    frame = requestAnimationFrame(run)
  }
  $effect(() => {
    void want
    void faceW
    if (want && root?.parentElement) hue = getComputedStyle(root.parentElement).getPropertyValue('--u').trim() || undefined
    wake()
  })
  $effect(() => () => cancelAnimationFrame(frame))

  function tap() {
    if (p < 0.6) return
    tapped = true
    vpop += POP.kick
    wake()
    onclick()
  }

  const side = $derived<1 | -1>(at === 'right' ? 1 : -1)
  const cy = $derived(box.h - bottom - height / 2)
  const base = $derived(dropShape(p, { width: width || 120, height, gap }, MELT))
  const shape = $derived(dropStretch(base, Math.max(-8, Math.min(22, vp * LAG)) + 0.6 * wob, 0.5 * wob))
  /** gelöst hebt sich der Tropfen ab: Schatten nur unter der Pille, wachsend mit dem Lösen */
  const lift = $derived(dropAttached(shape) ? 0 : Math.min(1, Math.max(0, (p - 0.6) / 0.2)))
  const d = $derived(box.w ? dropPath(shape, side === 1 ? box.w : 0, side, cy) : '')
  const len = $derived(2 * shape.r + shape.straight)
  const full = $derived(width || 120)
  /** Pfeil und Schrift tauchen im gelösten Tropfen auf: klein, unscharf und blass, nie größer als er schon ist */
  const fade = $derived(Math.min(1, Math.max(0, (p - 0.58) / 0.22)))
  const grow = $derived(Math.min(0.7 + 0.3 * fade, len / full, (2 * shape.r) / height))
  const faceAt = $derived(shape.near + len / 2 - full / 2)
  const origin = $derived(`${side === 1 ? box.w - shape.near - len / 2 : shape.near + len / 2}px ${cy}px`)
  const centre = $derived(side === 1 ? box.w - faceAt - faceW / 2 : faceAt + faceW / 2)
  /** Mitte des Pfeils (am Rand, zu dem er zeigt): von dort läuft die Welle */
  const iconAt = $derived(side === 1 ? faceW - 15 : 15)
  const iconX = $derived(centre + (iconAt - faceW / 2) * grow)
  const wave = $derived(burst * (len + 30))
</script>

<div class="edge-drop" class:left={at === 'left'} bind:this={root} style:--u={hue} bind:clientWidth={box.w} bind:clientHeight={box.h}>
  <div class="body" aria-hidden="true" style:transform-origin={origin} style:scale={pop ? 1 + pop : undefined}>
    {#if p > 0.001}
      <svg width={box.w} height={box.h}
        ><defs><clipPath {id}><path {d} /></clipPath></defs
        ><rect
          x={side === 1 ? box.w - shape.near - len : shape.near}
          y={cy - shape.r}
          width={len}
          height={2 * shape.r}
          rx={shape.r}
          opacity={lift}
        /><path {d} />{#if burst > 0.001}<circle clip-path="url(#{id})" cx={iconX} cy={cy} r={wave} />{/if}</svg
      >
    {/if}
    {#each [false, true] as on (on)}
      <span
        class="face"
        class:on
        bind:offsetWidth={faceW}
        style:top="{cy}px"
        style:height="{height}px"
        style:left={side === -1 ? `${faceAt}px` : undefined}
        style:right={side === 1 ? `${faceAt}px` : undefined}
        style:opacity={p > 0.001 ? fade : 0}
        style:scale={grow}
        style:filter={fade < 1 ? `blur(${Math.round((1 - fade) * 40) / 10}px)` : undefined}
        style:clip-path={on ? `circle(${wave / (grow || 1)}px at ${iconAt}px 50%)` : undefined}
        ><span class="arrow"><Icon name="chevron" size={16} stroke={2.5} /></span>{@render children()}</span
      >
    {/each}
  </div>
  {#if want}
    <button
      class="hit"
      style:top="{cy - height / 2}px"
      style:height="{height}px"
      style:width="{full}px"
      style:left={side === -1 ? `${gap}px` : undefined}
      style:right={side === 1 ? `${gap}px` : undefined}
      style:pointer-events={p > 0.6 ? 'auto' : 'none'}
      aria-label={label}
      onclick={tap}
    ></button>
  {/if}
</div>

<style>
  .edge-drop {
    position: absolute;
    inset: 0;
    z-index: 5;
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
  /* Inhalt so breit wie die fertige Pille, gestaucht auf die Größe des Tropfens */
  .face {
    position: absolute;
    translate: 0 -50%;
    max-width: 45%;
    padding: 0 6px 0 12px;
    display: flex;
    align-items: center;
    gap: 2px;
    font-size: min(0.85rem, 15px);
    font-weight: 750;
    white-space: nowrap;
    color: var(--u);
  }
  .left .face {
    padding: 0 12px 0 6px;
  }
  /* der Pfeil steht an dem Rand, zu dem er zeigt */
  .arrow {
    order: 1;
    display: inline-flex;
    flex: none;
  }
  .left .arrow {
    order: -1;
    transform: rotate(180deg);
  }
  /* zweite Schrift in der Welle: hell, nur so weit, wie die Welle schon reicht */
  .face.on {
    color: var(--unit-ink);
  }
  .hit {
    position: absolute;
    padding: 0;
    border: 0;
    border-radius: 999px;
    background: none;
    cursor: pointer;
  }
  .hit:focus-visible {
    outline: 2px solid var(--u);
    outline-offset: 2px;
  }
</style>

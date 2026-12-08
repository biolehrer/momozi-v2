<script lang="ts">
  // Abschluss einer Einheit: Momo hüpft vom Rand neben ein Blatt mit 田字格, schnippt mit seinem Pinselschwanz Strich für
  // Strich das Zeichen der Einheit aufs Blatt und stempelt ihr Siegel daneben (Ablauf und Maße: lib/momo/brush.ts).
  // Füllt die Fläche, die es bekommt (das Blatt wird so groß, wie sie erlaubt). Ein Tipp springt ans Ende; bei
  // „Bewegung reduzieren“ steht gleich das Endbild da. Ohne Strichdaten (offline, nie geladen) steht das Zeichen in
  // Druckschrift auf dem Blatt und Momo sitzt daneben.
  import { onDestroy, untrack } from 'svelte'
  import Momo from './Momo.svelte'
  import UnitSeal from './UnitSeal.svelte'
  import { displayPinyin } from '../../lib/pinyin/pinyin'
  import {
    ARM_PIVOT,
    TAIL_PIVOT,
    brushFrame,
    brushPlan,
    brushStage,
    isStrokeData,
    momoTransform,
    strokeBands,
    type StrokeData,
  } from '../../lib/momo/brush'
  import { loadStrokes } from '../../lib/zeichen/strokes'
  import { stampCue } from '../../lib/cues'

  let {
    hanzi,
    pinyin,
    meaning,
    number,
    icon,
  }: {
    hanzi: string
    /** Lesung mit Tonzahl (shi2) */
    pinyin: string
    meaning: string
    /** Nummer der Einheit (Siegel) */
    number: number
    icon?: string
  } = $props()

  const uid = $props.id()
  const still = () => typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches

  let width = $state(0)
  let height = $state(0)
  let data = $state.raw<StrokeData | null>(null)
  let failed = $state(false)
  /** Zeit der Animation in ms */
  let t = $state(0)
  let raf = 0
  let started = false

  $effect(() => {
    const ch = hanzi
    data = null
    failed = false
    started = false
    loadStrokes(ch).then(
      (d) => {
        if (ch !== hanzi) return
        if (isStrokeData(d)) data = d
        else failed = true
      },
      () => {
        if (ch === hanzi) failed = true
      },
    )
  })

  const G = $derived(width > 0 && height > 0 ? brushStage(width, height) : null)
  const plan = $derived(G && data ? brushPlan(data, G) : null)
  const bands = $derived(data ? strokeBands(data) : [])
  const frame = $derived(G && plan ? brushFrame(plan, G, t) : null)
  const final = $derived(failed || (!!plan && t >= plan.end))
  /** Siegel: 0 noch nicht da, 1 aufgedrückt (fällt beim Stempeln aus etwas größer herab) */
  const seal = $derived(final ? 1 : (frame?.seal ?? 0))

  // Stempel, sobald das Siegel aufgedrückt ist (einmal)
  let stamped = false
  $effect(() => {
    if (seal < 1 || stamped) return
    stamped = true
    untrack(() => stampCue())
  })

  // abspielen, sobald Strichdaten und Größe da sind (einmal; ändert sich danach die Größe, läuft es an derselben Stelle weiter)
  $effect(() => {
    if (!plan || started) return
    started = true
    if (still()) {
      t = plan.end
      return
    }
    const end = plan.end
    const t0 = performance.now()
    t = 0
    const step = (now: number) => {
      t = Math.min(now - t0, end)
      raf = t < end ? requestAnimationFrame(step) : 0
    }
    raf = requestAnimationFrame(step)
  })

  function skip() {
    if (!plan || t >= plan.end) return
    cancelAnimationFrame(raf)
    raf = 0
    t = plan.end
  }

  onDestroy(() => cancelAnimationFrame(raf))
</script>

<!-- Ein Tipp überspringt nur die Animation; mit der Tastatur geht es mit Enter gleich weiter (Done.svelte) -->
<!-- svelte-ignore a11y_click_events_have_key_events, a11y_no_noninteractive_element_interactions -->
<div
  class="brush"
  bind:clientWidth={width}
  bind:clientHeight={height}
  role="img"
  aria-label="Momo schreibt {hanzi} und drückt das Siegel der Einheit {number} daneben"
  onclick={skip}
>
  {#if G}
    <div class="stage" style:width="{G.W}px" style:height="{G.h}px">
      <div class="sheet" style:left="{G.sx}px" style:top="{G.sy}px" style:width="{G.sheetW}px" style:height="{G.S}px">
        <svg class="grid" viewBox="0 0 100 100" preserveAspectRatio="none" style:width="{G.S - 12}px" style:height="{G.S - 12}px">
          <rect x="0.5" y="0.5" width="99" height="99" rx="3" class="frame" />
          <line x1="1.5" y1="1.5" x2="98.5" y2="98.5" />
          <line x1="98.5" y1="1.5" x2="1.5" y2="98.5" />
          <line x1="50" y1="0.5" x2="50" y2="99.5" />
          <line x1="0.5" y1="50" x2="99.5" y2="50" />
        </svg>
        {#if frame}
          <svg class="char" viewBox="0 0 1024 1024" style:width="{G.S}px" style:height="{G.S}px">
            <defs>
              {#each bands as b, i (i)}<clipPath id="{uid}-s{i}"><path d={b.outline} /></clipPath>{/each}
            </defs>
            <g transform="translate(0 900) scale(1 -1)">
              {#each bands as b, i (i)}
                {@const q = frame.strokes[i] ?? 0}
                <path
                  class="band"
                  d={b.band}
                  clip-path="url(#{uid}-s{i})"
                  stroke-dasharray="{b.length} {b.length + 10}"
                  stroke-dashoffset={(b.length * (1 - q) + (q ? 0 : 5)).toFixed(1)}
                />
              {/each}
            </g>
          </svg>
        {:else if failed}
          <span class="char-text" lang="zh-Hans" style:font-size="{Math.round(G.S * 0.78)}px">{hanzi}</span>
        {/if}
      </div>
      <div
        class="seal"
        style:left="{G.seal[0] - G.Z / 2}px"
        style:top="{G.seal[1] - G.Z / 2}px"
        style:width="{G.Z}px"
        style:height="{G.Z}px"
        style:opacity={Math.min(1, seal * 4)}
        style:transform="rotate(-5deg) scale({(1 + 0.3 * (1 - seal) ** 3).toFixed(3)})"
      >
        <UnitSeal {number} {icon} />
      </div>
      <p class="caption" style:left="{G.sx}px" style:width="{G.S}px" style:top="{G.sy + G.S + 6}px" style:opacity={final ? 1 : (frame?.caption ?? 0)}>
        {displayPinyin(pinyin)} · {meaning}
      </p>
      {#if frame?.drop}
        <i class="drop" style:opacity={frame.drop.opacity} style:transform="translate({frame.drop.x.toFixed(1)}px,{frame.drop.y.toFixed(1)}px) scale({frame.drop.scale.toFixed(2)})"></i>
      {/if}
      {#if frame || failed}
        <div
          class="actor"
          style:width="{G.M}px"
          style:height="{G.M}px"
          style:transform={frame ? momoTransform(frame, G.M) : `translate(${G.seat[0]}px,${G.seat[1]}px)`}
          style:--tail="{-(frame?.tail ?? 0)}deg"
          style:--arm="{frame?.arm ?? 0}deg"
          style:--tail-origin="{TAIL_PIVOT[0]}px {TAIL_PIVOT[1]}px"
          style:--arm-origin="{ARM_PIVOT[0]}px {ARM_PIVOT[1]}px"
        >
          <span class="pose" hidden={(frame?.pose ?? 'freut') !== 'erklaert'}><Momo pose="erklaert" /></span>
          <span class="pose" hidden={(frame?.pose ?? 'freut') !== 'freut'}><Momo pose="freut" /></span>
        </div>
      {/if}
    </div>
  {/if}
</div>

<style>
  .brush {
    position: relative;
    width: 100%;
    height: 100%;
    display: grid;
    place-items: center;
    cursor: pointer;
    -webkit-tap-highlight-color: transparent;
    user-select: none;
  }
  .stage {
    position: relative;
  }
  .sheet {
    position: absolute;
    background: var(--surface);
    border-radius: 14px;
    box-shadow:
      0 1px 0 var(--line),
      0 8px 24px rgb(80 50 20 / 0.08);
  }
  .sheet svg {
    position: absolute;
    overflow: visible;
  }
  .grid {
    left: 6px;
    top: 6px;
  }
  .grid line,
  .grid rect {
    fill: none;
    stroke: var(--grid);
    stroke-width: 0.45;
    stroke-dasharray: 2 2;
    vector-effect: non-scaling-stroke;
  }
  .grid .frame {
    stroke-dasharray: none;
    stroke-width: 0.8;
  }
  .char {
    left: 0;
    top: 0;
  }
  .band {
    fill: none;
    stroke: var(--ink);
    stroke-width: 230;
    stroke-linecap: butt;
    stroke-linejoin: round;
  }
  .char-text {
    position: absolute;
    inset: 0;
    display: grid;
    place-items: center;
    font-family: var(--font-zh);
    line-height: 1;
    color: var(--ink);
  }
  .seal {
    position: absolute;
    transform-origin: 50% 50%;
  }
  .caption {
    position: absolute;
    margin: 0;
    font-size: 0.95rem;
    color: var(--muted);
    text-align: center;
    white-space: nowrap;
  }
  .drop {
    position: absolute;
    left: 0;
    top: 0;
    width: 9px;
    height: 9px;
    margin: -4.5px 0 0 -4.5px;
    border-radius: 50%;
    background: var(--m2-ink);
    pointer-events: none;
  }
  .actor {
    position: absolute;
    left: 0;
    top: 0;
    transform-origin: 0 0;
    pointer-events: none;
  }
  .pose {
    display: block;
    width: 100%;
    height: 100%;
  }
  .pose[hidden] {
    display: none;
  }
  /* Schnippen: Schwanz und Arm drehen sich um ihren Ansatz */
  .actor :global(.m2 :is(.g-tail, .g-wave)) {
    transform-box: view-box;
  }
  .actor :global(.m2.pose-erklaert .g-tail) {
    transform-origin: var(--tail-origin);
    transform: rotate(var(--tail));
  }
  .actor :global(.m2 .g-wave) {
    transform-origin: var(--arm-origin);
    transform: rotate(var(--arm));
  }
</style>

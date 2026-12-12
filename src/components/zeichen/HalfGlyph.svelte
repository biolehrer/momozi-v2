<script lang="ts">
  // Ein Zeichen, dem ein Baustein fehlt (Übung „Zeichen ergänzen“): gezeichnet aus seinen Strichdaten, ohne die Striche
  // des Bausteins (`hide`, Nummern der Striche in den Strichdaten). An ihrer Stelle steht ein gestricheltes Feld, so groß
  // wie der fehlende Baustein und genau dort, wo er im Zeichen sitzt; der Rest des Zeichens bleibt an seinem Platz. Mit
  // `filled` zeichnen sich die fehlenden Striche nacheinander ein. Im Kästchen mit Hilfslinien wie beim Schreiben.
  // `whole`: das ganze Zeichen steht da, ohne Feld; mit `filled` färben sich die Striche aus `hide` nacheinander ein
  // (Bausteine üben: wo der Baustein im Zeichen sitzt, mit derselben Bewegung wie beim Ergänzen).
  import { STROKE_TRANSFORM } from '../../lib/zeichen/glyph'
  import { slotBox } from '../../lib/zeichen/complete'
  import { loadStrokes } from '../../lib/zeichen/strokes'

  let {
    char,
    hide = [],
    filled = false,
    tone = 'good',
    frame = true,
    whole = false,
    label,
  }: { char: string; hide?: readonly number[]; filled?: boolean; tone?: 'good' | 'bad'; frame?: boolean; whole?: boolean; label?: string } = $props()

  let strokes = $state<string[] | null>(null)
  let failed = $state(false)

  $effect(() => {
    let stale = false
    strokes = null
    failed = false
    loadStrokes(char)
      .then((d) => {
        const s = (d as { strokes?: unknown }).strokes
        if (stale) return
        if (Array.isArray(s)) strokes = s.filter((x): x is string => typeof x === 'string')
        else failed = true
      })
      .catch(() => {
        if (!stale) failed = true
      })
    return () => (stale = true)
  })

  const hidden = $derived(new Set(whole ? [] : hide))
  const slot = $derived(strokes ? slotBox(hide.map((i) => strokes![i]).filter(Boolean)) : null)
</script>

<svg class="half" viewBox="0 0 1024 1024" role="img" aria-label={label ?? (hide.length && !whole ? `${char} ohne einen Baustein` : char)}>
  {#if frame}
    <rect class="frame" x="8" y="8" width="1008" height="1008" rx="28" />
    <path class="guide" d="M 512 8 V 1016 M 8 512 H 1016" />
  {/if}
  {#if strokes}
    {#if slot && !filled && !whole}
      <rect class="slot" x={slot.x} y={slot.y} width={slot.w} height={slot.h} rx="36" />
    {/if}
    <g transform={STROKE_TRANSFORM}>
      {#each strokes as d, i (i)}
        {#if !hidden.has(i)}<path class="ink" {d} />{/if}
      {/each}
      {#if filled}
        {#each hide as i, k (i)}
          {#if strokes[i]}<path class="fill {tone}" d={strokes[i]} style:animation-delay="{k * 110}ms" />{/if}
        {/each}
      {/if}
    </g>
  {:else if failed}
    <text x="512" y="640" text-anchor="middle" class="fallback" lang="zh-Hans">{char}</text>
  {/if}
</svg>

<style>
  .half {
    display: block;
    width: 100%;
    height: 100%;
  }
  .frame {
    fill: var(--surface);
    stroke: var(--outline);
    stroke-width: 10;
  }
  .guide {
    fill: none;
    stroke: var(--outline);
    stroke-width: 5;
    stroke-dasharray: 26 22;
  }
  .slot {
    fill: var(--accent-soft);
    stroke: var(--accent);
    stroke-width: 9;
    stroke-dasharray: 34 24;
    opacity: 0.85;
  }
  .ink {
    fill: var(--ink);
  }
  .fill {
    fill: var(--good);
    opacity: 0;
    animation: ink-in 380ms ease-out forwards;
  }
  .fill.bad {
    fill: var(--ink);
  }
  @keyframes ink-in {
    from {
      opacity: 0;
    }
    to {
      opacity: 1;
    }
  }
  @media (prefers-reduced-motion: reduce) {
    .fill {
      animation: none;
      opacity: 1;
    }
  }
  .fallback {
    font-size: 760px;
    fill: var(--ink);
  }
</style>

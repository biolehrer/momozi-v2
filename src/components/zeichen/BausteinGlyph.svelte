<script lang="ts">
  // Ein Baustein, gezeichnet aus seinen Strichdaten statt als Schriftzeichen gesetzt: Formen wie ⻊ fehlen in manchen
  // Schriften (Kästchen auf iPhone und iPad), und so sieht jeder Baustein überall gleich aus, in der Pinselschrift der
  // Schreibübungen. `place`: an seiner Stelle im Zeichen in einem Kästchen (氵 links, 艹 oben), sonst auf seinen Umriss
  // zugeschnitten. `fit`: eng zugeschnitten und auf die ganze Fläche des Elternfelds gezogen, wie der Baustein ein halbes
  // Kästchen im Zeichen füllt (Abschlusstest, Schreiben 1). Solange die Daten laden oder wenn sie fehlen, steht er als
  // Schriftzeichen da.
  import { cropBox, FULL_BOX, STROKE_TRANSFORM } from '../../lib/zeichen/glyph'
  import { loadStrokes } from '../../lib/zeichen/strokes'

  let { part, place = false, fit = false, label }: { part: string; place?: boolean; fit?: boolean; label?: string } = $props()

  let strokes = $state<string[] | null>(null)

  $effect(() => {
    let stale = false
    strokes = null
    loadStrokes(part)
      .then((d) => {
        const s = (d as { strokes?: unknown }).strokes
        if (!stale && Array.isArray(s)) strokes = s.filter((x): x is string => typeof x === 'string')
      })
      .catch(() => {})
    return () => (stale = true)
  })

  const box = $derived(strokes ? (place ? FULL_BOX : fit ? cropBox(strokes, 0.06, false) : cropBox(strokes)) : FULL_BOX)
</script>

{#if strokes}
  <svg
    class="glyph"
    class:place
    class:fit
    viewBox={box}
    preserveAspectRatio={fit ? 'none' : undefined}
    role="img"
    aria-label={label ?? `Baustein ${part}`}
  >
    {#if place}
      <rect class="frame" x="8" y="8" width="1008" height="1008" rx="24" />
      <path class="guide" d="M 512 8 V 1016 M 8 512 H 1016" />
    {/if}
    <g transform={STROKE_TRANSFORM}>
      {#each strokes as d, i (i)}<path {d} />{/each}
    </g>
  </svg>
{:else}
  <span class="glyph text zh" lang="zh-Hans" aria-label={label ?? `Baustein ${part}`}>{part}</span>
{/if}

<style>
  .glyph {
    display: inline-block;
    width: 1em;
    height: 1em;
    vertical-align: -0.12em;
    fill: currentColor;
  }
  .fit {
    width: 100%;
    height: 100%;
  }
  .text {
    line-height: 1;
    text-align: center;
  }
  .frame {
    fill: none;
    stroke: var(--grid);
    stroke-width: 12;
  }
  .guide {
    fill: none;
    stroke: var(--grid);
    stroke-width: 6;
    stroke-dasharray: 28 22;
  }
</style>

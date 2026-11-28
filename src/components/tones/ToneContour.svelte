<script lang="ts">
  // Tonverlauf als kleine Linie in der Tonfarbe (1. Ton hoch und gerade, 2. steigend, 3. tief mit Bogen, 4. fallend);
  // der neutrale Ton als kurzer Punkt. Zwei feine Linien zeigen oben und unten den Tonumfang.
  import { contourPath, type ToneNumber } from '../../lib/tones'

  let { tone, size = 48 }: { tone: ToneNumber; size?: number } = $props()
  const d = $derived(contourPath(tone))
</script>

<svg class="contour" width={size} height={(size * 2) / 3} viewBox="0 0 48 32" aria-hidden="true" style:--c="var(--tone{tone})">
  <line class="guide" x1="2" y1="6" x2="46" y2="6" />
  <line class="guide" x1="2" y1="28" x2="46" y2="28" />
  {#if d}
    <path {d} />
  {:else}
    <circle cx="24" cy="20" r="4" />
  {/if}
</svg>

<style>
  .contour {
    flex-shrink: 0;
    overflow: visible;
  }
  .guide {
    stroke: var(--line);
    stroke-width: 1;
  }
  path {
    fill: none;
    stroke: var(--c);
    stroke-width: 4;
    stroke-linecap: round;
    stroke-linejoin: round;
  }
  circle {
    fill: var(--c);
  }
</style>

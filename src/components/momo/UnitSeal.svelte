<script lang="ts">
  // Siegel einer Einheit: Quadrat in ihrer Farbe (--u, von .hue-N darüber) mit ihrem Symbol, dazu ein paar helle
  // Pünktchen wie bei echter Stempelfarbe (fest je Einheit). Füllt das umgebende Element. Für den Abschluss einer
  // Einheit (UnitBrush.svelte).
  import { ICONS, isIconName } from '../../lib/icons'

  let { number, icon }: { number: number; icon?: string } = $props()

  /** feste Pünktchen je Einheit (einfacher Zufallsgenerator mit der Nummer als Startwert) */
  const dots = $derived.by(() => {
    let s = Math.max(1, number) * 977
    const r = () => (s = (s * 16807) % 2147483647) / 2147483647
    return Array.from({ length: 16 }, () => ({ x: 6 + r() * 88, y: 6 + r() * 88, r: 0.6 + r() * 1.3 }))
  })
</script>

<svg class="unit-seal" viewBox="0 0 100 100" aria-hidden="true" focusable="false">
  <rect x="2" y="2" width="96" height="96" rx="16" class="ground" />
  <rect x="8" y="8" width="84" height="84" rx="11" class="frame" />
  {#if isIconName(icon)}
    <g transform="translate(22 22) scale(2.33)" class="symbol"><path d={ICONS[icon]} /></g>
  {/if}
  {#each dots as d, i (i)}<circle cx={d.x.toFixed(1)} cy={d.y.toFixed(1)} r={d.r.toFixed(1)} class="dot" />{/each}
</svg>

<style>
  .unit-seal {
    display: block;
    width: 100%;
    height: 100%;
  }
  .ground {
    fill: var(--u, var(--seal));
  }
  .frame {
    fill: none;
    stroke: var(--surface);
    stroke-opacity: 0.35;
    stroke-width: 2.5;
  }
  .symbol {
    fill: none;
    stroke: var(--unit-ink);
    stroke-width: 1.9;
    stroke-linecap: round;
    stroke-linejoin: round;
  }
  .dot {
    fill: var(--surface);
    opacity: 0.55;
  }
</style>

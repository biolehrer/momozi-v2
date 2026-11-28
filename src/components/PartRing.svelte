<script lang="ts">
  // Fortschrittsring um einen Lektionsknoten im Lernpfad: ein Abschnitt je Teil der Lektion, geschaffte gefüllt.
  // Liegt mittig über dem Knoten (die Größe gibt der Knoten vor).
  let { total, done, size = 60, stroke = 4 }: { total: number; done: number; size?: number; stroke?: number } = $props()

  const r = $derived((size - stroke) / 2)
  const c = $derived(2 * Math.PI * r)
  /** Länge der Lücke zwischen zwei Abschnitten, mit Platz für die runden Enden */
  const gap = $derived(Math.min(stroke + 4, c / total / 3))
  const seg = $derived(c / total - gap)
</script>

<svg class="ring" width={size} height={size} viewBox="0 0 {size} {size}" aria-hidden="true">
  {#each Array.from({ length: total }, (_, i) => i) as i (i)}
    <circle
      cx={size / 2}
      cy={size / 2}
      {r}
      class:on={i < done}
      stroke-width={stroke}
      stroke-dasharray="{seg} {c - seg}"
      stroke-dashoffset={-((i * c) / total + gap / 2)}
      transform="rotate(-90 {size / 2} {size / 2})"
    />
  {/each}
</svg>

<style>
  circle {
    fill: none;
    stroke: var(--line);
    stroke-linecap: round;
    transition: stroke 0.4s ease-out;
  }
  circle.on {
    stroke: var(--accent);
  }
</style>

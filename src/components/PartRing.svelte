<script lang="ts">
  // Fortschrittsring um einen Lektionsknoten im Lernpfad: ein Abschnitt je Teil der Lektion, geschaffte gefüllt.
  // Liegt mittig über dem Knoten (die Größe gibt der Knoten vor). Mit `from` (Teile beim letzten Besuch) füllen sich die
  // neu geschafften Abschnitte einmal im Uhrzeigersinn über ihrer grauen Spur, nach `delay` Sekunden
  // (lib/path-return.ts). Mit `join` (Sekunden) schließen sich danach die Lücken, und der Ring wird ein voller Kreis (die
  // Station ist ganz geschafft).
  let {
    total,
    done,
    from,
    delay = 0,
    join,
    size = 60,
    stroke = 4,
  }: { total: number; done: number; from?: number; delay?: number; join?: number; size?: number; stroke?: number } = $props()

  const r = $derived((size - stroke) / 2)
  const c = $derived(2 * Math.PI * r)
  /** Länge der Lücke zwischen zwei Abschnitten, mit Platz für die runden Enden */
  const gap = $derived(Math.min(stroke + 4, c / total / 3))
  const seg = $derived(c / total - gap)
</script>

<svg class="ring" width={size} height={size} viewBox="0 0 {size} {size}" aria-hidden="true">
  {#each Array.from({ length: total }, (_, i) => i) as i (i)}
    {@const grow = from !== undefined && i >= from && i < done}
    <!-- wächst der Abschnitt gerade, liegt die graue Spur darunter -->
    {#each grow ? [false, true] : [i < done] as on, k (k)}
      <circle
        cx={size / 2}
        cy={size / 2}
        {r}
        class:on
        class:grow={grow && on}
        style:--c={c}
        style:--grow-delay="{delay}s"
        stroke-width={stroke}
        stroke-dasharray="{seg} {c - seg}"
        stroke-dashoffset={-((i * c) / total + gap / 2)}
        transform="rotate(-90 {size / 2} {size / 2})"
      />
    {/each}
  {/each}
  {#if join !== undefined}
    <circle cx={size / 2} cy={size / 2} {r} class="on join" style:--join-delay="{join}s" stroke-width={stroke} />
  {/if}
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
  /* neu geschaffter Teil: der Abschnitt wächst einmal von seinem Anfang aus */
  circle.grow {
    animation: grow 0.6s var(--grow-delay, 0s) ease-out backwards;
  }
  @keyframes grow {
    from {
      stroke-dasharray: 0 var(--c);
    }
  }
  /* die Lücken schließen sich: ein voller Kreis legt sich darüber */
  circle.join {
    animation: join 0.3s var(--join-delay, 0s) ease-out backwards;
  }
  @keyframes join {
    from {
      opacity: 0;
    }
  }
</style>

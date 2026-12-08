<script lang="ts">
  // Fortschrittsring um einen Lektionsknoten im Lernpfad: ein Abschnitt je Teil der Lektion, geschaffte gefüllt.
  // Liegt mittig über dem Knoten (die Größe gibt der Knoten vor). Mit `from` (Teile beim letzten Besuch) füllen sich die
  // neu geschafften Abschnitte einmal im Uhrzeigersinn über ihrer grauen Spur, nach `delay` Sekunden
  // (lib/path/path-return.ts). Mit `join` (Sekunden) wachsen danach alle Abschnitte in ihre Lücken, bis der Ring ein voller
  // Kreis ist (die Station ist ganz geschafft). Mit `beat` (Sekunden) atmet der Strich dazu: beim Aufdehnen dicker, beim
  // Hineinfallen dünn (gleicher Takt wie der Puls in views/Path.svelte, .close-ring).
  let {
    total,
    done,
    from,
    delay = 0,
    join,
    growS = 0.6,
    joinS = 0.3,
    beat,
    beatS = 0.6,
    size = 60,
    stroke = 4,
  }: {
    total: number
    done: number
    from?: number
    delay?: number
    join?: number
    /** Dauer des Wachsens und des Schließens (s) */
    growS?: number
    joinS?: number
    /** Beginn und Dauer des Pulses (s) */
    beat?: number
    beatS?: number
    size?: number
    stroke?: number
  } = $props()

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
        class:join={join !== undefined && on}
        class:beat={beat !== undefined}
        style:--beat-delay={beat !== undefined ? `${beat}s` : undefined}
        style:--beat-s="{beatS}s"
        style:--c={c}
        style:--whole="{c / total + 0.5}px"
        style:--off="{-((i * c) / total)}px"
        style:--join-delay={join !== undefined ? `${join}s` : undefined}
        style:--grow-delay="{delay}s"
        style:--grow-s="{growS}s"
        style:--join-s="{joinS}s"
        stroke-width={stroke}
        stroke-dasharray="{seg} {c - seg}"
        stroke-dashoffset={-((i * c) / total + gap / 2)}
        transform="rotate(-90 {size / 2} {size / 2})"
      />
    {/each}
  {/each}
</svg>

<style>
  /* der Strich darf über den Rand der Fläche hinaus (beim Puls wird er dicker und würde sonst abgeschnitten) */
  .ring {
    overflow: visible;
  }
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
    animation: grow var(--grow-s, 0.6s) var(--grow-delay, 0s) ease-out backwards;
  }
  @keyframes grow {
    from {
      stroke-dasharray: 0 var(--c);
    }
  }
  /* die Lücken schließen sich: jeder Abschnitt wächst nach beiden Seiten, bis er an seine Nachbarn stößt */
  circle.join {
    animation: join var(--join-s, 0.3s) var(--join-delay, 0s) ease-in-out forwards;
  }
  circle.grow.join {
    animation:
      grow var(--grow-s, 0.6s) var(--grow-delay, 0s) ease-out backwards,
      join var(--join-s, 0.3s) var(--join-delay, 0s) ease-in-out forwards;
  }
  circle.beat {
    animation: beat var(--beat-s, 0.6s) var(--beat-delay, 0s) linear forwards;
  }
  circle.join.beat {
    animation:
      join var(--join-s, 0.3s) var(--join-delay, 0s) ease-in-out forwards,
      beat var(--beat-s, 0.6s) var(--beat-delay, 0s) linear forwards;
  }
  circle.grow.join.beat {
    animation:
      grow var(--grow-s, 0.6s) var(--grow-delay, 0s) ease-out backwards,
      join var(--join-s, 0.3s) var(--join-delay, 0s) ease-in-out forwards,
      beat var(--beat-s, 0.6s) var(--beat-delay, 0s) linear forwards;
  }
  @keyframes beat {
    0% {
      stroke-width: 4;
      animation-timing-function: ease-out;
    }
    38% {
      stroke-width: 6.5;
      animation-timing-function: cubic-bezier(0.3, 0.12, 0.8, 0.5);
    }
    100% {
      stroke-width: 2;
    }
  }
  @keyframes join {
    to {
      stroke-dasharray: var(--whole) calc(var(--c) * 1px - var(--whole));
      stroke-dashoffset: var(--off);
    }
  }
</style>

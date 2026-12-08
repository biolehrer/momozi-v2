<script lang="ts">
  // Tonverlauf als kleine Linie in der Tonfarbe (1. Ton hoch und gerade, 2. steigend, 3. tief mit Bogen, 4. fallend);
  // der neutrale Ton als kurzer Punkt. Zwei feine Linien zeigen oben und unten den Tonumfang.
  // run: Ein Beispiel dieses Tons spielt gerade (audio.span): Ein Punkt läuft die Kurve entlang, solange die Stimme
  // klingt (lib/tones/tones.ts, contourMotion); beim neutralen Ton tippt der Punkt einmal kurz an, wenn die leichte zweite
  // Silbe kommt. Bei „Bewegung reduzieren“ bleibt alles still.
  // half: der halbe 3. Ton auf der ersten Silbe eines Worts (tief, ohne Anstieg; Tonpaare).
  // grid: groß in den Etappen unter „Töne“: fünf feine Linien für die Tonhöhen 1 (tief) bis 5 (hoch), wie die Tonziffern
  // nach Chao (55, 35, 214, 51), links klein beschriftet.
  // draw: Die Linie zeichnet sich beim Erscheinen einmal von links nach rechts (nach einer Antwort; `drawDelay` in s).
  import { contourMotion, contourPath, type ToneNumber } from '../../lib/tones/tones'

  let {
    tone,
    size = 48,
    run = null,
    half = false,
    grid = false,
    draw = false,
    drawDelay = 0,
  }: {
    tone: ToneNumber
    size?: number
    run?: { delay: number; dur: number } | null
    half?: boolean
    grid?: boolean
    draw?: boolean
    drawDelay?: number
  } = $props()
  /** Tonhöhe 5 bis 1 im Feld 48 × 32 (wie contourPath in lib/tones/tones.ts) */
  const LEVELS = [5, 4, 3, 2, 1].map((n) => ({ n, y: 6 + (5 - n) * 5.5 }))
  const d = $derived(contourPath(tone, half))
  const still = () => matchMedia('(prefers-reduced-motion: reduce)').matches
  const motion = $derived(run && d && !still() ? contourMotion(run.delay, run.dur) : null)

  /** die Zeitleiste der SVG-Animation lief seit dem Laden der Seite: Punkt erst beim Erscheinen loslaufen lassen */
  function start(node: SVGAnimationElement) {
    node.beginElement()
  }
</script>

<svg class="contour" class:grid width={size} height={(size * 2) / 3} viewBox="0 0 48 32" aria-hidden="true" style:--c="var(--tone{tone})">
  {#if grid}
    {#each LEVELS as l (l.n)}
      <line class="level" x1="4" y1={l.y} x2="46" y2={l.y} />
      <text class="level-no" x="0.5" y={l.y + 1.3}>{l.n}</text>
    {/each}
  {:else}
    <line class="guide" x1="2" y1="6" x2="46" y2="6" />
    <line class="guide" x1="2" y1="28" x2="46" y2="28" />
  {/if}
  {#if d}
    <path {d} class:draw pathLength={draw ? 1 : undefined} style:--draw-delay={draw ? `${drawDelay}s` : undefined} />
    {#if motion}
      {#key run}
        <circle class="bead" r="4.5">
          <animateMotion
            path={d}
            dur="{motion.dur}s"
            keyTimes={motion.keyTimes}
            keyPoints={motion.keyPoints}
            calcMode="linear"
            begin="indefinite"
            fill="freeze"
            use:start
          />
        </circle>
      {/key}
    {/if}
  {:else}
    {#key run}
      <circle
        class="dot"
        class:beat={!!run}
        cx="24"
        cy="20"
        r="4"
        style:--beat-delay={run ? `${run.delay + run.dur * 0.55}s` : undefined}
      />
    {/key}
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
  .level {
    stroke: var(--line);
    stroke-width: 0.4;
    stroke-dasharray: 1.2 1.2;
  }
  .level-no {
    fill: var(--muted);
    font-size: 3.2px;
    font-family: var(--font);
  }
  /* groß: dünnere Linie und kleinerer Punkt, im Verhältnis zur Fläche */
  .grid path {
    stroke-width: 2.4;
  }
  .grid .dot {
    r: 2.4;
  }
  .grid .bead {
    r: 2.6;
    stroke-width: 1.4;
  }
  path {
    fill: none;
    stroke: var(--c);
    stroke-width: 4;
    stroke-linecap: round;
    stroke-linejoin: round;
  }
  .dot {
    fill: var(--c);
    transform-box: fill-box;
    transform-origin: center;
  }
  /* läuft auf der Linie: hell mit Rand in der Tonfarbe, damit er auf ihr zu sehen ist */
  .bead {
    fill: var(--surface);
    stroke: var(--c);
    stroke-width: 2.5;
  }
  .draw {
    stroke-dasharray: 1;
    animation: draw 0.45s var(--draw-delay, 0s) ease-out both;
  }
  @keyframes draw {
    from {
      stroke-dashoffset: 1;
    }
    to {
      stroke-dashoffset: 0;
    }
  }
  @media (prefers-reduced-motion: reduce) {
    .draw {
      animation: none;
    }
  }
  .dot.beat {
    animation: beat 0.3s var(--beat-delay, 0s) ease-out;
  }
  @keyframes beat {
    40% {
      transform: scale(1.6);
    }
  }
</style>

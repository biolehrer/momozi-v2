<script lang="ts">
  // Tonverlauf als kleine Linie in der Tonfarbe (1. Ton hoch und gerade, 2. steigend, 3. tief mit Bogen, 4. fallend);
  // der neutrale Ton als kurzer Punkt. Zwei feine Linien zeigen oben und unten den Tonumfang.
  // run: Ein Beispiel dieses Tons spielt gerade (audio.span): Ein Punkt läuft die Kurve entlang, solange die Stimme
  // klingt (lib/tones.ts, contourMotion); beim neutralen Ton tippt der Punkt einmal kurz an, wenn die leichte zweite
  // Silbe kommt. Bei „Bewegung reduzieren“ bleibt alles still.
  // half: der halbe 3. Ton auf der ersten Silbe eines Worts (tief, ohne Anstieg; Tonpaare).
  import { contourMotion, contourPath, type ToneNumber } from '../../lib/tones'

  let {
    tone,
    size = 48,
    run = null,
    half = false,
  }: { tone: ToneNumber; size?: number; run?: { delay: number; dur: number } | null; half?: boolean } = $props()
  const d = $derived(contourPath(tone, half))
  const still = () => matchMedia('(prefers-reduced-motion: reduce)').matches
  const motion = $derived(run && d && !still() ? contourMotion(run.delay, run.dur) : null)

  /** die Zeitleiste der SVG-Animation lief seit dem Laden der Seite: Punkt erst beim Erscheinen loslaufen lassen */
  function start(node: SVGAnimationElement) {
    node.beginElement()
  }
</script>

<svg class="contour" width={size} height={(size * 2) / 3} viewBox="0 0 48 32" aria-hidden="true" style:--c="var(--tone{tone})">
  <line class="guide" x1="2" y1="6" x2="46" y2="6" />
  <line class="guide" x1="2" y1="28" x2="46" y2="28" />
  {#if d}
    <path {d} />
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
  .dot.beat {
    animation: beat 0.3s var(--beat-delay, 0s) ease-out;
  }
  @keyframes beat {
    40% {
      transform: scale(1.6);
    }
  }
</style>

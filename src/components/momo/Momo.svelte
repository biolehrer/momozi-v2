<script lang="ts">
  // Momo als Bild (Zeichnung: lib/momo/figure.ts). Füllt das umgebende Element oder hat die Größe `size` in Pixeln.
  // Farben gleich in beiden Farbschemata (--m2-* in app.css); im dunklen Schema bekommt Momo einen hellen Rand.
  import { momoSvg, type FigurePose } from '../../lib/momo/figure'

  let { pose = 'sitzt', size }: { pose?: FigurePose; size?: number } = $props()

  /** eigene IDs für die Clip-Pfade, damit mehrere Momos auf einer Seite sich nicht stören */
  const id = $props.id()
  const svg = $derived(momoSvg(pose, `m2-${id}`))
</script>

<span class="momo" style:width={size ? `${size}px` : undefined} style:height={size ? `${size}px` : undefined}>{@html svg}</span>

<style>
  .momo {
    display: block;
    width: 100%;
    height: 100%;
    flex-shrink: 0;
  }
  .momo :global(.m2) {
    display: block;
    width: 100%;
    height: 100%;
    overflow: visible;
  }
  .momo :global(.rim) {
    fill: var(--m2-rim);
    stroke: var(--m2-rim);
    stroke-width: 7;
    stroke-linejoin: round;
  }
  .momo :global(.sil) {
    fill: var(--m2-line);
    stroke: var(--m2-line);
    stroke-width: 4.4;
    stroke-linejoin: round;
  }
  /* Aufkleber: außen kräftig (Umriss-Lage), innen fein */
  .momo :global(.o) {
    stroke: var(--m2-line);
    stroke-width: 1.4;
    stroke-linejoin: round;
  }
  .momo :global(.fur) {
    fill: var(--m2-fur);
  }
  .momo :global(.body-fur) {
    fill: var(--m2-fur-body);
  }
  .momo :global(.cream) {
    fill: var(--m2-cream);
  }
  .momo :global(.neck) {
    fill: var(--m2-neck);
  }
  .momo :global(.dk) {
    fill: var(--m2-dark);
  }
  .momo :global(.pad) {
    fill: var(--m2-pad);
  }
  .momo :global(.ring-band) {
    fill: none;
    stroke: var(--m2-ring);
    stroke-width: 5.6;
  }
  .momo :global(.ink) {
    fill: var(--m2-ink);
  }
  .momo :global(.eye),
  .momo :global(.nose) {
    fill: var(--m2-eye);
  }
  .momo :global(.hi) {
    fill: var(--m2-hi);
  }
  .momo :global(.lid) {
    fill: none;
    stroke: var(--m2-eye);
    stroke-width: 2.3;
    stroke-linecap: round;
  }
  .momo :global(.mouth) {
    fill: none;
    stroke: var(--m2-eye);
    stroke-width: 1.3;
    stroke-linecap: round;
    stroke-linejoin: round;
  }
  .momo :global(.mouth-in) {
    fill: var(--m2-mouth-in);
  }
  .momo :global(.tongue) {
    fill: var(--m2-tongue);
  }
  .momo :global(.blush) {
    fill: var(--m2-blush);
  }
</style>

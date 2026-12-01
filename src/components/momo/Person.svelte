<script lang="ts">
  // Kopf einer der vier festen Figuren im Stil von Momo (Zeichnung: lib/momo/people.ts). Größe `size` in Pixeln.
  // Farben je Figur als CSS-Variablen, gleich in beiden Farbschemata; im dunklen Schema ein heller Rand wie bei Momo.
  import { paletteStyle, personSvg, type PersonId } from '../../lib/momo/people'

  let { who, size = 32 }: { who: PersonId; size?: number } = $props()

  /** eigene IDs für die Clip-Pfade, damit mehrere Köpfe auf einer Seite sich nicht stören */
  const id = $props.id()
  const svg = $derived(personSvg(who, `p-${id}`))
</script>

<span class="person-head" style="width:{size}px;height:{size}px;{paletteStyle(who)}">{@html svg}</span>

<style>
  .person-head {
    display: inline-block;
    flex-shrink: 0;
  }
  .person-head :global(.m2) {
    display: block;
    width: 100%;
    height: 100%;
    overflow: visible;
  }
  .person-head :global(.rim) {
    fill: var(--m2-rim);
    stroke: var(--m2-rim);
    stroke-width: 7;
    stroke-linejoin: round;
  }
  .person-head :global(.sil) {
    fill: var(--m2-line);
    stroke: var(--m2-line);
    stroke-width: 4.4;
    stroke-linejoin: round;
  }
  .person-head :global(.o) {
    stroke: var(--m2-line);
    stroke-width: 1.4;
    stroke-linejoin: round;
  }
  .person-head :global(.skin) {
    fill: var(--p-skin);
  }
  .person-head :global(.hair),
  .person-head :global(.beard) {
    fill: var(--p-hair);
  }
  .person-head :global(.top) {
    fill: var(--p-top);
  }
  .person-head :global(.top2) {
    fill: var(--p-top2);
  }
  .person-head :global(.acc) {
    fill: var(--p-acc);
  }
  .person-head :global(.neck) {
    fill: rgb(140 70 40 / 0.18);
  }
  .person-head :global(.stripe) {
    fill: none;
    stroke: var(--p-top2);
    stroke-width: 4;
  }
  .person-head :global(.rib) {
    fill: none;
    stroke: var(--p-top2);
    stroke-width: 3.2;
    stroke-linecap: round;
  }
  .person-head :global(.placket) {
    fill: none;
    stroke: var(--m2-line);
    stroke-width: 1.1;
    opacity: 0.5;
  }
  .person-head :global(.button) {
    fill: var(--p-top2);
    stroke: var(--m2-line);
    stroke-width: 0.6;
  }
  .person-head :global(.strand) {
    fill: none;
    stroke: var(--p-hair-hi);
    stroke-width: 2.2;
    stroke-linecap: round;
  }
  .person-head :global(.brow) {
    fill: none;
    stroke: var(--p-brow);
    stroke-width: 1.9;
    stroke-linecap: round;
  }
  .person-head :global(.brow.man) {
    stroke-width: 2.5;
  }
  .person-head :global(.ear-in) {
    fill: none;
    stroke: rgb(140 70 40 / 0.45);
    stroke-width: 1.1;
    stroke-linecap: round;
  }
  .person-head :global(.eye) {
    fill: var(--m2-eye);
  }
  .person-head :global(.hi) {
    fill: var(--m2-hi);
  }
  .person-head :global(.blush) {
    fill: var(--m2-blush);
  }
  .person-head :global(.feat) {
    fill: none;
    stroke: var(--m2-eye);
    stroke-width: 1.3;
    stroke-linecap: round;
  }
  .person-head :global(.collar) {
    fill: none;
    stroke: var(--m2-line);
    stroke-width: 1.2;
    stroke-linecap: round;
  }
</style>

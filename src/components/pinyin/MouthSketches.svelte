<script lang="ts">
  // Mundskizzen einer Etappe unter „Pinyin üben“ (content/pinyin.json, `sketches`; Bilder public/pinyin/mund/<id>.svg,
  // gezeichnet von scripts/pinyin/mundskizzen.py): klein über den Lauten, Antippen zeigt sie groß mit einem Satz dazu;
  // Streifen mit drei Lauten dann Laut für Laut untereinander (sketchBigUrls).
  // Rückmeldungen des Nutzers vom 6.12.2026 zu den Entwürfen: farbig mit rosa Zunge, Luft als hellblaue wellige Pfeile,
  // gedämpfte Farben, runde Formen, schmale Lippen; je Laut ein Bild, Luftstärke als Zahl der Pfeile, Zungenstellungen
  // deutlich verschieden.
  import Popup from '../Popup.svelte'
  import SoundHint from '../SoundHint.svelte'
  import { SKETCH_PANELS, sketchBigUrls, sketchUrl, type MouthSketch } from '../../lib/pinyin-course'
  import { plainSoundHint } from '../../lib/sound-hint'

  let { sketches }: { sketches: readonly MouthSketch[] } = $props()

  const base = import.meta.env.BASE_URL
  let open = $state<MouthSketch | null>(null)
</script>

{#if sketches.length}
  <div class="sketches">
    {#each sketches as k (k.id)}
      <button class="thumb" onclick={() => (open = k)} aria-label="Skizze {plainSoundHint(k.title)} groß zeigen">
        <img src={sketchUrl(k.id, base)} alt="" loading="lazy" />
      </button>
    {/each}
  </div>
{/if}

{#if open}
  {@const k = open}
  <Popup title={plainSoundHint(k.title)} onclose={() => (open = null)}>
    <figure class="big">
      <figcaption><SoundHint text={k.text} /></figcaption>
      {#if SKETCH_PANELS[k.id]}
        <!-- Rückmeldung des Nutzers vom 6.12.2026: klar machen, dass der Hauch nur den Anlaut betrifft -->
        <p class="air muted small">
          Ein Pfeil: wenig Luft. Drei Pfeile: kräftiger Hauch. Der Hauch kommt nur am Anfang, wenn sich die Zunge löst. Danach
          strömt beim Vokal ganz normal Luft weiter.
        </p>
      {/if}
      {#each sketchBigUrls(k.id, base) as url, i (url)}
        <img src={url} alt={i ? '' : `Skizze: ${plainSoundHint(k.text)}`} />
      {/each}
    </figure>
  </Popup>
{/if}

<style>
  /* untereinander: die Bilder sind teils breite Streifen mit drei Lauten nebeneinander */
  .sketches {
    display: flex;
    flex-direction: column;
    gap: 10px;
    margin: 12px 0 4px;
  }
  .thumb {
    display: flex;
    flex-direction: column;
    align-items: center;
    gap: 4px;
    padding: 8px 8px 10px;
    border: 1px solid var(--line);
    border-radius: 16px;
    background: #fffdf8;
    color: var(--ink);
    font: inherit;
    cursor: zoom-in;
    touch-action: manipulation;
    -webkit-tap-highlight-color: transparent;
    transition: transform 0.08s;
  }
  .thumb:active {
    transform: scale(0.97);
  }
  .thumb:focus-visible {
    outline: 3px solid var(--accent);
    outline-offset: 2px;
  }
  .thumb img {
    width: 100%;
    height: auto;
    max-height: 190px;
    object-fit: contain;
  }
  .big {
    margin: 0;
    display: flex;
    flex-direction: column;
    gap: 12px;
  }
  .big img {
    display: block;
    width: 100%;
    max-width: 360px;
    margin: 0 auto;
    height: auto;
    border-radius: 14px;
    background: #fffdf8;
  }
  figcaption {
    line-height: 1.5;
  }
  .air {
    margin: -4px 0 0;
    line-height: 1.45;
  }
</style>

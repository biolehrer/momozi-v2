<script lang="ts">
  // Mundskizzen einer Etappe unter „Pinyin“ (content/pinyin.json, `sketches`; Bilder public/pinyin/mund/<id>.svg,
  // gezeichnet von scripts/pinyin/mundskizzen.py). Jedes Bild steht einzeln da, Streifen mit drei Lauten also als drei
  // Bilder nebeneinander; Antippen öffnet genau dieses Bild groß im Fenster (SketchViewer), dort blättert man weiter.
  // `small`: in der Rückmeldung nach einer Verwechslung, kleiner, aber groß genug zum Erkennen und ebenso antippbar
  // (ein winziges Bild hilft dort niemandem); `only`: nur die Bilder dieser Laute. Gestaltung der Skizzen: farbig mit
  // rosa Zunge, Luft als hellblaue wellige Pfeile, gedämpfte Farben, runde Formen, schmale Lippen; je Laut ein Bild,
  // Luftstärke als Zahl der Pfeile, Zungenstellungen deutlich verschieden.
  // Bei behauchten Lauten (p, c, ch, q) bewegt sich der Hauch beim Erscheinen zweimal, dann steht das Bild still; das
  // steckt ganz in den SVG-Dateien (scripts/pinyin/mundskizzen.py), auch die Ruhe bei „Bewegung reduzieren“.
  import SketchViewer from './SketchViewer.svelte'
  import { sketchSlides, type MouthSketch } from '../../lib/pinyin/pinyin-course'
  import { plainSoundHint } from '../../lib/pinyin/sound-hint'

  let { sketches, small = false, only }: { sketches: readonly MouthSketch[]; small?: boolean; only?: readonly string[] } = $props()

  const base = import.meta.env.BASE_URL
  const slides = $derived(sketchSlides(sketches, base, only))
  let open = $state<number | null>(null)
</script>

{#if slides.length}
  <div class="sketches" class:small>
    {#each slides as s, i (s.url)}
      <button
        class="thumb"
        class:panel={s.panel > 0}
        onclick={() => (open = i)}
        aria-label="Skizze {plainSoundHint(s.sketch.title)}{s.panel ? ` (${s.panel})` : ''} groß zeigen"
      >
        <img src={s.url} alt="" loading="lazy" />
      </button>
    {/each}
  </div>
{/if}

{#if open !== null}
  <SketchViewer {slides} start={open} onclose={() => (open = null)} />
{/if}

<style>
  /* ganze Bilder über die volle Breite, einzelne Laute zu dritt nebeneinander */
  .sketches {
    display: flex;
    flex-wrap: wrap;
    gap: 8px;
    margin: 12px 0 4px;
  }
  .thumb {
    flex: 1 1 100%;
    display: flex;
    align-items: center;
    justify-content: center;
    min-width: 0;
    padding: 6px;
    border: 1px solid var(--line);
    border-radius: 14px;
    background: #fffdf8;
    color: var(--ink);
    font: inherit;
    cursor: zoom-in;
    touch-action: manipulation;
    -webkit-tap-highlight-color: transparent;
    transition: transform var(--dur-release) var(--spring-snappy);
  }
  .thumb.panel {
    flex: 0 0 calc((100% - 16px) / 3);
  }
  .thumb:global(.pressed) {
    transform: scale(0.97);
  }
  .thumb:focus-visible {
    outline: 3px solid var(--accent);
    outline-offset: 2px;
  }
  .thumb img {
    display: block;
    width: 100%;
    height: auto;
    max-height: 190px;
    object-fit: contain;
    pointer-events: none;
  }
  /* Vorschau in der Runde */
  .small {
    margin: 0;
    gap: 6px;
    width: 100%;
    max-width: 22rem;
  }
  .small .thumb {
    flex-basis: auto;
    flex-grow: 0;
    padding: 4px;
    border-radius: 12px;
  }
  .small .thumb.panel {
    flex: 0 0 calc((100% - 12px) / 3);
  }
  .small .thumb img {
    max-height: 104px;
  }
  .small .thumb:not(.panel) img {
    width: auto;
    max-width: 100%;
  }
</style>

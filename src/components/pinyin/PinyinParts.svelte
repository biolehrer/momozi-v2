<script lang="ts">
  // Einführung unter „Pinyin“ als kleines Bild statt Text (UI-Bericht vom 6.12.2026): mā zerlegt in Anlaut, Auslaut und
  // Ton, in den Farben der Silbentafel (Anlaut, Auslaut) und des 1. Tons. Antippen spielt die Silbe.
  import Icon from '../Icon.svelte'
  import ToneContour from '../tones/ToneContour.svelte'
  import { audio, hasSyllableAudio, playSyllable } from '../../lib/audio/audio.svelte'

  const KEY = 'ma1'
  const playable = $derived(audio.ready && hasSyllableAudio(KEY))
</script>

<button class="parts" class:playing={audio.playing === `p:${KEY}`} disabled={!playable} onclick={() => playSyllable(KEY)} aria-label="mā anhören: Anlaut m, Auslaut a, 1. Ton">
  <span class="part ini"><span class="big">m</span><span class="cap">Anlaut</span></span>
  <span class="plus" aria-hidden="true">+</span>
  <span class="part fin"><span class="big">a</span><span class="cap">Auslaut</span></span>
  <span class="plus" aria-hidden="true">+</span>
  <span class="part tone"><span class="big curve"><ToneContour tone={1} size={42} /></span><span class="cap">1. Ton</span></span>
  <span class="plus" aria-hidden="true">=</span>
  <span class="part whole"
    ><span class="big"><span class="ini-c">m</span><span class="fin-c">a</span></span><span class="cap"
      >{#if playable}<Icon name="speaker" size={14} />{/if} mā</span
    ></span
  >
</button>

<style>
  .parts {
    display: flex;
    align-items: flex-start;
    justify-content: center;
    gap: 8px;
    width: 100%;
    margin: 2px 0 10px;
    padding: 8px 4px 4px;
    border: 0;
    border-radius: 14px;
    background: none;
    color: var(--ink);
    font: inherit;
    cursor: pointer;
    touch-action: manipulation;
  }
  .parts:disabled {
    cursor: default;
  }
  .part {
    display: flex;
    flex-direction: column;
    align-items: center;
    gap: 2px;
  }
  .big {
    font-size: 2.3rem;
    font-weight: 750;
    line-height: 1.1;
  }
  .cap {
    display: inline-flex;
    align-items: center;
    gap: 3px;
    font-size: 0.75rem;
    font-weight: 700;
    color: var(--muted);
  }
  .plus {
    font-size: 1.4rem;
    line-height: 2.5rem;
    color: var(--muted);
  }
  .ini .big,
  .ini-c {
    color: var(--initial-c);
  }
  .fin .big,
  .fin-c {
    color: var(--final-c);
  }
  .curve {
    display: inline-flex;
    align-items: center;
    height: 2.53rem;
  }
  .fin-c {
    /* Tonzeichen in der Farbe des Tons über dem Auslaut */
    text-decoration: overline var(--tone1) 3px;
    text-decoration-skip-ink: none;
  }
  .whole .big {
    padding: 0 6px;
    border-radius: 10px;
  }
  .playing .whole .big {
    background: var(--accent-soft);
  }
</style>

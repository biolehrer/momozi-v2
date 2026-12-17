<script lang="ts">
  // Silbe zum Antippen („ba1“ → bā): spielt ihre Aufnahme und leuchtet, solange sie läuft. Ohne Aufnahme in der
  // Audiodatenbank bleibt sie stumm und blass („Ton kommt noch“).
  import Icon from '../Icon.svelte'
  import { audio, hasSyllableAudio, playSyllable } from '../../lib/audio/audio.svelte'
  import { splitSyllableKey, markSyllable } from '../../lib/pinyin/pinyin-table'

  let { key }: { key: string } = $props()

  const parts = $derived(splitSyllableKey(key))
  const label = $derived(parts ? markSyllable(parts.syllable, parts.tone) : key)
  const playable = $derived(audio.ready && hasSyllableAudio(key))
</script>

<button
  class="syl"
  class:active={audio.playing === `p:${key}`}
  class:mute={!playable}
  disabled={!playable}
  title={playable ? 'Anhören' : 'Ton kommt noch'}
  onclick={() => playSyllable(key)}
>
  <span>{label}</span>
  {#if playable}<span class="spk" aria-hidden="true"><Icon name="speaker" size={14} /></span>{/if}
</button>

<style>
  .syl {
    display: inline-flex;
    align-items: center;
    gap: 6px;
    min-height: 44px;
    padding: 6px 14px;
    border-radius: 12px;
    border: 1px solid var(--line);
    border-bottom-width: 3px;
    background: var(--surface);
    color: var(--ink);
    font-size: 1.15rem;
    font-weight: 600;
    cursor: pointer;
    touch-action: manipulation;
    -webkit-tap-highlight-color: transparent;
    transition:
      background 0.15s,
      border-color 0.15s,
      transform var(--dur-release) var(--spring-snappy);
  }
  .syl:global(.pressed):not(:disabled) {
    transform: scale(0.97);
  }
  .syl.active {
    border-color: var(--accent);
    background: var(--accent-soft);
  }
  .syl.mute {
    color: var(--muted);
    border-style: dashed;
    border-bottom-width: 1px;
    cursor: default;
  }
  .syl:focus-visible {
    outline: 2px solid var(--accent);
    outline-offset: 2px;
  }
  .spk {
    display: inline-flex;
    color: var(--muted);
  }
  .active .spk {
    color: var(--accent);
  }
  @media (hover: hover) and (pointer: fine) {
    .syl:not(:disabled):not(.active):hover {
      background: var(--surface-2);
    }
  }
</style>

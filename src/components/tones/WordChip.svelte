<script lang="ts">
  // Wort zum Antippen: Zeichen, Pinyin und auf Wunsch die Bedeutung. Spielt die Aufnahme und leuchtet, solange sie läuft.
  import Hanzi from '../Hanzi.svelte'
  import Icon from '../Icon.svelte'
  import Pinyin from '../Pinyin.svelte'
  import { audio, hasWordAudio, playKey } from '../../lib/audio/audio.svelte'
  import { course } from '../../lib/course.svelte'
  import { shortMeaning } from '../../lib/lesson/distractors'

  let { key, meaning = false }: { key: string; meaning?: boolean } = $props()

  const w = $derived(course.data?.words.get(key))
  const playable = $derived(audio.ready && hasWordAudio(key))
</script>

{#if w}
  <button
    class="wordchip"
    class:active={audio.playing === key}
    disabled={!playable}
    title={playable ? 'Anhören' : 'Aussprache noch nicht geladen'}
    onclick={() => playKey(key)}
  >
    <span class="py"><Pinyin s={w.s} n={w.n} /></span>
    <span class="hz zh" lang="zh-Hans"><Hanzi s={w.s} n={w.n} /></span>
    {#if meaning}<span class="m">{shortMeaning(w.m)}</span>{/if}
    {#if playable}<span class="spk" aria-hidden="true"><Icon name="speaker" size={14} /></span>{/if}
  </button>
{/if}

<style>
  .wordchip {
    position: relative;
    display: inline-flex;
    flex-direction: column;
    align-items: center;
    justify-content: center;
    gap: 2px;
    min-width: 76px;
    min-height: 76px;
    padding: 8px 14px;
    border-radius: 14px;
    border: 1px solid var(--line);
    border-bottom-width: 3px;
    background: var(--surface);
    color: var(--ink);
    line-height: 1.2;
    cursor: pointer;
    touch-action: manipulation;
    transition:
      background 0.15s,
      border-color 0.15s,
      transform var(--dur-release) var(--spring-snappy);
  }
  .wordchip:global(.pressed):not(:disabled) {
    transform: scale(0.97);
  }
  .wordchip.active {
    border-color: var(--accent);
    background: var(--accent-soft);
  }
  .wordchip:disabled {
    cursor: default;
  }
  .wordchip:focus-visible {
    outline: 2px solid var(--accent);
    outline-offset: 2px;
  }
  .hz {
    font-size: 1.7rem;
  }
  .py {
    font-size: 0.9rem;
    font-weight: 500;
    color: var(--muted);
  }
  .m {
    font-size: 0.85rem;
    max-width: 9em;
    text-align: center;
    text-wrap: balance;
  }
  .spk {
    position: absolute;
    top: 5px;
    right: 6px;
    color: var(--muted);
    opacity: 0.7;
    display: inline-flex;
  }
  .active .spk {
    color: var(--accent);
    opacity: 1;
  }
  @media (hover: hover) and (pointer: fine) {
    .wordchip:not(:disabled):not(.active):hover {
      background: var(--surface-2);
    }
  }
</style>

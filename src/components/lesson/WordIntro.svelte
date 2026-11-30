<script lang="ts">
  // Neues Wort vorstellen: Zeichen, Pinyin, Bedeutung, Aussprache (spielt automatisch, wenn eingestellt). Das Abzeichen
  // nennt die HSK-Stufe, bei Wörtern aus einer höheren Stufe als die Lektion mit „vorgezogen“, sonst „Zusatzwort“.
  // Darunter die Strichfolge, die sich beim Erscheinen einmal aufbaut, bei Wörtern aus mehreren Zeichen mit ihrer
  // Zerlegung (你 du + 好 gut, content/hskN/word-parts.json; StrokeOrder.svelte). Weitere Bedeutungen sind
  // eingeklappt („Weitere Bedeutungen“): Ihre Beispiele enthalten oft Zeichen, die man noch nicht kennt.
  import { onMount } from 'svelte'
  import Hanzi from '../Hanzi.svelte'
  import Pinyin from '../Pinyin.svelte'
  import SpeakButton from '../SpeakButton.svelte'
  import StrokeOrder from './StrokeOrder.svelte'
  import { audio, hasWordAudio, isProvisionalWord, playKey } from '../../lib/audio.svelte'
  import { autoplayOn } from '../../lib/hearing.svelte'
  import { course } from '../../lib/course.svelte'
  import { levelBadge } from '../../lib/words'

  let { key, lessonLevel, onnext }: { key: string; lessonLevel?: number; onnext: () => void } = $props()

  const data = course.data!
  const w = $derived(data.words.get(key)!)
  const level = $derived(data.wordLevel.get(key))
  const also = $derived(w.x?.split(' / ').slice(0, 2).join(' · '))
  let alsoOpen = $state(false)

  onMount(() => {
    if (autoplayOn()) playKey(key)
  })

  function onkeydown(e: KeyboardEvent) {
    if (e.key === 'Enter' && !e.repeat) {
      e.preventDefault()
      onnext()
    }
  }
</script>

<svelte:window {onkeydown} />

<div class="ex">
  <p class="ex-label">Neues Wort</p>
  <div class="prompt">
    <div class="py-big"><Pinyin n={w.n} /></div>
    <div class="hz-huge" lang="zh-Hans"><Hanzi s={w.s} n={w.n} /></div>
    <SpeakButton onclick={() => playKey(key)} active={audio.playing === key} disabled={!audio.ready || !hasWordAudio(key)} />
    <p class="de-big">{w.m}</p>
    {#if also}
      <button class="also-toggle" aria-expanded={alsoOpen} onclick={() => (alsoOpen = !alsoOpen)}>
        Weitere Bedeutungen<span class="caret" class:open={alsoOpen} aria-hidden="true">›</span>
      </button>
      {#if alsoOpen}<p class="also-line">{also}</p>{/if}
    {/if}
    {#key key}<StrokeOrder s={w.s} n={w.n} parts={data.parts.get(key)} />{/key}
    <div class="tags">
      <span class="badge">{levelBadge(level, lessonLevel)}</span>
      {#if audio.ready && isProvisionalWord(key)}<span class="badge">Aussprache vorläufig</span>{/if}
    </div>
  </div>
</div>

<div class="dock bottom">
  <div class="dock-inner"><button class="btn primary" onclick={onnext}>Weiter <kbd class="key">↵</kbd></button></div>
</div>

<style>
  .also-toggle {
    margin: -4px 0 0;
    padding: 4px 10px;
    border: 0;
    border-radius: 999px;
    background: none;
    font: inherit;
    font-size: 0.8rem;
    color: var(--muted);
    cursor: pointer;
    display: inline-flex;
    align-items: center;
    gap: 4px;
  }
  .also-toggle .caret {
    display: inline-block;
    transition: transform 0.15s;
  }
  .also-toggle .caret.open {
    transform: rotate(90deg);
  }
  .also-line {
    margin-top: -6px !important;
  }
  .tags {
    display: flex;
    gap: 6px;
    flex-wrap: wrap;
    justify-content: center;
  }
</style>

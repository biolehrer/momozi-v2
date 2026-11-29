<script lang="ts">
  // Neues Wort vorstellen: Zeichen, Pinyin, Bedeutung, Aussprache (spielt automatisch, wenn eingestellt). Das Abzeichen
  // nennt die HSK-Stufe, bei Wörtern aus einer höheren Stufe als die Lektion mit „vorgezogen“, sonst „Zusatzwort“.
  import { onMount } from 'svelte'
  import Hanzi from '../Hanzi.svelte'
  import Pinyin from '../Pinyin.svelte'
  import SpeakButton from '../SpeakButton.svelte'
  import { audio, hasWordAudio, isProvisionalWord, playKey } from '../../lib/audio.svelte'
  import { course } from '../../lib/course.svelte'
  import { app } from '../../lib/state.svelte'
  import { levelBadge } from '../../lib/words'

  let { key, lessonLevel, onnext }: { key: string; lessonLevel?: number; onnext: () => void } = $props()

  const data = course.data!
  const w = $derived(data.words.get(key)!)
  const level = $derived(data.wordLevel.get(key))
  const also = $derived(w.x?.split(' / ').slice(0, 2).join(' · '))

  onMount(() => {
    if (app.settings.autoplay) playKey(key)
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
    {#if also}<p class="also-line">auch: {also}</p>{/if}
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
  .tags {
    display: flex;
    gap: 6px;
    flex-wrap: wrap;
    justify-content: center;
  }
</style>

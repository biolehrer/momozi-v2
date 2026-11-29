<script lang="ts">
  // Wort abfragen: Bedeutung zum Zeichen (zh-de), Zeichen zur Bedeutung (de-zh) oder Zeichen zum Gehörten (audio-zh).
  // Antippen prüft sofort. Tasten 1–4 wählen.
  import { onMount } from 'svelte'
  import Pinyin from '../Pinyin.svelte'
  import SpeakButton from '../SpeakButton.svelte'
  import { audio, hasWordAudio, playKey } from '../../lib/audio.svelte'
  import { course } from '../../lib/course.svelte'
  import type { Exercise } from '../../lib/lesson/exercises'
  import { app } from '../../lib/state.svelte'

  type WordChoice = Extract<Exercise, { kind: 'word-choice' }>
  let { ex, pinyin, onresult }: { ex: WordChoice; pinyin: boolean; onresult: (correct: boolean) => void } = $props()

  const data = course.data!
  const w = $derived(data.words.get(ex.key)!)
  const zhOptions = $derived(ex.mode !== 'zh-de')
  let chosen = $state<string | null>(null)

  onMount(() => {
    if (ex.mode !== 'de-zh' && app.settings.autoplay) playKey(ex.key)
  })

  function choose(k: string) {
    if (chosen) return
    chosen = k
    onresult(k === ex.key)
  }

  function onkeydown(e: KeyboardEvent) {
    const n = Number(e.key)
    if (!chosen && n >= 1 && n <= ex.options.length) choose(ex.options[n - 1])
  }
</script>

<svelte:window {onkeydown} />

<div class="ex">
  <p class="ex-label">{ex.mode === 'zh-de' ? 'Was bedeutet das?' : ex.mode === 'de-zh' ? 'Welches Wort passt?' : 'Was hörst du?'}</p>
  <div class="prompt">
    {#if ex.mode === 'zh-de'}
      {#if pinyin}<div class="py-big"><Pinyin n={w.n} /></div>{/if}
      <div class="hz-big" lang="zh-Hans">{w.s}</div>
      <SpeakButton size="sm" onclick={() => playKey(ex.key)} active={audio.playing === ex.key} disabled={!audio.ready || !hasWordAudio(ex.key)} />
    {:else if ex.mode === 'de-zh'}
      <p class="de-big">{w.m}</p>
    {:else}
      <SpeakButton size="lg" label="Noch einmal anhören" onclick={() => playKey(ex.key)} active={audio.playing === ex.key} />
    {/if}
  </div>
  <div class="options" class:zh={zhOptions}>
    {#each ex.options as k, i (k)}
      {@const o = data.words.get(k)!}
      <button
        class="option"
        class:good={!!chosen && k === ex.key}
        class:bad={chosen === k && k !== ex.key}
        class:dim={!!chosen && k !== ex.key && chosen !== k}
        disabled={!!chosen}
        onclick={() => choose(k)}
      >
        <kbd class="key">{i + 1}</kbd>
        {#if zhOptions}
          {#if pinyin || chosen}<span class="opt-py"><Pinyin n={o.n} /></span>{/if}
          <span class="opt-hz" lang="zh-Hans">{o.s}</span>
        {:else}
          <span>{o.m}</span>
        {/if}
      </button>
    {/each}
  </div>
</div>

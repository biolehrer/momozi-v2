<script lang="ts">
  // Wort abfragen: Bedeutung zum Zeichen (zh-de), Zeichen zur Bedeutung (de-zh) oder Zeichen zum Gehörten (audio-zh).
  // Antippen prüft sofort. Tasten 1–4 wählen.
  // Pinyin richtet sich nach dem gefragten Wort (Pinyin-Stufe, lib/pinyin-mode.ts), auch bei den Antworten: Hätten nur
  // manche Antworten Pinyin, verriete das, welche neu sind. Nach der Antwort steht es überall. Steht über dem gefragten
  // Zeichen keins, zeigt Antippen es kurz.
  import { onDestroy, onMount } from 'svelte'
  import Hanzi from '../Hanzi.svelte'
  import Pinyin from '../Pinyin.svelte'
  import SpeakButton from '../SpeakButton.svelte'
  import { audio, hasWordAudio, playKey } from '../../lib/audio.svelte'
  import { course } from '../../lib/course.svelte'
  import type { Exercise } from '../../lib/lesson/exercises'
  import { Peek } from '../../lib/peek.svelte'
  import { showsPinyin, type PinyinShow } from '../../lib/pinyin-mode'
  import { app } from '../../lib/state.svelte'

  type WordChoice = Extract<Exercise, { kind: 'word-choice' }>
  let { ex, pinyin, onresult }: { ex: WordChoice; pinyin: PinyinShow; onresult: (correct: boolean) => void } = $props()

  const data = course.data!
  const w = $derived(data.words.get(ex.key)!)
  const zhOptions = $derived(ex.mode !== 'zh-de')
  let chosen = $state<string | null>(null)
  /** Pinyin beim gefragten Wort und bei den Antworten */
  const own = $derived(showsPinyin(pinyin, ex.key))
  const peek = new Peek()
  onDestroy(() => peek.clear())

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
      {#if own || chosen}
        <div class="py-big"><Pinyin n={w.n} /></div>
        <div class="hz-big" lang="zh-Hans"><Hanzi s={w.s} n={w.n} /></div>
      {:else}
        <!-- ohne Pinyin: Antippen zeigt es kurz; der Platz bleibt, damit nichts springt -->
        <button class="peek-word" aria-label="{w.s}: Pinyin kurz zeigen" onclick={() => peek.show(ex.key)}>
          <span class="py-big" class:peeked={peek.has(ex.key)}><Pinyin n={w.n} /></span>
          <span class="hz-big" lang="zh-Hans"><Hanzi s={w.s} n={w.n} /></span>
        </button>
      {/if}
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
          {#if own || chosen}<span class="opt-py"><Pinyin n={o.n} /></span>{/if}
          <span class="opt-hz" lang="zh-Hans"><Hanzi s={o.s} n={o.n} /></span>
        {:else}
          <span>{o.m}</span>
        {/if}
      </button>
    {/each}
  </div>
</div>

<style>
  .peek-word {
    display: flex;
    flex-direction: column;
    align-items: center;
    border: none;
    background: transparent;
    color: inherit;
    font: inherit;
    padding: 0 12px;
    border-radius: 14px;
    cursor: pointer;
    touch-action: manipulation;
  }
  .peek-word .py-big {
    visibility: hidden;
  }
  .peek-word .py-big.peeked {
    visibility: visible;
    color: var(--accent);
  }
  .peek-word:focus-visible {
    outline: 2px solid var(--accent);
  }
</style>

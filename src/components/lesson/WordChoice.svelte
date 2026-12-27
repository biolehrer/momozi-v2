<script lang="ts">
  // Wort abfragen: Bedeutung zum Zeichen (zh-de), Zeichen zur Bedeutung (de-zh) oder Zeichen zum Gehörten (audio-zh).
  // Antippen prüft sofort. Tasten 1–4 wählen. Bei „Was bedeutet das?“ stehen die Antworten nur mit ihrer ersten
  // Bedeutung (shortMeaning, wie bei Paare finden), nicht mit dem ganzen Wörterbucheintrag.
  // Pinyin richtet sich nach dem gefragten Wort (Pinyin-Stufe, lib/pinyin/pinyin-mode.ts), auch bei den Antworten: Hätten nur
  // manche Antworten Pinyin, verriete das, welche neu sind. Nach der Antwort steht es überall. Steht über dem gefragten
  // Zeichen keins, zeigt Antippen es kurz. Beim Hören ab HSK 4 tragen die Antworten vor der Antwort nur Zeichen
  // (hearOptionPinyin).
  import UsageCue from '../UsageCue.svelte'
  import { onDestroy, onMount } from 'svelte'
  import Hanzi from '../Hanzi.svelte'
  import Pinyin from '../Pinyin.svelte'
  import SpeakButton from '../SpeakButton.svelte'
  import OptionMark from './OptionMark.svelte'
  import { audio, hasWordAudio, playKey } from '../../lib/audio/audio.svelte'
  import { mayListen } from '../../lib/audio/listen-limit.svelte'
  import { answerCue } from '../../lib/cues'
  import { autoplay } from '../../lib/audio/hearing.svelte'
  import { course } from '../../lib/course.svelte'
  import { shortMeaning } from '../../lib/lesson/distractors'
  import type { Exercise } from '../../lib/lesson/exercises'
  import { Peek } from '../../lib/peek.svelte'
  import { hearOptionPinyin, showsPinyin, type PinyinShow } from '../../lib/pinyin/pinyin-mode'

  type WordChoice = Extract<Exercise, { kind: 'word-choice' }>
  let {
    ex,
    pinyin,
    onresult,
  }: {
    ex: WordChoice
    pinyin: PinyinShow
    onresult?: (correct: boolean) => void
  } = $props()

  const data = course.data!
  const w = $derived(data.words.get(ex.key)!)
  const zhOptions = $derived(ex.mode !== 'zh-de')
  let chosen = $state<string | null>(null)
  /** Lösung zeigen: nach der Antwort */
  const solved = $derived(!!chosen)
  /** Pinyin beim gefragten Wort und bei den Antworten */
  const own = $derived(showsPinyin(pinyin, ex.key))
  /** Pinyin auf den Antworten: beim Hören ab HSK 4 erst nach der Antwort (hearOptionPinyin) */
  const optPinyin = $derived(ex.mode === 'audio-zh' ? hearOptionPinyin(pinyin, ex.key, data.wordLevel.get(ex.key)) : own)
  const peek = new Peek()
  onDestroy(() => peek.clear())

  onMount(() => {
    if (ex.mode !== 'de-zh') return autoplay(() => playKey(ex.key))
  })

  function choose(k: string) {
    if (chosen) return
    chosen = k
    answerCue(k === ex.key)
    onresult?.(k === ex.key)
  }

  function onkeydown(e: KeyboardEvent) {
    const n = Number(e.key)
    if (!solved && n >= 1 && n <= ex.options.length) choose(ex.options[n - 1])
  }
</script>

<svelte:window {onkeydown} />

<div class="ex thumb sheet-room">
  <div class="ex-side">
  <p class="ex-label">{ex.mode === 'zh-de' ? 'Was bedeutet das?' : ex.mode === 'de-zh' ? 'Welches Wort passt?' : 'Was hörst du?'}</p>
  <div class="prompt">
    {#if ex.mode === 'zh-de'}
      {#if own || solved}
        <div class="py-big"><Pinyin tip s={w.s} n={w.n} /></div>
        <div class="hz-big" lang="zh-Hans"><Hanzi s={w.s} n={w.n} /></div>
      {:else}
        <!-- ohne Pinyin: Antippen zeigt es kurz; der Platz bleibt, damit nichts springt -->
        <button class="peek-word" aria-label="{w.s}: Pinyin kurz zeigen" onclick={() => peek.show(ex.key)}>
          <span class="py-big" class:peeked={peek.has(ex.key)}><Pinyin s={w.s} n={w.n} /></span>
          <span class="hz-big" lang="zh-Hans"><Hanzi s={w.s} n={w.n} /></span>
        </button>
      {/if}
      <SpeakButton size="sm" onclick={() => playKey(ex.key)} active={audio.playing === ex.key} disabled={!audio.ready || !hasWordAudio(ex.key)} />
    {:else if ex.mode === 'de-zh'}
      <p class="de-big">{w.m}</p>
      <UsageCue wordKey={ex.key} />
    {:else}
      <SpeakButton size="lg" label="Noch einmal anhören" onclick={() => playKey(ex.key)} active={audio.playing === ex.key} disabled={!mayListen(ex.key)} />
    {/if}
  </div>
  </div>
  <div class="ex-stage">
  <div class="options" class:zh={zhOptions}>
    {#each ex.options as k, i (k)}
      {@const o = data.words.get(k)!}
      <button
        class="option"
        class:good={solved && k === ex.key}
        class:bad={solved && chosen === k && k !== ex.key}
        class:dim={solved && k !== ex.key && chosen !== k}
        class:picked={solved && chosen === k}
        disabled={solved}
        onclick={() => choose(k)}
      >
        <kbd class="key">{i + 1}</kbd>
        {#if zhOptions}
          {#if optPinyin || solved}<span class="opt-py"><Pinyin s={o.s} n={o.n} /></span>{/if}
          <span class="opt-hz" lang="zh-Hans"><Hanzi s={o.s} n={o.n} /></span>
        {:else}
          <span>{shortMeaning(o.m)}</span>
        {/if}
        <OptionMark mark={!solved ? null : k === ex.key ? 'good' : chosen === k ? 'bad' : null} />
      </button>
    {/each}
  </div>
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

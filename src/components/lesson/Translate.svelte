<script lang="ts">
  // Übersetzung wählen: zum chinesischen Satz oder zum Gehörten. Antippen prüft sofort, Tasten 1–3 wählen.
  // Ein „Satz“ aus nur einem Wort (你好！) heißt nicht Satz.
  import { onMount } from 'svelte'
  import SentenceText from '../SentenceText.svelte'
  import SpeakButton from '../SpeakButton.svelte'
  import OptionMark from './OptionMark.svelte'
  import { audio, canPlaySentence, playSentence } from '../../lib/audio/audio.svelte'
  import { mayListen } from '../../lib/audio/listen-limit.svelte'
  import { autoplay } from '../../lib/audio/hearing.svelte'
  import { course } from '../../lib/course.svelte'
  import { answerCue } from '../../lib/cues'
  import type { Exercise } from '../../lib/lesson/exercises'
  import { canBuild } from '../../lib/lesson/plan'
  import type { PinyinShow } from '../../lib/pinyin/pinyin-mode'

  type Translate = Extract<Exercise, { kind: 'translate' }>
  let {
    ex,
    pinyin,
    onresult,
  }: {
    ex: Translate
    pinyin: PinyinShow
    onresult?: (correct: boolean) => void
  } = $props()

  const data = course.data!
  const s = $derived(data.sentences.get(ex.id)!)
  let chosen = $state<string | null>(null)
  /** Lösung zeigen: nach der Antwort */
  const solved = $derived(!!chosen)

  onMount(() => {
    return autoplay(() => playSentence(s))
  })

  function choose(id: string) {
    if (chosen) return
    chosen = id
    answerCue(id === ex.id)
    onresult?.(id === ex.id)
  }

  function onkeydown(e: KeyboardEvent) {
    const n = Number(e.key)
    if (!solved && n >= 1 && n <= ex.options.length) choose(ex.options[n - 1])
  }
</script>

<svelte:window {onkeydown} />

<div class="ex thumb sheet-room" style:--sheet-room="110px">
  <div class="ex-side">
  <p class="ex-label">{ex.prompt === 'audio' ? 'Was hörst du?' : canBuild(s) ? 'Was bedeutet der Satz?' : 'Was bedeutet das?'}</p>
  <div class="prompt">
    {#if ex.prompt === 'zh'}
      <SentenceText {s} size="lg" {pinyin} />
      <SpeakButton size="sm" onclick={() => playSentence(s)} active={audio.playing === `s:${s.id}`} disabled={!audio.ready || !canPlaySentence(s)} />
    {:else}
      <SpeakButton size="lg" label="Noch einmal anhören" onclick={() => playSentence(s)} active={audio.playing === `s:${s.id}`} disabled={!mayListen(`s:${s.id}`)} />
    {/if}
  </div>
  </div>
  <div class="ex-stage">
  <div class="options one">
    {#each ex.options as id, i (id)}
      <button
        class="option"
        class:good={solved && id === ex.id}
        class:bad={solved && chosen === id && id !== ex.id}
        class:dim={solved && id !== ex.id && chosen !== id}
        class:picked={solved && chosen === id}
        disabled={solved}
        onclick={() => choose(id)}
      >
        <kbd class="key">{i + 1}</kbd>
        <span>{data.sentences.get(id)!.de}</span>
        <OptionMark mark={!solved ? null : id === ex.id ? 'good' : chosen === id ? 'bad' : null} />
      </button>
    {/each}
  </div>
  </div>
</div>

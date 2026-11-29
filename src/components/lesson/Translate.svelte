<script lang="ts">
  // Übersetzung wählen: zum chinesischen Satz oder zum Gehörten. Antippen prüft sofort, Tasten 1–3 wählen.
  // Ein „Satz“ aus nur einem Wort (你好！) heißt nicht Satz.
  import { onMount } from 'svelte'
  import SentenceText from '../SentenceText.svelte'
  import SpeakButton from '../SpeakButton.svelte'
  import { audio, canPlaySentence, playSentence } from '../../lib/audio.svelte'
  import { course } from '../../lib/course.svelte'
  import type { Exercise } from '../../lib/lesson/exercises'
  import { canBuild } from '../../lib/lesson/plan'
  import type { PinyinShow } from '../../lib/pinyin-mode'
  import { app } from '../../lib/state.svelte'

  type Translate = Extract<Exercise, { kind: 'translate' }>
  let { ex, pinyin, onresult }: { ex: Translate; pinyin: PinyinShow; onresult: (correct: boolean) => void } = $props()

  const data = course.data!
  const s = $derived(data.sentences.get(ex.id)!)
  let chosen = $state<string | null>(null)

  onMount(() => {
    if (app.settings.autoplay) playSentence(s)
  })

  function choose(id: string) {
    if (chosen) return
    chosen = id
    onresult(id === ex.id)
  }

  function onkeydown(e: KeyboardEvent) {
    const n = Number(e.key)
    if (!chosen && n >= 1 && n <= ex.options.length) choose(ex.options[n - 1])
  }
</script>

<svelte:window {onkeydown} />

<div class="ex">
  <p class="ex-label">{ex.prompt === 'audio' ? 'Was hörst du?' : canBuild(s) ? 'Was bedeutet der Satz?' : 'Was bedeutet das?'}</p>
  <div class="prompt">
    {#if ex.prompt === 'zh'}
      <SentenceText {s} size="lg" {pinyin} />
      <SpeakButton size="sm" onclick={() => playSentence(s)} active={audio.playing === `s:${s.id}`} disabled={!audio.ready || !canPlaySentence(s)} />
    {:else}
      <SpeakButton size="lg" label="Noch einmal anhören" onclick={() => playSentence(s)} active={audio.playing === `s:${s.id}`} />
    {/if}
  </div>
  <div class="options one">
    {#each ex.options as id, i (id)}
      <button
        class="option"
        class:good={!!chosen && id === ex.id}
        class:bad={chosen === id && id !== ex.id}
        class:dim={!!chosen && id !== ex.id && chosen !== id}
        disabled={!!chosen}
        onclick={() => choose(id)}
      >
        <kbd class="key">{i + 1}</kbd>
        <span>{data.sentences.get(id)!.de}</span>
      </button>
    {/each}
  </div>
</div>

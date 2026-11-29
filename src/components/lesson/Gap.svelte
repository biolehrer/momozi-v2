<script lang="ts">
  // Lücke füllen: Satz mit Lücke und Übersetzung, feste Auswahl aus den Lerninhalten (drills). Tasten 1–3 wählen.
  import Pinyin from '../Pinyin.svelte'
  import SentenceText from '../SentenceText.svelte'
  import { course } from '../../lib/course.svelte'
  import type { Exercise } from '../../lib/lesson/exercises'

  type Gap = Extract<Exercise, { kind: 'gap' }>
  let { ex, pinyin, onresult }: { ex: Gap; pinyin: boolean; onresult: (correct: boolean) => void } = $props()

  const data = course.data!
  const s = $derived(data.sentences.get(ex.id)!)
  const right = $derived(s.words[ex.gap])
  let chosen = $state<string | null>(null)

  function choose(k: string) {
    if (chosen) return
    chosen = k
    onresult(k === right)
  }

  function onkeydown(e: KeyboardEvent) {
    const n = Number(e.key)
    if (!chosen && n >= 1 && n <= ex.options.length) choose(ex.options[n - 1])
  }
</script>

<svelte:window {onkeydown} />

<div class="ex">
  <p class="ex-label">Ergänze die Lücke</p>
  <div class="prompt">
    <SentenceText {s} size="lg" {pinyin} gap={ex.gap} fill={chosen ? right : null} fillState={chosen ? (chosen === right ? 'good' : 'bad') : null} />
    <p class="muted">{s.de}</p>
  </div>
  <div class="options zh">
    {#each ex.options as k, i (k)}
      {@const w = data.words.get(k)!}
      <button
        class="option"
        class:good={!!chosen && k === right}
        class:bad={chosen === k && k !== right}
        class:dim={!!chosen && k !== right && chosen !== k}
        disabled={!!chosen}
        onclick={() => choose(k)}
      >
        <kbd class="key">{i + 1}</kbd>
        {#if pinyin || chosen}<span class="opt-py"><Pinyin n={w.n} /></span>{/if}
        <span class="opt-hz" lang="zh-Hans">{w.s}</span>
      </button>
    {/each}
  </div>
</div>

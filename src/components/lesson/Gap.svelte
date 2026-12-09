<script lang="ts">
  // Lücke füllen: Satz mit Lücke und Übersetzung, feste Auswahl aus den Lerninhalten (drills). Tasten 1–3 wählen.
  // Pinyin im Satz je Wort (Pinyin-Stufe); bei den Antworten richtet es sich nach dem gesuchten Wort, damit es nicht
  // verrät, welche Antwort neu ist. Nach der Antwort steht es überall.
  import Hanzi from '../Hanzi.svelte'
  import Pinyin from '../Pinyin.svelte'
  import SentenceText from '../SentenceText.svelte'
  import OptionMark from './OptionMark.svelte'
  import { course } from '../../lib/course.svelte'
  import { answerCue } from '../../lib/cues'
  import type { Exercise } from '../../lib/lesson/exercises'
  import { showsPinyin, type PinyinShow } from '../../lib/pinyin/pinyin-mode'

  type Gap = Extract<Exercise, { kind: 'gap' }>
  let {
    ex,
    pinyin,
    onresult,
  }: {
    ex: Gap
    pinyin: PinyinShow
    onresult?: (correct: boolean) => void
  } = $props()

  const data = course.data!
  const s = $derived(data.sentences.get(ex.id)!)
  const right = $derived(s.words[ex.gap])
  const optionPinyin = $derived(showsPinyin(pinyin, right))
  let chosen = $state<string | null>(null)
  /** Lösung zeigen: nach der Antwort */
  const solved = $derived(!!chosen)

  function choose(k: string) {
    if (chosen) return
    chosen = k
    answerCue(k === right)
    onresult?.(k === right)
  }

  function onkeydown(e: KeyboardEvent) {
    const n = Number(e.key)
    if (!solved && n >= 1 && n <= ex.options.length) choose(ex.options[n - 1])
  }
</script>

<svelte:window {onkeydown} />

<div class="ex thumb sheet-room">
  <div class="ex-side">
  <p class="ex-label">Ergänze die Lücke</p>
  <div class="prompt">
    <SentenceText
      {s}
      size="lg"
      {pinyin}
      gap={ex.gap}
      fill={solved ? right : null}
      fillState={solved ? (chosen === right ? 'good' : 'bad') : null}
    />
    <p class="muted">{s.de}</p>
  </div>
  </div>
  <div class="ex-stage">
  <div class="options zh">
    {#each ex.options as k, i (k)}
      {@const w = data.words.get(k)!}
      <button
        class="option"
        class:good={solved && k === right}
        class:bad={solved && chosen === k && k !== right}
        class:dim={solved && k !== right && chosen !== k}
        class:picked={solved && chosen === k}
        disabled={solved}
        onclick={() => choose(k)}
      >
        <kbd class="key">{i + 1}</kbd>
        {#if optionPinyin || solved}<span class="opt-py"><Pinyin s={w.s} n={w.n} /></span>{/if}
        <span class="opt-hz" lang="zh-Hans"><Hanzi s={w.s} n={w.n} /></span>
        <OptionMark mark={!solved ? null : k === right ? 'good' : chosen === k ? 'bad' : null} />
      </button>
    {/each}
  </div>
  </div>
</div>

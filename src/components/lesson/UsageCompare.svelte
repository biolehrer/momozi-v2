<script lang="ts">
  // Einschub „Unterschied“ im Lernpfad (lib/word-usage.ts, compareView): Kam ein Wort, das man mit einem bekannten
  // verwechseln könnte (对不起, jetzt 不好意思, beide „Entschuldigung“), stehen die Wörter der Gruppe kurz nebeneinander,
  // je mit ihrem Gebrauch. Danach bis zu drei Fragen „Was passt besser?“ zu Alltagslagen; nach jeder Antwort steht der
  // Gebrauch des richtigen Wortes als Begründung da. Die Fragen zählen nicht als Antwort (isIntro), sie sollen den
  // Unterschied spielerisch festigen.
  import Hanzi from '../Hanzi.svelte'
  import Pinyin from '../Pinyin.svelte'
  import RichText from '../RichText.svelte'
  import SpeakButton from '../SpeakButton.svelte'
  import OptionMark from './OptionMark.svelte'
  import { audio, hasWordAudio, playKey } from '../../lib/audio/audio.svelte'
  import { answerCue } from '../../lib/cues'
  import { course, zhReaderFor } from '../../lib/course.svelte'
  import { compareView } from '../../lib/word-usage'
  import { showsPinyin, type PinyinShow } from '../../lib/pinyin/pinyin-mode'

  let { group, wordKey, level = 1, pinyin, onnext }: { group: string; wordKey: string; level?: number; pinyin: PinyinShow; onnext: () => void } = $props()

  const data = course.data!
  const view = $derived(compareView(group, wordKey, data.usage, data.wordOrder))
  const reader = $derived(zhReaderFor(level))
  /** -1: Gegenüberstellung, danach die Fragen */
  let step = $state(-1)
  let chosen = $state<string | null>(null)
  const quiz = $derived(view?.quiz ?? [])
  const q = $derived(step >= 0 ? quiz[step] : undefined)
  // Antworten gemischt, je Frage einmal
  const options = $derived(q ? [q.answer, ...q.wrong].map((k) => ({ k, r: Math.random() })).sort((a, b) => a.r - b.r).map((x) => x.k) : [])
  /** „beide“ nur bei zwei Wörtern; nennt die Gruppe mehrere deutsche Wörter („Haus, Gebäude, Stockwerk“), sind sie ähnlich, nicht gleich */
  const lead = (de: string, words: number) =>
    de.includes(',') ? `Auf Deutsch ähnlich („${de}“), im Chinesischen verschieden:` : `Auf Deutsch ${words === 2 ? 'beide' : 'alle'} „${de}“, im Chinesischen verschieden:`
  const lineOf = (k: string) => view?.lines.find((l) => l.words.includes(k))?.text ?? ''

  function next() {
    if (step >= 0 && !chosen) return
    chosen = null
    if (step + 1 < quiz.length) step++
    else onnext()
  }

  function choose(k: string) {
    if (chosen || !q) return
    chosen = k
    answerCue(k === q.answer)
  }

  function onkeydown(e: KeyboardEvent) {
    if (e.key === 'Enter' && !e.repeat) {
      e.preventDefault()
      next()
      return
    }
    const n = Number(e.key)
    if (q && !chosen && n >= 1 && n <= options.length) choose(options[n - 1])
  }
</script>

<svelte:window {onkeydown} />

{#if view}
  <div class="ex compare">
    <p class="ex-label">{step < 0 ? 'Unterschied' : 'Was passt besser?'}</p>
    {#if step < 0}
      <p class="lead">{lead(view.de, view.lines.flatMap((l) => l.words).length)}</p>
      <div class="lines">
        {#each view.lines as line, i (i)}
          <div class="line" class:new={line.words.includes(wordKey)}>
            <div class="words">
              {#each line.words as k (k)}
                {@const w = data.words.get(k)}
                {#if w}
                  <span class="word">
                    {#if showsPinyin(pinyin, k)}<span class="py"><Pinyin s={w.s} n={w.n} /></span>{/if}
                    <span class="hz" lang="zh-Hans"><Hanzi s={w.s} n={w.n} /></span>
                  </span>
                  <SpeakButton size="sm" onclick={() => playKey(k)} active={audio.playing === k} disabled={!audio.ready || !hasWordAudio(k)} />
                {/if}
              {/each}
            </div>
            <p class="text"><RichText text={line.text} {reader} {pinyin} /></p>
          </div>
        {/each}
      </div>
      {#if view.tip}<p class="tip"><RichText text={view.tip} {reader} {pinyin} /></p>{/if}
    {:else if q}
      <p class="situation">{q.text}</p>
      <div class="options zh">
        {#each options as k, i (k)}
          {@const o = data.words.get(k)!}
          <button
            class="option"
            class:good={chosen && k === q.answer}
            class:bad={chosen === k && k !== q.answer}
            class:dim={chosen && k !== q.answer && chosen !== k}
            class:picked={chosen === k}
            disabled={!!chosen}
            onclick={() => choose(k)}
          >
            <kbd class="key">{i + 1}</kbd>
            {#if pinyin || chosen}<span class="opt-py"><Pinyin s={o.s} n={o.n} /></span>{/if}
            <span class="opt-hz" lang="zh-Hans"><Hanzi s={o.s} n={o.n} /></span>
            <OptionMark mark={!chosen ? null : k === q.answer ? 'good' : chosen === k ? 'bad' : null} />
          </button>
        {/each}
      </div>
      {#if chosen}
        {@const a = data.words.get(q.answer)}
        <p class="why" class:good={chosen === q.answer}>
          <strong>{chosen === q.answer ? 'Genau.' : `Besser: ${a?.s ?? ''}.`}</strong>
          <RichText text={lineOf(q.answer)} {reader} {pinyin} />
        </p>
      {/if}
    {/if}
  </div>

  <div class="dock bottom">
    <div class="dock-inner">
      <button class="btn primary" disabled={step >= 0 && !chosen} onclick={next}>
        {step < 0 && quiz.length ? 'Ausprobieren' : 'Weiter'} <kbd class="key">↵</kbd>
      </button>
    </div>
  </div>
{/if}

<style>
  .compare {
    display: flex;
    flex-direction: column;
    gap: 14px;
  }
  .lead {
    margin: 0;
    color: var(--muted);
  }
  .lines {
    display: flex;
    flex-direction: column;
    gap: 10px;
  }
  .line {
    padding: 10px 14px;
    border-radius: 12px;
    border: 1px solid var(--line);
    background: var(--surface);
  }
  .line.new {
    border-color: var(--accent);
    border-width: 2px;
  }
  .words {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    gap: 6px 10px;
  }
  .word {
    display: inline-flex;
    flex-direction: column;
    align-items: flex-start;
  }
  .py {
    font-size: 0.8rem;
    color: var(--muted);
  }
  .hz {
    font-family: var(--font-zh);
    font-size: 1.7rem;
    line-height: 1.15;
  }
  .text {
    margin: 6px 0 0;
    font-size: 0.95rem;
  }
  .tip {
    margin: 0;
    font-size: 0.95rem;
    color: var(--muted);
  }
  .situation {
    margin: 0;
    font-size: 1.15rem;
    font-weight: 600;
    text-wrap: pretty;
  }
  /* vier Zeichen (不好意思) in einer Zeile der Kachel */
  .compare .options :global(.opt-hz) {
    font-size: min(2.1rem, 23cqi);
  }
  .why {
    margin: 0;
    padding: 10px 14px;
    border-radius: 12px;
    background: var(--bad-soft);
    font-size: 0.95rem;
  }
  .why.good {
    background: var(--good-soft);
  }
</style>

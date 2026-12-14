<script lang="ts">
  // Wörter erschließen (lib/lesson/infer.ts): Vor der Karte „Neues Wort“ eines Worts aus Zeichen, die man schon kennt,
  // steht das Wort groß da, mit der Frage, was es wohl heißt, und vier Bedeutungen zur Wahl. „Tipp“ (Taste T) zeigt unter
  // jedem Teil klein, was er hier bedeutet, wie später auf der Karte „Neues Wort“ (content/hskN/word-parts.json); nach
  // der Antwort steht das immer da. Antippen prüft sofort, Tasten 1–4 wählen. Pinyin wie bei „Was bedeutet das?“
  // (WordChoice.svelte) nach der Pinyin-Stufe, nach der Antwort immer. Eine falsche Wahl ist kein Fehler (geraten wird vor
  // dem Lernen): Sie bleibt nur markiert, ohne Rot, Kreuz und Fehlerklang; die Rückmeldung ist ruhig (Lesson.svelte).
  import Hanzi from '../Hanzi.svelte'
  import Icon from '../Icon.svelte'
  import Pinyin from '../Pinyin.svelte'
  import OptionMark from './OptionMark.svelte'
  import { answerCue } from '../../lib/cues'
  import { course } from '../../lib/course.svelte'
  import { inferOption, type Infer } from '../../lib/lesson/infer'
  import { showsPinyin, type PinyinShow } from '../../lib/pinyin/pinyin-mode'
  import { splitNumeric } from '../../lib/pinyin/pinyin'
  import { spokenNumeric } from '../../lib/pinyin/tone-shift'

  let { ex, pinyin, onresult }: { ex: Infer; pinyin: PinyinShow; onresult?: (correct: boolean, chosen: string) => void } = $props()

  const data = course.data!
  const w = $derived(data.words.get(ex.key)!)
  const entry = $derived(data.infer.get(ex.key))
  /** Teile des Worts mit ihrer Bedeutung hier (ohne Zerlegung: das ganze Wort, ohne Bedeutung) */
  const parts = $derived(data.parts.get(ex.key) ?? [[w.s, ''] as const])
  /** gesprochene Silben je Teil, für „Töne farbig“ (passen sie nicht Zeichen für Zeichen, bleibt der Teil ungefärbt) */
  const syllables = $derived.by(() => {
    const all = splitNumeric(spokenNumeric(w.s, w.n))
    let at = 0
    return parts.map(([zh]) => {
      const n = [...zh].length
      at += n
      return all.length === [...w.s].length ? all.slice(at - n, at).join(' ') : undefined
    })
  })
  let chosen = $state<string | null>(null)
  let tip = $state(false)
  const solved = $derived(!!chosen)
  const own = $derived(showsPinyin(pinyin, ex.key))
  const meanings = $derived(parts.some(([, de]) => de) && (tip || solved))

  function choose(k: string) {
    if (chosen) return
    chosen = k
    if (k === ex.key) answerCue(true)
    onresult?.(k === ex.key, k)
  }

  function onkeydown(e: KeyboardEvent) {
    if (solved) return
    const n = Number(e.key)
    if (n >= 1 && n <= ex.options.length) choose(ex.options[n - 1])
    else if (e.key.toLowerCase() === 't' && !e.repeat) tip = true
  }
</script>

<svelte:window {onkeydown} />

<div class="ex thumb sheet-room infer">
  <div class="ex-side">
    <p class="ex-label">Was heißt wohl dieses Wort?</p>
    <p class="lead">Neu, aber du kennst jedes Zeichen.</p>
    <div class="prompt">
      {#if own || solved}<div class="py-big"><Pinyin tip s={w.s} n={w.n} /></div>{/if}
      <div class="word" lang="zh-Hans">
        {#each parts as [zh, de], i (i)}
          <div class="part">
            <span class="hz-big"><Hanzi s={zh} n={syllables[i] ?? ''} spoken color={!!syllables[i]} /></span>
            {#if meanings}<span class="part-de" class:fn={de.startsWith('(')} lang="de">{de}</span>{/if}
          </div>
        {/each}
      </div>
      {#if !meanings && !solved && parts.some(([, de]) => de)}
        <button class="btn small ghost tip-btn" onclick={() => (tip = true)}>
          <Icon name="bulb" size={18} /> Tipp <kbd class="key">T</kbd>
        </button>
      {/if}
    </div>
  </div>
  <div class="ex-stage">
    <div class="options">
      {#each ex.options as k, i (k)}
        <button
          class="option"
          class:good={solved && k === ex.key}
          class:guessed={solved && chosen === k && k !== ex.key}
          class:dim={solved && k !== ex.key && chosen !== k}
          class:picked={solved && chosen === k}
          disabled={solved}
          onclick={() => choose(k)}
        >
          <kbd class="key">{i + 1}</kbd>
          <span>{inferOption(k, ex, data.words.get(k), entry)}</span>
          <OptionMark mark={solved && k === ex.key ? 'good' : null} />
        </button>
      {/each}
    </div>
  </div>
</div>

<style>
  .lead {
    margin: -10px 0 0;
    color: var(--muted);
    font-size: 0.95rem;
  }
  .word {
    display: flex;
    justify-content: center;
    align-items: flex-start;
    gap: 0 0.35rem;
  }
  .part {
    display: flex;
    flex-direction: column;
    align-items: center;
  }
  /* Bedeutung des Teils: höchstens so breit wie seine Zeichen, sonst umbrechen (wie auf der Karte „Neues Wort“) */
  .part-de {
    width: 0;
    min-width: 100%;
    font-size: 0.85rem;
    line-height: 1.25;
    color: var(--muted);
    text-wrap: balance;
    animation: fade-in 0.2s ease-out;
  }
  .part-de.fn {
    font-style: italic;
  }
  .tip-btn {
    color: var(--muted);
  }
  /* falsch geraten: nur markiert, neutral (die Akzentfarbe der Einheit kann rot sein) */
  .option.guessed {
    border-color: var(--muted);
  }
  @keyframes fade-in {
    from {
      opacity: 0;
    }
  }
</style>

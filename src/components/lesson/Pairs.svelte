<script lang="ts">
  // Paare finden: Zeichen links, Bedeutung rechts (nur die erste Bedeutung, damit die Kacheln gleich groß bleiben).
  // Ein Fehler zählt für beide beteiligten Wörter; onmistake meldet ihn sofort (Geschichte: bleibt gezählt, auch wenn man
  // zwischendurch im Text nachschlägt). Pinyin je Wort nach der Pinyin-Stufe (lib/pinyin/pinyin-mode.ts).
  // Die gewählte Karte hebt sich mit einem Rahmen in der Farbe der Einheit ab, bis die zweite dazukommt.
  import { untrack } from 'svelte'
  import Hanzi from '../Hanzi.svelte'
  import Pinyin from '../Pinyin.svelte'
  import { playKey } from '../../lib/audio/audio.svelte'
  import { tapSounds } from '../../lib/audio/hearing.svelte'
  import { course } from '../../lib/course.svelte'
  import { answerCue } from '../../lib/cues'
  import { haptic } from '../../lib/haptics'
  import type { Exercise } from '../../lib/lesson/exercises'
  import { wordItem } from '../../lib/memory'
  import { shortMeaning } from '../../lib/lesson/distractors'
  import { showsPinyin, type PinyinShow } from '../../lib/pinyin/pinyin-mode'
  import { shuffle } from '../../lib/rng'

  type Pairs = Extract<Exercise, { kind: 'pairs' }>
  let {
    ex,
    pinyin,
    onresult,
    onmistake,
  }: {
    ex: Pairs
    pinyin: PinyinShow
    onresult: (correct: boolean, wrongItems: string[]) => void
    onmistake?: (wrongItems: string[]) => void
  } = $props()

  const data = course.data!
  // einmal mischen, wenn die Übung erscheint
  const left = untrack(() => shuffle(ex.keys, Math.random))
  const right = untrack(() => shuffle(ex.keys, Math.random))
  let selL = $state<string | null>(null)
  let selR = $state<string | null>(null)
  let matched = $state<string[]>([])
  let flash = $state<string[]>([])
  let justMatched = $state<string | null>(null)
  const mistakes = new Set<string>()

  function check() {
    if (!selL || !selR) return
    const [l, r] = [selL, selR]
    selL = selR = null
    if (l === r) {
      answerCue(true)
      matched = [...matched, l]
      justMatched = l
      if (matched.length === ex.keys.length) setTimeout(() => onresult(mistakes.size === 0, [...mistakes].map(wordItem)), 300)
    } else {
      answerCue(false)
      mistakes.add(l)
      mistakes.add(r)
      onmistake?.([l, r].map(wordItem))
      flash = [`l:${l}`, `r:${r}`]
      setTimeout(() => (flash = []), 450)
    }
  }
  function pickLeft(k: string) {
    if (matched.includes(k)) return
    selL = selL === k ? null : k
    if (selL && tapSounds()) playKey(k)
    if (!(selL && selR)) haptic('tap')
    check()
  }
  function pickRight(k: string) {
    if (matched.includes(k)) return
    selR = selR === k ? null : k
    if (!(selL && selR)) haptic('tap')
    check()
  }
</script>

<div class="ex">
  <p class="ex-label">Finde die Paare</p>
  <!-- ein Raster mit gleich hohen Zeilen und gleich breiten Spalten, damit die Kacheln ruhig wirken -->
  <div class="pairs">
    {#each left as k, i (k)}
      {@const w = data.words.get(k)!}
      {@const r = right[i]}
      <button
        class="option pair zh"
        style:grid-row={i + 1}
        class:selected={selL === k}
        class:good={matched.includes(k)}
        class:pop={justMatched === k}
        class:shake={flash.includes(`l:${k}`)}
        disabled={matched.includes(k)}
        onclick={() => pickLeft(k)}
      >
        {#if showsPinyin(pinyin, k)}<span class="opt-py"><Pinyin s={w.s} n={w.n} /></span>{/if}
        <span class="opt-hz" lang="zh-Hans"><Hanzi s={w.s} n={w.n} /></span>
      </button>
      <button
        class="option pair de"
        style:grid-row={i + 1}
        class:selected={selR === r}
        class:good={matched.includes(r)}
        class:pop={justMatched === r}
        class:shake={flash.includes(`r:${r}`)}
        disabled={matched.includes(r)}
        onclick={() => pickRight(r)}
      >
        <span>{shortMeaning(data.words.get(r)!.m)}</span>
      </button>
    {/each}
  </div>
</div>

<style>
  .pairs {
    display: grid;
    grid-template-columns: repeat(2, minmax(0, 1fr));
    grid-auto-rows: 1fr;
    gap: 10px;
  }
  .pair {
    min-height: 72px;
    padding: 8px 10px;
    justify-content: center;
    text-align: center;
  }
  .pair.zh {
    grid-column: 1;
    flex-direction: column;
    gap: 0;
  }
  .pair.de {
    grid-column: 2;
    font-size: 1rem;
    line-height: 1.25;
    text-wrap: balance;
    hyphens: auto;
  }
  .pair .opt-hz {
    font-size: 1.6rem;
  }
  /* Lektion im Querformat (app.css): Karten etwas höher mit größerem Hanzi, mit der Höhe wachsend */
  @media (orientation: landscape) and (min-width: 700px) and (min-height: 340px) {
    :global(.ex-page) .pair {
      min-height: clamp(60px, 10vh, 88px);
    }
    :global(.ex-page) .pair .opt-hz {
      font-size: clamp(1.6rem, 4vh, 2.3rem);
    }
  }
  /* gewählte Karte deutlich: Rahmen in der Farbe der Einheit, leicht angehoben */
  .pair.selected {
    border-color: var(--accent);
    background: var(--accent-soft);
    transform: translateY(-3px);
    box-shadow: 0 6px 14px rgb(0 0 0 / 0.12);
  }
  .pair.good {
    opacity: 0.55;
  }
  .pair.pop {
    animation: pair-pop 0.3s ease-out;
  }
  .pair.shake {
    border-color: var(--bad);
    background: var(--bad-soft);
    animation: shake 0.35s;
  }
  @keyframes pair-pop {
    50% {
      transform: scale(1.04);
    }
  }
  @keyframes shake {
    25% {
      transform: translateX(-5px);
    }
    75% {
      transform: translateX(5px);
    }
  }
</style>

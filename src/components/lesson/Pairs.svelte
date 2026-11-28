<script lang="ts">
  // Paare finden: Zeichen links, Bedeutung rechts. Ein Fehler zählt für beide beteiligten Wörter.
  import { untrack } from 'svelte'
  import Pinyin from '../Pinyin.svelte'
  import { playKey } from '../../lib/audio.svelte'
  import { course } from '../../lib/course.svelte'
  import type { Exercise } from '../../lib/lesson/exercises'
  import { wordItem } from '../../lib/memory'
  import { shuffle } from '../../lib/rng'

  type Pairs = Extract<Exercise, { kind: 'pairs' }>
  let { ex, pinyin, onresult }: { ex: Pairs; pinyin: boolean; onresult: (correct: boolean, wrongItems: string[]) => void } = $props()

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
      matched = [...matched, l]
      justMatched = l
      if (matched.length === ex.keys.length) setTimeout(() => onresult(mistakes.size === 0, [...mistakes].map(wordItem)), 300)
    } else {
      mistakes.add(l)
      mistakes.add(r)
      flash = [`l:${l}`, `r:${r}`]
      setTimeout(() => (flash = []), 450)
    }
  }
  function pickLeft(k: string) {
    if (matched.includes(k)) return
    selL = selL === k ? null : k
    if (selL) playKey(k)
    check()
  }
  function pickRight(k: string) {
    if (matched.includes(k)) return
    selR = selR === k ? null : k
    check()
  }
</script>

<div class="ex">
  <p class="ex-label">Finde die Paare</p>
  <div class="pairs">
    <div class="col">
      {#each left as k (k)}
        {@const w = data.words.get(k)!}
        <button
          class="option pair zh"
          class:selected={selL === k}
          class:good={matched.includes(k)}
          class:pop={justMatched === k}
          class:shake={flash.includes(`l:${k}`)}
          disabled={matched.includes(k)}
          onclick={() => pickLeft(k)}
        >
          <span class="opt-hz" lang="zh-Hans">{w.s}</span>
          {#if pinyin}<span class="opt-py"><Pinyin n={w.n} /></span>{/if}
        </button>
      {/each}
    </div>
    <div class="col">
      {#each right as k (k)}
        <button
          class="option pair"
          class:selected={selR === k}
          class:good={matched.includes(k)}
          class:pop={justMatched === k}
          class:shake={flash.includes(`r:${k}`)}
          disabled={matched.includes(k)}
          onclick={() => pickRight(k)}
        >
          <span>{data.words.get(k)!.m}</span>
        </button>
      {/each}
    </div>
  </div>
</div>

<style>
  .pairs {
    display: grid;
    grid-template-columns: minmax(0, 1fr) minmax(0, 1.3fr);
    gap: 10px;
  }
  .col {
    display: flex;
    flex-direction: column;
    gap: 10px;
  }
  .pair {
    min-height: 68px;
    justify-content: center;
    text-align: center;
  }
  .pair.zh {
    flex-direction: column;
    gap: 0;
  }
  .pair .opt-hz {
    font-size: 1.6rem;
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

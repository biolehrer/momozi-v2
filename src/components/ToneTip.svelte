<script lang="ts">
  // Fenster „Grundform“ zu einer hervorgehobenen Silbe (lib/pinyin/tone-tip.svelte.ts); einmal in App.svelte.
  // Tippen irgendwohin, Scrollen oder ein Seitenwechsel schließt es (Tippen auf die nächste hervorgehobene Silbe füllt es neu).
  import { numSyllableToMarked } from '../lib/pinyin/pinyin'
  import { shiftReason } from '../lib/pinyin/tone-shift'
  import { hideToneTip, toneTip } from '../lib/pinyin/tone-tip.svelte'

  let opened = 0
  $effect(() => {
    if (!toneTip.lines.length) return
    opened = performance.now()
    const close = () => {
      // das Tippen, das das Fenster geöffnet hat, schließt es nicht gleich wieder
      if (performance.now() - opened > 250) hideToneTip()
    }
    addEventListener('pointerdown', close, true)
    addEventListener('scroll', hideToneTip, true)
    addEventListener('hashchange', hideToneTip)
    return () => {
      removeEventListener('pointerdown', close, true)
      removeEventListener('scroll', hideToneTip, true)
      removeEventListener('hashchange', hideToneTip)
    }
  })
</script>

{#if toneTip.lines.length}
  <div class="tip" class:below={toneTip.below} style:left="{toneTip.x}px" style:top="{toneTip.y}px" role="status">
    {#each toneTip.lines as l, i (i)}
      <div class="line">
        <span class="zh" lang="zh-Hans">{l.ch}</span>
        <span class="forms"><span class="base">{numSyllableToMarked(l.base)}</span> → <span class="said">{numSyllableToMarked(l.syl)}</span></span>
      </div>
      <div class="why">{shiftReason(l.ch, l.base, l.syl)}</div>
    {/each}
  </div>
{/if}

<style>
  .tip {
    position: fixed;
    z-index: 60;
    transform: translate(-50%, -100%);
    max-width: 250px;
    padding: 8px 12px;
    border-radius: 12px;
    background: var(--surface);
    border: 1px solid var(--line);
    box-shadow: var(--shadow-float);
    font-size: 0.85rem;
    line-height: 1.3;
    pointer-events: none;
  }
  .tip.below {
    transform: translate(-50%, 0);
  }
  /* wächst aus der Silbe heraus (über `scale`, das die Lage per transform nicht stört) */
  @media (prefers-reduced-motion: no-preference) {
    .tip {
      transform-origin: 50% 100%;
      animation: tip-in var(--dur-snappy) var(--spring-snappy) both;
    }
    .tip.below {
      transform-origin: 50% 0;
    }
  }
  @keyframes tip-in {
    from {
      opacity: 0;
      scale: 0.6;
    }
    40% {
      opacity: 1;
    }
  }
  .line {
    display: flex;
    align-items: baseline;
    gap: 8px;
  }
  .line + .why ~ .line {
    margin-top: 6px;
  }
  .zh {
    font-family: var(--font-zh);
    font-size: 1.3rem;
  }
  .forms {
    font-size: 1.05rem;
    white-space: nowrap;
  }
  .base {
    font-weight: 700;
  }
  .said {
    color: var(--shift);
    font-weight: 700;
  }
  .why {
    color: var(--muted);
  }
</style>

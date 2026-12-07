<script lang="ts">
  // Stempel am Ende einer Etappe unter „Pinyin“ und „Töne“ (UI-Bericht vom 6.12.2026: statt immer desselben 好 ein
  // eigener Stempel je Etappe): das Kürzel der Etappe wie auf ihrem Knoten (b p, 买卖, 3+3), in ihrer Farbe aus dem
  // Bild des Pfads (Tonfarbe auf der Tonleiter, Anlaut oder Auslaut auf der Silbentafel). Er stempelt mit Klang auf,
  // danach hüpft Momo daneben und freut sich mit (wie am Ende einer Lektion, components/lesson/Done.svelte).
  import { untrack } from 'svelte'
  import Momo from '../momo/Momo.svelte'
  import { stampCue } from '../../lib/cues'

  let { glyph, color = 'var(--seal)' }: { glyph: string; color?: string } = $props()

  const zh = $derived(/[一-鿿]/.test(glyph))
  /** Schrift kleiner, je länger das Kürzel */
  const size = $derived(zh ? (glyph.length <= 1 ? 64 : 46) : glyph.replace(/\s/g, '').length <= 2 ? 50 : glyph.length <= 4 ? 38 : 30)

  function stampOnce() {
    const still = typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches
    untrack(() => stampCue(still ? 0 : 0.31))
  }
</script>

<div class="stamp-row" aria-hidden="true">
  <div class="stamp" style:--c={color} {@attach stampOnce}>
    <span class="g" class:zh lang={zh ? 'zh-Hans' : undefined} style:font-size="{size}px">{glyph}</span>
  </div>
  <span class="momo-hop"><Momo pose="freut" /></span>
</div>

<style>
  .stamp-row {
    position: relative;
    --s: 116px;
    margin-bottom: 14px;
  }
  .stamp {
    width: var(--s);
    height: var(--s);
    border-radius: 22px;
    background: var(--c);
    color: var(--seal-ink);
    display: flex;
    align-items: center;
    justify-content: center;
    box-shadow:
      inset 0 0 0 5px rgb(255 255 255 / 0.2),
      0 10px 30px color-mix(in srgb, var(--c) 35%, transparent);
    transform: rotate(-4deg);
    animation: stamp 0.45s cubic-bezier(0.2, 0.8, 0.3, 1.2) both;
  }
  .g {
    font-weight: 800;
    line-height: 1;
    white-space: nowrap;
    letter-spacing: 0.01em;
  }
  .g.zh {
    font-family: var(--font-zh);
    font-weight: 600;
  }
  @keyframes stamp {
    from {
      opacity: 0;
      transform: scale(1.7) rotate(-14deg);
    }
    70% {
      opacity: 1;
      transform: scale(0.94) rotate(-3deg);
    }
  }
  .momo-hop {
    position: absolute;
    left: calc(100% - var(--s) * 0.17);
    bottom: calc(var(--s) * -0.14);
    width: calc(var(--s) * 0.66);
    height: calc(var(--s) * 0.66);
    transform-origin: 50% 100%;
    animation: hop 0.75s 0.4s cubic-bezier(0.3, 0.7, 0.4, 1) both;
  }
  /* wie am Ende einer Lektion (components/lesson/Done.svelte) */
  @keyframes hop {
    from {
      opacity: 0;
      transform: translate(-14px, 26px) scale(0.7);
    }
    45% {
      opacity: 1;
      transform: translate(0, -12px) scale(1.02);
    }
    72% {
      transform: translate(0, 0) scale(1.06, 0.92);
    }
    86% {
      transform: translate(0, -2px) scale(0.98, 1.03);
    }
  }
  @media (prefers-reduced-motion: reduce) {
    .stamp,
    .momo-hop {
      animation: none;
    }
  }
</style>

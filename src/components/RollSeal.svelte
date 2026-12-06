<script lang="ts">
  // Siegel einer Rolle im Lernpfad (views/Path.svelte): das Zeichen, das Momo am Ende der Einheit schreibt
  // (content/hskN/recap.json), als roter Stempel, leicht gedreht. Noch nicht geschafft: nur ein gestrichelter Rahmen mit
  // dem Zeichen ganz blass (`faint`, am Ende der Rolle) oder in der Farbe der Einheit (Kopf der Rolle). Das Zeichen in
  // derselben Pinselform wie auf Momos Blatt (Strichdaten), solange sie fehlen in Druckschrift. Füllt das umgebende
  // Element; `fresh` stempelt es einmal auf.
  import { isStrokeData, type StrokeData } from '../lib/momo/brush'
  import { loadStrokes } from '../lib/zeichen/strokes'

  let {
    hanzi,
    sealed,
    faint = false,
    fresh = false,
    delay = 0,
  }: { hanzi?: string; sealed: boolean; faint?: boolean; fresh?: boolean; delay?: number } = $props()

  let glyph = $state.raw<StrokeData | null>(null)
  $effect(() => {
    const ch = hanzi
    glyph = null
    if (!ch) return
    loadStrokes(ch).then(
      (d) => (glyph = ch === hanzi && isStrokeData(d) ? d : null),
      () => (glyph = null),
    )
  })
</script>

<span class="seal" class:sealed class:faint class:fresh style:--seal-delay="{delay}s" aria-hidden="true">
  {#if glyph}
    <svg viewBox="0 0 1024 1024">
      <g transform="translate(0 900) scale(1 -1)">{#each glyph.strokes as d, i (i)}<path {d} />{/each}</g>
    </svg>
  {:else if hanzi}
    <span class="txt" lang="zh-Hans">{hanzi}</span>
  {/if}
</span>

<style>
  .seal {
    position: relative;
    display: grid;
    place-items: center;
    width: 100%;
    height: 100%;
    border-radius: 12%;
    border: 2px dashed var(--u, var(--outline));
    color: var(--u, var(--muted));
    container-type: size;
  }
  .seal.faint {
    border-color: color-mix(in srgb, var(--seal) 45%, transparent);
    color: color-mix(in srgb, var(--seal) 16%, transparent);
  }
  .seal.sealed {
    border: 0;
    background: var(--seal);
    color: var(--seal-ink);
    transform: rotate(-6deg);
    box-shadow:
      inset 0 0 0 max(2px, 4cqw) rgb(255 248 239 / 0.28),
      inset 0 0 18cqw rgb(80 10 0 / 0.35);
  }
  /* gerade geschafft: wird einmal aufgedrückt */
  .seal.fresh {
    animation: seal-stamp 0.7s var(--seal-delay, 0s) cubic-bezier(0.3, 1.4, 0.5, 1) backwards;
  }
  @keyframes seal-stamp {
    0% {
      transform: scale(2.4) rotate(-20deg);
      opacity: 0;
    }
    60% {
      transform: scale(0.92) rotate(-7deg);
      opacity: 1;
    }
    100% {
      transform: rotate(-6deg);
    }
  }
  svg {
    position: absolute;
    inset: 9%;
    width: 82%;
    height: 82%;
    fill: currentColor;
  }
  .txt {
    font-family: var(--font-zh);
    font-size: 72cqh;
    line-height: 1;
  }
</style>

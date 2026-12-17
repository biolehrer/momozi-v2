<script lang="ts">
  // Pinyin-Tastatur wie auf einem chinesischen Handy (Rechenlogik lib/lesson/ime.ts): oben die Leiste mit den Zeichen zur
  // Wahl, darunter die Buchstabentastatur (LetterKeys) mit einer untersten Reihe aus Silbentrenner, Leertaste und einer
  // Taste zum Abschließen (Prüfen, Fertig). Wo sie steht und was sie tippt, bestimmt die Übung: „Zeichen tippen“
  // (lesson/TypeWord.svelte) und „Satz schreiben“ im Abschlusstest (exam/TypeSentence.svelte). Die Tasten nehmen nie den
  // Fokus, damit Enter am Rechner nicht die zuletzt geklickte Taste auslöst.
  import LetterKeys from './LetterKeys.svelte'
  import type { Candidate } from '../lib/lesson/ime'

  let {
    cands,
    hint,
    disabled = false,
    nudge = $bindable(false),
    goLabel,
    canGo,
    onpick,
    onkey,
    onerase,
    canErase,
    onspace,
    spaceHint = 'ersten Vorschlag nehmen',
    ongo,
  }: {
    /** Leiste zum Getippten */
    cands: readonly Candidate[]
    /** Text in der leeren Leiste */
    hint: string
    disabled?: boolean
    /** Leiste kurz hervorheben (erst ein Zeichen wählen); setzt sich nach dem Aufleuchten zurück */
    nudge?: boolean
    goLabel: string
    canGo: boolean
    onpick: (c: Candidate) => void
    onkey: (k: string) => void
    onerase: () => void
    canErase: () => boolean
    onspace: () => void
    /** was die Leertaste tut (für Vorlesehilfen) */
    spaceHint?: string
    ongo: () => void
  } = $props()

  let keys = $state<LetterKeys>()
  /** hält das Weiterlöschen an (gehaltene Löschtaste), etwa sobald die Antwort steht */
  export function stopRepeat() {
    keys?.stopRepeat()
  }

  const noFocus = (e: MouseEvent) => e.preventDefault()
</script>

<div class="cands" class:nudge role="toolbar" aria-label="Zeichen zur Wahl" onanimationend={() => (nudge = false)}>
  {#each cands as c, i (`${c.text}:${c.end}`)}
    <button class="cand" lang="zh-Hans" {disabled} onmousedown={noFocus} onclick={() => onpick(c)}>
      {#if i < 9}<sup aria-hidden="true">{i + 1}</sup>{/if}{c.text}
    </button>
  {:else}
    <span class="hint">{hint}</span>
  {/each}
</div>
<LetterKeys bind:this={keys} {disabled} {onkey} {onerase} {canErase}>
  {#snippet bottom()}
    <button class="k fn" aria-label="Silben trennen" {disabled} onmousedown={noFocus} onclick={() => onkey("'")}>'</button>
    <button class="k space" aria-label="Leertaste: {spaceHint}" {disabled} onmousedown={noFocus} onclick={onspace}>Leertaste</button>
    <button class="k go" aria-disabled={!canGo} {disabled} onmousedown={noFocus} onclick={ongo}>{goLabel}</button>
  {/snippet}
</LetterKeys>

<style>
  .cands {
    height: 50px;
    display: flex;
    align-items: stretch;
    overflow-x: auto;
    overscroll-behavior: contain;
    scrollbar-width: none;
    padding: 0 6px;
    border-bottom: var(--hair) solid var(--line);
  }
  .cands::-webkit-scrollbar {
    display: none;
  }
  .cands.nudge {
    animation: nudge 0.45s ease-out;
  }
  @keyframes nudge {
    0%,
    100% {
      box-shadow: inset 0 0 0 0 transparent;
    }
    30% {
      box-shadow: inset 0 0 0 2px var(--accent);
    }
  }
  .cand {
    flex: none;
    position: relative;
    min-width: 44px;
    padding: 0 12px;
    border: none;
    background: none;
    color: var(--ink);
    font-family: var(--font-zh);
    font-size: 1.55rem;
    cursor: pointer;
    touch-action: manipulation;
  }
  .cand + .cand::before {
    content: '';
    position: absolute;
    left: 0;
    top: 14px;
    bottom: 14px;
    width: 1px;
    background: var(--line);
  }
  .cand:global(.pressed):not(:disabled) {
    background: var(--surface);
  }
  .cand:disabled {
    color: var(--ink);
  }
  .cand sup {
    position: absolute;
    top: 5px;
    left: 5px;
    font-family: var(--font);
    font-size: 10px;
    color: var(--muted);
  }
  /* Ziffern nur am Rechner (1–9 wählt) */
  @media (pointer: coarse) {
    .cand sup {
      display: none;
    }
  }
  .hint {
    align-self: center;
    padding: 0 10px;
    font-size: 0.9rem;
    color: var(--muted);
  }
  /* niedrige Bildschirme (kleines iPhone im Browser): flachere Leiste */
  @media (max-height: 640px) {
    .cands {
      height: 44px;
    }
  }
  @media (prefers-reduced-motion: reduce) {
    .cands.nudge {
      animation: none;
    }
  }
</style>

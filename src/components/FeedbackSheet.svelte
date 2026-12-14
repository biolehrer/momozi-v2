<script lang="ts">
  // Rückmeldung nach einer Antwort als Fenster von unten, überall gleich: Lektion, Töne üben, Pinyin üben, Geschichte und
  // Gespräch. tone: good (richtig), bad (falsch), calm (geschafft, aber mit Fehlern unterwegs, etwa bei den Paaren, oder
  // geraten, wo Raten nicht zählt). icon ersetzt bei calm das Häkchen.
  // Das Häkchen zeichnet sich beim Erscheinen. Der Knopf ist bei richtig grün, sonst neutral: Nach einem Fehler soll
  // „Weiter“ nicht wie eine Aufforderung in Signalfarbe aussehen. Inhalt unter der Überschrift (children) und eigene
  // Knöpfe (actions) bringt die Seite mit; ihre Stile bleiben dort. Wischen auf dem Fenster bewegt nicht die Übung
  // dahinter (holdPage); nur eine lange Rückmeldung, die selbst scrollt, scrollt in sich.
  import type { Snippet } from 'svelte'
  import Icon from './Icon.svelte'
  import type { IconName } from '../lib/icons'
  import { holdPage } from '../lib/hold-page'

  let {
    tone,
    title,
    children,
    actions,
    onnext,
    label = 'Weiter',
    busy = false,
    icon,
  }: {
    tone: 'good' | 'bad' | 'calm'
    title: string
    children?: Snippet
    /** statt des einen Knopfs „Weiter“ */
    actions?: Snippet
    onnext?: () => void
    label?: string
    busy?: boolean
    /** Symbol statt Häkchen (nur calm) */
    icon?: IconName
  } = $props()
  const shown: IconName = $derived(tone === 'bad' ? 'close' : tone === 'calm' && icon ? icon : 'check')
  /** eigenes Symbol (geraten, wo Raten nicht zählt): ganz neutral, auch nicht in der Farbe der Einheit, die rot sein kann */
  const own = $derived(shown !== 'check' && shown !== 'close')
</script>

<div class="feedback {tone}" role="status" {@attach holdPage}>
  <div class="fb-inner">
    <div class="fb-head" class:neutral={own}>
      <span class="fb-icon" class:own><Icon name={shown} size={20} stroke={shown === 'check' || shown === 'close' ? 3 : 2} /></span>
      <strong>{title}</strong>
    </div>
    {@render children?.()}
    {#if actions}
      {@render actions()}
    {:else}
      <button class="btn block" class:good={tone === 'good'} disabled={busy} onclick={onnext}>{label} <kbd class="key">↵</kbd></button>
    {/if}
  </div>
</div>

<style>
  .feedback {
    position: fixed;
    left: 0;
    right: 0;
    bottom: 0;
    z-index: 30;
    padding: 16px 20px calc(16px + var(--safe-bottom));
    border-top: 1px solid var(--line);
    overscroll-behavior: contain;
    animation: slide-up 0.2s ease-out;
  }
  .feedback.good {
    background: var(--good-soft);
  }
  .feedback.bad {
    background: var(--bad-soft);
  }
  .feedback.calm {
    background: var(--surface-2);
  }
  /* Lektion im Querformat (app.css „Lektion im Querformat“): eine Karte statt eines Bands über die ganze Breite; bei
     Übungen mit Aufgabe links und Bühne rechts unten in der linken Spalte (die gewählte Antwort ist rechts markiert),
     sonst (Paare) mittig */
  @media (orientation: landscape) and (min-width: 700px) and (min-height: 340px) {
    :global(.ex-page) .feedback,
    :global(.ex-page) ~ .feedback {
      left: 50%;
      right: auto;
      bottom: calc(var(--safe-bottom) + 16px);
      width: min(560px, calc(100vw - 48px));
      translate: -50% 0;
      max-height: calc(100dvh - var(--safe-top) - 96px);
      overflow-y: auto;
      padding: 16px;
      border: 1px solid var(--line);
      border-radius: 20px;
      box-shadow: 0 8px 28px rgb(0 0 0 / 0.14);
      animation-name: card-rise;
    }
    /* Geschichte und Gespräch mit dem Text links: unter der Aufgabe rechts (das Fenster steht dort neben .story, nicht darin) */
    :global(.ex-page.beside) ~ .feedback {
      left: auto;
      right: max(24px, calc((100vw - 1120px) / 2 + 24px));
      translate: none;
      width: min(480px, 44vw);
    }
    :global(.ex-page:has(.ex-side)) .feedback {
      left: calc(max(0px, (100vw - var(--ex-wide)) / 2) + var(--ex-pad) - 8px);
      translate: none;
      right: auto;
      bottom: calc(var(--safe-bottom) + 16px);
      width: calc(var(--ex-side) + 16px);
      max-height: calc(100dvh - var(--safe-top) - 96px);
      overflow-y: auto;
      padding: 16px;
      border: 1px solid var(--line);
      border-radius: 20px;
      box-shadow: 0 8px 28px rgb(0 0 0 / 0.14);
      animation-name: card-rise;
    }
  }
  @keyframes card-rise {
    from {
      opacity: 0;
      transform: translateY(16px);
    }
  }
  .fb-inner {
    max-width: 680px;
    margin: 0 auto;
    display: flex;
    flex-direction: column;
    gap: 10px;
  }
  .fb-head {
    display: flex;
    align-items: center;
    gap: 10px;
    font-size: 1.2rem;
  }
  .feedback.good .fb-head {
    color: var(--good);
  }
  .feedback.bad .fb-head {
    color: var(--bad);
  }
  .feedback.calm .fb-head {
    color: var(--accent);
  }
  .feedback.calm .fb-head.neutral {
    color: var(--muted);
  }
  .fb-head.neutral strong {
    color: var(--ink);
  }
  .fb-icon {
    width: 32px;
    height: 32px;
    border-radius: 50%;
    display: inline-flex;
    flex-shrink: 0;
    align-items: center;
    justify-content: center;
    background: currentColor;
  }
  .fb-icon :global(svg) {
    color: var(--surface);
  }
  /* das Häkchen zeichnet sich (Länge des Pfads in lib/icons.ts etwa 20); ohne Animation steht es einfach da */
  .feedback.good .fb-icon :global(path),
  .feedback.calm .fb-icon:not(.own) :global(path) {
    stroke-dasharray: 21;
    animation: draw 0.28s 0.12s ease-out backwards;
  }
  /* falsch: das Kreuz zuckt einmal kurz */
  .feedback.bad .fb-icon {
    animation: nudge 0.3s 0.1s ease-in-out;
  }
  @keyframes slide-up {
    from {
      transform: translateY(100%);
    }
  }
  @keyframes draw {
    from {
      stroke-dashoffset: 21;
    }
    to {
      stroke-dashoffset: 0;
    }
  }
  @keyframes nudge {
    30% {
      transform: rotate(-12deg);
    }
    70% {
      transform: rotate(8deg);
    }
  }
</style>

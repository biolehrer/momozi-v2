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
  import type { TransitionConfig } from 'svelte/transition'
  import { EXIT_MS, enter, leave, still } from '../lib/motion'
  import { OUT_EASE, slideDistance } from '../lib/lesson/task-slide'
  /** so schnell (ms) blendet „Weiter“ beim Gehen aus */
  const DOCK_OUT_MS = 120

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

  /**
   * Kommen und Gehen (lib/motion.ts): Das Band unten (Hochformat) fährt mit ruhiger Feder ganz von unten herein, die
   * Karte im Querformat steigt ein Stück auf. Beim „Weiter“ gleitet beides mit der alten Aufgabe nach links hinaus
   * (gleicher Weg, gleiche Kurve wie lib/lesson/task-slide.ts), damit alles den Bildschirm in dieselbe Richtung verlässt.
   */
  const band = (node: Element) => (node as HTMLElement).offsetWidth >= window.innerWidth - 2
  const come = (node: Element) => (band(node) ? enter(node, { y: '100%', opacity: 1 }) : enter(node, { y: 16 }))
  function go(node: Element): TransitionConfig {
    if (still()) return leave(node)
    const el = node as HTMLElement
    // `translate` statt `transform`: so bleibt eine Lage aus dem Stil (etwa die Mitte) unberührt
    const d = slideDistance(el.offsetWidth)
    el.animate([{ translate: '0 0', opacity: 1 }, { translate: `${-d}px 0`, opacity: 0 }], {
      duration: EXIT_MS,
      easing: OUT_EASE,
      fill: 'forwards',
    })
    // die Taste „Weiter“ bleibt am Platz (Gegenbewegung mit derselben Kurve) und blendet rasch aus; an ihrer Stelle
    // blendet die Taste der neuen Aufgabe ein (lib/lesson/task-slide.ts)
    for (const b of el.querySelectorAll<HTMLElement>('.fb-inner > .btn')) {
      b.animate([{ translate: '0 0' }, { translate: `${d}px 0` }], { duration: EXIT_MS, easing: OUT_EASE, fill: 'forwards' })
      b.animate([{ opacity: 1 }, { opacity: 0 }], { duration: DOCK_OUT_MS, easing: 'ease-in', fill: 'forwards' })
    }
    return { duration: EXIT_MS }
  }
</script>

<div class="feedback {tone}" role="status" in:come out:go {@attach holdPage}>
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
    padding: 18px 20px calc(16px + var(--safe-bottom));
    /* oben abgerundet und leicht abgehoben, wie ein Blatt, das über der Übung liegt */
    border: 1px solid var(--line);
    border-bottom: 0;
    border-radius: 20px 20px 0 0;
    box-shadow: 0 -6px 24px rgb(0 0 0 / 0.08);
    overscroll-behavior: contain;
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
      box-shadow: var(--shadow-float);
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
      box-shadow: var(--shadow-float);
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
  /* falsch: nur die gewählte Antwort wackelt (app.css), das Kreuz steht still, damit es eine Bewegung bleibt */
  @keyframes draw {
    from {
      stroke-dashoffset: 21;
    }
    to {
      stroke-dashoffset: 0;
    }
  }
</style>

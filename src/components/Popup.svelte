<script lang="ts">
  // Schwebendes Fenster mit Rand ringsum (auch auf dem Handy) statt einer neuen Seite. Schließt mit Esc, Tippen
  // daneben oder der Schließen-Taste. Kleine Fenster (sheet, etwa die Lektion im Pfad) sind schmaler, haben eine
  // ruhige Kopfzeile und sitzen auf dem Handy unten direkt über der Tab-Leiste, die bedienbar bleibt (sie liegt dann über
  // dem abgedunkelten Grund, siehe TabBar.svelte).
  import type { Snippet } from 'svelte'
  import Icon from './Icon.svelte'

  let {
    title,
    onclose,
    children,
    sheet = false,
  }: { title: string; onclose: () => void; children: Snippet; sheet?: boolean } = $props()

  function onkeydown(e: KeyboardEvent) {
    if (e.key === 'Escape') {
      e.stopPropagation()
      onclose()
    }
  }
</script>

<svelte:window {onkeydown} />

<div class="backdrop" class:sheet data-backdrop role="presentation" onclick={onclose}></div>
<div class="popup" class:sheet role="dialog" aria-modal="true" aria-label={title}>
  <div class="head">
    <h2>{title}</h2>
    <button class="icon-btn" aria-label="Schließen" onclick={onclose}><Icon name="close" /></button>
  </div>
  <div class="content">{@render children()}</div>
</div>

<style>
  .backdrop {
    position: fixed;
    inset: 0;
    z-index: 40;
    background: rgb(20 16 12 / 0.38);
    animation: fade-bg 0.18s ease-out;
  }
  .popup {
    position: fixed;
    z-index: 41;
    left: 50%;
    top: 50%;
    transform: translate(-50%, -50%);
    width: min(520px, calc(100vw - 32px));
    max-height: calc(100dvh - 32px - var(--safe-top) - var(--safe-bottom));
    display: flex;
    flex-direction: column;
    background: var(--surface);
    border: 1px solid var(--line);
    border-radius: 22px;
    box-shadow: 0 18px 60px rgb(0 0 0 / 0.25);
    animation: pop-in 0.2s cubic-bezier(0.2, 0.9, 0.3, 1.1);
  }
  .head {
    display: flex;
    align-items: center;
    gap: 8px;
    padding: 10px 8px 4px 20px;
  }
  /* Titel brechen um statt abzuschneiden, auch bei großer Schrift (Optionen) am schmalen Handy */
  .head h2 {
    flex: 1;
    min-width: 0;
    font-size: 1.1rem;
    line-height: 1.25;
    overflow-wrap: anywhere;
  }
  .content {
    overflow-y: auto;
    padding: 4px 20px 20px;
    overscroll-behavior: contain;
  }
  .popup.sheet {
    width: min(420px, calc(100vw - 32px));
  }
  /* ruhige Kopfzeile, oft zweizeilig (etwa „Lektion 8 · Wiederholung: Begrüßen und vorstellen“) */
  .popup.sheet .head h2 {
    font-size: 0.95rem;
    font-weight: 600;
    line-height: 1.3;
  }
  /* Handy: unten über der schwebenden Tab-Leiste (Breiten wie in TabBar.svelte) */
  @media (max-width: 699px) {
    .popup.sheet {
      top: auto;
      bottom: calc(var(--tabbar-space) + 8px);
      transform: translateX(-50%);
      /* so breit wie die Tab-Leiste darunter */
      width: calc(100vw - 24px - var(--safe-left) - var(--safe-right));
      max-height: calc(100dvh - var(--tabbar-space) - var(--safe-top) - 24px);
      animation: sheet-in 0.22s cubic-bezier(0.2, 0.9, 0.3, 1);
    }
  }
  @keyframes sheet-in {
    from {
      opacity: 0;
      transform: translate(-50%, 24px);
    }
  }
  @keyframes fade-bg {
    from {
      opacity: 0;
    }
  }
  @keyframes pop-in {
    from {
      opacity: 0;
      transform: translate(-50%, -48%) scale(0.97);
    }
  }
</style>

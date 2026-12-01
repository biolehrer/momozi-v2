<script lang="ts">
  // Schwebendes Fenster mit Rand ringsum (auch auf dem Handy) statt einer neuen Seite. Schließt mit Esc, Tippen
  // daneben oder der Schließen-Taste. Kleine Fenster (sheet, etwa die Lektion im Pfad) sind schmaler, haben eine
  // ruhige Kopfzeile und sitzen auf dem Handy unten direkt über der Tab-Leiste, die bedienbar bleibt (sie liegt dann über
  // dem abgedunkelten Grund, siehe TabBar.svelte). Dort tragen sie oben einen Griff und lassen sich am Griff oder an der
  // Kopfzeile nach unten wegwischen (lib/sheet-swipe.ts). Ein Fuß (`footer`, etwa ein Knopf) bleibt unter dem Inhalt
  // stehen, während der Inhalt scrollt.
  import type { Snippet } from 'svelte'
  import Icon from './Icon.svelte'
  import { backdropFade, sheetCloses, sheetOffset } from '../lib/sheet-swipe'

  let {
    title,
    onclose,
    children,
    footer,
    sheet = false,
  }: { title: string; onclose: () => void; children: Snippet; footer?: Snippet; sheet?: boolean } = $props()

  /** gezogen (px) und laufender Zug */
  let dy = $state(0)
  let drag: { id: number; y: number; t: number } | null = $state(null)

  function down(e: PointerEvent) {
    if (!sheet || !matchMedia('(max-width: 699px)').matches) return
    if (e.button !== 0 || (e.target as HTMLElement).closest('button')) return
    drag = { id: e.pointerId, y: e.clientY, t: e.timeStamp }
    ;(e.currentTarget as HTMLElement).setPointerCapture(e.pointerId)
  }
  function move(e: PointerEvent) {
    if (drag?.id === e.pointerId) dy = sheetOffset(drag.y, e.clientY)
  }
  function up(e: PointerEvent) {
    if (drag?.id !== e.pointerId) return
    const closes = e.type === 'pointerup' && sheetCloses(dy, e.timeStamp - drag.t)
    drag = null
    if (closes) onclose()
    else dy = 0
  }

  function onkeydown(e: KeyboardEvent) {
    if (e.key === 'Escape') {
      e.stopPropagation()
      onclose()
    }
  }
</script>

<svelte:window {onkeydown} />

<div class="backdrop" class:sheet data-backdrop role="presentation" onclick={onclose} style:opacity={dy ? backdropFade(dy) : undefined}></div>
<div
  class="popup"
  class:sheet
  class:dragging={!!drag}
  role="dialog"
  aria-modal="true"
  aria-label={title}
  style:--drag={dy ? `${dy}px` : undefined}
>
  <!-- Griff und Kopfzeile: zum Wegwischen (nur am Handy, siehe down) -->
  <div class="head" role="presentation" onpointerdown={down} onpointermove={move} onpointerup={up} onpointercancel={up}>
    {#if sheet}<span class="grip" aria-hidden="true"></span>{/if}
    <h2>{title}</h2>
    <button class="icon-btn" aria-label="Schließen" onclick={onclose}><Icon name="close" /></button>
  </div>
  <div class="content">{@render children()}</div>
  {#if footer}<div class="foot">{@render footer()}</div>{/if}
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
  .grip {
    display: none;
  }
  .content {
    overflow-y: auto;
    padding: 4px 20px 20px;
    overscroll-behavior: contain;
  }
  .foot {
    padding: 12px 20px 16px;
    border-top: 1px solid var(--line);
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
      transform: translate(-50%, var(--drag, 0px));
      transition: transform 0.2s ease-out;
      /* so breit wie die Tab-Leiste darunter */
      width: calc(100vw - 24px - var(--safe-left) - var(--safe-right));
      max-height: calc(100dvh - var(--tabbar-space) - var(--safe-top) - 24px);
      animation: sheet-in 0.22s cubic-bezier(0.2, 0.9, 0.3, 1);
    }
    /* beim Ziehen folgt das Fenster dem Finger ohne Verzögerung; losgelassen gleitet es zurück */
    .popup.sheet.dragging {
      transition: none;
    }
    .popup.sheet .head {
      position: relative;
      padding-top: 18px;
      touch-action: none;
      cursor: grab;
    }
    .popup.sheet .grip {
      display: block;
      position: absolute;
      top: 7px;
      left: 50%;
      width: 36px;
      height: 5px;
      margin-left: -18px;
      border-radius: 3px;
      background: var(--line);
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

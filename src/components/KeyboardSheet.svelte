<script lang="ts">
  // Kleines schwebendes Fenster für eine kurze Eingabe (neues Deck, Deck umbenennen, Vokabelliste einfügen). Am Handy
  // und iPad (Touch) sitzt es unten über der Tab-Leiste und mit offener Bildschirmtastatur direkt über ihr, am Computer
  // (Maus, Trackpad) mittig im Bild. Schließt mit Esc oder Tippen daneben. Den Inhalt, meist ein Formular, gibt die
  // Seite mit. Beim Öffnen bekommt das erste Eingabefeld den Fokus (am Handy kommt damit die Tastatur), beim Schließen
  // geht er zurück an den Knopf, der das Fenster geöffnet hat.
  import { onMount, type Snippet } from 'svelte'
  import { enter, leave, veil } from '../lib/motion'

  let { label, onclose, children }: { label: string; onclose: () => void; children: Snippet } = $props()

  /** Höhe der Bildschirmtastatur: iOS und Chrome auf Android verkleinern das Layout nicht, nur den sichtbaren Ausschnitt */
  let keyboard = $state(0)
  /** sichtbare Höhe darüber */
  let room = $state(0)
  $effect(() => {
    const vv = window.visualViewport
    if (!vv) return
    const update = () => {
      keyboard = Math.max(0, Math.round(window.innerHeight - vv.height - vv.offsetTop))
      room = Math.round(vv.height)
    }
    update()
    vv.addEventListener('resize', update)
    vv.addEventListener('scroll', update)
    return () => {
      vv.removeEventListener('resize', update)
      vv.removeEventListener('scroll', update)
    }
  })

  let sheet: HTMLElement
  onMount(() => {
    const opener = document.activeElement instanceof HTMLElement ? document.activeElement : null
    // Sveltes autofocus greift nur, wenn gerade nichts den Fokus hat; hier hat ihn meist noch der Knopf
    sheet.querySelector<HTMLElement>('input, textarea')?.focus()
    return () => {
      if (opener?.isConnected) opener.focus({ preventScroll: true })
    }
  })

  /** Kommen und Gehen (lib/motion.ts): am Rechner in der Mitte, sonst unten über der Tab-Leiste */
  const fine = () => matchMedia('(pointer: fine)').matches
  const come = (node: Element) => (fine() ? enter(node, { y: 10, scale: 0.96 }) : enter(node, { y: 40 }))
  const go = (node: Element) => (fine() ? leave(node, { y: 6, scale: 0.97 }) : leave(node, { y: 40 }))

  function onkeydown(e: KeyboardEvent) {
    if (e.key === 'Escape') {
      e.stopPropagation()
      onclose()
    }
  }
</script>

<svelte:window {onkeydown} />

<div class="kb-backdrop" data-backdrop role="presentation" onclick={onclose} in:veil out:veil={{ out: true }}></div>
<div
  in:come
  out:go
  bind:this={sheet}
  class="kb-sheet card"
  class:over-keyboard={keyboard > 0}
  style:--kb="{keyboard}px"
  style:--room="{room}px"
  role="dialog"
  aria-modal="true"
  aria-label={label}
>
  {@render children()}
</div>

<style>
  .kb-backdrop {
    position: fixed;
    inset: 0;
    z-index: 40;
    background: rgb(20 16 12 / 0.38);
  }
  /* Touch: unten, so breit wie die Spalte daneben (höchstens 560 px), über der Tab-Leiste */
  .kb-sheet {
    position: fixed;
    z-index: 41;
    left: calc(var(--nav-w) + 12px + var(--safe-left));
    right: calc(12px + var(--safe-right));
    bottom: calc(var(--tabbar-space) + 12px);
    max-width: 560px;
    max-height: calc(100dvh - var(--tabbar-space) - var(--safe-top) - 24px);
    margin: 0 auto;
    overflow-y: auto;
    overscroll-behavior: contain;
    border-radius: 22px;
    box-shadow: 0 12px 40px rgb(0 0 0 / 0.3);
  }
  /* Bildschirmtastatur offen: direkt darüber, und nie höher als der sichtbare Ausschnitt */
  .kb-sheet.over-keyboard {
    bottom: calc(var(--kb) + 8px);
    max-height: calc(var(--room) - var(--safe-top) - 16px);
  }
  /* Computer: mittig im Bild */
  @media (pointer: fine) {
    .kb-sheet,
    .kb-sheet.over-keyboard {
      left: 50%;
      right: auto;
      top: 50%;
      bottom: auto;
      width: min(460px, calc(100vw - 32px));
      max-height: calc(100dvh - 32px - var(--safe-top) - var(--safe-bottom));
      transform: translate(-50%, -50%);
    }
  }
</style>

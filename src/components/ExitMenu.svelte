<script lang="ts">
  // Das X oben links in Lektionen, Trainings, Tests, Geschichten, Gesprächen und Podcasts mit seiner Nachfrage „… verlassen?“.
  // Sie hängt wie das Fenster am Zahnrad (QuickMenu.svelte) direkt unter ihrem Knopf, kommt und geht wie dieses und hat
  // dasselbe Aussehen, auch am Handy: Beide Knöpfe der Kopfzeile verhalten sich gleich, und der Weg vom X zur Antwort ist
  // kurz. Weil man sie oft aus Versehen öffnet und nichts Unwiderrufliches daran hängt (geschaffte Teile bleiben), ist sie
  // ruhig, ohne abgedunkelten Grund. Sie schließt mit dem X, Escape, Antippen außerhalb oder wenn der Fokus sie verlässt.
  // Ob gefragt wird, entscheidet die Seite (`onclick` setzt `open` oder verlässt gleich); Tasten in der Nachfrage
  // erreichen die Übung dahinter nicht (Enter).
  import { tick } from 'svelte'
  import Icon from './Icon.svelte'
  import { SNAPPY, enter, leave } from '../lib/motion'

  let {
    open = $bindable(false),
    label,
    title,
    text,
    stay,
    onclick,
    onleave,
  }: {
    open?: boolean
    /** Name des X für Bildschirmleser, etwa „Lektion schließen“ */
    label: string
    /** die Frage, etwa „Lektion verlassen?“ */
    title: string
    /** was beim Verlassen verloren geht und was bleibt */
    text: string
    /** Knopf zum Bleiben, etwa „Weiterlernen“ */
    stay: string
    /** X angetippt, während die Nachfrage zu ist: fragen (`open = true`) oder gleich verlassen */
    onclick: () => void
    /** „Verlassen“ gewählt; die Nachfrage ist dann schon zu */
    onleave: () => void
  } = $props()

  let root = $state<HTMLElement | null>(null)
  let button = $state<HTMLButtonElement | null>(null)
  let stayButton = $state<HTMLButtonElement | null>(null)

  // geöffnet (auch per Escape aus der Seite): der Fokus geht auf „Bleiben“, damit Enter nichts verliert
  $effect(() => {
    if (open) tick().then(() => stayButton?.focus())
  })

  function hide(refocus = true) {
    open = false
    if (refocus) button?.focus()
  }

  function leaveNow() {
    open = false
    onleave()
  }

  function onkeydown(e: KeyboardEvent) {
    e.stopPropagation()
    if (e.key === 'Escape') {
      e.preventDefault()
      hide()
    }
  }

  function onpointerdown(e: PointerEvent) {
    if (open && root && !root.contains(e.target as Node)) hide(false)
  }

  /** Fokus verlässt die Nachfrage (Tab): schließen */
  function onfocusout(e: FocusEvent) {
    const to = e.relatedTarget as Node | null
    if (open && to && root && !root.contains(to)) hide(false)
  }
</script>

<svelte:window {onpointerdown} />

<div class="exit" bind:this={root} {onfocusout}>
  <button
    class="icon-btn"
    class:open
    bind:this={button}
    aria-label={label}
    aria-haspopup="dialog"
    aria-expanded={open}
    onclick={() => (open ? hide() : onclick())}><Icon name="close" /></button
  >
  {#if open}
    <div class="panel" role="dialog" aria-labelledby="exit-title" tabindex="-1" {onkeydown} in:enter={{ y: -6, scale: 0.9, spring: SNAPPY }} out:leave={{ y: -4, scale: 0.95 }}>
      <p class="title" id="exit-title">{title}</p>
      <p class="text">{text}</p>
      <div class="actions">
        <button class="btn small" onclick={leaveNow}>Verlassen</button>
        <button class="btn small primary" bind:this={stayButton} onclick={() => hide()}>{stay}</button>
      </div>
    </div>
  {/if}
</div>

<style>
  .exit {
    position: relative;
    flex-shrink: 0;
  }
  .icon-btn.open {
    background: var(--surface-2);
    color: var(--ink);
  }
  /* wie .panel in QuickMenu.svelte, nur am linken Rand unter dem X */
  .panel {
    position: absolute;
    top: calc(100% + 6px);
    left: 0;
    z-index: 40;
    width: min(300px, calc(100vw - 24px));
    padding: 12px 12px 12px;
    border-radius: 18px;
    border: 1px solid var(--line);
    background: var(--surface);
    box-shadow: 0 10px 30px rgb(0 0 0 / 0.18);
    /* wächst aus dem X heraus und schrumpft dorthin zurück */
    transform-origin: 24px -6px;
  }
  .panel:focus {
    outline: none;
  }
  .title {
    margin: 2px 2px 6px;
    font-weight: 650;
  }
  .text {
    margin: 0 2px 12px;
    font-size: 0.9rem;
    line-height: 1.35;
    color: var(--muted);
  }
  .actions {
    display: flex;
    gap: 8px;
  }
  .actions > * {
    flex: 1;
    padding: 0 10px;
  }
</style>

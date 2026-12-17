<script lang="ts">
  // Aufklapp-Auswahl auf der Seite „Schreiben“: was „Üben starten“ übt, die Zeichen aus den Lektionen oder Meine Decks
  // (lib/zeichen/settings.ts). Zu jeder Möglichkeit eine kurze Angabe darunter (wie viele Wörter, welche Decks).
  // Schließt bei einem Tipp daneben und mit Esc.
  import Icon from '../Icon.svelte'
  import { SNAPPY, enter, leave } from '../../lib/motion'
  import type { PracticeSource } from '../../lib/zeichen/types'

  let {
    value,
    details,
    onchange,
  }: { value: PracticeSource; details: Record<PracticeSource, string>; onchange: (s: PracticeSource) => void } = $props()

  const OPTIONS: { id: PracticeSource; label: string }[] = [
    { id: 'lessons', label: 'Aus deinen Lektionen' },
    { id: 'own', label: 'Meine Decks' },
  ]

  let open = $state(false)
  let root = $state<HTMLElement | null>(null)
  const current = $derived(OPTIONS.find((o) => o.id === value) ?? OPTIONS[0])

  function choose(id: PracticeSource) {
    open = false
    if (id !== value) onchange(id)
  }

  function outside(e: PointerEvent) {
    if (open && root && !root.contains(e.target as Node)) open = false
  }

  function onKey(e: KeyboardEvent) {
    if (open && e.key === 'Escape') {
      e.preventDefault()
      e.stopPropagation()
      open = false
    }
  }
</script>

<svelte:window onpointerdown={outside} onkeydown={onKey} />

<div class="picker" bind:this={root}>
  <button
    class="trigger"
    aria-haspopup="menu"
    aria-expanded={open}
    aria-label="Was du übst: {current.label}"
    onclick={() => (open = !open)}
  >
    <span class="label">{current.label}</span>
    <span class="chev" class:up={open} aria-hidden="true"><Icon name="chevron" size={18} stroke={2.4} /></span>
  </button>
  {#if open}
    <div class="menu" role="menu" aria-label="Was du übst" in:enter={{ y: -6, scale: 0.9, spring: SNAPPY }} out:leave={{ y: -4, scale: 0.95 }}>
      {#each OPTIONS as o (o.id)}
        <button class="option" role="menuitemradio" aria-checked={o.id === value} onclick={() => choose(o.id)}>
          <span class="grow">
            <span class="block name">{o.label}</span>
            <span class="block muted small">{details[o.id]}</span>
          </span>
          {#if o.id === value}<span class="check" aria-hidden="true"><Icon name="check" size={20} /></span>{/if}
        </button>
      {/each}
    </div>
  {/if}
</div>

<style>
  .picker {
    position: relative;
  }
  .trigger {
    display: inline-flex;
    align-items: center;
    gap: 6px;
    min-height: 44px;
    max-width: 100%;
    padding: 0 12px 0 14px;
    border: 1px solid var(--line);
    border-radius: 12px;
    background: var(--surface-2);
    color: var(--ink);
    font: inherit;
    font-weight: 650;
    cursor: pointer;
    touch-action: manipulation;
    -webkit-tap-highlight-color: transparent;
  }
  .label {
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
  }
  .chev {
    display: inline-flex;
    transform: rotate(90deg);
    transition: transform var(--dur-snappy) var(--spring-snappy);
    color: var(--muted);
  }
  .chev.up {
    transform: rotate(-90deg);
  }
  .trigger:focus-visible,
  .option:focus-visible {
    outline: 2px solid var(--accent);
    outline-offset: 2px;
  }
  .menu {
    position: absolute;
    z-index: 4;
    top: calc(100% + 6px);
    left: 0;
    width: min(320px, calc(100vw - 64px));
    padding: 6px;
    border: 1px solid var(--line);
    border-radius: 14px;
    background: var(--surface);
    box-shadow: 0 10px 28px rgb(0 0 0 / 0.16);
    /* wächst aus dem Knopf heraus und schrumpft dorthin zurück */
    transform-origin: 40px -6px;
  }
  .option {
    display: flex;
    align-items: center;
    gap: 10px;
    width: 100%;
    min-height: 56px;
    padding: 8px 10px;
    border: none;
    border-radius: 10px;
    background: transparent;
    color: var(--ink);
    font: inherit;
    text-align: left;
    cursor: pointer;
  }
  .option[aria-checked='true'] {
    background: var(--surface-2);
  }
  .grow {
    flex: 1;
    min-width: 0;
  }
  .name {
    font-weight: 650;
  }
  .check {
    display: inline-flex;
    color: var(--accent);
  }
  @media (hover: hover) and (pointer: fine) {
    .option:hover {
      background: var(--surface-2);
    }
  }
</style>

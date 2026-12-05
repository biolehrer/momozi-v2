<script lang="ts">
  // Suchfeld mit einem kleinen x rechts im Feld, sobald etwas drinsteht: leert das Feld und lässt den Fokus darin, damit
  // man gleich das nächste Wort tippen kann (Wunsch des Nutzers vom 5.12.2026). Das eigene x des Browsers bei
  // type="search" ist ausgeblendet: Safari am iPhone zeigt keins, Chrome am Rechner sonst zwei.
  // Alle übrigen Merkmale (placeholder, oninput, aria-label …) gehen an das Eingabefeld; class an die Hülle.
  import type { HTMLInputAttributes } from 'svelte/elements'
  import Icon from './Icon.svelte'

  let {
    value = $bindable(''),
    input = $bindable(),
    onclear,
    class: cls = '',
    ...rest
  }: Omit<HTMLInputAttributes, 'value' | 'class' | 'type'> & {
    value?: string
    input?: HTMLInputElement
    /** nach dem Leeren, etwa um eine verzögerte Suche gleich mitzunehmen */
    onclear?: () => void
    class?: string
  } = $props()

  function clear() {
    value = ''
    onclear?.()
    input?.focus()
  }
</script>

<div class="search-field {cls}">
  <input bind:this={input} class="input" type="search" bind:value {...rest} />
  {#if value}
    <!-- mousedown abfangen: am Rechner bleibt der Fokus so im Feld; am Handy holt focus() die Tastatur zurück -->
    <button type="button" class="clear" aria-label="Suche leeren" title="Suche leeren" onmousedown={(e) => e.preventDefault()} onclick={clear}>
      <span class="dot"><Icon name="close" size={14} stroke={2.6} /></span>
    </button>
  {/if}
</div>

<style>
  .search-field {
    position: relative;
  }
  .search-field .input {
    padding-right: 48px;
  }
  .search-field .input::-webkit-search-cancel-button {
    -webkit-appearance: none;
    appearance: none;
    display: none;
  }
  /* Tippfläche 44 px, sichtbar nur ein kleiner grauer Kreis mit x wie in iOS */
  .clear {
    position: absolute;
    top: 50%;
    right: 4px;
    transform: translateY(-50%);
    width: 44px;
    height: 44px;
    display: flex;
    align-items: center;
    justify-content: center;
    padding: 0;
    border: none;
    background: none;
    color: var(--surface);
    cursor: pointer;
    touch-action: manipulation;
  }
  .dot {
    width: 22px;
    height: 22px;
    border-radius: 50%;
    display: flex;
    align-items: center;
    justify-content: center;
    background: var(--muted);
  }
  .clear:focus-visible {
    outline: none;
  }
  .clear:focus-visible .dot {
    outline: 2px solid var(--accent);
    outline-offset: 2px;
  }
</style>

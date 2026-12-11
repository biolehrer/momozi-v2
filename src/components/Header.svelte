<script lang="ts">
  import type { Snippet } from 'svelte'
  import Icon from './Icon.svelte'
  import { back } from '../lib/router.svelte'

  let {
    title,
    backTo,
    actions,
  }: {
    title: string
    /** Rückfall-Adresse; wenn gesetzt, wird ein Zurück-Button gezeigt */
    backTo?: string
    actions?: Snippet
  } = $props()
</script>

<header class="header">
  <div class="inner">
    {#if backTo !== undefined}
      <button class="icon-btn" onclick={() => back(backTo)} aria-label="Zurück">
        <Icon name="back" />
      </button>
    {/if}
    <h1 class="title ellipsis" class:with-back={backTo !== undefined}>{title}</h1>
    {#if actions}<div class="actions">{@render actions()}</div>{/if}
  </div>
</header>

<style>
  .header {
    position: sticky;
    top: 0;
    z-index: 6;
    background: var(--bg);
    padding-top: var(--safe-top);
  }
  /* am Handy so breit wie die Spalte, auf großen Bildschirmen am Rand der Fläche (--head-col, app.css) */
  .inner {
    max-width: var(--head-col);
    margin: 0 auto;
    min-height: var(--header-h);
    display: flex;
    align-items: center;
    gap: 4px;
    padding: 4px calc(8px + var(--head-pad)) 4px calc(16px + var(--head-pad));
  }
  .title {
    flex: 1;
    font-size: 1.35rem;
  }
  .title.with-back {
    font-size: 1.2rem;
  }
  /* mit Knöpfen rechts (Lernen: HSK, Serie, XP) wächst der Titel mit der Schriftgröße (Optionen) nur bis 25 px, damit er
     am Handy neben ihnen ganz bleibt */
  .inner:has(.actions) .title:not(.with-back) {
    font-size: min(1.35rem, 25px);
  }
  .inner:has(.icon-btn:first-child) {
    padding-left: calc(4px + var(--head-pad));
  }
  .actions {
    display: flex;
    gap: 2px;
  }
</style>

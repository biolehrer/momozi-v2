<script lang="ts">
  // Kopfzeile im Bereich „Pinyin üben“ wie unter „Zeichen üben“: Zurück zu „Üben“, in der Mitte die Reiter als schlichte
  // Schrift mit einem kleinen Punkt dazwischen (Lernen · Tabelle), gewählter Reiter im Akzentrot. Die Tab-Leiste unten
  // bleibt sichtbar. Ein Wechsel ersetzt den Eintrag im Verlauf, damit „Zurück“ direkt zu „Üben“ führt.
  // Auch für „Töne“ (Lernen · Übersicht, views/tones/ToneArea.svelte): andere Reiter über `tabs` und `label`.
  import Icon from '../Icon.svelte'
  import { back, route } from '../../lib/router.svelte'
  import { switchTab } from '../../lib/zeichen/slide'

  const PINYIN_TABS = [
    { path: '/pinyin', label: 'Lernen' },
    { path: '/pinyin/tabelle', label: 'Tabelle' },
  ] as const

  let { tabs = PINYIN_TABS, label = 'Pinyin üben' }: { tabs?: readonly { path: string; label: string }[]; label?: string } = $props()
</script>

<header class="header pinyin-head">
  <div class="inner">
    <div class="side">
      <button class="icon-btn" onclick={() => back('/ueben')} aria-label="Zurück zu Üben">
        <Icon name="back" />
      </button>
    </div>
    <nav class="tabs" aria-label={label}>
      {#each tabs as t, i (t.path)}
        {#if i > 0}<span class="sep" aria-hidden="true"></span>{/if}
        <button
          class="tab"
          class:current={route.path === t.path}
          aria-current={route.path === t.path ? 'page' : undefined}
          onclick={() => switchTab(t.path, route.path)}>{t.label}</button
        >
      {/each}
    </nav>
    <div class="side"></div>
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
  /* Reiter in der Mitte, links Zurück: zwei gleich breite Seiten halten sie mittig */
  .inner {
    max-width: var(--col);
    margin: 0 auto;
    min-height: var(--header-h);
    display: grid;
    grid-template-columns: 1fr auto 1fr;
    align-items: center;
    gap: 2px;
    padding: 4px;
  }
  .side {
    display: flex;
    align-items: center;
    min-width: 0;
  }
  .tabs {
    min-width: 0;
    display: flex;
    align-items: center;
    justify-content: center;
  }
  .tab {
    flex-shrink: 0;
    min-height: 40px;
    padding: 0 12px;
    border: none;
    border-radius: 12px;
    background: transparent;
    color: var(--muted);
    font-size: 1.12rem;
    font-weight: 600;
    cursor: pointer;
    touch-action: manipulation;
    -webkit-tap-highlight-color: transparent;
  }
  .tab.current {
    color: var(--accent);
    background: var(--accent-soft);
    font-weight: 750;
  }
  .tab:focus-visible {
    outline: 2px solid var(--accent);
    outline-offset: -2px;
  }
  .sep {
    flex-shrink: 0;
    width: 4px;
    height: 4px;
    margin: 0 2px;
    border-radius: 50%;
    background: var(--muted);
    opacity: 0.55;
  }
  @media (hover: hover) and (pointer: fine) {
    .tab:not(.current):hover {
      color: var(--ink);
    }
  }
</style>

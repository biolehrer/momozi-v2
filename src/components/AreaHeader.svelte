<script lang="ts">
  // Eine Kopfzeile für alle Bereiche unter „Üben“ (Pinyin, Töne, Zeichen üben, Grammatik), damit jeder gleich aussieht
  // (wer einen Bereich kennt, kennt alle). Oben Zurück zu „Üben“, der Name des Bereichs groß und rechts nur, wo nötig,
  // weitere Knöpfe (`actions`, etwa Lupe und Zahnrad unter „Zeichen üben“). Darunter die Reiter in der Mitte (sie
  // wechseln den Inhalt, der auch in der Mitte steht), der gewählte im Akzentrot. Auf großen Bildschirmen steht die
  // Kopfzeile am Rand der Fläche, nicht über der Spalte (--head-col, app.css). Die Höhe beider Zeilen steht in `--area-head-h` (app.css), für Seiten, die bis an
  // die Tab-Leiste reichen.
  import type { Snippet } from 'svelte'
  import Icon from './Icon.svelte'
  import { glideTabs } from '../lib/glide'
  import { back, route } from '../lib/router.svelte'

  let {
    title,
    tabs = [],
    onTab,
    actions,
    backTo = '/ueben',
    backLabel = 'Üben',
  }: {
    title: string
    /** wohin Zurück führt, wenn es keinen Verlauf gibt (Bausteine liegen in „Zeichen üben“, nicht direkt unter „Üben“) */
    backTo?: string
    backLabel?: string
    tabs?: readonly { path: string; label: string }[]
    /** Wechsel zu einem Reiter (Folienwechsel, lib/zeichen/slide.ts) */
    onTab?: (path: string) => void
    actions?: Snippet
  } = $props()
</script>

<header class="header area-head" class:with-tabs={tabs.length > 0}>
  <div class="inner">
    <div class="row">
      <button class="icon-btn" onclick={() => back(backTo)} aria-label="Zurück zu {backLabel}">
        <Icon name="back" />
      </button>
      <h1 class="title ellipsis">{title}</h1>
      {#if actions}<div class="actions">{@render actions()}</div>{/if}
    </div>
    {#if tabs.length}
      <nav class="tabs" aria-label={title} {@attach glideTabs}>
        {#each tabs as t (t.path)}
          <button
            class="tab"
            class:current={route.path === t.path}
            aria-current={route.path === t.path ? 'page' : undefined}
            onclick={() => (route.path === t.path ? undefined : onTab?.(t.path))}>{t.label}</button
          >
        {/each}
      </nav>
    {/if}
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
  .inner {
    max-width: var(--head-col);
    margin: 0 auto;
    padding: 4px calc(8px + var(--head-pad)) 4px calc(4px + var(--head-pad));
  }
  .row {
    min-height: calc(var(--header-h) - 8px);
    display: flex;
    align-items: center;
    gap: 4px;
  }
  .title {
    flex: 1;
    min-width: 0;
    margin: 0;
    font-size: 1.35rem;
  }
  .actions {
    display: flex;
    gap: 2px;
  }
  /* Reiter mittig unter der Kopfzeile; passen sie nicht, lassen sie sich wischen */
  .tabs {
    --unpicked: var(--muted);
    display: flex;
    gap: 4px;
    width: fit-content;
    max-width: 100%;
    /* Luft rundum, damit der Tropfen beim Anheben, Überlaufen und Wabbeln nicht an der Kante der Rollfläche
       abgeschnitten wird (overflow-x schneidet auch oben und unten); die negativen Ränder heben sie im Satz wieder auf */
    margin: -10px auto -6px;
    padding: 10px 24px;
    overflow-x: auto;
    scrollbar-width: none;
  }
  .tab {
    flex-shrink: 0;
    min-height: 36px;
    padding: 0 12px;
    border: none;
    border-radius: 999px;
    background: transparent;
    color: var(--muted);
    font: inherit;
    font-size: 0.98rem;
    font-weight: 650;
    cursor: pointer;
    touch-action: manipulation;
    -webkit-tap-highlight-color: transparent;
  }
  /* gewählt nur in der Farbe, gleich fett, damit die Reiter beim Wechsel nicht springen; die Pille dahinter gleitet
     (lib/glide.ts) und folgt beim Wischen dem Finger, bis sie steht, markiert sich der Reiter selbst */
  .tab.current {
    color: var(--accent);
    background: var(--accent-soft);
    transition: color var(--dur-snappy) ease;
  }
  .tabs:global(.glides) .tab.current {
    background: transparent;
  }
  .tabs > :global(.seg-glide) {
    box-shadow: var(--mark-edge, none);
  }
  .tab:focus-visible {
    outline: 2px solid var(--accent);
    outline-offset: -2px;
  }
  @media (hover: hover) and (pointer: fine) {
    .tab:not(.current):hover {
      color: var(--ink);
    }
  }
</style>

<script lang="ts">
  // Hauptnavigation – je nach Bildschirm:
  //  Handy (< 700 px): schwebende Leiste unten mit runden Ecken
  //  Tablet hochkant (≥ 700 px): schmale Icon-Leiste links
  //  Tablet quer / PC (≥ 1100 px): Seitenleiste links mit Namen
  import Icon from './Icon.svelte'
  import Logo from './Logo.svelte'
  import { goTab, route } from '../lib/router.svelte'
  import { streak } from '../lib/streak.svelte'

  const tabs = [
    { path: '/', label: 'Lernen', icon: 'flag' },
    { path: '/ueben', label: 'Üben', icon: 'cap' },
    { path: '/einstellungen', label: 'Optionen', icon: 'settings' },
  ] as const

  function isCurrent(path: string) {
    // die Versuchsseite der Sprechprüfung (#/sprechen) liegt bei den Test-Schaltern der Optionen
    if (path === '/einstellungen') return ['/einstellungen', '/speicher', '/lizenzen', '/lehrplan', '/sprechen'].includes(route.path)
    // Töne, Grammatik, „Zeichen üben“, „Pinyin“ und die Clips mit allen Unterseiten (#/toene/…, #/zeichen/…, #/pinyin/…,
    // #/clips/…) gehören zu „Üben“
    if (path === '/ueben')
      return (
        ['/ueben', '/grammatik', '/toene-ueben'].includes(route.path) ||
        ['/zeichen', '/pinyin', '/toene', '/clips'].some((p) => route.path === p || route.path.startsWith(p + '/'))
      )
    return route.path === path
  }
</script>

<nav class="tabbar" aria-label="Hauptnavigation">
  <div class="brand" aria-hidden="true">
    <Logo size={44} />
    <span class="name">Momozì 2</span>
  </div>
  <div class="inner">
    {#each tabs as t (t.path)}
      <button
        class="tab"
        class:current={isCurrent(t.path)}
        data-tab={t.path}
        aria-current={isCurrent(t.path) ? 'page' : undefined}
        onclick={() => goTab(t.path)}
      >
        <span class="icon-wrap">
          <Icon name={t.icon} size={24} />
          <!-- kurz vor Mitternacht, Serie läuft, heute noch nicht geübt (lib/streak.svelte.ts) -->
          {#if t.path === '/' && streak.warn && route.path !== '/'}<span class="dot" aria-label="Heute noch nicht geübt"></span>{/if}
        </span>
        <span>{t.label}</span>
      </button>
    {/each}
  </div>
</nav>

<style>
  /* Handy (< 700 px): schwebende Leiste mit runden Ecken, etwas Abstand zu den Rändern, aber über die ganze Breite,
     leicht durchscheinend; der aktuelle Tab in der Akzentfarbe (Rot) mit kleiner Pille hinter dem Symbol */
  .tabbar {
    position: fixed;
    z-index: 10;
  }
  .brand {
    display: none;
  }
  .inner {
    max-width: 560px;
    margin: 0 auto;
    display: flex;
  }
  .icon-wrap {
    position: relative;
    display: inline-flex;
    padding: 3px 16px;
    border-radius: 999px;
  }
  .tab.current .icon-wrap {
    background: var(--accent-soft);
  }
  .icon-wrap .dot {
    position: absolute;
    top: 1px;
    right: 12px;
    width: 9px;
    height: 9px;
    border-radius: 50%;
    background: var(--bad);
    border: 2px solid var(--surface);
  }
  .tab {
    flex: 1;
    border: none;
    background: transparent;
    display: flex;
    flex-direction: column;
    align-items: center;
    justify-content: center;
    gap: 3px;
    font-size: 0.75rem;
    font-weight: 600;
    color: var(--muted);
    cursor: pointer;
    touch-action: manipulation;
  }
  .tab.current {
    color: var(--accent);
    font-weight: 750;
  }
  .tab:focus-visible {
    outline: 2px solid var(--accent);
    outline-offset: -2px;
  }
  /* Handy (Gegenstück zur Rail-Bedingung unten, siehe app.css „Bildschirmgrößen“) */
  @media (max-width: 699px) and (orientation: portrait), (max-width: 559px), (max-width: 699px) and (min-height: 501px) {
    .tabbar {
      left: calc(12px + var(--safe-left));
      right: calc(12px + var(--safe-right));
      bottom: var(--tabbar-gap);
      border-radius: 24px;
      border: 1px solid var(--tabbar-line);
      background: var(--tabbar-bg);
      box-shadow: var(--tabbar-shadow);
      -webkit-backdrop-filter: blur(18px) saturate(1.5);
      backdrop-filter: blur(18px) saturate(1.5);
    }
    /* Höhe samt Rand genau --tabbar-h (Seiten und Fenster rechnen damit, app.css) */
    .inner {
      height: calc(var(--tabbar-h) - 2px);
      padding: 0 4px;
    }
    .tab {
      border-radius: 20px;
    }
    /* Ist ein kleines Fenster offen (die Lektion im Pfad), liegt die Leiste über dem abgedunkelten Grund und bleibt
       bedienbar (components/Popup.svelte) */
    :global(html:has(.backdrop.sheet)) .tabbar {
      z-index: 42;
    }
  }
  /* ---------- Rail: schmale Leiste links ---------- */
  @media (min-width: 700px), (orientation: landscape) and (min-width: 560px) and (max-height: 500px) {
    .tabbar {
      top: 0;
      bottom: 0;
      left: 0;
      width: var(--nav-w);
      background: var(--surface);
      border-right: 1px solid var(--line);
      padding: calc(var(--safe-top) + 16px) 0 calc(var(--safe-bottom) + 16px) var(--safe-left);
      display: flex;
      flex-direction: column;
      gap: 20px;
    }
    .brand {
      display: flex;
      justify-content: center;
    }
    .name {
      display: none;
    }
    .inner {
      flex-direction: column;
      max-width: none;
      margin: 0;
      padding: 0 10px;
      gap: 6px;
    }
    .tab {
      flex: none;
      height: 64px;
      border-radius: 14px;
      gap: 4px;
    }
    .tab.current {
      background: var(--accent-soft);
    }
    .icon-wrap {
      padding: 0;
    }
    .tab.current .icon-wrap {
      background: none;
    }
    .icon-wrap .dot {
      top: -2px;
      right: -4px;
    }
  }

  /* ---------- Seitenleiste mit Namen ---------- */
  @media (min-width: 1100px) {
    .tabbar {
      gap: 24px;
    }
    .brand {
      justify-content: flex-start;
      align-items: center;
      gap: 12px;
      padding: 0 20px;
    }
    .name {
      display: block;
      font-size: 1.2rem;
      font-weight: 750;
    }
    .inner {
      padding: 0 12px;
      gap: 4px;
    }
    .tab {
      height: 48px;
      flex-direction: row;
      justify-content: flex-start;
      gap: 14px;
      padding: 0 14px;
      border-radius: 12px;
      font-size: 1rem;
      color: var(--ink);
    }
    .tab :global(svg) {
      color: var(--muted);
    }
    .tab.current,
    .tab.current :global(svg) {
      color: var(--accent);
    }
  }

  @media (hover: hover) and (pointer: fine) {
    .tab:not(.current):hover {
      background: var(--surface-2);
    }
  }
</style>

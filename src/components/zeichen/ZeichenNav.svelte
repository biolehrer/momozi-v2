<script lang="ts">
  // Kopfzeile im Bereich „Zeichen üben“: Zurück zu „Üben“, die Reiter als schlichte Schrift mit einem kleinen Punkt
  // dazwischen (Zeichnen · Decks), rechts die Lupe für die Wortsuche (#/zeichen/woerter) und das Zahnrad für die
  // Einstellungen der Übung (neue Wörter am Tag, Abfragearten). Nach der Lupe hat das Suchfeld gleich den Fokus. Die
  // Tab-Leiste unten bleibt sichtbar. Ein Wechsel zwischen Reitern und Suche ersetzt den Eintrag im Verlauf, damit
  // „Zurück“ direkt zu „Üben“ führt.
  import Icon from '../Icon.svelte'
  import Popup from '../Popup.svelte'
  import { holdFocus } from '../../lib/focus-bridge'
  import { back, go, route } from '../../lib/router.svelte'
  import { switchTab } from '../../lib/zeichen/slide'
  import { setNewPerDay, setQuizType, zeichen } from '../../lib/zeichen/state.svelte'
  import { QUIZ_HINT, QUIZ_LABEL, QUIZ_TYPES, type QuizType } from '../../lib/zeichen/types'

  const TABS = [
    { path: '/zeichen', label: 'Zeichnen' },
    { path: '/zeichen/decks', label: 'Decks' },
  ] as const
  const SEARCH = '/zeichen/woerter'


  let settings = $state(false)

  /** Reiter wie ein Folienwechsel (lib/zeichen/slide.ts), die Suche gewöhnlich */
  function open(path: string) {
    if (route.path === path) return
    if (path === SEARCH) {
      // das Suchfeld bekommt gleich den Fokus, am Handy mit Tastatur (lib/focus-bridge.ts)
      holdFocus()
      go(path, { replace: true })
    } else switchTab(path, route.path)
  }

  async function toggleType(t: QuizType, input: HTMLInputElement) {
    await setQuizType(t, input.checked)
    // die letzte eingeschaltete Abfrageart bleibt an
    input.checked = zeichen.settings.types[t]
  }
</script>

<header class="header zeichen-head">
  <div class="inner">
    <div class="side">
      <button class="icon-btn" onclick={() => back('/ueben')} aria-label="Zurück zu Üben">
        <Icon name="back" />
      </button>
    </div>
    <nav class="tabs" aria-label="Zeichen üben">
      {#each TABS as t, i (t.path)}
        {#if i > 0}<span class="sep" aria-hidden="true"></span>{/if}
        <button
          class="tab"
          class:current={route.path === t.path}
          aria-current={route.path === t.path ? 'page' : undefined}
          onclick={() => open(t.path)}>{t.label}</button
        >
      {/each}
    </nav>
    <div class="side end">
      <button
        class="icon-btn search"
        class:current={route.path === SEARCH}
        aria-label="Suche"
        title="Wörter suchen"
        aria-current={route.path === SEARCH ? 'page' : undefined}
        onclick={() => open(SEARCH)}
      >
        <Icon name="search" />
      </button>
      <button class="icon-btn" aria-label="Einstellungen für Zeichen üben" onclick={() => (settings = true)}>
        <Icon name="gear" />
      </button>
    </div>
  </div>
</header>

{#if settings}
  <Popup title="Zeichen üben" onclose={() => (settings = false)}>
    <div class="row new">
      <span class="grow">
        <span class="block">Neue Wörter am Tag</span>
        <span class="muted small block">Lektionen und Meine Decks zusammen</span>
      </span>
      <div class="stepper">
        <button
          class="icon-btn"
          aria-label="Weniger"
          disabled={zeichen.settings.newPerDay <= 0}
          onclick={() => setNewPerDay(zeichen.settings.newPerDay - 1)}>−</button
        >
        <span class="value" aria-live="polite">{zeichen.settings.newPerDay}</span>
        <button
          class="icon-btn"
          aria-label="Mehr"
          disabled={zeichen.settings.newPerDay >= 50}
          onclick={() => setNewPerDay(zeichen.settings.newPerDay + 1)}><Icon name="plus" size={20} /></button
        >
      </div>
    </div>

    <p class="section-title">Abfragearten</p>
    <div class="list">
      {#each QUIZ_TYPES as t (t)}
        <label class="list-item">
          <span class="grow">
            <span class="block">{QUIZ_LABEL[t]}</span>
            <span class="muted small block">{QUIZ_HINT[t]}</span>
          </span>
          <input type="checkbox" class="switch" checked={zeichen.settings.types[t]} onchange={(e) => toggleType(t, e.currentTarget)} />
        </label>
      {/each}
    </div>
    <p class="muted small note">Jede Abfrageart hat ihren eigenen Lernstand. Ausgeschaltete kommen nicht mehr dran, bis du sie wieder einschaltest.</p>
  </Popup>
{/if}

<style>
  .header {
    position: sticky;
    top: 0;
    z-index: 6;
    background: var(--bg);
    padding-top: var(--safe-top);
  }
  /* Reiter in der Mitte, links Zurück, rechts Lupe und Zahnrad: zwei gleich breite Seiten halten sie mittig. Wird es
     eng (große Schrift am schmalen Handy), behält jede Seite mindestens den Platz ihrer Knöpfe, statt dass die Reiter
     darüberlaufen */
  .inner {
    max-width: var(--col);
    margin: 0 auto;
    min-height: var(--header-h);
    display: grid;
    grid-template-columns: minmax(max-content, 1fr) auto minmax(max-content, 1fr);
    align-items: center;
    gap: 2px;
    padding: 4px;
  }
  .side {
    display: flex;
    align-items: center;
    gap: 2px;
    min-width: 0;
  }
  .side.end {
    justify-content: flex-end;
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
    /* wächst mit der Schriftgröße (Optionen) nur bis 21 px, damit beide Reiter neben die Knöpfe passen */
    font-size: min(1.12rem, 21px);
    font-weight: 600;
    cursor: pointer;
    touch-action: manipulation;
    -webkit-tap-highlight-color: transparent;
  }
  /* gewählter Reiter im Akzentrot der App, wie der gewählte Punkt der Tab-Leiste unten */
  .tab.current {
    color: var(--accent);
    background: var(--accent-soft);
    font-weight: 750;
  }
  .tab:focus-visible {
    outline: 2px solid var(--accent);
    outline-offset: -2px;
  }
  /* kleiner Punkt als Trenner */
  .sep {
    flex-shrink: 0;
    width: 4px;
    height: 4px;
    margin: 0 2px;
    border-radius: 50%;
    background: var(--muted);
    opacity: 0.55;
  }
  /* Suche geöffnet: Lupe hervorgehoben wie ein gewählter Reiter */
  .search.current {
    background: var(--accent-soft);
    color: var(--accent);
  }
  .new {
    padding: 6px 0 2px;
  }
  .grow {
    flex: 1;
    min-width: 0;
  }
  .stepper {
    display: flex;
    align-items: center;
    gap: 4px;
    border: 1px solid var(--line);
    border-radius: 14px;
    font-size: 1.3rem;
  }
  .stepper .icon-btn:disabled {
    opacity: 0.3;
    cursor: default;
  }
  .value {
    min-width: 2ch;
    text-align: center;
    font-size: 1.1rem;
    font-weight: 700;
    font-variant-numeric: tabular-nums;
  }
  .note {
    margin: 10px 4px 0;
  }
  @media (hover: hover) and (pointer: fine) {
    .tab:not(.current):hover {
      color: var(--ink);
    }
  }
</style>

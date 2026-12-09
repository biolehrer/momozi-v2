<script lang="ts">
  // Kopfzeile im Bereich „Zeichen üben“, wie in allen Bereichen unter „Üben“ (components/AreaHeader.svelte): Zurück,
  // Titel, darunter die Reiter (Schreiben, Decks, ab HSK 2 Bausteine), rechts die Lupe für die Wortsuche (#/zeichen/woerter) und das Zahnrad für die
  // Einstellungen der Übung (neue Wörter am Tag, Abfragearten). Nach der Lupe hat das Suchfeld gleich den Fokus. Die
  // Tab-Leiste unten bleibt sichtbar. Ein Wechsel zwischen Reitern und Suche ersetzt den Eintrag im Verlauf, damit
  // „Zurück“ direkt zu „Üben“ führt.
  import AreaHeader from '../AreaHeader.svelte'
  import Icon from '../Icon.svelte'
  import Popup from '../Popup.svelte'
  import { holdFocus } from '../../lib/focus-bridge'
  import { go, route } from '../../lib/router.svelte'
  import { switchTab } from '../../lib/zeichen/slide'
  import { reachedBausteine, setNewPerDay, setQuizType, zeichen } from '../../lib/zeichen/state.svelte'
  import { QUIZ_HINT, QUIZ_LABEL, QUIZ_TYPES, type QuizType } from '../../lib/zeichen/types'

  const BASE_TABS = [
    { path: '/zeichen', label: 'Schreiben' },
    { path: '/zeichen/decks', label: 'Decks' },
  ]
  /** Bausteine erst, wenn man HSK 2 erreicht hat (lib/zeichen/state.svelte.ts) */
  const TABS = $derived(reachedBausteine().length ? [...BASE_TABS, { path: '/zeichen/bausteine', label: 'Bausteine' }] : BASE_TABS)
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

<AreaHeader title="Zeichen üben" tabs={TABS} onTab={open}>
  {#snippet actions()}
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
  {/snippet}
</AreaHeader>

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
</style>

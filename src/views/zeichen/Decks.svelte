<script lang="ts">
  // Reiter „Decks“ (#/zeichen/decks), aus Momozì. Automatisch: die Schreibwörter der abgeschlossenen Lektionen (übt
  // „Üben starten“ unter „Lektionen“) und alle markierten Wörter (⚑, nur einzeln). Dazu die eigenen Decks (Wörter aus
  // der Suche) und die HSK-Listen 1–6. Ihr Schalter nimmt ein Deck unter „Meine Decks“ auf, zum gezielten Lernen; von
  // sich aus ist keins eingeschaltet. Jedes Deck lässt sich auch einzeln üben.
  import Icon from '../../components/Icon.svelte'
  import KeyboardSheet from '../../components/KeyboardSheet.svelte'
  import ZeichenNav from '../../components/zeichen/ZeichenNav.svelte'
  import { go } from '../../lib/router.svelte'
  import { flaggedWords } from '../../lib/zeichen/marks.svelte'
  import {
    createDeck,
    FLAGGED,
    hskSets,
    isActive,
    lessonWords,
    LESSONS,
    saveDeck,
    setActive,
    zeichen,
  } from '../../lib/zeichen/state.svelte'

  let creating = $state(false)
  let name = $state('')
  const flagged = $derived(flaggedWords().length)
  const fromLessons = $derived(lessonWords().length)

  const count = (n: number) => `${n} ${n === 1 ? 'Wort' : 'Wörter'}`

  async function create(e: SubmitEvent) {
    e.preventDefault()
    const n = name.trim()
    if (!n) return
    const d = createDeck(n)
    await saveDeck(d)
    await setActive(d.id, true)
    creating = false
    name = ''
    // direkt zur Wortauswahl; „Zurück“ führt dann ins neue Deck
    go(`/zeichen/deck?id=${d.id}`)
    go(`/zeichen/auswahl?deck=${d.id}`)
  }
</script>

<ZeichenNav />

<div class="page">
  <p class="section-title first">Automatisch</p>
  <div class="list cols">
    <div class="list-item">
      <button class="grow open with-chevron" onclick={() => go(`/zeichen/deck?id=${LESSONS}`)}>
        <span class="grow">
          <span class="block"><strong>Aus deinen Lektionen</strong> <span class="muted small">· {count(fromLessons)}</span></span>
          <span class="muted small block">Die Zeichen zum Schreiben aus den abgeschlossenen Lektionen, unter „Lektionen“ geübt</span>
        </span>
        <Icon name="chevron" size={18} />
      </button>
    </div>
    {#if flagged}
      <div class="list-item">
        <button class="grow open" onclick={() => go(`/zeichen/deck?id=${FLAGGED}`)}>
          <span class="block">
            <span class="flag-icon"><Icon name="flag" size={18} /></span>
            <strong>Markiert</strong> <span class="muted small">· {count(flagged)}</span>
          </span>
          <span class="muted small block">Alle Wörter mit ⚑, einzeln zu üben</span>
        </button>
      </div>
    {/if}
  </div>

  <p class="section-title">Eigene Decks</p>
  <div class="list cols">
    {#each zeichen.decks as d (d.id)}
      <div class="list-item">
        <button class="grow open" onclick={() => go(`/zeichen/deck?id=${d.id}`)}>
          <span class="block"><strong>{d.name}</strong> <span class="muted small">· {count(d.words.length)}</span></span>
        </button>
        <input
          type="checkbox"
          class="switch"
          aria-label="{d.name} unter Meine Decks üben"
          checked={isActive(d.id)}
          onchange={(e) => setActive(d.id, e.currentTarget.checked)}
        />
      </div>
    {:else}
      <div class="list-item muted">Noch keine eigenen Decks.</div>
    {/each}
  </div>

  <p class="section-title">HSK-Listen</p>
  <div class="list cols">
    {#each hskSets() as s (s.id)}
      <div class="list-item">
        <button class="grow open" onclick={() => go(`/zeichen/deck?id=${s.id}`)}>
          <span class="block"><strong>{s.name}</strong> <span class="muted small">· {count(s.count)}</span></span>
        </button>
        <input
          type="checkbox"
          class="switch"
          aria-label="{s.name} unter Meine Decks üben"
          checked={isActive(s.id)}
          onchange={(e) => setActive(s.id, e.currentTarget.checked)}
        />
      </div>
    {/each}
  </div>
  <p class="muted small hint">
    Eingeschaltete Decks übst du unter „Meine Decks“ auf der Seite „Zeichnen“. Jedes Deck lässt sich auch einzeln üben.
  </p>

</div>

<div class="dock">
  <div class="dock-inner">
    <button class="btn primary" onclick={() => (creating = true)}><Icon name="plus" /> Neues Deck</button>
  </div>
</div>

{#if creating}
  <!-- am Handy und iPad über der Tastatur, am Computer mittig (KeyboardSheet) -->
  <KeyboardSheet label="Neues Deck" onclose={() => (creating = false)}>
    <form class="stack" onsubmit={create}>
      <div class="field">
        <label for="deck-name">Name des neuen Decks</label>
        <!-- svelte-ignore a11y_autofocus -->
        <input id="deck-name" class="input" bind:value={name} placeholder="z. B. Kursstunde 3" autofocus maxlength="60" />
      </div>
      <div class="row">
        <button type="button" class="btn" onclick={() => (creating = false)}>Abbrechen</button>
        <button type="submit" class="btn primary spacer" disabled={!name.trim()}>Anlegen</button>
      </div>
    </form>
  </KeyboardSheet>
{/if}

<style>
  .first {
    margin-top: 8px;
  }
  .flag-icon {
    color: var(--accent);
    vertical-align: -3px;
    margin-right: 4px;
  }
  .flag-icon :global(svg) {
    fill: currentColor;
  }
  .open {
    border: none;
    background: transparent;
    text-align: left;
    padding: 4px 0;
    cursor: pointer;
    color: inherit;
    font: inherit;
  }
  .with-chevron {
    display: flex;
    align-items: center;
    gap: 12px;
  }
  .with-chevron .grow {
    flex: 1;
    min-width: 0;
  }
  .hint {
    margin: 8px 4px 16px;
  }
</style>

<script lang="ts">
  // Reiter „Decks“ (#/zeichen/decks), aus Momozì: welche Wörter in die tägliche Übung kommen. Automatisch: die
  // Schreibwörter der abgeschlossenen Lektionen und alle markierten Wörter (⚑, nicht Teil der täglichen Übung). Dazu die
  // eigenen Decks (Wörter aus dem Reiter „Wörter“) und die HSK-Listen 1–6. Der Schalter nimmt ein Deck in die tägliche
  // Übung auf; jedes Deck lässt sich auch einzeln üben.
  import Icon from '../../components/Icon.svelte'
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

<div class="page" class:no-dock={creating}>
  <p class="section-title first">Automatisch</p>
  <div class="list cols">
    <div class="list-item">
      <button class="grow open" onclick={() => go(`/zeichen/deck?id=${LESSONS}`)}>
        <span class="block"><strong>Aus deinen Lektionen</strong> <span class="muted small">· {count(fromLessons)}</span></span>
        <span class="muted small block">Die Zeichen zum Schreiben aus den abgeschlossenen Lektionen</span>
      </button>
      <input
        type="checkbox"
        class="switch"
        aria-label="Aus deinen Lektionen in die tägliche Übung aufnehmen"
        checked={isActive(LESSONS)}
        onchange={(e) => setActive(LESSONS, e.currentTarget.checked)}
      />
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
          aria-label="{d.name} in die tägliche Übung aufnehmen"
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
          aria-label="{s.name} in die tägliche Übung aufnehmen"
          checked={isActive(s.id)}
          onchange={(e) => setActive(s.id, e.currentTarget.checked)}
        />
      </div>
    {/each}
  </div>
  <p class="muted small hint">Der Schalter legt fest, ob ein Deck in die tägliche Übung kommt. Üben lässt sich jedes Deck auch einzeln.</p>

  {#if creating}
    <form class="card stack fade-in" onsubmit={create}>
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
  {/if}
</div>

{#if !creating}
  <div class="dock">
    <div class="dock-inner">
      <button class="btn primary" onclick={() => (creating = true)}><Icon name="plus" /> Neues Deck</button>
    </div>
  </div>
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
  .hint {
    margin: 8px 4px 16px;
  }
</style>

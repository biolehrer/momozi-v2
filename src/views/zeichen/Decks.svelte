<script lang="ts">
  // Reiter „Decks“ (#/zeichen/decks), aus Momozì. Automatisch: alle neuen Wörter der geschafften Lektionen und Teile (übt
  // „Üben starten“ unter „Aus deinen Lektionen“) und alle markierten Wörter (⚑, nur einzeln). Dazu die eigenen Decks (Wörter aus
  // der Suche) und die HSK-Listen 1–6. Ihr Schalter nimmt ein Deck unter „Meine Decks“ auf, zum gezielten Lernen; von
  // sich aus ist keins eingeschaltet. Jedes Deck lässt sich auch einzeln üben.
  // „Deck einfügen“: einen Link, den Freunde geteilt haben (lib/zeichen/deck-share.ts), hier einfügen; nötig vor allem in
  // der Home-Bildschirm-App auf iPhone/iPad, weil Links dort in Safari aufgehen. Öffnet die Vorschau #/zeichen/geteilt.
  import Icon from '../../components/Icon.svelte'
  import KeyboardSheet from '../../components/KeyboardSheet.svelte'
  import ZeichenNav from '../../components/zeichen/ZeichenNav.svelte'
  import { go } from '../../lib/router.svelte'
  import { findShareParam, SHARE_PATH } from '../../lib/zeichen/deck-share'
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
  let pasting = $state(false)
  let pasted = $state('')
  let pasteError = $state('')
  const canRead = typeof navigator !== 'undefined' && !!navigator.clipboard?.readText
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

  function openPaste() {
    pasted = ''
    pasteError = ''
    pasting = true
  }

  function openShared(text: string): boolean {
    const d = findShareParam(text)
    if (!d) {
      pasteError = text.trim() ? 'Darin steht kein Link zu einem Deck. Kopiere den ganzen Link aus der Nachricht.' : ''
      return false
    }
    pasting = false
    go(`${SHARE_PATH}?d=${d}`)
    return true
  }

  function submitPaste(e: SubmitEvent) {
    e.preventDefault()
    openShared(pasted)
  }

  async function fromClipboard() {
    try {
      const text = await navigator.clipboard.readText()
      pasted = text.trim()
      if (!openShared(text) && !pasted) pasteError = 'Die Zwischenablage ist leer.'
    } catch {
      pasteError = 'Kein Zugriff auf die Zwischenablage. Füge den Link von Hand ins Feld ein.'
    }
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
          <span class="muted small block">Alle neuen Wörter deiner geschafften Lektionen und Teile, ohne Namen</span>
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

  <!-- vor den Schaltern, nicht darunter: dort liegt am Handy die Leiste mit „Deck einfügen“ und „Neues Deck“ -->
  <p class="muted small hint">
    Eingeschaltete Decks übst du unter „Meine Decks“ auf der Seite „Schreiben“. Jedes Deck lässt sich auch einzeln üben.
  </p>

  <p class="section-title">Eigene Decks</p>
  <div class="list cols">
    {#each zeichen.decks as d (d.id)}
      <div class="list-item">
        <button class="grow open" onclick={() => go(`/zeichen/deck?id=${d.id}`)}>
          <span class="block"><strong>{d.name}</strong> <span class="muted small">· {count(d.words.length)}</span></span>
        </button>
        <input
          type="checkbox"
          switch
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
          switch
          class="switch"
          aria-label="{s.name} unter Meine Decks üben"
          checked={isActive(s.id)}
          onchange={(e) => setActive(s.id, e.currentTarget.checked)}
        />
      </div>
    {/each}
  </div>

</div>

<div class="dock">
  <div class="dock-inner">
    <button class="btn" onclick={openPaste}><Icon name="download" /> Deck einfügen</button>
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

{#if pasting}
  <KeyboardSheet label="Deck einfügen" onclose={() => (pasting = false)}>
    <form class="stack" onsubmit={submitPaste}>
      <div class="field">
        <label for="deck-link">Link zu einem geteilten Deck</label>
        <!-- svelte-ignore a11y_autofocus -->
        <input
          id="deck-link"
          class="input"
          bind:value={pasted}
          oninput={() => (pasteError = '')}
          placeholder="Link aus der Nachricht hier einfügen"
          inputmode="url"
          autocomplete="off"
          autocapitalize="off"
          spellcheck="false"
          autofocus
        />
        {#if pasteError}<p class="paste-error small">{pasteError}</p>{:else}<p class="muted small paste-hint">
            Den Link schicken dir Freunde über das Teilen-Symbol oben rechts in ihrem Deck.
          </p>{/if}
      </div>
      <div class="row">
        {#if canRead}
          <button type="button" class="btn" onclick={fromClipboard}><Icon name="clipboard" size={18} /> Einfügen</button>
        {:else}
          <button type="button" class="btn" onclick={() => (pasting = false)}>Abbrechen</button>
        {/if}
        <button type="submit" class="btn primary spacer" disabled={!pasted.trim()}>Öffnen</button>
      </div>
    </form>
  </KeyboardSheet>
{/if}

<style>
  .paste-hint {
    margin: 6px 0 0;
  }
  .paste-error {
    color: var(--bad);
    margin: 6px 0 0;
  }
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

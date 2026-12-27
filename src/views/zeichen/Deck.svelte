<script lang="ts">
  // Ein Deck (#/zeichen/deck?id=…), aus Momozì: seine Wörter, ob es unter „Meine Decks“ dran kommt, es einzeln üben. Eigene
  // Decks lassen sich umbenennen und löschen und bekommen über „Wörter hinzufügen“ neue Wörter (#/zeichen/auswahl).
  // Teilen (Symbol oben rechts): Das Deck geht als Link über das Teilen-Menü des Geräts an Freunde (lib/zeichen/deck-share.ts);
  // ohne Teilen-Menü zeigt ein Fenster den Link zum Kopieren.
  // Wörter aus dem Wörterbuch sind auch hier als „ungeprüft“ gekennzeichnet.
  import Hanzi from '../../components/Hanzi.svelte'
  import Header from '../../components/Header.svelte'
  import Icon from '../../components/Icon.svelte'
  import KeyboardSheet from '../../components/KeyboardSheet.svelte'
  import Pinyin from '../../components/Pinyin.svelte'
  import Popup from '../../components/Popup.svelte'
  import SearchField from '../../components/SearchField.svelte'
  import { searchKey } from '../../lib/pinyin/pinyin'
  import { back, go, route } from '../../lib/router.svelte'
  import { wordKey, type Word } from '../../lib/types'
  import { deckLink, deckText, encodeDeck } from '../../lib/zeichen/deck-share'
  import { isFlagged, isHidden } from '../../lib/zeichen/marks.svelte'
  import type { Overview } from '../../lib/zeichen/plan'
  import { introducedKeys, overview } from '../../lib/zeichen/srs'
  import {
    deckName,
    FLAGGED,
    hskSets,
    isActive,
    isReviewedWord,
    LESSONS,
    removeDeck,
    saveDeck,
    setActive,
    wordsOfDeck,
    zeichen,
  } from '../../lib/zeichen/state.svelte'

  const PAGE = 150
  const id = route.query.get('id') ?? ''
  const set = hskSets().find((s) => s.id === id)
  const custom = $derived(zeichen.decks.find((d) => d.id === id))
  const exists = $derived(!!custom || !!set || id === LESSONS || id === FLAGGED)

  let words = $state.raw<Word[] | null>(null)
  let known = $state(new Set<string>())
  let deckOv = $state<Overview | null>(null)
  let filter = $state('')
  let limit = $state(PAGE)
  let renaming = $state(false)
  let newName = $state('')
  let confirmDelete = $state(false)
  /** Link zum Teilen, vorab gebaut: Safari teilt nur direkt aus dem Tippen heraus */
  let link = $state('')
  let linkOpen = $state(false)
  let copied = $state(false)

  // Wörter, Lernstand und Überblick; neu, sobald sich das Deck ändert (eigene Decks, Markierungen, abgeschlossene
  // Lektionen: wordsOfDeck liest sie, bevor es wartet)
  $effect(() => {
    let stale = false
    void Promise.all([wordsOfDeck(id), introducedKeys(), overview(id)]).then(([w, k, o]) => {
      if (stale) return
      words = w
      known = k
      deckOv = o
    })
    return () => (stale = true)
  })

  $effect(() => {
    link = ''
    if (!custom?.words.length) return
    let stale = false
    const text = deckText(custom.name, custom.words, isReviewedWord)
    void encodeDeck(text).then((d) => {
      if (!stale) link = deckLink(location.href, d)
    })
    return () => (stale = true)
  })

  async function share() {
    if (!custom || !link) return
    const n = custom.words.length
    if (navigator.share) {
      try {
        await navigator.share({
          title: `Deck „${custom.name}“`,
          text: `„${custom.name}“: ${n} ${n === 1 ? 'Wort' : 'Wörter'} zum Zeichenüben in Momozì 2. Link öffnen oder in der App unter Zeichen üben → Decks → „Deck einfügen“ einfügen:`,
          url: link,
        })
        return
      } catch (e) {
        if ((e as Error).name === 'AbortError') return
      }
    }
    linkOpen = true
  }

  async function copyLink() {
    try {
      await navigator.clipboard.writeText(link)
      copied = true
      setTimeout(() => (copied = false), 2000)
    } catch {
      /* ohne Zwischenablage: Der Link steht im Feld */
    }
  }

  const title = $derived(exists ? deckName(id) : 'Deck')
  const shown = $derived.by(() => {
    const list = words ?? []
    const q = filter.trim().toLowerCase()
    if (!q) return list
    const pk = searchKey(q)
    return list.filter((w) => w.s.includes(q) || w.m.toLowerCase().includes(q) || (pk && searchKey(w.n).startsWith(pk)))
  })
  const learnedCount = $derived((words ?? []).filter((w) => known.has(wordKey(w))).length)
  const todo = $derived(deckOv ? deckOv.due + deckOv.newToday : 0)

  async function rename(e: SubmitEvent) {
    e.preventDefault()
    if (!custom || !newName.trim()) return
    await saveDeck({ ...custom, name: newName.trim() })
    renaming = false
  }

  async function del() {
    if (!custom) return
    confirmDelete = false
    await removeDeck(custom.id)
    back('/zeichen/decks')
  }

  function openWord(w: Word) {
    go(`/zeichen/wort?deck=${encodeURIComponent(id)}&k=${encodeURIComponent(wordKey(w))}`)
  }
</script>

<Header {title} backTo="/zeichen/decks">
  {#snippet actions()}
    {#if custom}
      <button
        class="icon-btn"
        aria-label="Umbenennen"
        onclick={() => {
          newName = custom.name
          renaming = true
        }}><Icon name="edit" /></button
      >
      <button class="icon-btn" aria-label="Deck löschen" onclick={() => (confirmDelete = true)}><Icon name="trash" /></button>
      <button class="icon-btn" aria-label="Deck mit Freunden teilen" disabled={!link} onclick={share}><Icon name="share" /></button>
    {/if}
  {/snippet}
</Header>

<div class="page" class:no-dock={!custom}>
  {#if !exists}
    <p>Dieses Deck gibt es nicht (mehr).</p>
  {:else}

    <div class="card stack">
      {#if id === LESSONS}
        <div class="muted small">
          Alle neuen Wörter aus deinen Lektionen, in der Reihenfolge des Lernpfads. Mit jedem geschafften Teil kommen seine neuen
          dazu. Namen wie 丽娜 übst du in den Lektionen.
        </div>
      {:else if id === FLAGGED}
        <div class="muted small">
          Alle Wörter, die du beim Üben oder auf der Wortseite mit ⚑ markiert hast. „Üben“ nimmt hier alle auf einmal dran, auch wenn
          sie noch nicht fällig sind.
        </div>
      {:else if set}
        <div class="muted small">Die geprüfte Wortliste {set.name}.</div>
      {/if}
      <div>{(words ?? []).length} {(words ?? []).length === 1 ? 'Wort' : 'Wörter'} · {learnedCount} gelernt</div>
      {#if id !== FLAGGED && id !== LESSONS}
        <label class="row">
          <span class="spacer">
            <span class="block">Unter „Meine Decks“ üben</span>
            <span class="muted small block">Gilt für „Üben starten“ unter „Schreiben“</span>
          </span>
          <input type="checkbox" switch class="switch" checked={isActive(id)} onchange={(e) => setActive(id, e.currentTarget.checked)} />
        </label>
      {/if}
      {#if words?.length}
        <button class="btn primary block" disabled={!deckOv || todo === 0} onclick={() => go(`/zeichen/ueben?deck=${encodeURIComponent(id)}`)}>
          {#if !deckOv}
            Dieses Deck üben
          {:else if todo === 0}
            Gerade nichts zu üben
          {:else if id === FLAGGED}
            Markierte üben · {todo} {todo === 1 ? 'Karte' : 'Karten'}
          {:else}
            Dieses Deck üben · {deckOv.due} fällig, {deckOv.newToday} neu
          {/if}
        </button>
      {/if}
    </div>

    {#if (words?.length ?? 0) > 12}
      <div class="filter">
        <SearchField placeholder="Filtern: Zeichen, Pinyin, Deutsch" bind:value={filter} aria-label="Wörter filtern" />
      </div>
    {/if}

    {#if words === null}
      <p class="muted loading">Lädt …</p>
    {:else if words.length}
      <div class="list words cols three">
        {#each shown.slice(0, limit) as w (wordKey(w))}
          <button class="list-item" class:hidden-word={isHidden(w)} onclick={() => openWord(w)}>
            <span class="zh chars" lang="zh-Hans"><Hanzi s={w.s} n={w.n} /></span>
            <span class="grow">
              <span class="pinyin"><Pinyin dict s={w.s} n={w.n} /></span>
              <span class="muted small ellipsis meaning">{w.m}</span>
            </span>
            {#if !isReviewedWord(w)}<span class="badge dict">ungeprüft</span>{/if}
            {#if isHidden(w)}<span class="badge">ausgeblendet</span>{:else if isFlagged(w)}<span class="flag-mark" title="markiert"
                ><Icon name="flag" size={16} /></span
              >{/if}
            {#if known.has(wordKey(w))}<span class="dot" title="gelernt"></span>{/if}
          </button>
        {/each}
      </div>
      {#if shown.length > limit}
        <button class="btn block more" onclick={() => (limit += PAGE)}>Mehr anzeigen ({shown.length - limit} weitere)</button>
      {/if}
    {:else}
      <div class="card empty">
        {#if id === FLAGGED}
          <p>Noch keine markierten Wörter.</p>
          <p class="muted small">Markiere schwierige Wörter beim Üben oben mit ⚑ oder auf der Wortseite.</p>
        {:else if id === LESSONS}
          <p>Noch keine Wörter.</p>
          <p class="muted small">Sobald du im Lernpfad einen Teil einer Lektion schaffst, kommen seine neuen Wörter zum Schreiben hierher.</p>
        {:else}
          <p>Noch keine Wörter in diesem Deck.</p>
          <p class="muted small">Über „Wörter hinzufügen“ Wörter suchen und ankreuzen oder die Vokabelliste aus dem Kurs einfügen.</p>
        {/if}
      </div>
    {/if}
  {/if}
</div>

{#if custom}
  <div class="dock">
    <div class="dock-inner">
      <button class="btn" class:primary={!custom.words.length} onclick={() => go(`/zeichen/auswahl?deck=${encodeURIComponent(id)}`)}>
        <Icon name="plus" /> Wörter hinzufügen
      </button>
    </div>
  </div>
{/if}

{#if renaming && custom}
  <!-- am Handy und iPad über der Tastatur, am Computer mittig (KeyboardSheet) -->
  <KeyboardSheet label="Deck umbenennen" onclose={() => (renaming = false)}>
    <form class="stack" onsubmit={rename}>
      <div class="field">
        <label for="rename">Neuer Name</label>
        <!-- svelte-ignore a11y_autofocus -->
        <input id="rename" class="input" bind:value={newName} maxlength="60" autofocus />
      </div>
      <div class="row">
        <button type="button" class="btn" onclick={() => (renaming = false)}>Abbrechen</button>
        <button type="submit" class="btn primary spacer" disabled={!newName.trim()}>Speichern</button>
      </div>
    </form>
  </KeyboardSheet>
{/if}

{#if linkOpen && custom}
  <Popup title="Deck teilen" onclose={() => (linkOpen = false)}>
    <p class="confirm">Schick diesen Link an deine Freunde. Wer ihn öffnet, sieht „{custom.name}“ und kann das Deck übernehmen.</p>
    <!-- svelte-ignore a11y_autofocus -->
    <input class="input link" readonly value={link} aria-label="Link zum Deck" onfocus={(e) => e.currentTarget.select()} autofocus />
    <div class="row">
      <button class="btn" onclick={() => (linkOpen = false)}>Schließen</button>
      <button class="btn primary spacer" onclick={copyLink}><Icon name="clipboard" size={18} /> {copied ? 'Kopiert' : 'Link kopieren'}</button>
    </div>
  </Popup>
{/if}

{#if confirmDelete && custom}
  <Popup title="Deck löschen?" onclose={() => (confirmDelete = false)}>
    <p class="confirm">„{custom.name}“ wird gelöscht. Der Lernstand der Wörter bleibt erhalten.</p>
    <div class="row">
      <button class="btn" onclick={() => (confirmDelete = false)}>Abbrechen</button>
      <button class="btn bad spacer" onclick={del}>Löschen</button>
    </div>
  </Popup>
{/if}

<style>
  .flag-mark {
    color: var(--accent);
    display: inline-flex;
  }
  .flag-mark :global(svg) {
    fill: currentColor;
  }
  .hidden-word {
    opacity: 0.55;
  }
  .filter {
    margin: 14px 0 10px;
  }
  .words {
    margin-top: 14px;
  }
  .filter + .words {
    margin-top: 0;
  }
  .chars {
    font-size: 1.7rem;
    min-width: 2.2em;
    white-space: nowrap;
  }
  .grow {
    display: flex;
    flex-direction: column;
  }
  .pinyin {
    font-weight: 600;
  }
  .meaning {
    display: block;
  }
  .dot {
    width: 10px;
    height: 10px;
    border-radius: 50%;
    flex-shrink: 0;
    background: var(--good);
  }
  .more {
    margin-top: 12px;
  }
  .loading {
    margin-top: 16px;
  }
  .empty {
    margin-top: 14px;
  }
  .empty p {
    margin: 0 0 6px;
  }
  .confirm {
    margin: 0 0 16px;
  }
  .link {
    width: 100%;
    margin-bottom: 16px;
    font-size: 0.85rem;
  }
</style>

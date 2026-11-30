<script module lang="ts">
  import type { DictEntry } from '../../lib/types'
  import { dictEntries, groupBySimp, type LibItem, type SearchEntry } from '../../lib/zeichen/search'

  /** Stand der Suche je Ansicht, damit „Zurück“ aus einem geöffneten Wort an dieselbe Stelle führt (gilt bis zum Neuladen) */
  interface Memory {
    query: string
    filter: string
    withDict: boolean
    select: boolean
    limit: number
    target: string
    selected: [string, LibItem][]
    scrollY: number
  }
  const memory = new Map<string, Memory>()

  /** geprüfte Wörter und Wörterbuch im Suchformat, einmal je Sitzung berechnet */
  let reviewedCache: { items: LibItem[]; entries: SearchEntry<LibItem>[] } | null = null
  let dictCache: { entries: SearchEntry[]; bySimp: Map<string, SearchEntry[]> } | null = null
  let dictLoad: Promise<void> | null = null

  function prepareDict(rows: DictEntry[]) {
    const entries = dictEntries(rows)
    dictCache = { entries, bySimp: groupBySimp(entries, (e) => e.s) }
  }
</script>

<script lang="ts">
  // Wortsuche (Lupe oben, #/zeichen/woerter) und „Wörter hinzufügen“ eines Decks (#/zeichen/auswahl?deck=…), aus der
  // Suche von Momozì. Durchsucht die geprüften Wörter (HSK 1–6 und Zusatzwörter) nach Zeichen, Pinyin oder Deutsch, auf Wunsch
  // auch das Wörterbuch (HanDeDict): dessen Treffer stehen getrennt darunter und sind als „ungeprüft“ gekennzeichnet.
  // Antippen öffnet das Wort. Mit „Auswählen“ mehrere ankreuzen und in ein eigenes Deck legen, oder eine Vokabelliste
  // einfügen: Die App sucht die Wörter heraus und kreuzt sie an. Suche und Zerlegung: lib/zeichen/search.ts.
  import { onMount, tick } from 'svelte'
  import { SvelteMap } from 'svelte/reactivity'
  import Hanzi from '../../components/Hanzi.svelte'
  import Header from '../../components/Header.svelte'
  import Icon from '../../components/Icon.svelte'
  import Pinyin from '../../components/Pinyin.svelte'
  import WordSpeak from '../../components/zeichen/WordSpeak.svelte'
  import ZeichenNav from '../../components/zeichen/ZeichenNav.svelte'
  import { course } from '../../lib/course.svelte'
  import { loadDict } from '../../lib/data'
  import { back, go, route } from '../../lib/router.svelte'
  import { wordKey } from '../../lib/types'
  import { levelBadge, reviewedWords } from '../../lib/words'
  import { isFlagged, isHidden } from '../../lib/zeichen/marks.svelte'
  import { itemEntries, itemFromDict, matchTokens, search, tokenize, type PasteEntry } from '../../lib/zeichen/search'
  import { createDeck, saveDeck, zeichen } from '../../lib/zeichen/state.svelte'

  const PAGE = 80
  const fromDeck = route.path === '/zeichen/auswahl' ? (route.query.get('deck') ?? '') : null
  const context = fromDeck !== null ? `auswahl:${fromDeck}` : 'woerter'
  const prev = memory.get(context)

  if (!reviewedCache) {
    const data = course.data!
    const items = reviewedWords(data.words, data.wordLevel, data.path).map(
      (h): LibItem => ({ key: wordKey(h.w), word: h.w, source: levelBadge(h.level) }),
    )
    reviewedCache = { items, entries: itemEntries(items) }
  }
  const reviewed = reviewedCache

  /** Abzeichen der Herkunft als Filter: HSK 1 … HSK 6, dann die Zusatzwörter */
  const sources = [...new Set(reviewed.items.map((i) => i.source!))].sort(
    (a, b) => (a === 'Zusatzwort' ? 1 : 0) - (b === 'Zusatzwort' ? 1 : 0) || a.localeCompare(b, 'de', { numeric: true }),
  )

  let target = $state(
    fromDeck ?? (prev && zeichen.decks.some((d) => d.id === prev.target) ? prev.target : (zeichen.decks[0]?.id ?? '')),
  )
  let query = $state(prev?.query ?? '')
  let q = $state(prev?.query.trim() ?? '')
  /** 'all' | 'selected' | Abzeichen der Herkunft */
  let filter = $state(prev?.filter ?? 'all')
  /** auch im Wörterbuch suchen; sonst nur in den geprüften Wörtern */
  let withDict = $state(prev?.withDict ?? false)
  /** Auswählen: Antippen kreuzt an, statt das Wort zu öffnen. Aus einem Deck heraus von Anfang an. */
  let select = $state(prev?.select ?? fromDeck !== null)
  let limit = $state(prev?.limit ?? PAGE)
  let dictReady = $state(!!dictCache)
  let dictLoading = $state(false)
  let dictError = $state('')
  let pasteOpen = $state(false)
  let pasteText = $state('')
  let paste = $state<PasteEntry[] | null>(null)
  let message = $state('')
  let timer: ReturnType<typeof setTimeout> | undefined

  const selected = new SvelteMap<string, LibItem>(prev?.selected)

  const targetDeck = $derived(zeichen.decks.find((d) => d.id === target))
  const inDeck = $derived(new Set(targetDeck?.words.map(wordKey) ?? []))

  onMount(() => {
    if (withDict && query.trim()) void ensureDict()
    // zurück aus einem geöffneten Wort: an dieselbe Stelle der Liste
    if (prev?.scrollY) void tick().then(() => requestAnimationFrame(() => window.scrollTo(0, prev.scrollY)))
    return () => clearTimeout(timer)
  })

  /** Höhe der Bildschirmtastatur (iOS verkleinert das Layout nicht), damit das Fenster darüber bleibt */
  let keyboard = $state(0)
  $effect(() => {
    const vv = window.visualViewport
    if (!pasteOpen || !vv) return
    const update = () => (keyboard = Math.max(0, window.innerHeight - vv.height - vv.offsetTop))
    update()
    vv.addEventListener('resize', update)
    vv.addEventListener('scroll', update)
    return () => {
      vv.removeEventListener('resize', update)
      vv.removeEventListener('scroll', update)
      keyboard = 0
    }
  })

  function remember() {
    memory.set(context, {
      query,
      filter,
      withDict,
      select,
      limit,
      target,
      selected: [...selected.entries()],
      scrollY: window.scrollY,
    })
  }

  function setSelect(on: boolean) {
    select = on
    if (!on && filter === 'selected') setFilter('all')
    message = ''
  }

  /** Wort öffnen: Strichfolge, selbst zeichnen, Bedeutungen, zu einem Deck hinzufügen */
  function openItem(it: LibItem) {
    remember()
    const params = new URLSearchParams({ k: it.key })
    // Wörter aus dem Wörterbuch stehen in keiner Liste der App und kommen deshalb ganz mit
    if (!it.source) params.set('w', JSON.stringify(it.word))
    if (fromDeck !== null) {
      params.set('deck', fromDeck)
      params.set('from', 'auswahl')
    } else if (target) params.set('ziel', target)
    go(`/zeichen/wort?${params}`)
  }

  async function ensureDict() {
    if (dictCache) return
    dictLoading = true
    dictError = ''
    try {
      dictLoad ??= loadDict().then(prepareDict)
      await dictLoad
      dictReady = true
    } catch {
      dictLoad = null
      dictError = 'Das Wörterbuch konnte nicht geladen werden. Besteht eine Internetverbindung?'
    } finally {
      dictLoading = false
    }
  }

  function onInput() {
    clearTimeout(timer)
    timer = setTimeout(() => {
      q = query.trim()
      limit = PAGE
    }, 160)
    if (query.trim() && withDict) void ensureDict()
  }

  function setFilter(f: string) {
    filter = f
    limit = PAGE
  }

  function setWithDict(on: boolean) {
    withDict = on
    limit = PAGE
    // query statt q: q wird erst kurz nach dem Tippen gesetzt
    if (on && query.trim()) void ensureDict()
  }

  const reviewedKeys = new Set(reviewed.items.map((i) => i.key))

  /** Treffer getrennt nach Herkunft: geprüfte Wörter (bzw. die Auswahl) zuerst, das Wörterbuch nur mit Schalter */
  const found = $derived.by((): { main: LibItem[]; dict: LibItem[] } => {
    if (filter === 'selected') return { main: [...selected.values()], dict: [] }
    const pool = filter === 'all' ? reviewed.entries : reviewed.entries.filter((e) => e.item!.source === filter)
    if (!q) return { main: pool.map((e) => e.item!), dict: [] }
    const main = search(pool, q, 200).map((e) => e.item!)
    const fromDict =
      withDict && dictReady && dictCache
        ? search(dictCache.entries, q, 60)
            .map(itemFromDict)
            .filter((i) => !reviewedKeys.has(i.key))
        : []
    return { main, dict: fromDict }
  })
  const total = $derived(found.main.length + found.dict.length)
  const shownMain = $derived(found.main.slice(0, limit))
  const shownDict = $derived(found.dict.slice(0, Math.max(0, limit - found.main.length)))

  function toggle(it: LibItem) {
    if (selected.has(it.key)) selected.delete(it.key)
    else selected.set(it.key, it)
    message = ''
  }

  async function runPaste() {
    await ensureDict()
    const reviewedBy = groupBySimp(reviewed.items, (i) => i.word.s)
    const dictBy = dictCache?.bySimp ?? new Map<string, SearchEntry[]>()
    const tokens = tokenize(
      pasteText,
      (s) => reviewedBy.has(s) || dictBy.has(s),
      (s) => reviewedBy.has(s),
    )
    paste = matchTokens(tokens, reviewedBy, dictBy)
    for (const p of paste) {
      const only = p.options.length === 1 ? p.options[0] : null
      if (only && !inDeck.has(only.key)) selected.set(only.key, only)
    }
    pasteOpen = false
    pasteText = ''
    message = ''
    select = true
    setFilter('selected')
  }

  /** Bei mehreren Lesungen genau eine auswählen */
  function pick(p: PasteEntry, o: LibItem) {
    for (const other of p.options) if (other.key !== o.key) selected.delete(other.key)
    toggle(o)
  }

  async function addSelected() {
    let deck = targetDeck
    if (!deck) {
      // nicht eingeschaltet: unter „Meine Decks“ landet nur, was man selbst einschaltet
      deck = createDeck('Mein Deck')
      target = deck.id
    }
    const existing = new Set(deck.words.map(wordKey))
    const fresh = [...selected.values()].map((i) => i.word).filter((w) => !existing.has(wordKey(w)))
    await saveDeck({ ...deck, words: [...deck.words, ...fresh] })
    selected.clear()
    paste = null
    memory.delete(context)
    if (fromDeck !== null) {
      back(`/zeichen/deck?id=${encodeURIComponent(fromDeck)}`)
    } else {
      message = `${fresh.length} ${fresh.length === 1 ? 'Wort' : 'Wörter'} zu „${deck.name}“ hinzugefügt.`
      filter = 'all'
      // zurück zum Stöbern: Antippen öffnet wieder das Wort
      select = false
    }
  }

  const chips = $derived([
    { id: 'all', label: 'Alle' },
    ...(select && selected.size ? [{ id: 'selected', label: `Auswahl (${selected.size})` }] : []),
    ...sources.map((s) => ({ id: s, label: s === 'Zusatzwort' ? 'Zusatzwörter' : s })),
  ])

  const pasteFound = $derived(paste?.filter((p) => p.options.length === 1).length ?? 0)
  const pasteChoose = $derived(paste?.filter((p) => p.options.length > 1) ?? [])
  const pasteMissing = $derived(paste?.filter((p) => p.options.length === 0) ?? [])
</script>

{#if fromDeck !== null}
  <Header
    title={selected.size ? `${selected.size} ausgewählt` : 'Wörter hinzufügen'}
    backTo="/zeichen/deck?id={encodeURIComponent(fromDeck)}"
  >
    {#snippet actions()}
      <button
        class="icon-btn"
        class:active={pasteOpen}
        aria-label="Vokabelliste einfügen"
        aria-expanded={pasteOpen}
        onclick={() => (pasteOpen = !pasteOpen)}
      >
        <Icon name="clipboard" />
      </button>
    {/snippet}
  </Header>
{:else}
  <ZeichenNav />
{/if}

<div class="page" class:no-dock={!(select && selected.size)}>
  <div class="stack">
    <input
      class="input"
      type="search"
      enterkeyhint="search"
      placeholder="Zeichen, Pinyin oder Deutsch"
      autocomplete="off"
      autocapitalize="none"
      spellcheck="false"
      bind:value={query}
      oninput={onInput}
      aria-label="Wörter suchen"
    />

    {#if fromDeck === null}
      <!-- Auswählen und Liste einfügen: klein unter dem Suchfeld, die Kopfzeile trägt schon die Reiter -->
      <div class="tools">
        <button class="tool" class:on={select} aria-pressed={select} onclick={() => setSelect(!select)}>
          <Icon name="check" size={16} stroke={2.5} />
          {select ? 'Auswählen beenden' : 'Auswählen'}
        </button>
        <button class="tool" class:on={pasteOpen} aria-expanded={pasteOpen} onclick={() => (pasteOpen = !pasteOpen)}>
          <Icon name="clipboard" size={16} />
          Liste einfügen
        </button>
      </div>
    {/if}

    <div class="chips" role="tablist" aria-label="Filter">
      {#each chips as c (c.id)}
        <button class="chip" role="tab" aria-selected={filter === c.id} onclick={() => setFilter(c.id)}>{c.label}</button>
      {/each}
    </div>

    {#if filter !== 'selected'}
      <label class="dict-switch">
        <span class="grow">
          <span class="block">Auch im Wörterbuch suchen</span>
          <span class="muted small block">rund 160.000 weitere Wörter, nicht von Hand geprüft</span>
        </span>
        <input type="checkbox" class="switch" checked={withDict} onchange={(e) => setWithDict(e.currentTarget.checked)} />
      </label>
    {/if}
  </div>

  {#if message}<div class="notice fade-in msg">{message}</div>{/if}

  {#if paste}
    <div class="card stack fade-in paste">
      <div class="row">
        <strong class="spacer">Aus deiner Liste</strong>
        <button class="icon-btn" aria-label="Schließen" onclick={() => (paste = null)}><Icon name="close" size={20} /></button>
      </div>
      <p class="small summary">
        {pasteFound} gefunden{#if pasteChoose.length}&nbsp;· {pasteChoose.length} mit mehreren Lesungen{/if}{#if pasteMissing.length}&nbsp;·
          {pasteMissing.length} nicht gefunden{/if}
      </p>
      {#each pasteChoose as p (p.token)}
        <div class="choose">
          <div><span class="zh tok" lang="zh-Hans">{p.token}</span> <span class="muted small">Welche Lesung ist gemeint?</span></div>
          <div class="options">
            {#each p.options as o (o.key)}
              <button class="opt" class:on={selected.has(o.key)} aria-pressed={selected.has(o.key)} onclick={() => pick(p, o)}>
                <span class="pinyin"><Pinyin n={o.word.n} /> {#if !o.source}<span class="badge dict">ungeprüft</span>{/if}</span>
                <span class="muted small ellipsis">{o.word.m}</span>
              </button>
            {/each}
          </div>
        </div>
      {/each}
      {#each pasteMissing as p (p.token)}
        <div class="row small">
          <span class="zh tok" lang="zh-Hans">{p.token}</span>
          <span class="spacer muted">nicht gefunden</span>
        </div>
      {/each}
    </div>
  {/if}

  {#snippet row(it: LibItem)}
    {@const isIn = select && inDeck.has(it.key)}
    {@const isSel = select && selected.has(it.key)}
    <div class="list-item item" class:sel={isSel} class:dict={!it.source}>
      <button class="pick" disabled={isIn} aria-pressed={select ? isSel : undefined} onclick={() => (select ? toggle(it) : openItem(it))}>
        {#if select}
          <span class="check" class:on={isSel} class:in={isIn} aria-hidden="true">
            {#if isSel || isIn}<Icon name="check" size={16} stroke={3} />{/if}
          </span>
        {/if}
        <span class="zh chars" lang="zh-Hans"><Hanzi s={it.word.s} n={it.word.n} /></span>
        <span class="info">
          <span class="top">
            <span class="pinyin"><Pinyin n={it.word.n} /></span>
            {#if it.source}<span class="badge">{it.source}</span>{:else}<span class="badge dict">ungeprüft</span>{/if}
            {#if isIn}<span class="badge good">im Deck</span>{/if}
            {#if isHidden(it.word)}<span class="badge">ausgeblendet</span>{:else if isFlagged(it.word)}<span class="badge accent"
                >⚑</span
              >{/if}
          </span>
          <span class="muted small meaning">{it.word.m}</span>
        </span>
      </button>
      <WordSpeak word={it.word} size="sm" />
    </div>
  {/snippet}

  {#if total}
    {#if shownMain.length}
      <div class="list results cols">
        {#each shownMain as it (it.key)}{@render row(it)}{/each}
      </div>
    {/if}
    {#if shownDict.length}
      <p class="dict-head">
        <span class="badge dict">Wörterbuch</span>
        <span>
          {found.main.length
            ? 'Weitere Treffer, Bedeutungen nicht von Hand geprüft'
            : 'Kein geprüftes Wort gefunden. Bedeutungen hier nicht von Hand geprüft'}
        </span>
      </p>
      <div class="list results cols dict-list">
        {#each shownDict as it (it.key)}{@render row(it)}{/each}
      </div>
    {/if}
    {#if total > limit}
      <button class="btn block more" onclick={() => (limit += PAGE)}>Mehr anzeigen ({total - limit} weitere)</button>
    {/if}
  {/if}

  {#if withDict && q && filter !== 'selected'}
    {#if dictLoading}
      <p class="muted small hint">Wörterbuch wird geladen …</p>
    {:else if dictError}
      <p class="error small hint">{dictError}</p>
    {/if}
  {/if}

  {#if q && !total && !dictLoading}
    <p class="muted hint">
      {#if withDict || filter === 'selected'}
        Nichts gefunden.
      {:else}
        In den geprüften Wörtern nichts gefunden. Mit „Auch im Wörterbuch suchen“ durchsuchst du alle Wörter.
      {/if}
    </p>
  {/if}
</div>

{#if select && selected.size}
  <div class="dock" class:with-target={fromDeck === null}>
    {#if fromDeck === null}
      <div class="dock-target small">
        {#if zeichen.decks.length > 1}
          <span class="muted">Hinzufügen zu</span>
          <select class="deck-select" bind:value={target} aria-label="Deck">
            {#each zeichen.decks as d (d.id)}<option value={d.id}>{d.name}</option>{/each}
          </select>
        {:else if targetDeck}
          <span class="muted">Hinzufügen zu „{targetDeck.name}“</span>
        {/if}
      </div>
    {/if}
    <div class="dock-inner">
      <button
        class="btn"
        onclick={() => {
          selected.clear()
          if (filter === 'selected') filter = 'all'
        }}>Leeren</button
      >
      <button class="btn primary grow2" onclick={addSelected}>
        <Icon name="plus" />
        {selected.size}
        {selected.size === 1 ? 'Wort' : 'Wörter'} hinzufügen
      </button>
    </div>
  </div>
{/if}

{#if pasteOpen}
  <!-- Antippen daneben schließt das Fenster; der Text bleibt bis „Abbrechen“ erhalten -->
  <div class="sheet-backdrop fade-in" aria-hidden="true" onclick={() => (pasteOpen = false)}></div>
  <div
    class="sheet card stack fade-in"
    class:over-keyboard={keyboard > 0}
    style:--kb="{keyboard}px"
    role="dialog"
    aria-label="Vokabelliste einfügen"
    tabindex="-1"
    onkeydown={(e) => e.key === 'Escape' && (pasteOpen = false)}
  >
    <label for="paste-text"><strong>Vokabelliste einfügen</strong></label>
    <!-- svelte-ignore a11y_autofocus -->
    <textarea id="paste-text" class="input area" bind:value={pasteText} autofocus placeholder={'z. B. 老师 学生 谢谢\noder ein Wort pro Zeile'}
    ></textarea>
    <p class="muted small">Pinyin, Übersetzungen oder Nummern dürfen mit drinstehen. Die App sucht sich die Schriftzeichen heraus.</p>
    <div class="row">
      <button
        class="btn"
        onclick={() => {
          pasteText = ''
          pasteOpen = false
        }}>Abbrechen</button
      >
      <button class="btn primary spacer" onclick={runPaste} disabled={!pasteText.trim() || dictLoading}>
        {dictLoading ? 'Lädt …' : 'Wörter finden'}
      </button>
    </div>
  </div>
{/if}

<style>
  .tools {
    display: flex;
    gap: 8px;
  }
  .tool {
    display: inline-flex;
    align-items: center;
    gap: 6px;
    min-height: 38px;
    padding: 0 12px;
    border-radius: 999px;
    border: 1px solid var(--line);
    background: transparent;
    color: var(--ink);
    font: inherit;
    font-size: 0.9rem;
    font-weight: 600;
    cursor: pointer;
    touch-action: manipulation;
  }
  .tool.on {
    background: var(--accent-soft);
    border-color: var(--accent-soft);
  }
  .chips {
    display: flex;
    gap: 8px;
    overflow-x: auto;
    padding-bottom: 2px;
    scrollbar-width: none;
  }
  .chip {
    flex-shrink: 0;
    min-height: 38px;
    padding: 0 14px;
    border-radius: 999px;
    border: 1px solid var(--line);
    background: var(--surface);
    color: var(--ink);
    font-weight: 600;
    font-size: 0.9rem;
    cursor: pointer;
  }
  .chip[aria-selected='true'] {
    background: var(--ink);
    color: var(--bg);
    border-color: var(--ink);
  }
  .msg,
  .paste {
    margin-top: 14px;
  }
  .area {
    min-height: 120px;
    padding: 12px 14px;
    resize: vertical;
    line-height: 1.5;
    font-family: inherit;
  }
  .summary {
    margin: 0;
  }
  .choose {
    border-top: 1px solid var(--line);
    padding-top: 10px;
  }
  .tok {
    font-size: 1.4rem;
  }
  .options {
    display: flex;
    flex-direction: column;
    gap: 6px;
    margin-top: 6px;
  }
  .opt {
    display: flex;
    flex-direction: column;
    align-items: flex-start;
    gap: 2px;
    text-align: left;
    padding: 8px 12px;
    border-radius: 12px;
    border: 1px solid var(--line);
    background: var(--surface);
    color: var(--ink);
    cursor: pointer;
    min-height: 48px;
    max-width: 100%;
  }
  .opt.on {
    border-color: var(--accent);
    background: var(--accent-soft);
  }
  .results {
    margin-top: 14px;
  }
  .item {
    padding: 4px 10px 4px 4px;
    gap: 6px;
  }
  /* Wörterbuch-Treffer: blau getönt mit Randstreifen, damit sie sich von den geprüften Wörtern abheben */
  .item.dict {
    background: var(--dict-soft);
    box-shadow: inset 4px 0 0 var(--dict);
  }
  .item.sel {
    background: var(--accent-soft);
  }
  .icon-btn.active {
    background: var(--surface-2);
  }
  .sheet-backdrop {
    position: fixed;
    inset: 0;
    background: rgb(20 16 12 / 0.38);
    z-index: 20;
  }
  .sheet {
    position: fixed;
    z-index: 21;
    left: calc(var(--nav-w) + 12px);
    right: 12px;
    bottom: calc(var(--tabbar-space) + 12px);
    max-width: 560px;
    margin: 0 auto;
    box-shadow: 0 12px 40px rgb(0 0 0 / 0.3);
  }
  /* Bildschirmtastatur offen: direkt über der Tastatur statt über der Tab-Leiste */
  .sheet.over-keyboard {
    bottom: calc(var(--kb) + 8px);
  }
  .dock.with-target {
    padding-top: 28px;
    background: linear-gradient(to top, var(--bg) 82%, transparent);
  }
  .dock-target {
    max-width: 560px;
    margin: 0 auto 8px;
    display: flex;
    align-items: center;
    justify-content: center;
    gap: 6px;
  }
  .deck-select {
    border: none;
    background: transparent;
    color: var(--ink);
    font: inherit;
    font-weight: 600;
    cursor: pointer;
  }
  .dict-switch {
    display: flex;
    align-items: center;
    gap: 12px;
    padding: 4px;
    cursor: pointer;
  }
  .dict-switch .grow {
    flex: 1;
    min-width: 0;
  }
  .dict-head {
    display: flex;
    align-items: center;
    flex-wrap: wrap;
    gap: 8px;
    margin: 20px 4px 0;
    font-size: 0.9rem;
    color: var(--muted);
  }
  .dict-list {
    margin-top: 8px;
  }
  .pick {
    flex: 1;
    min-width: 0;
    display: flex;
    align-items: center;
    gap: 10px;
    border: none;
    background: transparent;
    text-align: left;
    padding: 8px 6px;
    cursor: pointer;
    color: inherit;
    font: inherit;
  }
  .pick:disabled {
    cursor: default;
    opacity: 0.75;
  }
  .check {
    width: 26px;
    height: 26px;
    border-radius: 8px;
    border: 2px solid var(--line);
    display: flex;
    align-items: center;
    justify-content: center;
    flex-shrink: 0;
    color: var(--accent-ink);
  }
  .check.on {
    background: var(--accent);
    border-color: var(--accent);
  }
  .check.in {
    background: var(--good);
    border-color: var(--good);
    color: var(--bg);
  }
  .chars {
    font-size: 1.6rem;
    min-width: 1.8em;
    flex-shrink: 0;
    white-space: nowrap;
  }
  .info {
    display: flex;
    flex-direction: column;
    min-width: 0;
  }
  .top {
    display: flex;
    align-items: center;
    gap: 6px;
    flex-wrap: wrap;
  }
  .pinyin {
    font-weight: 600;
  }
  .meaning {
    display: -webkit-box;
    -webkit-line-clamp: 2;
    line-clamp: 2;
    -webkit-box-orient: vertical;
    overflow: hidden;
  }
  .more {
    margin-top: 12px;
  }
  .hint {
    margin-top: 16px;
  }
  .error {
    color: var(--bad);
  }
  .grow2 {
    flex: 2;
  }
  @media (hover: hover) and (pointer: fine) {
    .tool:not(.on):hover,
    .chip[aria-selected='false']:hover {
      background: var(--surface-2);
    }
  }
</style>

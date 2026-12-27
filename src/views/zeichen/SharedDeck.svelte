<script lang="ts">
  // Geteiltes Deck (#/zeichen/geteilt?d=…): Vorschau eines Decks, das jemand als Link geschickt hat (lib/zeichen/deck-share.ts),
  // und „Deck übernehmen“. Das legt ein neues eigenes Deck an und schaltet es unter „Meine Decks“ ein, wie „Neues Deck“.
  // Bedeutungen kommen aus den eigenen Daten; Wörter aus dem Wörterbuch bleiben als „ungeprüft“ gekennzeichnet.
  // In Safari auf iPhone/iPad, nicht als Home-Bildschirm-App: Hinweis, dass die Home-Bildschirm-App einen eigenen Speicher
  // hat und den Link dort unter Decks → „Deck einfügen“ braucht.
  import Hanzi from '../../components/Hanzi.svelte'
  import Header from '../../components/Header.svelte'
  import Icon from '../../components/Icon.svelte'
  import Pinyin from '../../components/Pinyin.svelte'
  import { course } from '../../lib/course.svelte'
  import { loadDict } from '../../lib/data'
  import { go, route } from '../../lib/router.svelte'
  import { wordKey, type Word } from '../../lib/types'
  import { decodeDeck, importName, needsDict, resolveDeck, sameDeck, type ResolvedDeck } from '../../lib/zeichen/deck-share'
  import { createDeck, saveDeck, setActive, zeichen } from '../../lib/zeichen/state.svelte'

  const PAGE = 150
  const d = route.query.get('d') ?? ''

  let phase = $state<'loading' | 'broken' | 'nodict' | 'ready'>('loading')
  let name = $state('')
  let deck = $state.raw<ResolvedDeck | null>(null)
  let limit = $state(PAGE)
  let saving = $state(false)

  async function load() {
    phase = 'loading'
    const shared = await decodeDeck(d)
    if (!shared) {
      phase = 'broken'
      return
    }
    name = shared.name
    const reviewed = course.data?.words ?? new Map<string, Word>()
    let dict = null
    if (needsDict(shared, reviewed)) {
      try {
        dict = await loadDict()
      } catch {
        phase = 'nodict'
        return
      }
    }
    deck = resolveDeck(shared, reviewed, dict)
    phase = 'ready'
  }
  void load()

  const have = $derived(deck ? zeichen.decks.find((x) => sameDeck(x, { name, words: deck!.words })) : undefined)

  async function take() {
    if (!deck || saving) return
    saving = true
    const own = createDeck(
      importName(
        name,
        zeichen.decks.map((x) => x.name),
      ),
    )
    own.words = deck.words
    await saveDeck(own)
    await setActive(own.id, true)
    go(`/zeichen/deck?id=${own.id}`, { replace: true })
  }

  /** Safari auf iPhone/iPad, nicht als Home-Bildschirm-App */
  const iosBrowser =
    typeof navigator !== 'undefined' &&
    (/iPhone|iPad|iPod/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1)) &&
    !matchMedia('(display-mode: standalone)').matches &&
    !(navigator as Navigator & { standalone?: boolean }).standalone

  let copied = $state(false)
  async function copyLink() {
    try {
      await navigator.clipboard.writeText(location.href)
      copied = true
      setTimeout(() => (copied = false), 2000)
    } catch {
      /* ohne Zwischenablage: Link steht in der Adresszeile */
    }
  }

  const count = (n: number) => `${n} ${n === 1 ? 'Wort' : 'Wörter'}`
</script>

<Header title="Geteiltes Deck" backTo="/zeichen/decks" />

<div class="page">
  {#if phase === 'loading'}
    <p class="muted loading" role="status">Lädt …</p>
  {:else if phase === 'broken'}
    <div class="card stack">
      <p class="lead">Dieser Link ist unvollständig.</p>
      <p class="muted small">
        Vielleicht wurde er beim Kopieren abgeschnitten. Bitte schick dir den Link noch einmal ganz, oder frag nach einem neuen.
      </p>
    </div>
  {:else if phase === 'nodict'}
    <div class="card stack">
      <p>Das Deck enthält Wörter aus dem Wörterbuch. Dafür braucht die App einmal eine Internetverbindung.</p>
      <button class="btn" onclick={load}>Noch einmal versuchen</button>
    </div>
  {:else if deck}
    <div class="card stack">
      <div class="head">
        <span class="deck-icon"><Icon name="decks" size={22} /></span>
        <span>
          <strong class="block name">{name}</strong>
          <span class="muted small">{count(deck.words.length)}{deck.unreviewed ? ` · davon ${deck.unreviewed} ungeprüft aus dem Wörterbuch` : ''}</span>
        </span>
      </div>
      {#if deck.missing.length}
        <p class="muted small">
          {deck.missing.length === 1 ? 'Ein Wort kennt' : `${deck.missing.length} Wörter kennt`} deine App nicht, {deck.missing.length === 1
            ? 'es fehlt'
            : 'sie fehlen'}: {deck.missing.slice(0, 8).join('、')}{deck.missing.length > 8 ? ' …' : ''}
        </p>
      {/if}
      {#if have}
        <p class="muted small">Dieses Deck hast du schon.</p>
        <button class="btn primary block" onclick={() => go(`/zeichen/deck?id=${have.id}`, { replace: true })}>Deck öffnen</button>
      {:else}
        <button class="btn primary block" disabled={!deck.words.length || saving} onclick={take}>
          <Icon name="download" /> Deck übernehmen
        </button>
        <p class="muted small">Es kommt zu deinen eigenen Decks und wird unter „Meine Decks“ geübt. Dein Lernstand bleibt, wie er ist.</p>
      {/if}
    </div>

    {#if iosBrowser && !have}
      <div class="card stack ios">
        <p class="small">
          Nutzt du Momozì als App auf dem Home-Bildschirm? Die hat ihren eigenen Speicher. Kopiere dann den Link und füge ihn dort unter
          Zeichen üben → Decks → „Deck einfügen“ ein.
        </p>
        <button class="btn small" onclick={copyLink}><Icon name="clipboard" size={16} /> {copied ? 'Kopiert' : 'Link kopieren'}</button>
      </div>
    {/if}

    <div class="list words cols three">
      {#each deck.words.slice(0, limit) as w (wordKey(w))}
        <div class="list-item">
          <span class="zh chars" lang="zh-Hans"><Hanzi s={w.s} n={w.n} /></span>
          <span class="grow">
            <span class="pinyin"><Pinyin dict s={w.s} n={w.n} /></span>
            <span class="muted small ellipsis meaning">{w.m}</span>
          </span>
          {#if !course.data?.words.has(wordKey(w))}<span class="badge dict">ungeprüft</span>{/if}
        </div>
      {/each}
    </div>
    {#if deck.words.length > limit}
      <button class="btn block more" onclick={() => (limit += PAGE)}>Mehr anzeigen ({deck.words.length - limit} weitere)</button>
    {/if}
  {/if}
</div>

<style>
  .loading {
    text-align: center;
    padding-top: 20vh;
  }
  .lead {
    font-weight: 600;
    margin: 0;
  }
  .card p {
    margin: 0;
  }
  .head {
    display: flex;
    align-items: center;
    gap: 12px;
  }
  .deck-icon {
    display: inline-flex;
    padding: 10px;
    border-radius: 12px;
    background: var(--accent-soft);
    color: var(--accent);
  }
  .name {
    font-size: 1.15rem;
  }
  .ios {
    margin-top: 12px;
  }
  .ios .btn {
    align-self: flex-start;
  }
  .words {
    margin-top: 14px;
  }
  .chars {
    font-size: 1.7rem;
    min-width: 2.2em;
    white-space: nowrap;
  }
  .grow {
    display: flex;
    flex-direction: column;
    flex: 1;
    min-width: 0;
  }
  .pinyin {
    font-weight: 600;
  }
  .meaning {
    display: block;
  }
  .more {
    margin-top: 12px;
  }
</style>

<script lang="ts">
  // Ein Wort (#/zeichen/wort?k=…), aus der Wortseite von Momozì: Strichfolge ansehen und abspielen, selbst zeichnen (nur
  // Übung, bewertet nichts), Aussprache, Bedeutungen, zu einem eigenen Deck hinzufügen, markieren oder ausblenden und der
  // Lernstand je Abfrageart. Geöffnet aus der Wortsuche (dann mit ?ziel=Deck), aus „Wörter hinzufügen“ eines Decks
  // (?deck=…&from=auswahl), aus einem Deck (?deck=…) oder von der Seite eines Bausteins (?baustein=…). Wörter aus dem Wörterbuch bringen sich selbst mit (?w=…).
  // Unter „Gebrauch“ steht zuerst der Beispielsatz von Hand zur obersten Bedeutung (WordExampleCard.svelte), dann, wie
  // man das Wort sagt, Beispielsätze aus den Lektionen (bei Wörtern mit mehreren Funktionen je Bedeutung, mit „Regel ›“;
  // lib/word-examples.ts) und „Nicht verwechseln“ mit Wörtern gleicher deutscher Bedeutung.
  // Ab HSK 2 nennt „Bausteine“ die schon erreichten Bausteine in seinen Zeichen; ein Tipp öffnet die Seite des Bausteins.
  import { onMount } from 'svelte'
  import Hanzi from '../../components/Hanzi.svelte'
  import Header from '../../components/Header.svelte'
  import Icon from '../../components/Icon.svelte'
  import Pinyin from '../../components/Pinyin.svelte'
  import Popup from '../../components/Popup.svelte'
  import BausteinGlyph from '../../components/zeichen/BausteinGlyph.svelte'
  import DrawSheet from '../../components/zeichen/DrawSheet.svelte'
  import WordExampleCard from '../../components/zeichen/WordExampleCard.svelte'
  import WordSpeak from '../../components/zeichen/WordSpeak.svelte'
  import WritingPad from '../../components/zeichen/WritingPad.svelte'
  import UsageNotes from '../../components/UsageNotes.svelte'
  import WordExamples from '../../components/WordExamples.svelte'
  import { courseExamples } from '../../lib/examples.svelte'
  import { PAGE, wordExamples } from '../../lib/word-examples'
  import { course } from '../../lib/course.svelte'
  import { alsoPinyin } from '../../lib/pinyin/pinyin'
  import { otherReadings } from '../../lib/pinyin/tone-shift'
  import { back, go, route } from '../../lib/router.svelte'
  import { wordKey, type Word } from '../../lib/types'
  import { referenceView } from '../../lib/word-usage'
  import { isFlagged, isHidden, marks, setMark } from '../../lib/zeichen/marks.svelte'
  import { SENSE_SEP } from '../../lib/zeichen/meaning'
  import { dueOf, typesFor } from '../../lib/zeichen/plan'
  import { wordProgress } from '../../lib/zeichen/srs'
  import { bausteineInWord } from '../../lib/zeichen/bausteine'
  import { createDeck, isReviewedWord, reachedBausteine, saveDeck, zeichen } from '../../lib/zeichen/state.svelte'
  import { QUIZ_LABEL, QUIZ_TYPES, type CardRecord, type QuizType } from '../../lib/zeichen/types'

  const key = route.query.get('k') ?? ''
  const deckId = route.query.get('deck') ?? ''
  const fromSelection = route.query.get('from') === 'auswahl'
  /** aus einem eigenen Deck geöffnet: Entfernen statt Hinzufügen */
  const ownDeck = fromSelection ? undefined : zeichen.decks.find((d) => d.id === deckId)
  /** aus der Seite eines Bausteins geöffnet (?baustein=…) */
  const fromBaustein = route.query.get('baustein')
  const backTo = fromSelection
    ? `/zeichen/auswahl?deck=${encodeURIComponent(deckId)}`
    : deckId
      ? `/zeichen/deck?id=${encodeURIComponent(deckId)}`
      : fromBaustein
        ? `/zeichen/baustein?p=${encodeURIComponent(fromBaustein)}`
        : '/zeichen/woerter'

  /** Ziel-Deck für „Zu … hinzufügen“ */
  let target = $state(
    fromSelection ? deckId : ([route.query.get('ziel'), zeichen.decks[0]?.id].find((id) => id && zeichen.decks.some((d) => d.id === id)) ?? ''),
  )
  const targetDeck = $derived(zeichen.decks.find((d) => d.id === target))
  let added = $state(false)

  /** Geprüfte Wörter immer aus den Wortlisten, sonst aus dem Deck, den Markierungen oder der Adresse (Wörterbuch) */
  function findWord(): Word | null {
    const reviewed = course.data?.words.get(key)
    if (reviewed) return reviewed
    const own = zeichen.decks.find((d) => d.id === deckId)?.words.find((w) => wordKey(w) === key)
    if (own) return own
    if (marks.map[key]) return marks.map[key].word
    try {
      const w = JSON.parse(route.query.get('w') ?? '') as Word
      return typeof w?.s === 'string' && typeof w.n === 'string' && typeof w.m === 'string' && wordKey(w) === key ? w : null
    } catch {
      return null
    }
  }

  const word = findWord()
  /** wie man das Wort gebraucht, und Wörter mit gleicher deutscher Bedeutung (lib/word-usage.ts) */
  const usage = word && course.data ? referenceView(wordKey(word), course.data.usage) : { own: [], confusable: [] }
  /** Beispielsätze aus den Lektionen (lib/word-examples.ts) */
  const examples = (() => {
    const src = courseExamples()
    return !!word && !!src && wordExamples(wordKey(word), src, PAGE).length > 0
  })()
  /** Beispielsätze von Hand (content/hskN/word-examples.json) */
  const handmade = !!word && !!course.data?.examples.get(wordKey(word))?.length
  /** erreichte Bausteine in den Zeichen des Worts (ab HSK 2), je einer führt auf seine Seite */
  const parts = $derived(word ? bausteineInWord(word.s, reachedBausteine()) : [])
  const reviewed = !!word && isReviewedWord(word)
  let progress = $state(new Map<QuizType, CardRecord>())
  let pads: (WritingPad | undefined)[] = $state([])
  /** Fenster „Selbst zeichnen“ offen? */
  let drawing = $state(false)
  let confirmRemove = $state(false)

  onMount(async () => {
    if (word) progress = await wordProgress(word)
  })

  const chars = word ? [...word.s] : []
  // Breite der Zeichen-Karte: Handy bis 560 px, Tablet 720 px
  const cardWidth = window.innerWidth >= 700 ? 680 : Math.min(window.innerWidth, 560)
  const padSize = Math.max(72, Math.min(window.innerWidth >= 700 ? 220 : 170, Math.floor((cardWidth - 72) / Math.max(1, chars.length)) - 8))

  /** Lernstand einer Abfrageart in Worten (Töne und Pinyin kommen nach fehlerfreiem Schreiben später, dueOf) */
  function status(t: QuizType): string {
    const c = progress.get(t)
    if (!c || c.fsrs.reps === 0) return 'neu'
    const write = zeichen.settings.types.write ? progress.get('write') : undefined
    const days = Math.round((dueOf(c, write) - Date.now()) / 86400000)
    if (days <= 0) return 'fällig'
    if (days === 1) return 'morgen'
    if (days < 31) return `in ${days} Tagen`
    return `in ${Math.round(days / 30)} Monaten`
  }

  /** Abfragearten, die für das Wort gelten: eingeschaltete, und solche mit Lernstand */
  const types = $derived(word ? QUIZ_TYPES.filter((t) => typesFor(word, zeichen.settings.types).includes(t) || progress.has(t)) : [])

  const inTarget = $derived(!!word && !!targetDeck?.words.some((w) => wordKey(w) === key))

  async function addToDeck() {
    if (!word) return
    let deck = targetDeck
    if (!deck) {
      // nicht eingeschaltet: unter „Meine Decks“ landet nur, was man selbst einschaltet
      deck = createDeck('Mein Deck')
      target = deck.id
    }
    if (!deck.words.some((w) => wordKey(w) === key)) await saveDeck({ ...deck, words: [...deck.words, word] })
    added = true
  }

  async function removeFromDeck() {
    confirmRemove = false
    if (!ownDeck) return
    const deck = zeichen.decks.find((d) => d.id === ownDeck.id)
    if (deck) await saveDeck({ ...deck, words: deck.words.filter((w) => wordKey(w) !== key) })
    back(backTo)
  }

  /** zählt hoch, sobald eine neue Wiedergabe beginnt; eine ältere bricht dann ab */
  let playRun = 0

  /** Ganzes Wort wie geschrieben: alle Zeichen leeren, dann eines nach dem anderen */
  async function playAll() {
    const run = ++playRun
    const list = pads.slice(0, chars.length)
    if (list.length > 1) list.forEach((p) => p?.blank())
    for (let i = 0; i < list.length; i++) {
      if (i > 0) await new Promise((r) => setTimeout(r, 250))
      if (run !== playRun) return
      await list[i]?.animate()
      if (run !== playRun) return
    }
  }

  /** Einzelnes Zeichen antippen: laufende Wiedergabe beenden, die übrigen Zeichen wieder zeigen */
  function playOne(i: number) {
    playRun++
    pads.forEach((p, j) => j !== i && p?.show())
    void pads[i]?.animate()
  }
</script>

<Header title={word?.s ?? 'Wort'} {backTo}>
  {#snippet actions()}
    {#if word}
      <!-- Markieren und Ausblenden gelten für das Wort überall (lib/zeichen/marks.svelte.ts). Das Symbol zeigt den Zustand:
           Fähnchen gefüllt = markiert (wie im Deck „Markiert“), Auge durchgestrichen = ausgeblendet. -->
      <button
        class="icon-btn flag"
        class:on={isFlagged(word)}
        aria-label="Markieren"
        aria-pressed={isFlagged(word)}
        title={isFlagged(word) ? 'Markiert (antippen zum Aufheben)' : 'Markieren'}
        onclick={() => setMark(word, { flag: !isFlagged(word) })}
      >
        <Icon name="flag" />
      </button>
      <button
        class="icon-btn"
        class:on={isHidden(word)}
        aria-label="Ausblenden"
        aria-pressed={isHidden(word)}
        title={isHidden(word) ? 'Ausgeblendet (antippen zum Einblenden)' : 'Ausblenden'}
        onclick={() => setMark(word, { hidden: !isHidden(word) })}
      >
        <Icon name={isHidden(word) ? 'eyeOff' : 'eye'} />
      </button>
    {/if}
  {/snippet}
</Header>

<div class="page no-dock stack">
  {#if !word}
    <p>Wort nicht gefunden.</p>
  {:else}
    <div class="card stack center">
      <div class="pads">
        {#each chars as c, i (i)}
          <button class="pad-btn" onclick={() => playOne(i)} aria-label="Strichfolge von {c} abspielen">
            <WritingPad bind:this={pads[i]} char={c} mode="view" fixedSize={padSize} />
          </button>
        {/each}
      </div>
      <div class="pad-actions">
        <button class="btn small" onclick={playAll}><Icon name="play" size={18} /> Strichfolge</button>
        <!-- nur Übung: das Fenster bewertet nichts und ändert den Lernstand nicht -->
        <button class="btn small" onclick={() => (drawing = true)}><Icon name="pencil" size={18} /> Selbst zeichnen</button>
      </div>
      <div class="pinyin-row">
        <!-- Druckschrift neben der Handschrift oben: manche Zeichen sehen geschrieben anders aus -->
        <span class="hanzi zh" lang="zh-Hans"><Hanzi s={word.s} n={word.n} /></span>
        {#if word.n}<span class="pinyin"><Pinyin tip s={word.s} n={word.n} /></span>{/if}
        <WordSpeak {word} />
      </div>
      {#if otherReadings(word).length}<div class="muted small">{alsoPinyin(otherReadings(word))}</div>{/if}
      <div class="meaning">{word.m}</div>
      {#if !reviewed}
        <p class="dict-note small"><span class="badge dict">ungeprüft</span> Aus dem Wörterbuch (HanDeDict), Bedeutung nicht von Hand geprüft. Eine Aussprache fehlt mit Absicht: Vertont sind nur geprüfte Wörter.</p>
      {/if}
    </div>
    {#if isHidden(word)}
      <p class="muted small hidden-note"><Icon name="eyeOff" size={18} /> Ausgeblendet: kommt beim Üben und freien Zeichnen nicht dran.</p>
    {/if}

    {#if !ownDeck}
      <div class="stack add">
        {#if !fromSelection && zeichen.decks.length > 1}
          <label class="row small">
            <span class="muted">Deck</span>
            <select class="input select" bind:value={target} onchange={() => (added = false)}>
              {#each zeichen.decks as d (d.id)}<option value={d.id}>{d.name}</option>{/each}
            </select>
          </label>
        {/if}
        {#if inTarget}
          <div class="row in-deck">
            <Icon name="check" size={20} stroke={3} />
            <span>{added ? 'Hinzugefügt zu' : 'Schon in'} „{targetDeck?.name}“</span>
          </div>
        {:else}
          <button class="btn primary block" onclick={addToDeck}>
            <Icon name="plus" />
            {targetDeck ? `Zu „${targetDeck.name}“ hinzufügen` : 'Zu einem neuen Deck hinzufügen'}
          </button>
        {/if}
      </div>
    {/if}

    {#if word.x && word.x !== word.m}
      <p class="section-title">Weitere Bedeutungen</p>
      <ul class="card senses">
        {#each word.x.split(SENSE_SEP) as sense, i (i)}
          <li>{sense}</li>
        {/each}
      </ul>
    {/if}

    {#if usage.own.length || usage.confusable.length || examples || handmade}
      <p class="section-title">Gebrauch</p>
      <div class="card stack usage">
        <WordExampleCard {word} senses />
        <UsageNotes wordKey={wordKey(word)} view={{ own: usage.own, confusable: [] }} />
        <WordExamples wordKey={wordKey(word)} size="page" />
        <UsageNotes wordKey={wordKey(word)} view={{ own: [], confusable: usage.confusable }} />
      </div>
    {/if}

    {#if parts.length}
      <p class="section-title">Bausteine</p>
      <div class="list">
        {#each parts as b (b.ch + b.part)}
          <button class="list-item" onclick={() => go(`/zeichen/baustein?p=${encodeURIComponent(b.part)}`)}>
            <span class="b-part"><BausteinGlyph part={b.part} label="Baustein {b.de}" /></span>
            <span class="grow">
              „{b.de}“{#if word.s.length > 1}{' in '}<span class="zh" lang="zh-Hans">{b.ch}</span>{/if}{#if b.noMeaning}<span class="muted">, hier ohne diese Bedeutung</span>{/if}
            </span>
            <Icon name="chevron" size={20} />
          </button>
        {/each}
      </div>
    {/if}

    <p class="section-title">Lernstand</p>
    <div class="list">
      {#each types as t (t)}
        <div class="list-item">
          <span class="grow">{QUIZ_LABEL[t]}</span>
          <span class="badge" class:good={status(t).startsWith('in') || status(t) === 'morgen'}>{status(t)}</span>
        </div>
      {/each}
    </div>

    {#if ownDeck}
      <button class="btn bad block remove" onclick={() => (confirmRemove = true)}><Icon name="trash" size={20} /> Aus „{ownDeck.name}“ entfernen</button>
    {/if}
    {#if drawing}
      <DrawSheet {word} onclose={() => (drawing = false)} />
    {/if}
  {/if}
</div>

{#if confirmRemove && ownDeck && word}
  <Popup title="Wort entfernen?" onclose={() => (confirmRemove = false)}>
    <p class="confirm">„{word.s}“ aus „{ownDeck.name}“ entfernen? Der Lernstand des Worts bleibt erhalten.</p>
    <div class="row">
      <button class="btn" onclick={() => (confirmRemove = false)}>Abbrechen</button>
      <button class="btn bad spacer" onclick={removeFromDeck}>Entfernen</button>
    </div>
  </Popup>
{/if}

<style>
  .b-part {
    flex: none;
    font-size: 1.7rem;
    line-height: 1;
  }
  .center {
    align-items: center;
    text-align: center;
  }
  .pads {
    display: flex;
    gap: 8px;
    justify-content: center;
    flex-wrap: wrap;
  }
  .pad-btn {
    border: none;
    background: transparent;
    padding: 0;
    cursor: pointer;
  }
  .pad-actions {
    display: flex;
    flex-wrap: wrap;
    justify-content: center;
    gap: 8px;
  }
  .pinyin-row {
    display: flex;
    align-items: center;
    gap: 12px;
  }
  .pinyin {
    font-size: 1.4rem;
    font-weight: 650;
  }
  .hanzi {
    font-size: 1.4rem;
  }
  .meaning {
    font-size: 1.1rem;
  }
  .dict-note {
    margin: 0;
    color: var(--muted);
  }
  .select {
    flex: 1;
    min-height: 44px;
  }
  .in-deck {
    justify-content: center;
    color: var(--good);
    font-weight: 600;
    min-height: 44px;
  }
  .senses {
    margin: 0;
    padding: 12px 16px 12px 34px;
  }
  .senses li + li {
    margin-top: 6px;
  }
  /* eingeschaltet in Akzentfarbe, das Fähnchen gefüllt */
  .icon-btn.on {
    color: var(--accent);
  }
  .flag.on :global(svg) {
    fill: currentColor;
  }
  .hidden-note {
    margin: 0;
    display: flex;
    align-items: center;
    justify-content: center;
    gap: 6px;
    text-align: center;
  }
  .hidden-note :global(svg) {
    flex: none;
  }
  .remove {
    margin-top: 8px;
  }
  .confirm {
    margin: 0 0 16px;
  }
</style>

<script lang="ts">
  // Frei zeichnen (#/zeichen/frei, Vollbild), aus dem Zeichenmodus von Momozì: gelernte Wörter schreiben, so oft man
  // mag, ohne Bewertung. Der Lernstand bleibt unberührt. Welche Wörter: alle oder ein Deck (sketchGroups in
  // lib/zeichen/srs.ts); Wörter, die man bald vergessen würde, kommen öfter dran (lib/zeichen/sketch.ts).
  // Oben rechts dasselbe Zahnrad wie in der Übungsrunde (Practice.svelte): Pinyin-Stufe (wirkt auf das Pinyin in der
  // Aufgabe), „Töne farbig“, Stimme und „Gerade nicht hören“ (nur solange man hier zeichnet).
  import { onDestroy, onMount } from 'svelte'
  import Icon from '../../components/Icon.svelte'
  import QuickMenu from '../../components/QuickMenu.svelte'
  import WriteQuiz from '../../components/zeichen/WriteQuiz.svelte'
  import { stopAudio } from '../../lib/audio/audio.svelte'
  import { hearing } from '../../lib/audio/hearing.svelte'
  import { writePromptPinyin } from '../../lib/pinyin/pinyin-mode'
  import { currentPinyin } from '../../lib/pinyin/pinyin-mode.svelte'
  import { back } from '../../lib/router.svelte'
  import { wordKey, type Word } from '../../lib/types'
  import { consume, shortcut } from '../../lib/zeichen/keys'
  import { uniteWords } from '../../lib/zeichen/plan'
  import { pickNext, SKETCH_PREFS, type SketchGroup } from '../../lib/zeichen/sketch'
  import { hasOwnAudio, preloadWords } from '../../lib/zeichen/speech'
  import { sketchGroups, writeWeights } from '../../lib/zeichen/srs'
  import { preloadStrokes } from '../../lib/zeichen/strokes'

  const ALL = 'alle'

  let groups = $state<SketchGroup[] | null>(null)
  let source = $state(ALL)
  let outline = $state(false)
  let word = $state<Word | null>(null)
  /** zählt jede gezeigte Karte, neuer Schlüssel auch für dasselbe Wort */
  let turn = $state(0)
  let drawn = $state(0)
  let weights = new Map<string, number>()
  const recent: string[] = []

  const all = $derived(groups ? uniteWords(groups.map((g) => g.words)) : [])
  const pool = $derived(source === ALL ? all : (groups?.find((g) => g.id === source)?.words ?? []))

  function loadPrefs() {
    try {
      const p = JSON.parse(localStorage.getItem(SKETCH_PREFS) ?? '{}')
      if (typeof p.outline === 'boolean') outline = p.outline
      if (typeof p.source === 'string') source = p.source
    } catch {
      /* ohne gespeicherte Auswahl */
    }
  }

  function savePrefs() {
    try {
      localStorage.setItem(SKETCH_PREFS, JSON.stringify({ source, outline }))
    } catch {
      /* egal */
    }
  }

  /** Zahnrad-Fenster offen: Tasten gehören ihm */
  let menuOpen = $state(false)

  /** „Gerade nicht hören“ an oder aus: gilt nur, solange man hier zeichnet */
  function setHearingPaused(paused: boolean) {
    hearing.paused = paused
    if (paused) stopAudio()
  }

  onDestroy(() => {
    stopAudio()
    hearing.paused = false
  })

  onMount(async () => {
    hearing.paused = false
    loadPrefs()
    const g = await sketchGroups()
    if (source !== ALL && !g.some((x) => x.id === source)) source = ALL
    weights = await writeWeights(uniteWords(g.map((x) => x.words)))
    groups = g
    next()
  })

  /** schon ausgewähltes nächstes Wort: seine Strichdaten und Aussprache werden vorab geladen */
  let upcoming: Word | null = null

  function next() {
    word = upcoming && pool.includes(upcoming) ? upcoming : pickNext(pool, weights, recent)
    if (word) {
      recent.push(wordKey(word))
      if (recent.length > 20) recent.shift()
      preloadStrokes(word.s)
    }
    upcoming = pickNext(pool, weights, recent)
    if (upcoming) preloadStrokes(upcoming.s)
    preloadWords([word, upcoming].filter((w): w is Word => !!w))
    turn++
  }

  function changeSource(id: string) {
    source = id
    savePrefs()
    recent.length = 0
    upcoming = null
    next()
  }

  function toggleOutline() {
    outline = !outline
    savePrefs()
    // dieselbe Karte noch einmal, jetzt mit bzw. ohne Umriss
    turn++
  }

  function leave() {
    back('/zeichen')
  }

  function onKey(e: KeyboardEvent) {
    if (menuOpen) return
    const k = shortcut(e)
    if (!k) return
    if (k === 'Escape') {
      consume(e)
      leave()
    } else if (k === 'u' && word) {
      consume(e)
      toggleOutline()
    } else if (k === 'p') {
      const btn = document.querySelector<HTMLButtonElement>('.practice .body .speak')
      if (btn) {
        consume(e)
        btn.click()
      }
    }
  }
</script>

<svelte:window onkeydown={onKey} />

<svelte:head><title>Frei zeichnen – Momozì 2</title></svelte:head>

<div class="practice sketch">
  <header class="bar">
    <button class="icon-btn" onclick={leave} aria-label="Zeichnen beenden" title="Zeichnen beenden (Esc)">
      <Icon name="close" />
    </button>
    {#if groups?.length}
      <!-- nach der Wahl Fokus lösen: in Feldern greifen die Tastenkürzel sonst nicht (lib/zeichen/keys.ts) -->
      <select
        class="source"
        value={source}
        onchange={(e) => {
          changeSource(e.currentTarget.value)
          e.currentTarget.blur()
        }}
        aria-label="Welche Wörter"
      >
        <option value={ALL}>Alle ({all.length})</option>
        {#each groups as g (g.id)}
          <option value={g.id}>{g.name} ({g.words.length})</option>
        {/each}
      </select>
      <label class="outline" title="Umriss zum Nachzeichnen (U)">
        <span class="small">Umriss</span>
        <input
          type="checkbox"
          switch
          class="switch"
          aria-label="Umriss zum Nachzeichnen"
          checked={outline}
          onchange={(e) => {
            toggleOutline()
            e.currentTarget.blur()
          }}
        />
      </label>
      <QuickMenu
        bind:open={menuOpen}
        hearingPaused={hearing.paused}
        onhearing={setHearingPaused}
        hearingNote="Nur solange du hier zeichnest: Nichts spielt von selbst."
      />
    {:else}
      <span class="title">Frei zeichnen</span>
    {/if}
  </header>
  {#if groups?.length}
    <p class="sub small muted">{drawn} gezeichnet · zählt nicht zum Lernstand</p>
  {/if}

  <main class="body">
    {#if !groups}
      <p class="muted center">Wird vorbereitet …</p>
    {:else if !word}
      <div class="empty fade-in">
        <h2>Noch nichts zum Zeichnen</h2>
        <p class="muted">
          Hier schreibst du Wörter, die du schon kennst, so oft du magst und ohne Wertung. Sie kommen aus deinen abgeschlossenen
          Lektionen und aus den Wörtern, die du unter „Zeichen üben“ kennengelernt hast.
        </p>
      </div>
      <div class="dock bottom solo">
        <div class="dock-inner">
          <button class="btn primary" onclick={leave}>Zurück</button>
        </div>
      </div>
    {:else}
      {#key turn}
        <WriteQuiz
          {word}
          free
          info
          {outline}
          showPinyin={writePromptPinyin(currentPinyin(), wordKey(word), hasOwnAudio(wordKey(word)))}
          onnext={next}
          onfinish={() => drawn++}
        />
      {/key}
    {/if}
  </main>
  {#if word}
    <p class="keys-help small muted" aria-hidden="true">
      <kbd>↵</kbd> weiter · <kbd>T</kbd> Tipp · <kbd>N</kbd> neu zeichnen · <kbd>→</kbd> überspringen · <kbd>U</kbd> Umriss ·
      <kbd>P</kbd> anhören · <kbd>Esc</kbd> beenden
    </p>
  {/if}
</div>

<style>
  .source {
    flex: 1;
    min-width: 0;
    max-width: 340px;
    height: 40px;
    padding: 0 10px;
    border-radius: 12px;
    border: 1px solid var(--line);
    background: var(--surface);
    color: var(--ink);
    font: inherit;
    font-weight: 600;
  }
  .outline {
    margin-left: auto;
    display: flex;
    align-items: center;
    gap: 8px;
    cursor: pointer;
    white-space: nowrap;
  }
  .title {
    font-weight: 650;
  }
  .sub {
    text-align: center;
    margin: -2px 0 0;
  }
  .center {
    text-align: center;
    margin-top: 30vh;
  }
  .empty {
    text-align: center;
    display: flex;
    flex-direction: column;
    align-items: center;
    gap: 12px;
    padding-top: 14vh;
  }
  .empty p {
    max-width: 26em;
    margin: 0;
  }
</style>

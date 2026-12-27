<script lang="ts">
  // Bereich „Üben“ (Tab neben „Lernen“): alles, was zum Lernpfad dazukommt, in zwei Teilen.
  // Zum Üben: oben groß „Wiederholen“, die freie Wiederholung der Lernkartei (#/wiederholen), mit den fälligen Wörtern und
  // Sätzen (dueSummary in lib/memory.ts). Darunter die Übungsbereiche als Kacheln: Pinyin (kurzer Pfad in Etappen und die
  // Silbentabelle, #/pinyin, views/pinyin/), Töne (Erklärung und Hörübung, #/toene); begonnene Pfade zeigen auf ihrer
  // Kachel den Stand und die nächste Etappe. Zeichen üben (eigener Bereich aus Momozì mit Schreiben, Abfragen, Wortsuche
  // und Decks, #/zeichen, views/zeichen/), dort ab HSK 2 auch die Bausteine der Zeichen (Radikale, #/zeichen/bausteine);
  // die Unterzeile nennt sie dann, eine eigene Kachel haben sie nicht (sie stehen nur an einer Stelle). Es sind drei
  // Kacheln, „Zeichen üben“ steht über die ganze Breite.
  // Zum Nachschlagen und Lesen, als ruhige Liste darunter: Grammatik (die Regeln aus dem Lernpfad nachlesen und mit
  // Sätzen aus Bausteinen üben, #/grammatik, views/GrammarList.svelte) und Kultur (die Kultur-Karten aus den Lektionen zum
  // Nachlesen, #/kultur, views/Kultur.svelte). Bereiche, die man eher liest als übt, kommen als
  // neue Zeile in diese Liste, neue Übungen als neue Kachel; so bleiben es oben wenige große Flächen.
  // Sprechen hat bewusst keine Kachel: Ohne KI klappt die Prüfung nur ungefähr, deshalb gibt es Sprechübungen nur verstreut
  // in den Runden; die Versuchsseite (#/sprechen) liegt bei den Test-Schaltern in den Optionen. Der Bereich mit Clips
  // echter Sprecher (#/clips, lib/clips.ts) ruht und hat vorerst keinen Eintrag. Jede Kachel und Zeile hat eine der Farben
  // der Einheiten, die Seite selbst bleibt in Tusche.
  // Gedrückt halten auf „Wiederholen“ (oder Rechtsklick) öffnet ein Fenster: nur aus dem Lernpfad wiederholen oder die
  // fälligen Zeichen aus „Zeichen üben“ mit einmischen (Einstellung reviewZeichen, Mischung in lib/lesson/writing.ts,
  // mixDueWriting). Ist es an, sitzt ein kleines 字 am Kreis, und Zahl und Zeile zählen die Zeichen mit. Es gibt bewusst
  // nur diese eine Karte, keine zweite für Zeichen.
  // Die Übungen dahinter gehören zu keiner Einheit und nehmen die Akzentfarbe Siegelrot (Knöpfe, Balken, Auswahl).
  // Unter „Wiederholen“ steht, sobald sich etwas abzeichnet, welcher Bereich gerade am schwersten fällt
  // (lib/weak-areas.ts), etwa „Hören“: ein Hinweis, kein Knopf.
  // Beim ersten Öffnen, sobald es etwas zu wiederholen gibt, erklärt Momo kurz „Wiederholen“ und dass „Zeichen üben“
  // einen eigenen Plan hat (Hinweis „ueben“, lib/momo/hints.ts); der Knopf „Wiederholen“ bleibt scharf.
  import Header from '../components/Header.svelte'
  import Icon from '../components/Icon.svelte'
  import Popup from '../components/Popup.svelte'
  import { app, saveSettings } from '../lib/state.svelte'
  import { hold } from '../lib/hold'
  import { dueWriting, type WriteCardState } from '../lib/lesson/writing'
  import { BOUNCY, enter, leave } from '../lib/motion'
  import { course } from '../lib/course.svelte'
  import { reachedBausteine } from '../lib/zeichen/reached.svelte'
  import { dueSummary } from '../lib/memory'
  import { progress } from '../lib/progress.svelte'
  import { queueMomo } from '../lib/momo/momo.svelte'
  import { inPreview } from '../lib/preview'
  import { go } from '../lib/router.svelte'
  import { SKILL_AREAS, weakestAreas } from '../lib/weak-areas'
  import { MediaQuery } from 'svelte/reactivity'
  import { pathLine } from '../lib/pinyin/pinyin-course'
  import type { Snippet } from 'svelte'

  type PathLine = ReturnType<typeof pathLine>
  import { loadPinyinProgress, pinyinProgress } from '../lib/pinyin/pinyin-progress.svelte'
  import { loadToneProgress, toneProgress } from '../lib/tones/tone-progress.svelte'

  const data = course.data!
  const bausteine = $derived(reachedBausteine().length > 0)

  // Stand der kurzen Pfade auf ihren Kacheln: „3 von 9 · Nächste: …“
  void loadPinyinProgress().catch(() => {})
  void loadToneProgress().catch(() => {})
  const pinyinLine = $derived(data.pinyin ? pathLine(data.pinyin, pinyinProgress.value) : null)
  const toneLine = $derived(data.tones?.units?.length ? pathLine({ units: data.tones.units }, toneProgress.value) : null)

  const summary = $derived(dueSummary(progress.items.values(), Date.now()))
  const hasItems = $derived(progress.items.size > 0)
  const preview = inPreview()

  // Zeichen mit einmischen: wie viele Schreibkarten aus „Zeichen üben“ fällig sind (dieselbe Auswahl wie in der Runde)
  const mix = $derived(app.settings.reviewZeichen)
  let zeichenDue = $state(0)
  if (!preview)
    void import('../lib/zeichen/srs')
      .then(async ({ allCards, retrievability }) => {
        const now = new Date()
        const cards = new Map<string, WriteCardState>()
        for (const c of await allCards())
          if (c.type === 'write') cards.set(c.wordKey, { due: new Date(c.fsrs.due).getTime(), retrievability: retrievability(c, now) })
        zeichenDue = dueWriting(cards, now.getTime(), (k) => data.words.has(k) && !data.names?.has(k)).length
      })
      .catch(() => {})
  const zeichen = $derived(mix ? zeichenDue : 0)
  const due = $derived(summary.words + summary.sentences + zeichen)

  let choosing = $state(false)
  async function chooseMix(on: boolean) {
    choosing = false
    if (app.settings.reviewZeichen === on) return
    app.settings.reviewZeichen = on
    await saveSettings()
  }
  $effect(() => {
    if (!hasItems || preview) return
    return queueMomo(['ueben'], { spot: () => document.querySelector('.hub .review') })
  })

  const count = (n: number, one: string, many: string) => `${n} ${n === 1 ? one : many}`

  /** Bereiche, die gerade am schwersten fallen (einer, bei fast gleichem Stand zwei) */
  const weak = $derived(weakestAreas(progress.items.values()))
  /**
   * Am Handy (schmal) sind Kacheln und großer Knopf flacher (compact, lean). Breiter nur, wenn die Seite sonst nicht ohne
   * Scrollen über die Tab-Leiste passt: gemessen statt an festen Bildschirmhöhen geschätzt, denn wie hoch die Seite wird,
   * hängt am Hinweis, was am schwersten fällt, an der Schriftgröße und an den Leisten des Browsers. Nicht im Querformat
   * ab Tablet, dort stehen die Kacheln ohnehin in einer Reihe.
   */
  const wide = new MediaQuery('(orientation: landscape) and (min-width: 900px) and (min-height: 500px)')
  const tinyScreen = new MediaQuery('max-height: 620px')
  const phone = new MediaQuery('max-width: 599px')
  let pageEl = $state<HTMLElement>()
  /** 0: alles in voller Größe, 1: flache Kacheln, 2: dazu ein flacherer großer Knopf */
  let squeeze = $state(0)
  const compact = $derived(!wide.current && (phone.current || squeeze >= 1))
  const lean = $derived(!wide.current && (phone.current || squeeze >= 2))
  /** ganz klein (iPhone SE im Browser): die Beschreibungen der Kacheln fallen weg */
  const tiny = $derived(compact && tinyScreen.current)

  /** misst, wie viel die Seite nachgeben muss: Stufe für Stufe, die Klassen nur kurz gesetzt, ohne dass etwas gezeichnet wird */
  function fit() {
    const el = pageEl
    if (!el) return
    const steps = ['compact', 'lean', 'tiny']
    const kept = steps.filter((c) => el.classList.contains(c))
    el.classList.remove(...steps)
    // am Handy sind Kacheln und großer Knopf ohnehin flacher
    if (phone.current && !wide.current) el.classList.add('compact', 'lean')
    const over = () => document.documentElement.scrollHeight > window.innerHeight + 1
    let n = 0
    if (over()) {
      el.classList.add('compact')
      n = over() ? 2 : 1
    }
    // (Stufe 2 macht nur den Knopf flacher, das braucht keine eigene Messung)
    el.classList.remove(...steps)
    el.classList.add(...kept)
    squeeze = n
  }
  $effect(() => {
    // neu messen, wenn sich Inhalt oder Größe ändern
    void [weak.length, dueLine, bausteine, pinyinLine?.text, toneLine?.text, wide.current, phone.current, pageEl]
    fit()
  })
  $effect(() => {
    const on = () => fit()
    // Schrift kommt nach: dann noch einmal messen
    void document.fonts?.ready.then(on)
    window.addEventListener('resize', on)
    return () => window.removeEventListener('resize', on)
  })

  /** „bei 7 Wörtern und 5 Sätzen“ */
  const weakItems = (w: number, s: number) =>
    `bei ${[w ? count(w, 'Wort', 'Wörtern') : '', s ? count(s, 'Satz', 'Sätzen') : ''].filter(Boolean).join(' und ')}`

  /** Zeile unter „Wiederholen“: was fällig ist, sonst wann das Nächste kommt */
  const dueLine = $derived.by(() => {
    if (!hasItems) return 'Hier sammeln sich die Wörter und Sätze aus deinen Lektionen.'
    if (due) {
      const parts = [
        summary.words ? count(summary.words, 'Wort', 'Wörter') : '',
        summary.sentences ? count(summary.sentences, 'Satz', 'Sätze') : '',
        zeichen ? count(zeichen, 'Zeichen', 'Zeichen') : '',
      ].filter(Boolean)
      const list = parts.length > 2 ? `${parts.slice(0, -1).join(', ')} und ${parts.at(-1)}` : parts.join(' und ')
      return `${list} ${due === 1 ? 'ist' : 'sind'} fällig.`
    }
    const when = summary.nextInDays === 1 ? 'morgen' : `in ${summary.nextInDays} Tagen`
    return `Gerade ist nichts fällig, das Nächste ${when}. Üben kannst du trotzdem.`
  })
</script>

{#snippet pinyinIcon()}<span class="tile-icon glyph" aria-hidden="true">pīn</span>{/snippet}
{#snippet toneIcon()}<span class="tile-icon marks" aria-hidden="true"
    ><span class="tone1">ā</span><span class="tone2">á</span><span class="tone3">ǎ</span><span class="tone4">à</span></span
  >{/snippet}

<!-- Kachel eines Bereichs mit Etappen: sieht aus wie die anderen Kacheln (alle gleich groß, kein Balken, kein „0 %“ für
     alle, die den Bereich nicht nutzen). Die graue Zeile beschreibt den Bereich; erst wenn man begonnen hat, steht dort
     der Stand. -->
{#snippet tile(hue: string, title: string, to: string, line: PathLine | null, desc: string, icon: Snippet)}
  <button class="tile {hue}" onclick={() => go(to)}>
    {@render icon()}
    <span class="tile-title">{title}</span>
    <span class="tile-sub">{line && line.share > 0 ? (line.share < 1 ? `${line.text} geschafft` : line.text) : desc}</span>
  </button>
{/snippet}

<!-- als Abbild für die Menüleiste (lib/preview.ts) keinen Titel setzen, sonst bliebe „Üben“ im Tab stehen -->
<svelte:head>{#if !preview}<title>Üben – Momozì 2</title>{/if}</svelte:head>

<Header title="Üben" />

<div class="page no-dock hub-page" class:compact class:lean class:tiny bind:this={pageEl}>
  <div class="hub">
    <!-- großer Knopf: Wiederholung der Lernkartei; ohne Fälliges ruhiger, ohne Einträge gesperrt -->
    <!-- gedrückt halten (oder Rechtsklick): wählen, ob Zeichen mit hineinkommen; das 字 am Kreis zeigt, dass sie es tun -->
    <button
      class="review tint hue-5"
      class:quiet={!due}
      disabled={!hasItems}
      onclick={() => go('/wiederholen')}
      oncontextmenu={() => hasItems && (choosing = true)}
      {@attach hold(() => hasItems && (choosing = true))}
    >
      <span class="review-icon" aria-hidden="true"
        ><Icon name={hasItems ? 'replay' : 'lock'} size={hasItems ? 30 : 24} />{#if mix && hasItems}<span
            class="mix-badge zh"
            lang="zh-Hans"
            in:enter={{ scale: 0.3, spring: BOUNCY, delay: 120 }}
            out:leave={{ scale: 0.5 }}>字</span
          >{/if}</span
      >
      <span class="review-text">
        <span class="review-title">Wiederholen</span>
        <span class="review-sub">{dueLine}</span>
        {#if hasItems}<span class="sr-only">{mix ? 'Zeichen werden mit wiederholt. ' : ''}Gedrückt halten oder Kontextmenü-Taste zum Umstellen.</span>{/if}
      </span>
      {#if due}<span class="review-count" aria-hidden="true">{due}</span>{/if}
    </button>
    {#if choosing}
      <Popup title="Wiederholen" sheet onclose={() => (choosing = false)}>
        <div class="mix-options" role="radiogroup" aria-label="Was wiederholt wird">
          <button class="mix-option" role="radio" aria-checked={!mix} onclick={() => chooseMix(false)}>
            <span class="mix-mark" aria-hidden="true"><Icon name="replay" size={22} /></span>
            <span class="mix-text">
              <span class="mix-title">Nur aus dem Lernpfad</span>
              <span class="mix-sub">Wörter und Sätze aus deinen Lektionen</span>
            </span>
          </button>
          <button class="mix-option" role="radio" aria-checked={mix} onclick={() => chooseMix(true)}>
            <span class="mix-mark zh" lang="zh-Hans" aria-hidden="true">字</span>
            <span class="mix-text">
              <span class="mix-title">Zeichen mit einmischen</span>
              <span class="mix-sub"
                >Dazu Zeichen schreiben aus „Zeichen üben“{zeichenDue ? `, ${count(zeichenDue, 'Zeichen', 'Zeichen')} fällig` : ''}</span
              >
            </span>
          </button>
        </div>
        <p class="mix-hint">Halte „Wiederholen“ gedrückt, um das wieder zu ändern.</p>
      </Popup>
    {/if}
    {#if weak.length}
      <p class="weak-line">
        <span class="weak-icon" aria-hidden="true"><Icon name="bulb" size={18} /></span>
        {#if weak.length === 1}
          <span
            >Gerade am schwersten: <strong>{SKILL_AREAS[weak[0].area].name}</strong> ({weakItems(weak[0].words, weak[0].sentences)}).<span
              class="weak-more"> Die Wiederholung übt sie gezielt so.</span
            ></span
          >
        {:else}
          <span
            >Gerade am schwersten: <strong>{SKILL_AREAS[weak[0].area].name}</strong> und <strong>{SKILL_AREAS[weak[1].area].name}</strong>.<span
              class="weak-more"> Die Wiederholung übt das gezielt.</span
            ></span
          >
        {/if}
      </p>
    {/if}

    <div class="tiles three">
      {#if data.pinyin}
        {@render tile('hue-2', 'Pinyin', '/pinyin', pinyinLine, 'Laute hören und schreiben', pinyinIcon)}
      {/if}
      {#if data.tones}
        {@render tile('hue-1', 'Töne', '/toene', toneLine, 'Die vier Töne hören', toneIcon)}
      {/if}
      <button class="tile hue-8 zeichen" onclick={() => go('/zeichen')}>
        <span class="tile-icon hanzi zh" lang="zh-Hans" aria-hidden="true">字</span>
        <span class="tile-title">Zeichen üben</span>
        <span class="tile-sub">{bausteine ? 'Schreiben, Decks und Bausteine' : 'Schreiben mit Strichfolge'}</span>
      </button>
    </div>

    <h2 class="section-title lookup-title">Nachschlagen und lesen</h2>
    <div class="list lookup">
      <button class="list-item hue-7" onclick={() => go('/grammatik')}>
        <span class="row-icon" aria-hidden="true"><Icon name="blocks" size={20} /></span>
        <span class="grow row-text"><span class="row-title">Grammatik</span><span class="row-sub">Regeln aus deinen Lektionen</span></span>
        <span class="row-chev" aria-hidden="true"><Icon name="chevron" size={18} /></span>
      </button>
      <button class="list-item hue-4" onclick={() => go('/kultur')}>
        <span class="row-icon" aria-hidden="true"><Icon name="teacup" size={20} /></span>
        <span class="grow row-text"><span class="row-title">Kultur</span><span class="row-sub">Umgangsformen aus deinen Lektionen</span></span>
        <span class="row-chev" aria-hidden="true"><Icon name="chevron" size={18} /></span>
      </button>
    </div>
  </div>
</div>

<style>
  /* Die Seite passt ohne Scrollen auf den Bildschirm wie eine App: unten nur Platz für die Tab-Leiste und etwas Luft;
     passt es nicht, werden erst die Kacheln flacher, dann der große Knopf (fit, siehe unten) */
  .hub-page {
    padding-bottom: calc(var(--tabbar-space) + 12px);
  }
  .hub {
    max-width: 560px;
    margin: 0 auto;
  }
  /* großer Knopf in der Farbe Petrol, mit leichter Kante unten wie die geschafften Knoten im Pfad */
  .review {
    display: flex;
    align-items: center;
    gap: 16px;
    width: 100%;
    min-height: 164px;
    padding: 20px 20px 20px 22px;
    border: 0;
    border-radius: 22px;
    background: var(--u);
    color: var(--unit-ink);
    box-shadow: inset 0 -5px 0 rgb(0 0 0 / 0.16);
    font: inherit;
    text-align: left;
    cursor: pointer;
    touch-action: manipulation;
    -webkit-tap-highlight-color: transparent;
  }
  .review:global(.pressed):not(:disabled) {
    transform: translateY(2px);
    box-shadow: inset 0 -3px 0 rgb(0 0 0 / 0.16);
  }
  /* nichts fällig: hell statt kräftig, aber weiter antippbar */
  .review.quiet {
    background: var(--u-soft);
    color: var(--ink);
    box-shadow: inset 0 0 0 1px var(--u-line);
  }
  /* noch nichts gelernt: sieht gesperrt aus wie gesperrte Stationen im Pfad (grau, Schloss), nicht wie der wichtigste
     Knopf; die Zeile darunter sagt, wann er aufgeht */
  .review:disabled {
    cursor: default;
    background: var(--surface-2);
    color: var(--muted);
    box-shadow: none;
  }

  .review:focus-visible,
  .tile:focus-visible {
    outline: 3px solid var(--u);
    outline-offset: 3px;
  }
  /* was gerade am schwersten fällt: ruhige Zeile unter dem großen Knopf */
  .weak-line {
    display: flex;
    gap: 8px;
    align-items: flex-start;
    margin: 12px 6px 0;
    color: var(--muted);
    font-size: 0.92rem;
    line-height: 1.45;
  }
  .weak-line strong {
    color: var(--ink);
  }
  .weak-icon {
    flex: none;
    display: inline-flex;
    margin-top: 1px;
    color: var(--xp);
  }
  .review-icon {
    width: 64px;
    height: 64px;
    flex-shrink: 0;
    border-radius: 50%;
    display: inline-flex;
    align-items: center;
    justify-content: center;
    background: var(--unit-veil);
  }
  .review {
    -webkit-touch-callout: none;
    user-select: none;
  }
  .review-icon {
    position: relative;
  }
  .sr-only {
    position: absolute;
    width: 1px;
    height: 1px;
    overflow: hidden;
    clip-path: inset(50%);
    white-space: nowrap;
  }
  /* „Zeichen mit einmischen“ ist an: kleines 字 unten rechts am Kreis */
  .mix-badge {
    position: absolute;
    right: -3px;
    bottom: -3px;
    width: 40%;
    height: 40%;
    border-radius: 50%;
    display: inline-flex;
    align-items: center;
    justify-content: center;
    background: var(--surface);
    color: var(--u);
    font-size: 0.82rem;
    line-height: 1;
    box-shadow: 0 1px 3px rgb(0 0 0 / 0.18);
  }
  .mix-options {
    display: flex;
    flex-direction: column;
    gap: 10px;
  }
  .mix-option {
    display: flex;
    gap: 14px;
    align-items: center;
    padding: 12px 14px;
    border: 1.5px solid var(--line);
    border-radius: 16px;
    background: var(--surface);
    color: var(--ink);
    font: inherit;
    text-align: left;
    transition:
      border-color 0.2s,
      background-color 0.2s;
  }
  .mix-option[aria-checked='true'] {
    border-color: var(--accent);
    background: color-mix(in srgb, var(--accent) 7%, var(--surface));
  }
  .mix-mark {
    flex: none;
    width: 40px;
    height: 40px;
    border-radius: 50%;
    display: inline-flex;
    align-items: center;
    justify-content: center;
    background: var(--bg-soft, color-mix(in srgb, var(--ink) 6%, var(--surface)));
    color: var(--muted);
    font-size: 1.15rem;
  }
  .mix-option[aria-checked='true'] .mix-mark {
    background: var(--accent);
    color: #fff;
  }
  .mix-text {
    display: flex;
    flex-direction: column;
    gap: 2px;
    min-width: 0;
  }
  .mix-title {
    font-weight: 700;
  }
  .mix-sub {
    color: var(--muted);
    font-size: 0.9rem;
    line-height: 1.35;
  }
  .mix-hint {
    margin: 12px 4px 0;
    color: var(--muted);
    font-size: 0.85rem;
  }
  .review.quiet .review-icon {
    background: var(--surface);
    color: var(--u);
  }
  .review-text {
    flex: 1;
    min-width: 0;
    display: flex;
    flex-direction: column;
    gap: 4px;
  }
  .review-title {
    font-size: 1.5rem;
    font-weight: 800;
    line-height: 1.2;
  }
  .review-sub {
    font-size: 0.95rem;
    line-height: 1.35;
  }
  .review.quiet .review-sub {
    color: var(--muted);
  }
  .review:disabled .review-icon {
    background: var(--surface);
    color: var(--muted);
  }
  .review-count {
    min-width: 46px;
    height: 46px;
    padding: 0 10px;
    flex-shrink: 0;
    border-radius: 999px;
    display: inline-flex;
    align-items: center;
    justify-content: center;
    background: var(--unit-veil);
    font-size: 1.2rem;
    font-weight: 800;
  }
  /* Kacheln darunter, zwei nebeneinander */
  .tiles {
    display: grid;
    grid-template-columns: repeat(2, minmax(0, 1fr));
    grid-auto-rows: 1fr;
    gap: 12px;
    margin-top: 16px;
  }
  /* Symbol neben dem Titel, die Beschreibung darunter über die ganze Breite: die Kacheln bleiben flacher als der große
     Knopf darüber */
  .tile {
    position: relative;
    display: grid;
    grid-template-columns: auto minmax(0, 1fr);
    align-items: center;
    align-content: start;
    gap: 8px 10px;
    padding: 16px;
    border-radius: 18px;
    border: 1px solid var(--line);
    background: var(--surface);
    color: var(--ink);
    font: inherit;
    text-align: left;
    cursor: pointer;
    touch-action: manipulation;
    -webkit-tap-highlight-color: transparent;
  }
  button.tile:global(.pressed) {
    transform: scale(0.97);
  }
  .tile-icon {
    width: 44px;
    height: 44px;
    border-radius: 50%;
    display: inline-flex;
    align-items: center;
    justify-content: center;
    background: var(--u-soft);
    color: var(--u);
  }
  /* 字 (zì, Schriftzeichen) als Symbol für „Zeichen üben“ */
  .hanzi {
    font-size: 1.6rem;
    line-height: 1;
  }
  .glyph {
    font-size: 1.05rem;
    font-weight: 750;
  }
  /* die vier Tonzeichen in Tonfarben, zwei mal zwei */
  .marks {
    display: grid;
    grid-template-columns: repeat(2, 1fr);
    align-content: center;
    padding: 0 9px;
    font-size: 0.98rem;
    font-weight: 750;
    line-height: 1.1;
    text-align: center;
  }
  .tile-title {
    font-size: 1.02rem;
    font-weight: 750;
    line-height: 1.25;
  }
  .tile-sub {
    grid-column: 1 / -1;
    align-self: start;
    font-size: 0.86rem;
    line-height: 1.35;
    color: var(--muted);
  }
  /* drei Kacheln: „Zeichen üben“ über die ganze Breite unter Pinyin und Töne, damit das Raster kein Loch hat */
  .tiles.three .zeichen {
    grid-column: 1 / -1;
  }
  /* Nachschlagen und Lesen: ruhige Liste statt Kacheln, damit man auf einen Blick sieht, was Übung ist */
  .lookup-title {
    margin-top: 22px;
  }
  .row-icon {
    width: 36px;
    height: 36px;
    flex: none;
    border-radius: 50%;
    display: inline-flex;
    align-items: center;
    justify-content: center;
    background: var(--u-soft);
    color: var(--u);
  }
  .row-text {
    display: flex;
    flex-direction: column;
    gap: 1px;
    min-width: 0;
  }
  .row-title {
    font-weight: 700;
    line-height: 1.25;
  }
  .row-sub {
    font-size: 0.84rem;
    line-height: 1.3;
    color: var(--muted);
  }
  .row-chev {
    display: inline-flex;
    color: var(--muted);
  }
  .lookup .list-item {
    min-height: 58px;
    font: inherit;
  }
  /* flach (compact, siehe oben): Symbol neben dem Titel, weniger Rand, der Nachsatz des Hinweises fällt weg */
  .compact {
    padding-top: 6px;
    padding-bottom: calc(var(--tabbar-space) + 6px);
  }
  /* am Handy und wenn es eng wird, ist der große Knopf flacher (lean), bleibt aber höher als die Kacheln: er ist das
     Wichtigste der Seite */
  .lean .review {
    min-height: 116px;
    gap: 14px;
    padding: 14px 16px 16px 16px;
  }
  .lean .review-icon {
    width: 56px;
    height: 56px;
  }
  .lean .review-title {
    font-size: 1.35rem;
  }
  .lean .review-sub {
    font-size: 0.92rem;
  }
  .compact .weak-line {
    margin-top: 6px;
    font-size: 0.85rem;
    line-height: 1.35;
  }
  /* der Nachsatz fällt hier weg, der Hinweis bleibt bei höchstens zwei Zeilen */
  .compact .weak-more {
    display: none;
  }
  .compact .tiles {
    gap: 8px;
    margin-top: 8px;
  }
  .compact .tile {
    gap: 6px 8px;
    padding: 12px;
  }
  .compact .tile-icon {
    width: 38px;
    height: 38px;
  }
  .compact .marks {
    padding: 0 6px;
    font-size: 0.85rem;
  }
  .compact .hanzi {
    font-size: 1.35rem;
  }
  .compact .tile-sub {
    font-size: 0.8rem;
    line-height: 1.3;
  }
  .tiny .tile-sub {
    display: none;
  }
  /* Nachschlagen: flachere Zeilen, nur der Titel; im Hochformat untereinander, nebeneinander wären sie auf dem Handy
     zu gedrängt */
  .compact .lookup-title {
    margin: 14px 4px 6px;
  }
  .compact .lookup .list-item {
    min-height: 0;
    padding: 9px 12px;
  }
  .compact .row-sub {
    display: none;
  }
  .compact .row-icon {
    width: 32px;
    height: 32px;
  }
  /* ganz klein: noch flacher, damit beide Zeilen auch mit dem Hinweis über der Tab-Leiste bleiben */
  .tiny .review {
    min-height: 84px;
    padding: 12px 14px 14px 14px;
  }
  .tiny .review-icon {
    width: 46px;
    height: 46px;
  }
  .tiny .lookup .list-item {
    padding-top: 5px;
    padding-bottom: 5px;
  }
  .tiny .row-icon {
    width: 28px;
    height: 28px;
  }
  /* Handy quer: nebeneinander, sonst passt die Seite nicht ohne Scrollen ins Bild */
  @media (orientation: landscape) {
    .compact .lookup {
      display: grid;
      grid-template-columns: repeat(auto-fit, minmax(0, 1fr));
    }
    .compact .lookup .list-item {
      border-top: none;
    }
    .compact .lookup .list-item + .list-item {
      border-left: 1px solid var(--line);
    }
    .compact .row-chev {
      display: none;
    }
  }

  /* Querformat (Tablet quer, PC): so breit wie die Spalte der Seite (--col, bündig mit dem Titel), die Kacheln als Raster
     in einer Reihe unter dem großen Knopf */
  @media (orientation: landscape) and (min-width: 900px) and (min-height: 500px) {
    .hub {
      max-width: none;
    }
    .tiles {
      grid-template-columns: repeat(4, minmax(0, 1fr));
      gap: 16px;
      margin-top: 20px;
    }
    .tile {
      padding: 18px;
    }
    /* drei Kacheln in einer Reihe */
    .tiles.three {
      grid-template-columns: repeat(3, minmax(0, 1fr));
    }
    .tiles.three .zeichen {
      grid-column: auto;
    }
    .lookup {
      display: grid;
      grid-template-columns: repeat(auto-fit, minmax(0, 1fr));
    }
    .lookup .list-item {
      border-top: none;
    }
    .lookup .list-item + .list-item {
      border-left: 1px solid var(--line);
    }
  }

  /* Handy quer (Leiste links): die Kacheln in einer Reihe, sonst passt der Abschnitt darunter nicht mehr ins Bild */
  @media (orientation: landscape) and (max-height: 499px) and (min-width: 560px) {
    .tiles {
      grid-template-columns: repeat(4, minmax(0, 1fr));
    }
    .tiles.three {
      grid-template-columns: repeat(3, minmax(0, 1fr));
    }
    .tiles.three .zeichen {
      grid-column: auto;
    }
  }

  @media (hover: hover) and (pointer: fine) {
    .review:not(:disabled):hover {
      filter: brightness(1.05);
    }
    button.tile:hover {
      background: var(--surface-2);
    }
  }
</style>

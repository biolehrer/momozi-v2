<script lang="ts">
  // Bereich „Üben“ (Tab neben „Lernen“): alles, was zum Lernpfad dazukommt. Oben groß „Wiederholen“, die freie
  // Wiederholung der Lernkartei (#/wiederholen), mit den fälligen Wörtern und Sätzen (dueSummary in lib/memory.ts).
  // Darunter die Grundlagen als Kacheln: Pinyin (kurzer Pfad in Etappen und die Silbentabelle, #/pinyin,
  // views/pinyin/), Töne (Erklärung und Hörübung, #/toene); begonnene Pfade zeigen auf ihrer Kachel den Stand und die nächste Etappe, Zeichen üben (eigener Bereich aus Momozì mit Schreiben,
  // Abfragen, Wortsuche und Decks, #/zeichen, views/zeichen/), Grammatik (die Regeln aus dem Lernpfad nachlesen und mit
  // Sätzen aus Bausteinen üben, #/grammatik, views/GrammarList.svelte). Sprechen hat bewusst keine Kachel: Ohne KI klappt
  // die Prüfung nur ungefähr, deshalb gibt es Sprechübungen nur verstreut in den Runden; die Versuchsseite (#/sprechen)
  // liegt bei den Test-Schaltern in den Optionen. Der Bereich mit Clips echter Sprecher (#/clips, lib/clips.ts) ruht und hat vorerst keine Kachel. Weitere Zusatzübungen kommen als neue Kachel dazu. Jede Kachel hat eine der Farben der Einheiten, die Seite selbst bleibt in Tusche.
  // Die Übungen dahinter gehören zu keiner Einheit und nehmen die Akzentfarbe Siegelrot (Knöpfe, Balken, Auswahl).
  // Unter „Wiederholen“ steht, sobald sich etwas abzeichnet, welcher Bereich gerade am schwersten fällt
  // (lib/weak-areas.ts), etwa „Hören“: ein Hinweis, kein Knopf.
  // Beim ersten Öffnen, sobald es etwas zu wiederholen gibt, erklärt Momo kurz „Wiederholen“ und dass „Zeichen üben“
  // einen eigenen Plan hat (Hinweis „ueben“, lib/momo/hints.ts); der Knopf „Wiederholen“ bleibt scharf.
  import Header from '../components/Header.svelte'
  import Icon from '../components/Icon.svelte'
  import { course } from '../lib/course.svelte'
  import { dueSummary } from '../lib/memory'
  import { progress } from '../lib/progress.svelte'
  import { queueMomo } from '../lib/momo/momo.svelte'
  import { go } from '../lib/router.svelte'
  import { SKILL_AREAS, weakestAreas } from '../lib/weak-areas'
  import { MediaQuery } from 'svelte/reactivity'
  import { pathLine } from '../lib/pinyin-course'
  import type { Snippet } from 'svelte'

  type PathLine = ReturnType<typeof pathLine>
  import { loadPinyinProgress, pinyinProgress } from '../lib/pinyin-progress.svelte'
  import { loadToneProgress, toneProgress } from '../lib/tone-progress.svelte'

  const data = course.data!

  // Stand der kurzen Pfade auf ihren Kacheln (UI-Bericht vom 6.12.2026): „3 von 9 · Nächste: …“
  void loadPinyinProgress().catch(() => {})
  void loadToneProgress().catch(() => {})
  const pinyinLine = $derived(data.pinyin ? pathLine(data.pinyin, pinyinProgress.value) : null)
  const toneLine = $derived(data.tones?.units?.length ? pathLine({ units: data.tones.units }, toneProgress.value) : null)

  const summary = $derived(dueSummary(progress.items.values(), Date.now()))
  const due = $derived(summary.words + summary.sentences)
  const hasItems = $derived(progress.items.size > 0)

  $effect(() => {
    if (!hasItems) return
    return queueMomo(['ueben'], { spot: () => document.querySelector('.hub .review') })
  })

  const count = (n: number, one: string, many: string) => `${n} ${n === 1 ? one : many}`

  /** Bereiche, die gerade am schwersten fallen (einer, bei fast gleichem Stand zwei) */
  const weak = $derived(weakestAreas(progress.items.values()))
  /**
   * Flachere Kacheln, damit die Seite ohne Scrollen über die Tab-Leiste passt: am kleinen Handy (iPhone SE im Browser,
   * 375 × 548) immer, am iPhone im Browser (390 × 664), sobald der Hinweis darunter steht, was am schwersten fällt
   */
  const small = new MediaQuery('max-height: 620px')
  const short = new MediaQuery('max-height: 700px')
  const compact = $derived(small.current || (short.current && weak.length > 0))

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
      ].filter(Boolean)
      return `${parts.join(' und ')} ${due === 1 ? 'ist' : 'sind'} fällig.`
    }
    const when = summary.nextInDays === 1 ? 'morgen' : `in ${summary.nextInDays} Tagen`
    return `Gerade ist nichts fällig, das Nächste ${when}. Üben kannst du trotzdem.`
  })
</script>

{#snippet pinyinIcon()}<span class="tile-icon glyph" aria-hidden="true">pīn</span>{/snippet}
{#snippet toneIcon()}<span class="tile-icon marks" aria-hidden="true"
    ><span class="tone1">ā</span><span class="tone2">á</span><span class="tone3">ǎ</span><span class="tone4">à</span></span
  >{/snippet}

<!-- Kachel eines Bereichs mit Etappen: eine graue Zeile (vorher der Umfang, danach der Stand), begonnen ein dünner
     Balken und klein „Weiter“ direkt zur nächsten Etappe (UI-Plan vom 7.12.2026: höchstens zwei Tipps bis dorthin) -->
{#snippet tile(hue: string, title: string, to: string, line: PathLine | null, stageHref: (id: string) => string, icon: Snippet)}
  <div class="tile-wrap" class:with-go={!!line?.next}>
    <button class="tile {hue}" onclick={() => go(to)}>
      {@render icon()}
      <span class="tile-title">{title}</span>
      {#if line}<span class="tile-sub">{line.text}</span>{/if}
      {#if line && line.share > 0}<span class="tile-bar" aria-hidden="true"><span style="width: {100 * line.share}%"></span></span>{/if}
    </button>
    {#if line?.next}
      {@const nextId = line.next}
      <button class="tile-go" onclick={() => go(stageHref(nextId))}>Weiter <Icon name="chevron" size={14} stroke={3} /></button>
    {/if}
  </div>
{/snippet}

<svelte:head><title>Üben – Momozì 2</title></svelte:head>

<Header title="Üben" />

<div class="page no-dock hub-page" class:compact>
  <div class="hub">
    <!-- großer Knopf: Wiederholung der Lernkartei; ohne Fälliges ruhiger, ohne Einträge gesperrt -->
    <button class="review tint hue-5" class:quiet={!due} disabled={!hasItems} onclick={() => go('/wiederholen')}>
      <span class="review-icon" aria-hidden="true"><Icon name="replay" size={30} /></span>
      <span class="review-text">
        <span class="review-title">Wiederholen</span>
        <span class="review-sub">{dueLine}</span>
      </span>
      {#if due}<span class="review-count" aria-hidden="true">{due}</span>{/if}
    </button>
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

    <div class="tiles">
      {#if data.pinyin}
        {@render tile('hue-2', 'Pinyin', '/pinyin', pinyinLine, (id) => `/pinyin/etappe?id=${id}`, pinyinIcon)}
      {/if}
      {#if data.tones}
        {@render tile('hue-1', 'Töne', '/toene', toneLine, (id) => `/toene/etappe?id=${id}`, toneIcon)}
      {/if}
      <button class="tile hue-8" onclick={() => go('/zeichen')}>
        <span class="tile-icon hanzi zh" lang="zh-Hans" aria-hidden="true">字</span>
        <span class="tile-title">Zeichen üben</span>
        <span class="tile-sub">Schreiben mit Strichfolge</span>
      </button>
      <button class="tile hue-7" onclick={() => go('/grammatik')}>
        <span class="tile-icon" aria-hidden="true"><Icon name="blocks" size={26} /></span>
        <span class="tile-title">Grammatik</span>
        <span class="tile-sub">Regeln aus deinen Lektionen</span>
      </button>
    </div>
  </div>
</div>

<style>
  /* Die Seite passt ohne Scrollen auf den Bildschirm wie eine App: unten nur Platz für die Tab-Leiste und etwas Luft;
     an kleinen Handys werden Knopf und Kacheln flacher (siehe unten) */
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
    min-height: 116px;
    padding: 18px 18px 18px 20px;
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
  .review:active:not(:disabled) {
    transform: translateY(2px);
    box-shadow: inset 0 -3px 0 rgb(0 0 0 / 0.16);
  }
  /* nichts fällig: hell statt kräftig, aber weiter antippbar */
  .review.quiet {
    background: var(--u-soft);
    color: var(--ink);
    box-shadow: inset 0 0 0 1px var(--u-line);
  }
  .review:disabled {
    cursor: default;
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
    width: 58px;
    height: 58px;
    flex-shrink: 0;
    border-radius: 50%;
    display: inline-flex;
    align-items: center;
    justify-content: center;
    background: var(--unit-veil);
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
    font-size: 1.35rem;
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
    gap: 12px;
    margin-top: 16px;
  }
  .tile {
    position: relative;
    display: flex;
    flex-direction: column;
    align-items: flex-start;
    gap: 3px;
    min-height: 150px;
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
  button.tile:active {
    background: var(--surface-2);
  }
  .tile-icon {
    width: 50px;
    height: 50px;
    margin-bottom: 10px;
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
    font-size: 0.86rem;
    line-height: 1.35;
    color: var(--muted);
  }
  .tile-wrap {
    position: relative;
    display: grid;
  }
  /* dünner Balken: Stand eines begonnenen Pfads */
  .tile-bar {
    width: 100%;
    height: 4px;
    margin-top: 6px;
    border-radius: 2px;
    background: var(--trail-off);
    overflow: hidden;
  }
  .tile-bar span {
    display: block;
    height: 100%;
    background: var(--u);
  }
  .with-go .tile {
    padding-bottom: 52px;
  }
  /* klein „Weiter“ unten in der Kachel, führt direkt zur nächsten Etappe */
  .tile-go {
    position: absolute;
    left: 12px;
    bottom: 12px;
    display: inline-flex;
    align-items: center;
    gap: 2px;
    min-height: 34px;
    padding: 0 10px 0 12px;
    border: none;
    border-radius: 999px;
    background: var(--u-soft);
    color: var(--u);
    font: inherit;
    font-size: 0.85rem;
    font-weight: 750;
    cursor: pointer;
    touch-action: manipulation;
  }
  /* flach (compact, siehe oben): Symbol neben dem Titel, weniger Rand, der Nachsatz des Hinweises fällt weg */
  .compact {
    padding-top: 6px;
    padding-bottom: calc(var(--tabbar-space) + 6px);
  }
  .compact .review {
    min-height: 0;
    gap: 12px;
    padding: 12px 14px 14px 14px;
  }
  .compact .review-icon {
    width: 46px;
    height: 46px;
  }
  .compact .review-title {
    font-size: 1.2rem;
  }
  .compact .review-sub {
    font-size: 0.88rem;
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
  /* Symbol neben dem Titel statt darüber, die Beschreibung darunter über die ganze Breite */
  .compact .tile {
    display: grid;
    grid-template-columns: auto minmax(0, 1fr);
    align-items: center;
    gap: 6px 8px;
    min-height: 0;
    padding: 12px;
  }
  .compact .tile-icon {
    width: 38px;
    height: 38px;
    margin-bottom: 0;
  }
  .compact .tile-sub {
    grid-column: 1 / -1;
    align-self: start;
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
      justify-content: flex-start;
      min-height: 180px;
      padding: 20px;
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

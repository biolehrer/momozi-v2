<script lang="ts">
  // Bereich „Üben“ (Tab neben „Lernen“): alles, was zum Lernpfad dazukommt. Oben groß „Wiederholen“, die freie
  // Wiederholung der Lernkartei (#/wiederholen), mit den fälligen Wörtern und Sätzen (dueSummary in lib/memory.ts).
  // Darunter die Grundlagen als Kacheln: Pinyin lernen (kurzer Pfad in Etappen und die Silbentabelle, #/pinyin,
  // views/pinyin/), Töne (Erklärung und Hörübung, #/toene), Zeichen üben (eigener Bereich aus Momozì mit Schreiben,
  // Abfragen, Wortsuche und Decks, #/zeichen, views/zeichen/), Grammatik (die Regeln aus dem Lernpfad nachlesen und mit
  // Sätzen aus Bausteinen üben, #/grammatik, views/GrammarList.svelte), je Stufe ein Probetest im Format der echten
  // HSK-Prüfung mit Uhr (#/probetest?stufe=N, views/MockExam.svelte). Sprechen hat bewusst keine Kachel: Ohne KI klappt
  // die Prüfung nur ungefähr, deshalb gibt es Sprechübungen nur verstreut in den Runden; die Versuchsseite (#/sprechen)
  // liegt bei den Test-Schaltern in den Optionen. Der Bereich mit Clips echter Sprecher (#/clips, lib/clips.ts) ruht und hat vorerst keine Kachel. Weitere Zusatzübungen kommen als neue Kachel dazu. Jede Kachel hat eine der Farben der Einheiten, die Seite selbst bleibt in Tusche.
  // Die Übungen dahinter gehören zu keiner Einheit und nehmen die Akzentfarbe Siegelrot (Knöpfe, Balken, Auswahl).
  // Unter „Wiederholen“ steht, sobald sich etwas abzeichnet, welcher Bereich gerade am schwersten fällt
  // (lib/weak-areas.ts), etwa „Hören“: ein Hinweis, kein Knopf.
  import Header from '../components/Header.svelte'
  import Icon from '../components/Icon.svelte'
  import { course } from '../lib/course.svelte'
  import { dueSummary } from '../lib/memory'
  import { mockReady } from '../lib/mock-exam'
  import { progress } from '../lib/progress.svelte'
  import { go } from '../lib/router.svelte'
  import { SKILL_AREAS, weakestAreas } from '../lib/weak-areas'

  const data = course.data!

  const summary = $derived(dueSummary(progress.items.values(), Date.now()))
  const due = $derived(summary.words + summary.sentences)
  const hasItems = $derived(progress.items.size > 0)
  /** Stufen mit Probetest (alle Teile ohne Bilder haben geprüfte Aufgaben) */
  const mockLevels = [...data.mock].flatMap(([lv, f]) => (mockReady(f) ? [lv] : []))

  const count = (n: number, one: string, many: string) => `${n} ${n === 1 ? one : many}`

  /** Bereiche, die gerade am schwersten fallen (einer, bei fast gleichem Stand zwei) */
  const weak = $derived(weakestAreas(progress.items.values()))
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

<svelte:head><title>Üben – Momozì 2</title></svelte:head>

<Header title="Üben" />

<div class="page no-dock">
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
            >Gerade am schwersten: <strong>{SKILL_AREAS[weak[0].area].name}</strong> ({weakItems(weak[0].words, weak[0].sentences)}). Die
            Wiederholung übt sie gezielt so.</span
          >
        {:else}
          <span
            >Gerade am schwersten: <strong>{SKILL_AREAS[weak[0].area].name}</strong> und <strong>{SKILL_AREAS[weak[1].area].name}</strong>. Die
            Wiederholung übt das gezielt.</span
          >
        {/if}
      </p>
    {/if}

    <div class="tiles">
      {#if data.pinyin}
        <button class="tile hue-2" onclick={() => go('/pinyin')}>
          <span class="tile-icon glyph" aria-hidden="true">pīn</span>
          <span class="tile-title">Pinyin lernen</span>
          <span class="tile-sub">Laute, Schreibweise und die große Silbentabelle</span>
        </button>
      {/if}
      {#if data.tones}
        <button class="tile hue-1" onclick={() => go('/toene')}>
          <span class="tile-icon marks" aria-hidden="true"
            ><span class="tone1">ā</span><span class="tone2">á</span><span class="tone3">ǎ</span><span class="tone4">à</span></span
          >
          <span class="tile-title">Töne</span>
          <span class="tile-sub">Erklärung und Hörübung</span>
        </button>
      {/if}
      <button class="tile hue-8" onclick={() => go('/zeichen')}>
        <span class="tile-icon hanzi zh" lang="zh-Hans" aria-hidden="true">字</span>
        <span class="tile-title">Zeichen üben</span>
        <span class="tile-sub">Schreiben mit Strichfolge, Wörter und Decks</span>
      </button>
      <button class="tile hue-7" onclick={() => go('/grammatik')}>
        <span class="tile-icon" aria-hidden="true"><Icon name="blocks" size={26} /></span>
        <span class="tile-title">Grammatik</span>
        <span class="tile-sub">Regeln nachlesen und mit Sätzen üben</span>
      </button>
      {#each mockLevels as lv (lv)}
        <button class="tile hue-3" onclick={() => go(`/probetest?stufe=${lv}`)}>
          <span class="tile-icon" aria-hidden="true"><Icon name="clock" size={26} /></span>
          <span class="tile-title">Probetest HSK {lv}</span>
          <span class="tile-sub">Aufgaben wie in der echten Prüfung, mit Uhr</span>
        </button>
      {/each}
    </div>
  </div>
</div>

<style>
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
  @media (hover: hover) and (pointer: fine) {
    .review:not(:disabled):hover {
      filter: brightness(1.05);
    }
    button.tile:hover {
      background: var(--surface-2);
    }
  }
</style>

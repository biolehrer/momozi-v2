<script lang="ts" generics="S extends { id: string; title: string; glyph: string }">
  // Kurzer Pfad in Etappen, gemeinsam für „Pinyin“ (views/pinyin/PinyinPath.svelte) und „Töne“
  // (views/tones/TonePath.svelte), gebaut wie die Liste unter „Grammatik“ (UI-Plan vom 7.12.2026: dieselben Bausteine in
  // allen Bereichen, ein Ding hat einen Namen, ein roter Knopf je Bildschirm). Oben eine kurze Einführung (`intro`, mit
  // „Mehr dazu“ für den Rest, `more`), darunter eine Zeile Fortschritt mit dünnem Balken. Die Teile sind kleine
  // Überschriften, ihre Etappen Zeilen in einer Karte: links der Stand (Häkchen geschafft, Pfeil als Nächstes, leerer
  // Kreis offen), dann Titel und eine Zeile (`sub`), rechts ein Pfeil. Alle Etappen sind offen; nur die nächste ist
  // hervorgehoben und trägt den einzigen Knopf, „Start“ bzw. „Weiter“. Keine Dauerbewegung.
  // Frühere Rückmeldungen des Nutzers: wenig Text auf den ersten Blick (30.11.2026); kein Siegel, kein Verweis auf den
  // Nachbarbereich, keine Bilder als Pfad (7.12.2026).
  import { onMount, tick, type Snippet } from 'svelte'
  import Icon from './Icon.svelte'
  import { allStages, doneCount, nextStage, type PinyinProgress } from '../lib/pinyin/pinyin-course'
  import { go } from '../lib/router.svelte'

  let {
    units,
    progress,
    load,
    href,
    intro,
    more,
    sub,
    notice,
  }: {
    units: readonly { id: string; title: string; stages: readonly S[] }[]
    progress: PinyinProgress
    /** lädt den Lernstand (einmal) */
    load: () => Promise<void>
    /** Adresse einer Etappe */
    href: (id: string) => string
    /** Einführung, höchstens zwei Sätze */
    intro: Snippet
    /** der Rest der Einführung hinter „Mehr dazu“ */
    more?: Snippet
    /** eine Zeile unter dem Titel einer Etappe */
    sub: Snippet<[S]>
    /** Hinweis über der Liste, etwa eine gezielte Runde unter „Töne“ */
    notice?: Snippet
  } = $props()

  const file = $derived({ units })
  const next = $derived(nextStage(file, progress))
  const done = $derived(doneCount(file, progress))
  const total = $derived(allStages(file).length)
  let moreOpen = $state(false)

  // beim Öffnen die nächste Etappe in den Blick holen, sobald schon etwas geschafft ist
  onMount(async () => {
    await load()
    await tick()
    if (!doneCount(file, progress)) return
    document.querySelector('.stage-row.next')?.scrollIntoView({ block: 'center' })
  })
</script>

<div class="page path">
  <section class="intro">
    {@render intro()}
    {#if more}
      {#if moreOpen}<div class="more">{@render more()}</div>{/if}
      <button class="more-btn" aria-expanded={moreOpen} onclick={() => (moreOpen = !moreOpen)}>{moreOpen ? 'Weniger' : 'Mehr dazu'}</button>
    {/if}
  </section>

  <div class="tally">
    <span class="muted small">{done ? `${done} von ${total} geschafft` : `${total} Etappen`}</span>
    <span class="bar" aria-hidden="true"><span style="width: {(100 * done) / Math.max(1, total)}%"></span></span>
  </div>
  {#if notice}<div class="path-notice">{@render notice()}</div>{/if}

  {#each units as unit (unit.id)}
    <section class="unit" aria-labelledby="unit-{unit.id}">
      <h2 class="unit-title" id="unit-{unit.id}">{unit.title}</h2>
      <div class="list stages">
        {#each unit.stages as stage (stage.id)}
          {@const isDone = !!progress.stages[stage.id]}
          {@const isNext = next?.id === stage.id}
          <div class="stage-row" class:next={isNext}>
            <button class="list-item stage" onclick={() => go(href(stage.id))}>
              <span class="status" class:done={isDone} class:next={isNext} aria-hidden="true">
                {#if isDone}<Icon name="check" size={16} stroke={3} />{:else if isNext}<Icon name="chevron" size={18} stroke={3} />{/if}
              </span>
              <span class="grow">
                <span class="s-title">{stage.title}</span>
                <span class="s-sub">{@render sub(stage)}</span>
              </span>
              <span class="sr-only">{isDone ? '(geschafft)' : isNext ? '(als Nächstes)' : ''}</span>
              <span class="s-chev" aria-hidden="true"><Icon name="chevron" size={18} /></span>
            </button>
            {#if isNext}
              <button class="btn primary go" onclick={() => go(href(stage.id))}>{done ? 'Weiter' : 'Start'}</button>
            {/if}
          </div>
        {/each}
      </div>
    </section>
  {/each}
</div>

<style>
  .path {
    padding-bottom: calc(var(--tabbar-space) + 24px);
  }
  .intro {
    margin: 4px 4px 0;
  }
  .intro :global(p) {
    margin: 0;
    line-height: 1.5;
  }
  .intro :global(p + p),
  .more {
    margin-top: 8px;
  }
  .more-btn {
    margin: 2px 0 0 -8px;
    min-height: 36px;
    padding: 0 8px;
    border: none;
    border-radius: 10px;
    background: none;
    color: var(--accent);
    font: inherit;
    font-size: 0.92rem;
    font-weight: 650;
    cursor: pointer;
  }
  /* eine Zeile Fortschritt mit dünnem Balken */
  .tally {
    display: flex;
    align-items: center;
    gap: 12px;
    margin: 14px 4px 0;
  }
  .tally .small {
    flex-shrink: 0;
  }
  .bar {
    flex: 1;
    height: 4px;
    border-radius: 2px;
    background: var(--trail-off);
    overflow: hidden;
  }
  .bar span {
    display: block;
    height: 100%;
    border-radius: 2px;
    background: var(--accent);
  }
  .path-notice {
    margin-top: 12px;
  }
  .unit {
    margin-top: 20px;
  }
  /* Teil: eine kleine Überschrift */
  .unit-title {
    margin: 0 4px 8px;
    font-size: 0.78rem;
    font-weight: 750;
    letter-spacing: 0.06em;
    text-transform: uppercase;
    color: var(--muted);
  }
  .stages {
    background: var(--surface);
    border: 1px solid var(--line);
    border-radius: var(--radius);
    overflow: hidden;
  }
  .stage-row + .stage-row {
    border-top: 1px solid var(--line);
  }
  .stage {
    border-top: none;
  }
  /* die nächste Etappe: hervorgehoben, mit dem einzigen Knopf */
  .stage-row.next {
    background: var(--accent-soft);
    padding-bottom: 12px;
  }
  .go {
    display: flex;
    width: calc(100% - 28px);
    margin: 0 14px;
  }
  .status {
    flex-shrink: 0;
    width: 28px;
    height: 28px;
    border-radius: 50%;
    display: inline-flex;
    align-items: center;
    justify-content: center;
    border: 2px solid var(--outline);
    color: var(--accent);
  }
  .status.done {
    border-color: var(--accent);
    background: var(--accent);
    color: var(--accent-ink);
  }
  .status.next {
    border-color: var(--accent);
    background: var(--surface);
  }
  .s-title {
    display: block;
    font-weight: 650;
    line-height: 1.3;
  }
  .s-sub {
    display: -webkit-box;
    margin-top: 2px;
    font-size: 0.875rem;
    line-height: 1.4;
    color: var(--muted);
    -webkit-line-clamp: 2;
    line-clamp: 2;
    -webkit-box-orient: vertical;
    overflow: hidden;
  }
  .s-chev {
    display: inline-flex;
    flex-shrink: 0;
    color: var(--muted);
  }
  .sr-only {
    position: absolute;
    width: 1px;
    height: 1px;
    overflow: hidden;
    clip: rect(0 0 0 0);
    white-space: nowrap;
  }
  /* Querformat (Tablet quer, PC): die Teile nebeneinander */
  @media (orientation: landscape) and (min-width: 1100px) and (min-height: 500px) {
    .path {
      display: grid;
      grid-template-columns: repeat(auto-fit, minmax(260px, 1fr));
      column-gap: 24px;
      align-items: start;
    }
    .intro,
    .tally,
    .path-notice {
      grid-column: 1 / -1;
    }
  }
  @media (hover: hover) and (pointer: fine) {
    .stage:hover {
      background: var(--surface-2);
    }
    .stage-row.next .stage:hover {
      background: transparent;
    }
    .more-btn:hover {
      background: var(--accent-soft);
    }
  }
</style>

<script module lang="ts">
  /** geschaffte Etappen beim letzten Blick je Pfad (nur im Speicher: Nach dem Start der App bleibt alles still) */
  const seen = new Map<string, Set<string>>()
</script>

<script lang="ts" generics="S extends { id: string; title: string; glyph: string }">
  // Kurzer Pfad in Etappen, gemeinsam für „Pinyin üben“ (views/pinyin/PinyinPath.svelte) und „Töne“
  // (views/tones/TonePath.svelte): Teile mit Kopf (klein „Teil 1“, Titel, ein Satz), darunter die Etappen als Knoten mit
  // Kürzel und Titel. Alle Etappen sind offen; die erste noch nicht geschaffte trägt „Als Nächstes“, geschaffte sind rot
  // gefüllt. Oben eine kurze Einführung, die zuklappt, sobald eine Etappe geschafft ist; dann öffnet der Pfad bei der
  // nächsten Etappe. Darüber auf Wunsch ein Hinweis (`notice`), unten klein der Weg zum Nachbarbereich (`foot`).
  // Am Ende wartet das Siegel des Pfads (`seal`, wie das Siegel einer Rolle im Lernpfad): blass, bis alle Etappen
  // geschafft sind, dann rot aufgedrückt. Aufgestempelt wird es am Ende der Runde, die den Pfad abschließt.
  // Rückmeldung des Nutzers vom 30.11.2026: wenig Text auf den ersten Blick, Köpfe der Teile klar abgesetzt, der Pfad
  // soll nicht wie der Hauptpfad aussehen.
  // Statt der Knotenliste kann der Bereich ein eigenes Bild zeichnen (`board`, UI-Bericht vom 6.12.2026: Töne als
  // Tonleiter, Pinyin als Silbentafel, components/stages/). Oben steht dann ein Kopf mit Fortschrittsring und der
  // nächsten Etappe zum Antippen. Neu geschaffte Etappen (seit dem letzten Blick auf diesen Pfad) bekommt das Bild als
  // `fresh` mit, um sie kurz aufzustempeln.
  import { onDestroy, onMount, tick, type Snippet } from 'svelte'
  import Icon from './Icon.svelte'
  import RollSeal from './RollSeal.svelte'
  import { allStages, doneCount, nextStage, type PinyinProgress } from '../lib/pinyin-course'
  import { go } from '../lib/router.svelte'
  import { newlyDone } from '../lib/stage-art'

  interface BoardState {
    done: (id: string) => boolean
    next: string | undefined
    fresh: ReadonlySet<string>
  }

  let {
    units,
    progress,
    load,
    href,
    introTitle,
    intro,
    notice,
    foot,
    seal,
    board,
    trail,
  }: {
    units: readonly { id: string; title: string; text: string; stages: readonly S[] }[]
    progress: PinyinProgress
    /** lädt den Lernstand (einmal) */
    load: () => Promise<void>
    /** Adresse einer Etappe */
    href: (id: string) => string
    /** Überschrift der zugeklappten Einführung („Was ist Pinyin?“) */
    introTitle: string
    intro: Snippet
    /** Hinweis über dem Pfad, etwa eine gezielte Runde unter „Töne“ */
    notice?: Snippet
    foot?: Snippet
    /** Siegel am Ende (lib/pinyin-course.ts, PATH_SEALS) */
    seal?: { hanzi: string; name: string }
    /** eigenes Bild statt der Knotenliste (über alle Teile) */
    board?: Snippet<[BoardState]>
    /** eigenes Bild je Teil statt seiner Knoten (unter dem Kopf des Teils); `offset`: Etappen davor */
    trail?: Snippet<[(typeof units)[number], number, BoardState]>
  } = $props()

  const file = $derived({ units })
  const next = $derived(nextStage(file, progress))
  const done = $derived(doneCount(file, progress))
  const total = $derived(allStages(file).length)
  const isDone = (id: string) => !!progress.stages[id]
  /** eigenes Bild statt der Knotenliste */
  const drawn = $derived(!!board || !!trail)
  /** Etappen vor jedem Teil */
  const offsets = $derived(units.map((_, i) => units.slice(0, i).reduce((n, u) => n + u.stages.length, 0)))
  /** Lernstand geladen (vorher stünde alles kurz auf „nichts geschafft“) */
  let loaded = $state(false)
  const key = $derived(units.map((u) => u.id).join('|'))
  let fresh = $state.raw<ReadonlySet<string>>(new Set())
  /** Ring im Kopf: Umfang des Kreises mit Radius 20 */
  const RING = 2 * Math.PI * 20

  // beim Öffnen die nächste Etappe in die Mitte holen, sobald schon etwas geschafft ist
  onMount(async () => {
    await load()
    const now = Object.keys(progress.stages)
    fresh = newlyDone(seen.get(key), now)
    loaded = true
    await tick()
    if (!doneCount(file, progress) || drawn) return
    document.querySelector('.node.next')?.scrollIntoView({ block: 'center' })
  })
  onDestroy(() => {
    if (loaded) seen.set(key, new Set(Object.keys(progress.stages)))
  })
</script>

<div class="page path">
  {#if drawn}
    {#if done}
      <details class="intro">
        <summary>{introTitle}</summary>
        {@render intro()}
      </details>
    {:else}
      <section class="intro">
        {@render intro()}
      </section>
    {/if}
    {#if loaded}
      <!-- Kopf: Fortschritt als Ring, daneben die nächste Etappe zum Antippen -->
      {#if next}
        <button class="ahead" onclick={() => go(href(next.id))}>
          {@render ring()}
          <span class="a-text">
            <span class="a-kicker">{done ? 'Weiter mit' : 'Los geht’s mit'}</span>
            <span class="a-title">{next.title}</span>
          </span>
          <Icon name="chevron" size={18} />
        </button>
      {:else}
        <div class="ahead all">
          {@render ring()}
          <span class="a-text">
            <span class="a-kicker">Alle {total} Etappen geschafft</span>
            <span class="a-title">Zum Wiederholen eine Etappe antippen</span>
          </span>
        </div>
      {/if}
    {/if}
  {:else if done}
    <details class="intro">
      <summary>{introTitle}</summary>
      {@render intro()}
    </details>
    <p class="tally muted small">{done} von {total} Etappen geschafft</p>
  {:else}
    <section class="intro">
      {@render intro()}
    </section>
  {/if}
  {#if notice}<div class="path-notice">{@render notice()}</div>{/if}

  {#if board}
    {@render board({ done: isDone, next: next?.id, fresh })}
  {:else}
  {#each units as unit, ui (unit.id)}
    <section class="unit" aria-labelledby="unit-{unit.id}">
      <header class="unit-head">
        <p class="kicker">Teil {ui + 1}</p>
        <h2 id="unit-{unit.id}">{unit.title}</h2>
        <p class="unit-text">{unit.text}</p>
      </header>
      {#if trail}
        {@render trail(unit, offsets[ui], { done: isDone, next: next?.id, fresh })}
      {:else}
      <ol class="trail">
        {#each unit.stages as stage (stage.id)}
          {@const isDone = !!progress.stages[stage.id]}
          {@const isNext = next?.id === stage.id}
          <li>
            <button class="node" class:done={isDone} class:next={isNext} onclick={() => go(href(stage.id))}>
              <span class="dot" aria-hidden="true">
                <span class="glyph">{stage.glyph}</span>
                {#if isDone}<span class="check"><Icon name="check" size={14} stroke={3} /></span>{/if}
              </span>
              <span class="label">
                <span class="title">{stage.title}</span>
                {#if isNext}<span class="pill">Als Nächstes</span>{/if}
              </span>
              <span class="sr-only">{isDone ? '(geschafft)' : ''}</span>
            </button>
          </li>
        {/each}
      </ol>
      {/if}
    </section>
  {/each}
  {/if}

  {#if seal}
    {@const sealed = total > 0 && done === total}
    <div class="finale" class:sealed>
      <span class="f-seal"><RollSeal hanzi={seal.hanzi} {sealed} faint={!sealed} /></span>
      <span class="label">
        <span class="title">{sealed ? `${seal.name} geschafft` : `${seal.name}-Siegel`}</span>
        <span class="muted small">{sealed ? 'Alle Etappen abgehakt' : `Nach allen ${total} Etappen`}</span>
      </span>
    </div>
  {/if}

  {#if foot}<div class="foot">{@render foot()}</div>{/if}
</div>

{#snippet ring()}
  <span class="ring" aria-label="{done} von {total} Etappen geschafft">
    <svg viewBox="0 0 48 48" aria-hidden="true">
      <circle class="r-off" cx="24" cy="24" r="20" />
      <circle class="r-on" cx="24" cy="24" r="20" stroke-dasharray="{(RING * done) / Math.max(1, total)} {RING}" />
    </svg>
    <span class="r-num">{done}/{total}</span>
  </span>
{/snippet}

<style>
  .path {
    padding-bottom: calc(var(--tabbar-space) + 24px);
  }
  .intro {
    padding: 12px 16px;
    border-radius: 16px;
    background: var(--surface);
    border: 1px solid var(--line);
  }
  .intro :global(p) {
    margin: 0;
    line-height: 1.5;
  }
  .intro :global(p + p) {
    margin-top: 8px;
  }
  details.intro[open] summary {
    margin-bottom: 8px;
  }
  summary {
    font-weight: 650;
    cursor: pointer;
  }
  .tally {
    margin: 10px 4px 0;
  }
  /* Kopf mit Ring und nächster Etappe */
  .ahead {
    width: 100%;
    display: flex;
    align-items: center;
    gap: 14px;
    margin-top: 12px;
    padding: 10px 14px 10px 10px;
    border-radius: 18px;
    border: 1px solid var(--line);
    border-bottom-width: 3px;
    background: var(--surface);
    color: var(--ink);
    font: inherit;
    text-align: left;
    cursor: pointer;
    touch-action: manipulation;
  }
  .ahead.all {
    cursor: default;
  }
  .a-text {
    flex: 1;
    min-width: 0;
    display: flex;
    flex-direction: column;
    gap: 2px;
  }
  .a-kicker {
    font-size: 0.78rem;
    font-weight: 750;
    color: var(--accent);
  }
  .a-title {
    font-weight: 700;
    font-size: 1.05rem;
    line-height: 1.25;
  }
  .ring {
    position: relative;
    flex-shrink: 0;
    width: 52px;
    height: 52px;
  }
  .ring svg {
    width: 100%;
    height: 100%;
    transform: rotate(-90deg);
  }
  .ring circle {
    fill: none;
    stroke-width: 5;
  }
  .r-off {
    stroke: var(--trail-off);
  }
  .r-on {
    stroke: var(--accent);
    stroke-linecap: round;
    transition: stroke-dasharray 0.6s ease-out;
  }
  .r-num {
    position: absolute;
    inset: 0;
    display: flex;
    align-items: center;
    justify-content: center;
    font-size: 0.8rem;
    font-weight: 750;
  }
  .unit {
    margin-top: 28px;
  }
  /* Kopf eines Teils: klein „Teil 1“, Titel, ein kurzer Satz, durch eine feine Linie vom Pfad abgesetzt */
  .unit-head {
    display: flex;
    flex-direction: column;
    gap: 2px;
    margin: 0 4px 10px;
    padding-bottom: 12px;
    border-bottom: 1px solid var(--line);
  }
  .kicker {
    margin: 0;
    font-size: 0.75rem;
    font-weight: 750;
    letter-spacing: 0.06em;
    text-transform: uppercase;
    color: var(--accent);
  }
  .unit-head h2 {
    margin: 0;
    font-size: 1.3rem;
    line-height: 1.25;
  }
  .unit-text {
    margin: 2px 0 0;
    color: var(--muted);
    font-size: 0.92rem;
    line-height: 1.4;
  }
  /* Knoten untereinander, verbunden durch eine Linie durch die Mitte der Kreise */
  .trail {
    position: relative;
    list-style: none;
    margin: 0;
    padding: 0;
  }
  .trail::before {
    content: '';
    position: absolute;
    left: 33px;
    top: 34px;
    bottom: 34px;
    width: 4px;
    border-radius: 2px;
    background: var(--trail-off);
  }
  .node {
    position: relative;
    display: flex;
    align-items: center;
    gap: 14px;
    width: 100%;
    padding: 6px 4px;
    border: 0;
    border-radius: 18px;
    background: none;
    color: var(--ink);
    font: inherit;
    text-align: left;
    cursor: pointer;
    touch-action: manipulation;
    -webkit-tap-highlight-color: transparent;
  }
  .node:focus-visible {
    outline: 3px solid var(--accent);
    outline-offset: 2px;
  }
  .dot {
    position: relative;
    flex-shrink: 0;
    width: 60px;
    height: 60px;
    border-radius: 50%;
    display: inline-flex;
    align-items: center;
    justify-content: center;
    background: var(--surface);
    border: 3px solid var(--line);
    box-shadow: inset 0 -4px 0 rgb(0 0 0 / 0.06);
    transition: transform 0.08s;
  }
  .node:active .dot {
    transform: scale(0.95);
  }
  .glyph {
    font-size: 1.05rem;
    font-weight: 750;
    letter-spacing: 0.01em;
    white-space: nowrap;
  }
  .node.done .dot {
    background: var(--accent);
    border-color: var(--accent);
    color: var(--accent-ink);
    box-shadow: inset 0 -4px 0 rgb(0 0 0 / 0.16);
  }
  .node.next .dot {
    border-color: var(--accent);
    color: var(--accent);
    box-shadow: 0 0 0 5px var(--accent-soft);
  }
  .check {
    position: absolute;
    right: -4px;
    bottom: -4px;
    width: 22px;
    height: 22px;
    border-radius: 50%;
    display: inline-flex;
    align-items: center;
    justify-content: center;
    background: var(--surface);
    color: var(--accent);
    border: 2px solid var(--accent);
  }
  .label {
    min-width: 0;
    display: flex;
    flex-direction: column;
    align-items: flex-start;
    gap: 4px;
  }
  .title {
    font-weight: 700;
    font-size: 1.05rem;
    line-height: 1.25;
  }
  /* Siegel am Ende, unter dem letzten Teil auf der Linie der Knoten */
  .finale {
    display: flex;
    align-items: center;
    gap: 14px;
    margin-top: 22px;
    padding: 6px 4px;
  }
  .f-seal {
    flex-shrink: 0;
    width: 60px;
    height: 60px;
  }
  .finale .label {
    gap: 2px;
  }
  .finale:not(.sealed) .title {
    color: var(--muted);
  }
  .pill {
    padding: 2px 9px;
    border-radius: 999px;
    background: var(--accent-soft);
    color: var(--accent);
    font-size: 0.75rem;
    font-weight: 750;
  }
  .sr-only {
    position: absolute;
    width: 1px;
    height: 1px;
    overflow: hidden;
    clip: rect(0 0 0 0);
    white-space: nowrap;
  }
  /* Weg zum Nachbarbereich: klein am Ende des Pfads */
  .foot {
    display: flex;
    justify-content: center;
    margin-top: 28px;
  }
  .foot :global(.foot-link) {
    display: inline-flex;
    align-items: center;
    gap: 8px;
    min-height: 40px;
    padding: 4px 12px 4px 14px;
    border: 1px solid var(--line);
    border-radius: 999px;
    background: var(--surface);
    color: var(--muted);
    font: inherit;
    font-size: 0.9rem;
    font-weight: 650;
    cursor: pointer;
    touch-action: manipulation;
  }
  /* Querformat (Tablet quer, PC): die Teile nebeneinander statt untereinander, so passt der ganze Pfad auf einen Blick */
  @media (orientation: landscape) and (min-width: 1100px) and (min-height: 500px) {
    .path {
      display: grid;
      grid-template-columns: repeat(auto-fit, minmax(260px, 1fr));
      column-gap: 32px;
      align-items: start;
    }
    .intro,
    .tally,
    .ahead,
    .path-notice,
    .foot,
    .path > :global(.wide) {
      grid-column: 1 / -1;
    }
  }

  @media (hover: hover) and (pointer: fine) {
    .node:hover {
      background: var(--surface-2);
    }
    .foot :global(.foot-link:hover) {
      background: var(--surface-2);
      color: var(--ink);
    }
  }
</style>

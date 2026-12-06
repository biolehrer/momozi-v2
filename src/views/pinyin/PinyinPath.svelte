<script lang="ts">
  // Reiter „Lernen“ unter „Pinyin üben“ (#/pinyin): ein kurzer Pfad in drei Teilen (Anlaute, Auslaute, Schreibweise),
  // jede Etappe ein Knoten mit ihrem Kürzel und Titel. Antippen startet die Etappe (#/pinyin/etappe?id=…): erst die
  // Laute mit kurzen Aussprachehilfen, dann eine Hörrunde. Alle Etappen sind offen; die erste noch nicht geschaffte trägt
  // „Als Nächstes“, geschaffte sind rot gefüllt. Oben eine kurze Einführung, die zuklappt, sobald eine Etappe geschafft
  // ist; dann öffnet der Pfad bei der nächsten Etappe. Der Weg zum Bereich „Töne“ steht klein am Ende.
  // Rückmeldung des Nutzers vom 30.11.2026: wenig Text auf den ersten Blick, Köpfe der Teile klar abgesetzt, der Pfad
  // soll nicht wie der Hauptpfad aussehen.
  import { onMount, tick } from 'svelte'
  import Icon from '../../components/Icon.svelte'
  import SoundHint from '../../components/SoundHint.svelte'
  import { allStages, doneCount, nextStage, type PinyinFile } from '../../lib/pinyin-course'
  import { loadPinyinProgress, pinyinProgress } from '../../lib/pinyin-progress.svelte'
  import { go } from '../../lib/router.svelte'

  let { file }: { file: PinyinFile } = $props()

  const progress = $derived(pinyinProgress.value)
  const next = $derived(nextStage(file, progress))
  const done = $derived(doneCount(file, progress))
  const total = $derived(allStages(file).length)

  // beim Öffnen die nächste Etappe in die Mitte holen, sobald schon etwas geschafft ist
  onMount(async () => {
    await loadPinyinProgress()
    await tick()
    if (!doneCount(file, pinyinProgress.value)) return
    document.querySelector('.node.next')?.scrollIntoView({ block: 'center' })
  })
</script>

<div class="page path">
  {#if done}
    <details class="intro">
      <summary>Was ist Pinyin?</summary>
      {#each file.intro as p, i (i)}<p><SoundHint text={p} /></p>{/each}
    </details>
    <p class="tally muted small">{done} von {total} Etappen geschafft</p>
  {:else}
    <section class="intro">
      {#each file.intro as p, i (i)}<p><SoundHint text={p} /></p>{/each}
    </section>
  {/if}

  {#each file.units as unit, ui (unit.id)}
    <section class="unit" aria-labelledby="unit-{unit.id}">
      <header class="unit-head">
        <p class="kicker">Teil {ui + 1}</p>
        <h2 id="unit-{unit.id}">{unit.title}</h2>
        <p class="unit-text">{unit.text}</p>
      </header>
      <ol class="trail">
        {#each unit.stages as stage (stage.id)}
          {@const isDone = !!progress.stages[stage.id]}
          {@const isNext = next?.id === stage.id}
          <li>
            <button class="node" class:done={isDone} class:next={isNext} onclick={() => go(`/pinyin/etappe?id=${stage.id}`)}>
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
    </section>
  {/each}

  <div class="foot">
    <button class="tones-link" onclick={() => go('/toene')}>
      <span class="marks" aria-hidden="true"
        ><span class="tone1">ā</span><span class="tone2">á</span><span class="tone3">ǎ</span><span class="tone4">à</span></span
      >
      <span>Töne üben</span>
      <Icon name="chevron" size={16} />
    </button>
  </div>
</div>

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
  .intro p {
    margin: 0;
    line-height: 1.5;
  }
  .intro p + p {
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
  /* Weg zu den Tönen: klein am Ende des Pfads */
  .foot {
    display: flex;
    justify-content: center;
    margin-top: 28px;
  }
  .tones-link {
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
  .marks {
    display: inline-flex;
    gap: 2px;
    font-weight: 750;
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
    .foot {
      grid-column: 1 / -1;
    }
  }

  @media (hover: hover) and (pointer: fine) {
    .node:hover {
      background: var(--surface-2);
    }
    .tones-link:hover {
      background: var(--surface-2);
      color: var(--ink);
    }
  }
</style>

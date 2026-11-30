<script lang="ts">
  // Reiter „Lernen“ unter „Pinyin üben“ (#/pinyin): ein kurzer Pfad in drei Gruppen (Anlaute, Auslaute, Schreibweise),
  // jede Etappe ein Knoten mit ihrem Kürzel. Antippen startet die Etappe (#/pinyin/etappe?id=…): erst die Laute mit
  // Aussprachehilfen, dann eine kurze Hörrunde. Alle Etappen sind offen; die erste noch nicht geschaffte trägt „Als
  // Nächstes“, geschaffte sind rot gefüllt. Oben eine kurze Einführung mit dem Weg zum Bereich „Töne“; sobald eine
  // Etappe geschafft ist, klappt sie zu, und der Pfad öffnet bei der nächsten Etappe.
  import { onMount, tick } from 'svelte'
  import Icon from '../../components/Icon.svelte'
  import { nextStage, type PinyinFile } from '../../lib/pinyin-course'
  import { loadPinyinProgress, pinyinProgress } from '../../lib/pinyin-progress.svelte'
  import { go } from '../../lib/router.svelte'

  let { file }: { file: PinyinFile } = $props()

  const progress = $derived(pinyinProgress.value)
  const next = $derived(nextStage(file, progress))
  const doneCount = $derived(Object.keys(progress.stages).length)
  const total = $derived(file.units.reduce((n, u) => n + u.stages.length, 0))

  // beim Öffnen die nächste Etappe in die Mitte holen, sobald schon etwas geschafft ist
  onMount(async () => {
    await loadPinyinProgress()
    await tick()
    if (!Object.keys(pinyinProgress.value.stages).length) return
    document.querySelector('.node.next')?.scrollIntoView({ block: 'center' })
  })
</script>

<div class="page path">
  <section class="intro">
    {#if doneCount}
      <details>
        <summary>Was ist Pinyin?</summary>
        {#each file.intro as p, i (i)}<p>{p}</p>{/each}
      </details>
    {:else}
      {#each file.intro as p, i (i)}<p>{p}</p>{/each}
    {/if}
    <button class="tones-link" onclick={() => go('/toene')}>
      <span class="marks" aria-hidden="true"
        ><span class="tone1">ā</span><span class="tone2">á</span><span class="tone3">ǎ</span><span class="tone4">à</span></span
      >
      <span class="grow">Zu den Tönen</span>
      <Icon name="chevron" size={18} />
    </button>
  </section>

  {#if doneCount}
    <p class="tally muted small">{doneCount} von {total} Etappen geschafft</p>
  {/if}

  {#each file.units as unit (unit.id)}
    <section class="unit" aria-labelledby="unit-{unit.id}">
      <h2 id="unit-{unit.id}" class="unit-title">{unit.title}</h2>
      <p class="unit-text muted">{unit.text}</p>
      <ol class="trail">
        {#each unit.stages as stage (stage.id)}
          {@const done = !!progress.stages[stage.id]}
          {@const isNext = next?.id === stage.id}
          <li>
            <button class="node" class:done class:next={isNext} onclick={() => go(`/pinyin/etappe?id=${stage.id}`)}>
              <span class="dot" aria-hidden="true">
                <span class="glyph">{stage.glyph}</span>
                {#if done}<span class="check"><Icon name="check" size={14} stroke={3} /></span>{/if}
              </span>
              <span class="label">
                <span class="title">{stage.title}</span>
                <span class="goal muted">{stage.goal}</span>
                {#if isNext}<span class="pill">Als Nächstes</span>{/if}
              </span>
              <span class="sr-only">{done ? '(geschafft)' : ''}</span>
            </button>
          </li>
        {/each}
      </ol>
    </section>
  {/each}
</div>

<style>
  .path {
    padding-bottom: calc(var(--tabbar-space) + 32px);
  }
  .intro {
    padding: 14px 16px 12px;
    border-radius: 18px;
    background: var(--surface);
    border: 1px solid var(--line);
  }
  .intro p {
    margin: 0 0 10px;
    line-height: 1.5;
  }
  summary {
    margin-bottom: 10px;
    font-weight: 650;
    cursor: pointer;
  }
  .tones-link {
    display: flex;
    align-items: center;
    gap: 10px;
    width: 100%;
    min-height: 48px;
    padding: 6px 10px;
    border: 1px solid var(--line);
    border-radius: 14px;
    background: var(--bg);
    color: var(--ink);
    font: inherit;
    font-weight: 650;
    text-align: left;
    cursor: pointer;
    touch-action: manipulation;
  }
  .marks {
    display: inline-flex;
    gap: 2px;
    font-weight: 750;
  }
  .grow {
    flex: 1;
  }
  .tally {
    margin: 14px 4px 0;
  }
  .unit {
    margin-top: 26px;
  }
  .unit-title {
    margin: 0 4px;
    font-size: 1.25rem;
  }
  .unit-text {
    margin: 4px 4px 8px;
    line-height: 1.45;
    font-size: 0.95rem;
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
    gap: 2px;
  }
  .title {
    font-weight: 700;
    font-size: 1.05rem;
    line-height: 1.25;
  }
  .goal {
    font-size: 0.9rem;
    line-height: 1.35;
  }
  .pill {
    margin-top: 4px;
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
  @media (hover: hover) and (pointer: fine) {
    .node:hover {
      background: var(--surface-2);
    }
    .tones-link:hover {
      background: var(--surface-2);
    }
  }
</style>

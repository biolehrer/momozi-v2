<script lang="ts">
  // Reiter „Übersicht“ unter „Töne“ (#/toene/uebersicht, views/tones/ToneArea.svelte): alles auf einer Seite zum
  // Nachschlagen, die vier Töne und der neutrale Ton zum Anhören, Wortpaare, Tonänderungen und die freien Hörübungen
  // (#/toene-ueben: einzelne Töne, ?art=paare: Tonpaare mit zweisilbigen Wörtern). Gelernt wird im Reiter „Lernen“ in
  // kurzen Etappen (TonePath.svelte). Inhalte aus content/toene.json; in den Lektionen stehen nur die konkreten Regeln am
  // Beispiel.
  import Icon from '../../components/Icon.svelte'
  import RichText from '../../components/RichText.svelte'
  import ToneChange from '../../components/tones/ToneChange.svelte'
  import ToneContour from '../../components/tones/ToneContour.svelte'
  import WordChip from '../../components/tones/WordChip.svelte'
  import { audio, preloadKeys } from '../../lib/audio.svelte'
  import { course } from '../../lib/course.svelte'
  import { go } from '../../lib/router.svelte'

  const data = course.data!
  const tones = data.tones

  // Beispiele vorab laden, damit schon das erste Antippen sofort klingt
  $effect(() => {
    if (!tones || !audio.ready) return
    preloadKeys([
      ...tones.tones.flatMap((t) => t.examples),
      ...tones.contrasts.flatMap((c) => c.words),
      ...tones.rules.flatMap((r) => r.examples ?? []),
    ])
  })
</script>

<svelte:head><title>Töne – Momozì 2</title></svelte:head>

<div class="page stack" class:no-dock={!tones}>
  {#if tones}
    <div class="intro">
      {#each tones.intro as p, i (i)}<p><RichText text={p} /></p>{/each}
      <p class="muted small">Tipp: Wörter antippen zum Anhören.</p>
    </div>

    <h2 class="section-title">Die vier Töne und der neutrale Ton</h2>
    <div class="grid tones">
      {#each tones.tones as t (t.tone)}
        <section class="card tone" class:neutral={t.tone === 5}>
          <div class="tone-head">
            <ToneContour tone={t.tone} run={t.examples.includes(audio.playing ?? '') ? audio.span : null} />
            <h3>{t.title}</h3>
            <span class="mark tone{t.tone}" aria-label="Tonzeichen {t.mark}">{t.mark}</span>
          </div>
          <p class="text">{t.text}</p>
          <div class="examples" style:--n={Math.min(t.examples.length, 4)}>
            {#each t.examples as k (k)}<WordChip key={k} />{/each}
          </div>
        </section>
      {/each}
    </div>

    <h2 class="section-title">Hör den Unterschied</h2>
    <p class="hint muted small">Gleiche Silbe, anderer Ton, anderes Wort.</p>
    <div class="grid pairs">
      {#each tones.contrasts as c, i (i)}
        <div class="card pair">
          {#each c.words as k (k)}<WordChip key={k} meaning />{/each}
        </div>
      {/each}
    </div>

    <h2 class="section-title">Tonänderungen</h2>
    <p class="hint muted small">Geschrieben wird die Grundform, gesprochen wird so. Die Lektionen erklären jede Regel noch einmal an den Wörtern, die du gerade lernst.</p>
    <div class="grid rules">
      {#each tones.rules as r, i (i)}
        <section class="card rule">
          <h3><RichText text={r.title} /></h3>
          {#each r.changes ?? [] as c, j (j)}<ToneChange from={c.from} to={c.to} />{/each}
          <p><RichText text={r.text} /></p>
          {#if r.examples?.length}
            <div class="chips">
              {#each r.examples as k (k)}<WordChip key={k} meaning />{/each}
            </div>
          {/if}
        </section>
      {/each}
    </div>

    {#if tones.marks?.length || tones.pitfalls?.length}
      <div class="grid notes">
        {#if tones.marks?.length}
          <section class="card">
            <h3>Wo das Tonzeichen steht</h3>
            <ul>
              {#each tones.marks as m, i (i)}<li>{m}</li>{/each}
            </ul>
          </section>
        {/if}
        {#if tones.pitfalls?.length}
          <section class="card">
            <h3>Typische Fehler</h3>
            <ul>
              {#each tones.pitfalls as m, i (i)}<li>{m}</li>{/each}
            </ul>
          </section>
        {/if}
      </div>
    {/if}

    <!-- zwei Hörübungen: einzelne Silben und Tonpaare (zweisilbige Wörter, nur wenn es geprüfte Aufnahmen gibt) -->
    <div class="dock">
      <div class="dock-inner">
        <button class="btn" class:primary={!tones.pairs?.length} onclick={() => go('/toene-ueben')}>
          <Icon name="speaker" size={20} />
          {tones.pairs?.length ? 'Einzelne Töne' : 'Töne üben'}
        </button>
        {#if tones.pairs?.length}
          <button class="btn primary" onclick={() => go('/toene-ueben?art=paare')}>
            <Icon name="speaker" size={20} />
            Tonpaare
          </button>
        {/if}
      </div>
    </div>
  {:else}
    <p class="muted">Die Töne sind noch nicht verfügbar.</p>
  {/if}
</div>

<style>
  .intro p {
    margin: 0 0 8px;
    line-height: 1.5;
    max-width: 40em;
  }
  h2.section-title {
    margin-bottom: 0;
  }
  .hint {
    margin: -4px 4px 0;
    max-width: 44em;
  }
  h3 {
    margin: 0;
    font-size: 1.05rem;
  }
  .grid {
    display: grid;
    gap: 12px;
    grid-template-columns: minmax(0, 1fr);
  }
  .chips {
    display: flex;
    flex-wrap: wrap;
    gap: 8px;
  }
  .tone {
    display: flex;
    flex-direction: column;
    gap: 10px;
  }
  .tone-head {
    display: flex;
    align-items: center;
    gap: 12px;
  }
  .tone-head h3 {
    flex: 1;
  }
  .mark {
    font-size: 1.6rem;
    font-weight: 600;
    line-height: 1;
  }
  .text {
    margin: 0;
    line-height: 1.45;
  }
  /* Beispiele eines Tons in einer Reihe, gleich breit */
  .examples {
    display: grid;
    gap: 8px;
    grid-template-columns: repeat(var(--n), minmax(0, 96px));
  }
  .examples :global(.wordchip) {
    min-width: 0;
    padding: 8px 6px;
  }
  .pairs {
    grid-template-columns: repeat(2, minmax(0, 1fr));
  }
  .pair {
    display: flex;
    justify-content: center;
    gap: 8px;
    padding: 10px;
  }
  .pair :global(.wordchip) {
    flex: 1;
    min-width: 0;
  }
  .rule {
    display: flex;
    flex-direction: column;
    gap: 8px;
  }
  .rule p {
    margin: 0;
    line-height: 1.5;
  }
  .notes ul {
    margin: 8px 0 0;
    padding-left: 1.2em;
    line-height: 1.5;
  }
  .notes li + li {
    margin-top: 4px;
  }
  @media (min-width: 700px) {
    .tones,
    .rules,
    .notes {
      grid-template-columns: repeat(2, minmax(0, 1fr));
    }
    /* der neutrale Ton und eine einzelne letzte Regel über die ganze Breite, damit kein Loch bleibt */
    .tone.neutral,
    .rule:last-child:nth-child(odd) {
      grid-column: 1 / -1;
    }
    .pairs {
      grid-template-columns: repeat(3, minmax(0, 1fr));
    }
  }
  @media (min-width: 1100px) {
    .pairs {
      grid-template-columns: repeat(4, minmax(0, 1fr));
    }
  }
</style>

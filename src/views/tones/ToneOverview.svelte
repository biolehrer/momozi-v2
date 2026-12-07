<script lang="ts">
  // Reiter „Übersicht“ unter „Töne“ (#/toene/uebersicht, views/tones/ToneArea.svelte): alles auf einer Seite zum
  // Nachschlagen, die vier Töne und der neutrale Ton zum Anhören, Wortpaare, Tonänderungen und die freien Hörübungen
  // (#/toene-ueben: einzelne Töne, ?art=paare: Tonpaare mit zweisilbigen Wörtern). Gelernt wird im Reiter „Lernen“ in
  // kurzen Etappen (TonePath.svelte). Inhalte aus content/toene.json; in den Lektionen stehen nur die konkreten Regeln am
  // Beispiel. Kompakt zum Nachschlagen (UI-Bericht vom 6.12.2026): oben Sprungmarken zu den Abschnitten, die Regel zum
  // Tonzeichen zusätzlich als Buchstaben-Leiste, die beiden Hörübungen als Karten am Ende statt schwebender Knöpfe.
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

  /** Sprungmarken: Abschnitt in die Mitte holen */
  function jump(id: string) {
    document.getElementById(id)?.scrollIntoView({ block: 'start', behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' })
  }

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

<div class="page stack no-dock">
  {#if tones}
    <div class="intro">
      {#each tones.intro as p, i (i)}<p><RichText text={p} /></p>{/each}
      <p class="muted small">Tipp: Wörter antippen zum Anhören.</p>
    </div>

    <nav class="jumps" aria-label="Abschnitte">
      {#each tones.tones as t (t.tone)}
        <button class="jump" onclick={() => jump(`ton-${t.tone}`)} aria-label={t.title}
          ><ToneContour tone={t.tone} size={30} /><span>{t.tone === 5 ? 'leicht' : t.tone}</span></button
        >
      {/each}
      <button class="jump" onclick={() => jump('t-unterschied')}>Wortpaare</button>
      <button class="jump" onclick={() => jump('t-wechsel')}>Tonänderungen</button>
      {#if tones.marks?.length}<button class="jump" onclick={() => jump('t-zeichen')}>Tonzeichen</button>{/if}
      <button class="jump" onclick={() => jump('t-ueben')}>Üben</button>
    </nav>

    <h2 class="section-title">Die vier Töne und der neutrale Ton</h2>
    <div class="grid tones">
      {#each tones.tones as t (t.tone)}
        <section class="card tone" class:neutral={t.tone === 5} id="ton-{t.tone}">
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

    <h2 class="section-title" id="t-unterschied">Hör den Unterschied</h2>
    <p class="hint muted small">Gleiche Silbe, anderer Ton, anderes Wort.</p>
    <div class="grid pairs">
      {#each tones.contrasts as c, i (i)}
        <div class="card pair">
          {#each c.words as k (k)}<WordChip key={k} meaning />{/each}
        </div>
      {/each}
    </div>

    <h2 class="section-title" id="t-wechsel">Tonänderungen</h2>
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
          <section class="card" id="t-zeichen">
            <h3>Wo das Tonzeichen steht</h3>
            <!-- die Reihenfolge der Regel auf einen Blick -->
            <p class="mark-bar" aria-hidden="true">
              <span class="v">a</span><span class="gt">›</span><span class="v">e</span><span class="gt">›</span><span class="v">o<small> in ou</small></span><span class="gt"
                >›</span
              ><span class="v last">letzter Vokal</span>
            </p>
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

    <!-- zwei Hörübungen als Karten am Ende: einzelne Silben und Tonpaare (zweisilbige Wörter, nur mit geprüften Aufnahmen) -->
    <h2 class="section-title" id="t-ueben">Frei üben</h2>
    <div class="grid drills">
      <button class="card drill-card" onclick={() => go('/toene-ueben')}>
        <span class="d-curves" aria-hidden="true"><ToneContour tone={1} size={30} /><ToneContour tone={2} size={30} /><ToneContour tone={3} size={30} /><ToneContour tone={4} size={30} /></span>
        <span class="d-text"><span class="d-title">Einzelne Töne</span><span class="muted small">Ein Wort hören, seinen Ton wählen</span></span>
        <Icon name="chevron" size={18} />
      </button>
      {#if tones.pairs?.length}
        <button class="card drill-card" onclick={() => go('/toene-ueben?art=paare')}>
          <span class="d-curves" aria-hidden="true"><ToneContour tone={3} half size={30} /><ToneContour tone={4} size={30} /></span>
          <span class="d-text"><span class="d-title">Tonpaare</span><span class="muted small">Zwei Silben, zwei Töne hören</span></span>
          <Icon name="chevron" size={18} />
        </button>
      {/if}
    </div>
  {:else}
    <p class="muted">Die Töne sind noch nicht verfügbar.</p>
  {/if}
</div>

<style>
  /* Einführung im Kasten wie unter „Etappen“ (components/StagePath.svelte) */
  .intro {
    padding: 12px 16px;
    border-radius: 16px;
    background: var(--surface);
    border: 1px solid var(--line);
  }
  .intro p {
    margin: 0 0 8px;
    line-height: 1.5;
    max-width: 40em;
  }
  .intro p:last-child {
    margin-bottom: 0;
  }
  .jumps {
    display: flex;
    flex-wrap: wrap;
    gap: 6px;
  }
  .jump {
    display: inline-flex;
    align-items: center;
    gap: 4px;
    min-height: 40px;
    padding: 4px 12px;
    border-radius: 999px;
    border: 1px solid var(--line);
    background: var(--surface);
    color: var(--ink);
    font: inherit;
    font-size: 0.88rem;
    font-weight: 650;
    cursor: pointer;
    touch-action: manipulation;
  }
  /* Abschnitte nicht unter die Kopfzeile springen */
  #ton-1,
  #ton-2,
  #ton-3,
  #ton-4,
  #ton-5,
  #t-unterschied,
  #t-wechsel,
  #t-zeichen,
  #t-ueben {
    scroll-margin-top: calc(var(--area-head-h) + var(--safe-top) + 12px);
  }
  .mark-bar {
    display: flex;
    flex-wrap: wrap;
    align-items: baseline;
    gap: 6px;
    margin: 8px 0 0;
  }
  .mark-bar .v {
    padding: 2px 10px;
    border-radius: 10px;
    background: var(--accent-soft);
    color: var(--accent);
    font-weight: 750;
    font-size: 1.15rem;
  }
  .mark-bar .v small {
    margin-left: 3px;
    font-size: 0.75rem;
    font-weight: 650;
  }
  .mark-bar .v.last {
    font-size: 0.9rem;
  }
  .mark-bar .gt {
    color: var(--muted);
  }
  .drill-card {
    display: flex;
    align-items: center;
    gap: 12px;
    width: 100%;
    color: inherit;
    font: inherit;
    text-align: left;
    cursor: pointer;
    touch-action: manipulation;
  }
  .d-curves {
    display: inline-flex;
    gap: 2px;
  }
  .d-text {
    flex: 1;
    display: flex;
    flex-direction: column;
    gap: 2px;
  }
  .d-title {
    font-weight: 700;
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
    .notes,
    .drills {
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

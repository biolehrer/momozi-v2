<script lang="ts">
  // Bereich „Zeichen“ mit zwei Teilen:
  // - „Töne“: die vier Töne und der neutrale Ton zum Anhören, Tonpaare, Tonänderungen und die Hörübung
  //   (#/toene-ueben). Inhalte aus content/toene.json; in den Lektionen stehen nur die konkreten Regeln am Beispiel.
  // - „Schreiben“: Hier zieht später der heutige Funktionsumfang von Momozì ein (Schreiben mit Strichfolge, Pinyin-,
  //   Ton- und Bedeutungsabfrage, eigene Decks). Datenform der Wörter ist dafür bereits gleich.
  // Verbindung zum Lernpfad: Jede Lektion nennt unter `write` die Wörter, deren Zeichen in ihr geschrieben werden
  // (content/hskN/lessons.json). Die Schreibübung kommt als eigene Übungsart in die Lektion, und hier lassen sich alle
  // Schreibwörter der abgeschlossenen Lektionen frei wiederholen.
  import Header from '../components/Header.svelte'
  import Hanzi from '../components/Hanzi.svelte'
  import Icon from '../components/Icon.svelte'
  import Pinyin from '../components/Pinyin.svelte'
  import RichText from '../components/RichText.svelte'
  import ToneContour from '../components/tones/ToneContour.svelte'
  import WordChip from '../components/tones/WordChip.svelte'
  import { audio, preloadKeys } from '../lib/audio.svelte'
  import { course } from '../lib/course.svelte'
  import { doneLessons, progress } from '../lib/progress.svelte'
  import { go, route } from '../lib/router.svelte'

  const data = course.data!
  const tones = data.tones

  type Part = 'toene' | 'schreiben'
  let part = $state<Part>(!tones || route.query.get('teil') === 'schreiben' ? 'schreiben' : 'toene')

  function show(p: Part) {
    part = p
    // Adresse mitführen, ohne die Ansicht neu aufzubauen: Zurück aus der Hörübung landet wieder im selben Teil
    history.replaceState(history.state, '', p === 'schreiben' ? '#/zeichen?teil=schreiben' : '#/zeichen')
  }

  // Beispiele vorab laden, damit schon das erste Antippen sofort klingt
  $effect(() => {
    if (!tones || part !== 'toene' || !audio.ready) return
    preloadKeys([
      ...tones.tones.flatMap((t) => t.examples),
      ...tones.contrasts.flatMap((c) => c.words),
      ...tones.rules.flatMap((r) => r.examples ?? []),
    ])
  })

  const write = $derived.by(() => {
    void progress.lessons
    const done = doneLessons()
    const keys = new Set(data.path.filter((l) => done.has(l.id)).flatMap((l) => l.write ?? []))
    return [...keys].map((k) => data.words.get(k)).filter((w) => !!w)
  })
</script>

<Header title="Zeichen" />

<div class="page stack" class:no-dock={part !== 'toene'}>
  {#if tones}
    <div class="segmented" role="group" aria-label="Teil des Bereichs">
      <button aria-pressed={part === 'toene'} onclick={() => show('toene')}>Töne</button>
      <button aria-pressed={part === 'schreiben'} onclick={() => show('schreiben')}>Schreiben</button>
    </div>
  {/if}

  {#if part === 'toene' && tones}
    <div class="intro">
      {#each tones.intro as p, i (i)}<p><RichText text={p} /></p>{/each}
      <p class="muted small">Tipp: Wörter antippen zum Anhören.</p>
    </div>

    <h2 class="section-title">Die vier Töne und der neutrale Ton</h2>
    <div class="grid tones">
      {#each tones.tones as t (t.tone)}
        <section class="card tone" class:neutral={t.tone === 5}>
          <div class="tone-head">
            <ToneContour tone={t.tone} />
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

    <div class="dock">
      <div class="dock-inner">
        <button class="btn primary" onclick={() => go('/toene-ueben')}>
          <Icon name="speaker" size={20} />
          Töne üben
        </button>
      </div>
    </div>
  {:else}
    <div class="notice">
      Hier kommt das Zeichenlernen aus Momozì hin: Schreiben mit Strichfolge, Abfrage von Pinyin, Tönen und Bedeutung, eigene
      Decks. Das Schreiben wird außerdem Teil der Lektionen: Jede Lektion legt fest, welche Zeichen in ihr geschrieben werden.
    </div>

    <p class="section-title">Zum Schreiben aus deinen Lektionen</p>
    {#if write.length}
      <div class="chips">
        {#each write as w (w.s + w.n)}
          <span class="wchip"><span class="muted small"><Pinyin n={w.n} /></span><span class="zh" lang="zh-Hans"><Hanzi s={w.s} n={w.n} /></span></span>
        {/each}
      </div>
      <p class="muted small">Die Schreibübung dazu folgt.</p>
    {:else}
      <p class="muted small">Noch keine. Sie erscheinen hier, sobald du Lektionen abschließt.</p>
    {/if}

    <a class="btn" href="https://biolehrer.github.io/momozi/" target="_blank" rel="noopener">Momozì öffnen</a>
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
  .wchip {
    display: inline-flex;
    flex-direction: column;
    align-items: center;
    padding: 8px 12px;
    border-radius: 12px;
    background: var(--surface);
    border: 1px solid var(--line);
    line-height: 1.2;
  }
  .wchip .zh {
    font-size: 1.8rem;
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

<script lang="ts">
  // „Kultur“ (#/kultur), Unterseite von „Üben“ (PracticeHub.svelte): die Kultur-Karten aus dem Lernpfad zum Nachlesen,
  // sobald man ihren Teil der Lektion geschafft hat (wie unter Grammatik; im Testmodus „Alle Lektionen freischalten“
  // alle), nach HSK-Stufen in der Reihenfolge des Pfads. Ein Tipp öffnet die Karte wie in der Lektion (GrammarPopup).
  // Abgefragt wird nichts.
  import AreaHeader from '../components/AreaHeader.svelte'
  import GrammarPopup from '../components/GrammarPopup.svelte'
  import Icon from '../components/Icon.svelte'
  import RichText from '../components/RichText.svelte'
  import { insertKind } from '../lib/content'
  import { course } from '../lib/course.svelte'
  import { ruleHad, rulesByUnit } from '../lib/grammar'
  import { lessonCulture } from '../lib/kultur'
  import { partsDoneOf } from '../lib/progress.svelte'
  import { app } from '../lib/state.svelte'

  const data = course.data!
  const all = lessonCulture(rulesByUnit(data.path, data.grammar))
  const levels = $derived(
    app.settings.unlockAll ? all : lessonCulture(rulesByUnit(data.path, data.grammar, (_, src) => ruleHad(src, partsDoneOf))),
  )
  const total = all.reduce((n, l) => n + l.rules.length, 0)
  const shown = $derived(levels.reduce((n, l) => n + l.rules.length, 0))
  /** mehrere HSK-Stufen: eine Überschrift je Stufe */
  const multi = $derived(levels.length > 1)

  /** offene Karte */
  let lesson = $state<string | null>(null)
</script>

{#snippet row(title: string, summary: string, onclick: () => void, from: string)}
  <button class="list-item entry" {onclick}>
    <span class="grow">
      <span class="from">{from}</span>
      <span class="e-title"><RichText text={title} /></span>
      <span class="e-sum"><RichText text={summary} /></span>
    </span>
    <span class="e-chev" aria-hidden="true"><Icon name="chevron" size={18} /></span>
  </button>
{/snippet}

<svelte:head><title>Kultur – Momozì 2</title></svelte:head>

<AreaHeader title="Kultur" />

<div class="page no-dock">
  <p class="intro">
    Umgangsformen und Bräuche in China: die Kultur-Karten aus deinen Lektionen zum Nachlesen. Abgefragt wird nichts.
  </p>

  {#if shown}
    {#each levels as lv (lv.level)}
      {#if multi}<h3 class="level">HSK {lv.level}</h3>{/if}
      <div class="group entries">
        {#each lv.rules as r (r.id)}
          {@const g = data.grammar.get(r.id)!}
          {@render row(insertKind(g.title).title, g.summary, () => (lesson = r.id), `Lektion ${r.src.lesson.number} · ${r.src.lesson.title}`)}
        {/each}
      </div>
    {/each}
    {#if shown < total}
      <p class="muted small later">Weitere Kultur-Karten kommen mit den nächsten Lektionen.</p>
    {/if}
  {:else}
    <div class="card empty">
      <p>Sobald du im Lernpfad eine Kultur-Karte hattest, findest du sie hier.</p>
    </div>
  {/if}
</div>

{#if lesson}<GrammarPopup id={lesson} onclose={() => (lesson = null)} />{/if}

<style>
  .intro {
    margin: 4px 4px 4px;
  }
  /* Liste: eigene Karte in Tusche, wie die Kultur-Karten selbst (keine Farbe einer Einheit) */
  .group {
    background: var(--surface);
    border: 1px solid var(--line);
    border-radius: var(--radius);
    overflow: hidden;
  }
  .level {
    margin: 14px 4px 8px;
    font-size: 1rem;
    font-weight: 700;
  }
  .entry {
    align-items: center;
  }
  .grow {
    flex: 1;
    min-width: 0;
  }
  .from {
    display: block;
    font-size: 0.75rem;
    font-weight: 650;
    color: var(--muted);
  }
  .e-title {
    display: block;
    font-weight: 600;
    line-height: 1.35;
  }
  .e-sum {
    display: block;
    margin-top: 2px;
    font-size: 0.875rem;
    line-height: 1.4;
    color: var(--muted);
  }
  .e-chev {
    display: inline-flex;
    flex-shrink: 0;
    color: var(--muted);
  }
  .later {
    margin: 16px 4px 0;
  }
  .empty p {
    margin: 0;
  }
</style>

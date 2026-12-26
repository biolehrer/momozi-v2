<script lang="ts">
  // „Kultur“ (#/kultur), Unterseite von „Üben“ (PracticeHub.svelte): die Kultur-Karten aus dem Lernpfad zum Nachlesen,
  // sobald man ihren Teil der Lektion geschafft hat (wie unter Grammatik; im Testmodus „Alle Lektionen freischalten“
  // alle), nach HSK-Stufen in der Reihenfolge des Pfads. Jede Stufe ist eine Karte zum Aufklappen, damit die Seite
  // auch mit vielen Stufen kurz bleibt. Die aktuelle Stufe (die höchste mit Karten) ist anfangs offen, und die Seite
  // steht so, dass sie oben beginnt; die früheren Stufen liegen zugeklappt darüber. Ein Tipp öffnet die Karte wie in der
  // Lektion (GrammarPopup). Abgefragt wird nichts.
  import { disclose } from '../lib/disclose'
  import { onMount, untrack } from 'svelte'
  import AreaHeader from '../components/AreaHeader.svelte'
  import GrammarPopup from '../components/GrammarPopup.svelte'
  import Icon from '../components/Icon.svelte'
  import RichText from '../components/RichText.svelte'
  import { insertKind } from '../lib/content'
  import { course } from '../lib/course.svelte'
  import { ruleHad, rulesByUnit } from '../lib/grammar'
  import { lessonCulture, lessonLabel } from '../lib/kultur'
  import { partsDoneOf } from '../lib/progress.svelte'
  import { app } from '../lib/state.svelte'

  const data = course.data!
  const all = lessonCulture(rulesByUnit(data.path, data.grammar))
  const levels = $derived(
    app.settings.unlockAll ? all : lessonCulture(rulesByUnit(data.path, data.grammar, (_, src) => ruleHad(src, partsDoneOf))),
  )
  const total = all.reduce((n, l) => n + l.rules.length, 0)
  const shown = $derived(levels.reduce((n, l) => n + l.rules.length, 0))
  /** die aktuelle Stufe: die höchste mit Karten */
  const current = untrack(() => levels.at(-1)?.level)
  /** aufgeklappte Stufen: anfangs nur die aktuelle */
  let levelOpen = $state<Record<number, boolean>>(current === undefined ? {} : { [current]: true })

  // gleich zur aktuellen Stufe, erst im nächsten Bild (nach dem Sprung nach oben beim Seitenwechsel); ist sie die erste,
  // bleibt die Einleitung sichtbar
  onMount(() => {
    if (current === undefined || current === untrack(() => levels[0].level)) return
    const frame = requestAnimationFrame(() => document.getElementById(`kultur-hsk${current}`)?.scrollIntoView({ block: 'start' }))
    return () => cancelAnimationFrame(frame)
  })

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

<div class="page reading no-dock">
  <p class="intro">
    Umgangsformen und Bräuche in China: die Kultur-Karten aus deinen Lektionen zum Nachlesen. Abgefragt wird nichts.
  </p>

  {#if shown}
    <div class="levels">
      {#each levels as lv (lv.level)}
        <details class="level" id="kultur-hsk{lv.level}" bind:open={levelOpen[lv.level]} {@attach disclose}>
          <summary class="level-head">
            <span class="grow">
              <span class="level-title">HSK {lv.level}</span>
              <span class="muted small block">{lv.rules.length} {lv.rules.length === 1 ? 'Karte' : 'Karten'}</span>
            </span>
            <span class="chev" aria-hidden="true"><Icon name="chevron" size={20} /></span>
          </summary>
          <div class="entries">
            {#each lv.rules as r (r.id)}
              {@const g = data.grammar.get(r.id)!}
              {@const title = insertKind(g.title).title}
              {@render row(title, g.summary, () => (lesson = r.id), lessonLabel(r.src.lesson.number, r.src.lesson.title, title))}
            {/each}
          </div>
        </details>
      {/each}
    </div>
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
  .levels {
    display: flex;
    flex-direction: column;
    gap: 10px;
    margin-top: 12px;
  }
  /* Stufe: eigene Karte in Tusche, wie die Kultur-Karten selbst (keine Farbe einer Einheit), aufgeklappt mit den
     Karten darunter (Kopf wie die Einheiten unter Grammatik) */
  .level {
    background: var(--surface);
    border: 1px solid var(--line);
    border-radius: var(--radius);
    overflow: hidden;
    /* beim Sprung zur aktuellen Stufe nicht unter der Kopfzeile verschwinden */
    scroll-margin-top: calc(var(--safe-top) + var(--header-h) + 8px);
  }
  .level-head {
    display: flex;
    align-items: center;
    gap: 12px;
    padding: 14px;
    cursor: pointer;
    list-style: none;
    -webkit-tap-highlight-color: transparent;
  }
  .level-head::-webkit-details-marker {
    display: none;
  }
  .level-head:global(.pressed) {
    background: var(--press-tint);
  }
  .level-head:focus-visible {
    outline: 2px solid var(--accent);
    outline-offset: -2px;
  }
  .level-title {
    display: block;
    font-size: 1.05rem;
    font-weight: 700;
    line-height: 1.3;
  }
  .chev {
    display: inline-flex;
    flex-shrink: 0;
    color: var(--muted);
    transition: transform 0.15s ease;
  }
  details[open]:not([data-closing]) > summary > .chev {
    transform: rotate(90deg);
  }
  .level[open] > .entries {
    border-top: var(--hair) solid var(--line);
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

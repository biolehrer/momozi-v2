<script lang="ts">
  // „Grammatik“ (#/grammatik), Unterseite von „Üben“ (PracticeHub.svelte): alle Regeln und Kultur-Einschübe, die man im
  // Lernpfad schon hatte, nach Einheiten in der Reihenfolge des Pfads (lib/grammar.ts), jede mit Titel und Kurzfassung.
  // Ein Tipp öffnet die ganze Karte im Fenster (components/GrammarPopup.svelte); von dort geht es zum gezielten Üben mit
  // Sätzen aus Bausteinen (#/grammatik/ueben?id=…). Regeln, die noch nicht dran waren, stehen hier nicht (nachlesen
  // lassen sie sich im Lehrplan); im Testmodus „Alle Lektionen freischalten“ stehen alle da.
  import GrammarPopup from '../components/GrammarPopup.svelte'
  import Header from '../components/Header.svelte'
  import Icon from '../components/Icon.svelte'
  import RichText from '../components/RichText.svelte'
  import { unitHue } from '../lib/colors'
  import { insertKind } from '../lib/content'
  import { course } from '../lib/course.svelte'
  import { ruleHad, rulesByUnit } from '../lib/grammar'
  import { partsDoneOf } from '../lib/progress.svelte'
  import { app } from '../lib/state.svelte'

  const data = course.data!
  /** alle Regeln des Pfads (nur geprüfte) und die, die man schon hatte */
  const all = rulesByUnit(data.path, data.grammar)
  const units = $derived(app.settings.unlockAll ? all : rulesByUnit(data.path, data.grammar, (_, src) => ruleHad(src, partsDoneOf)))
  const total = all.reduce((n, u) => n + u.rules.length, 0)
  const shown = $derived(units.reduce((n, u) => n + u.rules.length, 0))
  /** die erste Regel im Pfad, für den Hinweis, solange noch keine dran war */
  const first = all[0]?.rules[0]?.src.lesson
  /** mehrere HSK-Stufen: Stufe vor der Einheit */
  const levels = $derived(new Set(units.map((u) => u.level)).size > 1)

  let open = $state<string | null>(null)
</script>

<svelte:head><title>Grammatik – Momozì 2</title></svelte:head>

<Header title="Grammatik" backTo="/ueben" />

<div class="page no-dock">
  {#if shown}
    <p class="intro">
      Die Regeln aus deinen Lektionen zum Nachlesen. Tippe eine an: Dort steht die ganze Erklärung, und du kannst die Regel
      mit Sätzen aus Bausteinen üben.
    </p>
    {#each units as u (`${u.level}:${u.id}`)}
      <p class="section-title unit-title">
        <span class="dot {unitHue(u.number)}" aria-hidden="true"></span>{levels ? `HSK ${u.level} · ` : ''}Einheit {u.number} · {u.title}
      </p>
      <div class="list">
        {#each u.rules as r (r.id)}
          {@const g = data.grammar.get(r.id)!}
          <button class="list-item rule" onclick={() => (open = r.id)}>
            <span class="grow">
              <span class="r-title"
                >{#if r.culture}<span class="badge">Kultur</span>&nbsp;{/if}<RichText text={insertKind(g.title).title} /></span
              >
              <span class="r-sum"><RichText text={g.summary} /></span>
            </span>
            <span class="chev" aria-hidden="true"><Icon name="chevron" size={20} /></span>
          </button>
        {/each}
      </div>
    {/each}
    {#if shown < total}
      <p class="muted small later">Weitere Regeln kommen mit den nächsten Lektionen.</p>
    {/if}
  {:else}
    <div class="card empty">
      <p>Hier sammeln sich die Grammatikregeln aus deinen Lektionen, zum Nachlesen und zum gezielten Üben.</p>
      {#if first}<p class="muted small">Die erste kommt in Lektion {first.number}: {first.title}</p>{/if}
    </div>
  {/if}
</div>

{#if open}<GrammarPopup id={open} onclose={() => (open = null)} />{/if}

<style>
  .intro {
    margin: 4px 4px 4px;
  }
  .unit-title {
    display: flex;
    align-items: center;
    gap: 8px;
  }
  /* Farbe der Einheit wie im Lernpfad, nur als kleiner Punkt */
  .dot {
    width: 10px;
    height: 10px;
    flex-shrink: 0;
    border-radius: 50%;
    background: var(--u);
  }
  .rule {
    align-items: center;
  }
  .r-title {
    display: block;
    font-weight: 600;
    line-height: 1.35;
  }
  .r-sum {
    display: block;
    margin-top: 2px;
    font-size: 0.875rem;
    line-height: 1.4;
    color: var(--muted);
  }
  .chev {
    display: inline-flex;
    flex-shrink: 0;
    color: var(--muted);
  }
  .later {
    margin: 20px 4px 0;
  }
  .empty {
    display: flex;
    flex-direction: column;
    gap: 6px;
    margin-top: 8px;
  }
  .empty p {
    margin: 0;
  }
</style>

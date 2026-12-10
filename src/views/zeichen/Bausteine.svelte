<script lang="ts">
  // Seite „Bausteine“ (#/zeichen/bausteine), ab HSK 2 über die Zeile „Bausteine“ unter „Zeichen üben“ (Home.svelte) mit
  // eigener Kopfzeile; bewusst nur dieser eine Zugang, kein Reiter und keine Kachel unter „Üben“ (beides zusammen wirkte doppelt): alle Bausteine bis zur erreichten Rolle, nach Stufe und Rolle,
  // je Kachel der Baustein (gezeichnet, components/zeichen/BausteinGlyph.svelte), seine Bedeutung und wie viele Zeichen
  // man mit ihm schreibt. Ein Tipp öffnet seine Seite (BausteinPage.svelte). Beim ersten Öffnen erklärt Momo, was
  // Bausteine sind und dass Wörterbücher viele davon Radikale nennen (Hinweis `bausteine`). Ab MIN_CARDS Bausteinen
  // startet oben „Bausteine üben“ eine Runde (BausteinQuiz.svelte).
  import BausteinGlyph from '../../components/zeichen/BausteinGlyph.svelte'
  import AreaHeader from '../../components/AreaHeader.svelte'
  import { course } from '../../lib/course.svelte'
  import { momoWants, queueMomo } from '../../lib/momo/momo.svelte'
  import { go } from '../../lib/router.svelte'
  import { MIN_CARDS } from '../../lib/zeichen/baustein-quiz'
  import type { BausteinCard } from '../../lib/zeichen/bausteine'
  import { reachedBausteine } from '../../lib/zeichen/state.svelte'

  const cards = $derived(reachedBausteine())
  const later = $derived((course.data?.bausteinCards.length ?? 0) - cards.length)

  /** Rolle zu jeder Einheit, für die Überschriften */
  const units = $derived(
    new Map((course.data?.steps ?? []).map((s) => [s.unitId, { level: s.level, number: s.unitNumber, title: s.unitTitle }])),
  )

  /** Kacheln nach Einheit, in Pfad-Reihenfolge */
  const groups = $derived.by(() => {
    const out: { unit: string; cards: BausteinCard[] }[] = []
    for (const c of cards) {
      const last = out[out.length - 1]
      if (last?.unit === c.unit) last.cards.push(c)
      else out.push({ unit: c.unit, cards: [c] })
    }
    return out
  })

  const heading = (unit: string) => {
    const u = units.get(unit)
    return u ? `HSK ${u.level} · Rolle ${u.number} · ${u.title}` : unit
  }

  let momoShown = false
  $effect(() => {
    if (!cards.length || momoShown || !momoWants('bausteine')) return
    return queueMomo(['bausteine'], { onshow: () => (momoShown = true) })
  })
</script>

<AreaHeader title="Bausteine" backTo="/zeichen" backLabel="Zeichen üben" />

<div class="page">
  {#if cards.length}
    <p class="muted intro">Teile, die in vielen Zeichen vorkommen. Sie verraten oft, worum es geht, und helfen beim Schreiben.</p>
    {#if cards.length >= MIN_CARDS}
      <button class="btn primary block start" onclick={() => go('/zeichen/bausteine-ueben')}>Bausteine üben</button>
    {/if}
    {#each groups as g (g.unit)}
      <p class="section-title">{heading(g.unit)}</p>
      <div class="grid">
        {#each g.cards as c (c.part)}
          <button class="tile" onclick={() => go(`/zeichen/baustein?p=${encodeURIComponent(c.part)}`)}>
            <span class="glyph"><BausteinGlyph part={c.part} label="Baustein {c.de}" /></span>
            <span class="de">{c.de}</span>
            <span class="muted small">{c.chars.length} Zeichen</span>
          </button>
        {/each}
      </div>
    {/each}
    {#if later > 0}
      <p class="muted small later">
        {later === 1 ? 'Ein weiterer Baustein kommt' : `${later} weitere Bausteine kommen`} mit den nächsten Rollen.
      </p>
    {/if}
  {:else}
    <p class="muted intro">Bausteine kommen ab HSK 2 dazu.</p>
  {/if}
</div>

<style>
  .intro {
    margin: 4px 4px 0;
  }
  .start {
    margin-top: 14px;
  }
  .grid {
    display: grid;
    grid-template-columns: repeat(auto-fill, minmax(96px, 1fr));
    gap: 10px;
  }
  .tile {
    display: flex;
    flex-direction: column;
    align-items: center;
    gap: 4px;
    padding: 14px 8px 12px;
    background: var(--surface);
    border: 1px solid var(--line);
    border-radius: var(--radius);
    color: inherit;
    cursor: pointer;
  }
  .tile:active {
    background: var(--surface-2);
  }
  .glyph {
    font-size: 2.6rem;
    line-height: 1;
    color: var(--ink);
  }
  .de {
    font-weight: 600;
    text-align: center;
  }
  .later {
    margin: 16px 4px 0;
  }
</style>

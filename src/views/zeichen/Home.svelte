<script lang="ts">
  // Reiter „Zeichnen“ (#/zeichen), aus der Startseite von Momozì: was heute fällig ist und wie viele neue Wörter
  // dazukommen, Üben starten oder eine offene Runde fortsetzen, frei zeichnen und welche Decks in die tägliche Übung
  // gehen. Die Zahlen rechnet lib/zeichen/plan.ts.
  import Icon from '../../components/Icon.svelte'
  import ZeichenNav from '../../components/zeichen/ZeichenNav.svelte'
  import { go } from '../../lib/router.svelte'
  import type { Overview } from '../../lib/zeichen/plan'
  import { introducedKeys, overview, resumableSession } from '../../lib/zeichen/srs'
  import { deckName, lessonWords, zeichen } from '../../lib/zeichen/state.svelte'

  let ov = $state<Overview | null>(null)
  let resumeLeft = $state(0)
  let resumeDeck = $state('')
  /** schon kennengelernte Wörter (alle Decks) */
  let known = $state(0)
  /** frei zeichnen lassen sich die Wörter aus abgeschlossenen Lektionen und alle kennengelernten (sketchGroups) */
  const canSketch = $derived(known > 0 || lessonWords().length > 0)

  // neu rechnen, sobald sich die Einstellungen ändern (Zahnrad: neue Wörter am Tag, Abfragearten)
  $effect(() => {
    void $state.snapshot(zeichen.settings)
    let stale = false
    void Promise.all([overview(), resumableSession(), introducedKeys()]).then(([o, s, k]) => {
      if (stale) return
      ov = o
      known = k.size
      resumeLeft = s ? s.items.length - s.index : 0
      resumeDeck = s?.deckId ? deckName(s.deckId) : ''
    })
    return () => (stale = true)
  })

  const todo = $derived(ov ? ov.due + ov.newToday : 0)
  const learnedPct = $derived(ov && ov.total ? (ov.learned / ov.total) * 100 : 0)
</script>

<ZeichenNav />

<div class="page home">
  {#if ov && ov.total === 0}
    <div class="card empty fade-in">
      <span class="empty-icon" aria-hidden="true"><Icon name="brush" size={26} /></span>
      <p><strong>Noch keine Wörter zum Üben</strong></p>
      <p class="muted small">
        Sobald du im Lernpfad eine Lektion abschließt, kommen ihre Schreibwörter hier dazu. Du kannst auch unter „Decks“ eine
        HSK-Liste einschalten oder unter „Wörter“ eigene Wörter suchen und in ein Deck legen.
      </p>
    </div>
  {:else}
    <div class="tiles">
      <div class="tile">
        <span class="num">{ov ? ov.due : '–'}</span>
        <span class="lbl">fällig</span>
      </div>
      <div class="tile">
        <span class="num">{ov ? ov.newToday : '–'}</span>
        <span class="lbl">neue Wörter</span>
      </div>
    </div>

    {#if ov}
      <div class="card learned">
        <div class="row">
          <span>Gelernt</span>
          <span class="spacer"></span>
          <span class="muted">{ov.learned} von {ov.total} {ov.total === 1 ? 'Wort' : 'Wörtern'}</span>
        </div>
        <div class="bar"><div class="fill" style:width="{learnedPct}%"></div></div>
      </div>
    {/if}
  {/if}

  {#if canSketch}
    <button class="card sketch-card fade-in" onclick={() => go('/zeichen/frei')}>
      <span class="sketch-icon" aria-hidden="true"><Icon name="pencil" size={22} /></span>
      <span class="grow">
        <span class="sketch-title">Frei zeichnen</span>
        <span class="muted small">Gelernte Wörter schreiben, so oft du magst. Zählt nicht zum Lernstand.</span>
      </span>
      <Icon name="chevron" size={18} />
    </button>
  {/if}

  <div class="card decks">
    <div class="row">
      <span>Aktive Decks</span>
      <span class="spacer"></span>
      <button class="btn ghost small" onclick={() => go('/zeichen/decks', { replace: true })}>Ändern</button>
    </div>
    <div class="chips">
      {#each zeichen.settings.activeDecks as id (id)}
        <span class="badge">{deckName(id)}</span>
      {:else}
        <span class="muted small">Kein Deck aktiv</span>
      {/each}
    </div>
  </div>
</div>

<div class="dock">
  <div class="dock-inner">
    {#if resumeLeft > 0}
      <button class="btn primary" onclick={() => go('/zeichen/ueben?fortsetzen=1')}>
        Weiter üben{resumeDeck ? `: ${resumeDeck}` : ''} ({resumeLeft})
      </button>
    {:else if todo > 0}
      <button class="btn primary" onclick={() => go('/zeichen/ueben')}>Üben starten</button>
    {:else}
      <button class="btn" disabled>{!ov ? 'Lädt …' : ov.total ? 'Für heute erledigt' : 'Noch nichts zu üben'}</button>
    {/if}
  </div>
</div>

<style>
  .home {
    display: flex;
    flex-direction: column;
    gap: 12px;
  }
  .tiles {
    display: grid;
    grid-template-columns: 1fr 1fr;
    gap: 12px;
  }
  .tile {
    background: var(--surface);
    border: 1px solid var(--line);
    border-radius: var(--radius);
    padding: 18px 16px;
    display: flex;
    flex-direction: column;
  }
  .num {
    font-size: 2.6rem;
    font-weight: 750;
    line-height: 1;
    font-variant-numeric: tabular-nums;
  }
  .lbl {
    color: var(--muted);
    margin-top: 6px;
  }
  .bar {
    height: 8px;
    border-radius: 4px;
    background: var(--surface-2);
    margin-top: 10px;
    overflow: hidden;
  }
  .fill {
    height: 100%;
    background: var(--good);
    border-radius: 4px;
    transition: width 0.9s cubic-bezier(0.2, 0.8, 0.2, 1);
  }
  .empty {
    display: flex;
    flex-direction: column;
    align-items: center;
    text-align: center;
    gap: 6px;
    padding: 24px 20px;
  }
  .empty p {
    margin: 0;
    max-width: 30em;
  }
  .empty-icon,
  .sketch-icon {
    width: 44px;
    height: 44px;
    flex-shrink: 0;
    border-radius: 50%;
    background: var(--accent-soft);
    color: var(--accent);
    display: flex;
    align-items: center;
    justify-content: center;
  }
  .empty-icon {
    width: 52px;
    height: 52px;
    margin-bottom: 4px;
  }
  .sketch-card {
    display: flex;
    align-items: center;
    gap: 12px;
    width: 100%;
    text-align: left;
    cursor: pointer;
    color: var(--ink);
    font: inherit;
  }
  .sketch-card .grow {
    flex: 1;
    min-width: 0;
    display: flex;
    flex-direction: column;
  }
  .sketch-title {
    font-weight: 650;
  }
  .sketch-card:active {
    background: var(--surface-2);
  }
  .chips {
    display: flex;
    flex-wrap: wrap;
    gap: 6px;
    margin-top: 4px;
  }
  @media (hover: hover) and (pointer: fine) {
    .sketch-card:hover {
      background: var(--surface-2);
    }
  }
</style>

<script lang="ts">
  // Reiter „Zeichnen“ (#/zeichen), schlicht gehalten: oben der Umschalter, was „Üben starten“ übt (die Zeichen aus den
  // Lektionen oder Meine Decks, lib/zeichen/settings.ts), darunter der Lernstand mit dem, was heute dran ist. Unten
  // „Üben starten“ (oder eine offene Runde fortsetzen) und darüber klein „Frei zeichnen“. Die Zahlen rechnet
  // lib/zeichen/plan.ts.
  import Icon from '../../components/Icon.svelte'
  import ZeichenNav from '../../components/zeichen/ZeichenNav.svelte'
  import { go } from '../../lib/router.svelte'
  import type { Overview } from '../../lib/zeichen/plan'
  import { sessionMatches } from '../../lib/zeichen/settings'
  import { introducedKeys, overview, resumableSession } from '../../lib/zeichen/srs'
  import { deckName, lessonWords, practiceDecks, setSource, zeichen } from '../../lib/zeichen/state.svelte'
  import type { PracticeSource } from '../../lib/zeichen/types'

  const SOURCES: { id: PracticeSource; label: string }[] = [
    { id: 'lessons', label: 'Lektionen' },
    { id: 'own', label: 'Meine Decks' },
  ]

  let ov = $state<Overview | null>(null)
  let resumeLeft = $state(0)
  let resumeDeck = $state('')
  /** schon kennengelernte Wörter (alle Decks) */
  let known = $state(0)
  /** frei zeichnen lassen sich die Wörter aus abgeschlossenen Lektionen und alle kennengelernten (sketchGroups) */
  const canSketch = $derived(known > 0 || lessonWords().length > 0)

  const source = $derived(zeichen.settings.source)
  /** unter „Meine Decks“ eingeschaltete Decks */
  const own = $derived(source === 'own' ? practiceDecks() : [])

  // neu rechnen, sobald sich die Einstellungen ändern (Umschalter, Zahnrad: neue Wörter am Tag, Abfragearten)
  $effect(() => {
    const settings = $state.snapshot(zeichen.settings)
    let stale = false
    void Promise.all([overview(), resumableSession(), introducedKeys()]).then(([o, s, k]) => {
      if (stale) return
      ov = o
      known = k.size
      const open = s && sessionMatches(s, settings.source) ? s : undefined
      resumeLeft = open ? open.items.length - open.index : 0
      resumeDeck = open?.deckId ? deckName(open.deckId) : ''
    })
    return () => (stale = true)
  })

  const todo = $derived(ov ? ov.due + ov.newToday : 0)
  const learnedPct = $derived(ov && ov.total ? (ov.learned / ov.total) * 100 : 0)
  const count = (n: number) => `${n} ${n === 1 ? 'Wort' : 'Wörtern'}`
</script>

<ZeichenNav />

<div class="page home">
  <div class="segmented" role="group" aria-label="Was „Üben starten“ übt">
    {#each SOURCES as s (s.id)}
      <button aria-pressed={source === s.id} onclick={() => source !== s.id && setSource(s.id)}>{s.label}</button>
    {/each}
  </div>

  {#if source === 'own' && own.length === 0}
    <div class="card empty fade-in">
      <p><strong>Noch kein Deck eingeschaltet</strong></p>
      <p class="muted small">
        Wenn du gezielt lernen willst, schalte unter „Decks“ eine HSK-Liste oder ein eigenes Deck ein. Eigene Decks füllst du über die
        Suche (Lupe oben).
      </p>
      <button class="btn small-btn" onclick={() => go('/zeichen/decks', { replace: true })}>Decks wählen</button>
    </div>
  {:else if ov && ov.total === 0}
    <div class="card empty fade-in">
      {#if source === 'lessons'}
        <p><strong>Noch keine Zeichen aus Lektionen</strong></p>
        <p class="muted small">Sobald du im Lernpfad eine Lektion abschließt, kommen ihre Zeichen zum Schreiben hierher.</p>
      {:else}
        <p><strong>Deine Decks sind noch leer</strong></p>
        <p class="muted small">Über die Suche findest du Wörter und legst sie in ein Deck.</p>
        <button class="btn small-btn" onclick={() => go('/zeichen/woerter', { replace: true })}>Wörter suchen</button>
      {/if}
    </div>
  {:else}
    <div class="card progress">
      <div class="row">
        <span>Gelernt</span>
        <span class="spacer"></span>
        <span class="muted">{ov ? `${ov.learned} von ${count(ov.total)}` : '–'}</span>
      </div>
      <div class="bar"><div class="fill" style:width="{learnedPct}%"></div></div>
      <p class="today">
        {#if !ov}
          &nbsp;
        {:else if todo === 0}
          <span class="muted">Für heute ist alles erledigt.</span>
        {:else}
          <span class="muted">Heute</span>
          {#if ov.due}<strong>{ov.due}</strong> <span class="muted">fällig</span>{/if}
          {#if ov.due && ov.newToday}<span class="muted"> · </span>{/if}
          {#if ov.newToday}<strong>{ov.newToday}</strong>
            <span class="muted">{ov.newToday === 1 ? 'neues Wort' : 'neue Wörter'}</span>{/if}
        {/if}
      </p>
    </div>
    {#if source === 'own'}
      <p class="from small muted">
        Aus {own.map(deckName).join(', ')} ·
        <button class="link" onclick={() => go('/zeichen/decks', { replace: true })}>Ändern</button>
      </p>
    {/if}
  {/if}
</div>

<div class="dock">
  <div class="dock-inner stacked">
    {#if canSketch}
      <button class="sketch" onclick={() => go('/zeichen/frei')}>
        <Icon name="pencil" size={18} /> Frei zeichnen
      </button>
    {/if}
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
    gap: 14px;
    /* Platz für „Frei zeichnen“ über dem Knopf unten */
    padding-bottom: calc(var(--tabbar-space) + 160px);
  }
  .progress .row {
    font-weight: 600;
  }
  .bar {
    height: 10px;
    border-radius: 5px;
    background: var(--surface-2);
    margin-top: 12px;
    overflow: hidden;
  }
  .fill {
    height: 100%;
    background: var(--good);
    border-radius: 5px;
    transition: width 0.9s cubic-bezier(0.2, 0.8, 0.2, 1);
  }
  .today {
    margin: 12px 0 0;
    font-variant-numeric: tabular-nums;
  }
  .from {
    margin: -4px 4px 0;
  }
  .link {
    border: none;
    background: none;
    padding: 4px 2px;
    color: var(--ink);
    font: inherit;
    font-weight: 650;
    text-decoration: underline;
    text-underline-offset: 3px;
    cursor: pointer;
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
  .small-btn {
    min-height: 44px;
    margin-top: 8px;
  }
  /* „Frei zeichnen“ klein und ruhig über dem Knopf zum Üben */
  .stacked {
    flex-direction: column;
    align-items: stretch;
    gap: 6px;
  }
  .sketch {
    align-self: center;
    flex: none;
    display: inline-flex;
    align-items: center;
    gap: 6px;
    min-height: 40px;
    padding: 0 14px;
    border: none;
    border-radius: 12px;
    background: transparent;
    color: var(--muted);
    font: inherit;
    font-weight: 600;
    cursor: pointer;
  }
  .sketch:active {
    background: var(--surface-2);
  }
  @media (hover: hover) and (pointer: fine) {
    .sketch:hover {
      color: var(--ink);
    }
  }
</style>

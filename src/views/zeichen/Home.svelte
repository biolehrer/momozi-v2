<script lang="ts">
  // Reiter „Zeichnen“ (#/zeichen). Zwei Karten, ein Knopf:
  //  - Lernstand der gewählten Quelle: oben die Aufklapp-Auswahl (Zeichen aus den Lektionen oder Meine Decks,
  //    lib/zeichen/settings.ts), dann wie viele Wörter gelernt sind, aufgeteilt in sicher, am Lernen und noch neu, was
  //    heute fällig ist und welche Zeichen als Nächstes kommen
  //  - die Übung der letzten sieben Tage (Antworten je Tag, alle Decks) und die Tagesserie
  // Unten „Üben starten“ (oder eine offene Runde fortsetzen) und darüber klein „Frei zeichnen“. Die Zahlen rechnet
  // lib/zeichen/plan.ts.
  import Hanzi from '../../components/Hanzi.svelte'
  import Icon from '../../components/Icon.svelte'
  import SourceMenu from '../../components/zeichen/SourceMenu.svelte'
  import ZeichenNav from '../../components/zeichen/ZeichenNav.svelte'
  import { go } from '../../lib/router.svelte'
  import { streak } from '../../lib/streak.svelte'
  import type { DayCount, Overview } from '../../lib/zeichen/plan'
  import { sessionMatches } from '../../lib/zeichen/settings'
  import { introducedKeys, overview, recentActivity, resumableSession } from '../../lib/zeichen/srs'
  import { deckName, lessonWords, practiceDecks, setSource, zeichen } from '../../lib/zeichen/state.svelte'
  import type { PracticeSource } from '../../lib/zeichen/types'

  let ov = $state<Overview | null>(null)
  let days = $state<DayCount[]>([])
  let resumeLeft = $state(0)
  let resumeDeck = $state('')
  /** schon kennengelernte Wörter (alle Decks) */
  let known = $state(0)
  /** frei zeichnen lassen sich die Wörter aus abgeschlossenen Lektionen und alle kennengelernten (sketchGroups) */
  const canSketch = $derived(known > 0 || lessonWords().length > 0)

  const source = $derived(zeichen.settings.source)
  /** unter „Meine Decks“ eingeschaltete Decks */
  const own = $derived(source === 'own' ? practiceDecks() : [])
  const fromLessons = $derived(lessonWords().length)

  const details = $derived<Record<PracticeSource, string>>({
    lessons: fromLessons
      ? `${count(fromLessons)} zum Schreiben aus abgeschlossenen Lektionen`
      : 'Kommen mit deiner ersten abgeschlossenen Lektion',
    own: zeichen.settings.activeDecks.length
      ? zeichen.settings.activeDecks.map(deckName).join(', ')
      : 'Noch kein Deck eingeschaltet',
  })

  // neu rechnen, sobald sich die Einstellungen ändern (Auswahl, Zahnrad: neue Wörter am Tag, Abfragearten)
  $effect(() => {
    const settings = $state.snapshot(zeichen.settings)
    let stale = false
    void Promise.all([overview(), resumableSession(), introducedKeys(), recentActivity()]).then(([o, s, k, d]) => {
      if (stale) return
      ov = o
      known = k.size
      days = d
      const open = s && sessionMatches(s, settings.source) ? s : undefined
      resumeLeft = open ? open.items.length - open.index : 0
      resumeDeck = open?.deckId ? deckName(open.deckId) : ''
    })
    return () => (stale = true)
  })

  const todo = $derived(ov ? ov.due + ov.newToday : 0)
  const todayParts = $derived(
    ov
      ? [
          { n: ov.due, label: 'fällig' },
          { n: ov.newToday, label: 'neu' },
        ].filter((p) => p.n > 0)
      : [],
  )
  const learning = $derived(ov ? ov.learned - ov.secure : 0)
  const fresh = $derived(ov ? ov.total - ov.learned : 0)
  const maxDay = $derived(Math.max(1, ...days.map((d) => d.count)))
  const week = $derived(days.reduce((n, d) => n + d.count, 0))

  function count(n: number) {
    return `${n} ${n === 1 ? 'Wort' : 'Wörter'}`
  }
  const answers = (n: number) => `${n} ${n === 1 ? 'Antwort' : 'Antworten'}`
</script>

<ZeichenNav />

<div class="page home">
  <section class="card stand" aria-label="Lernstand">
    <SourceMenu value={source} {details} onchange={setSource} />

    {#if source === 'own' && own.length === 0}
      <div class="empty fade-in">
        <p><strong>Noch kein Deck eingeschaltet</strong></p>
        <p class="muted small">
          Wenn du gezielt lernen willst, schalte unter „Decks“ eine HSK-Liste oder ein eigenes Deck ein. Eigene Decks füllst du über die
          Suche (Lupe oben).
        </p>
        <button class="btn small-btn" onclick={() => go('/zeichen/decks', { replace: true })}>Decks wählen</button>
      </div>
    {:else if ov && ov.total === 0}
      <div class="empty fade-in">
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
      <div class="figure">
        <span class="big">{ov ? ov.learned : '–'}</span>
        <span class="of">von {ov ? (ov.total === 1 ? '1 Wort' : `${ov.total} Wörtern`) : '…'}<br />gelernt</span>
      </div>

      {#if ov}
        <!-- ein Ganzes in drei Teilen (sicher, am Lernen, noch neu), eine Farbe von dunkel nach hell -->
        <div class="split" role="img" aria-label="{ov.secure} sicher, {learning} am Lernen, {fresh} noch neu">
          {#if ov.secure}<span class="part secure" style:flex-grow={ov.secure}></span>{/if}
          {#if learning}<span class="part learning" style:flex-grow={learning}></span>{/if}
          {#if fresh}<span class="part fresh" style:flex-grow={fresh}></span>{/if}
        </div>
        <ul class="legend small">
          <li title="Jede Abfrage sitzt, die nächste kommt frühestens in drei Wochen">
            <span class="sw secure"></span><strong>{ov.secure}</strong> sicher
          </li>
          <li><span class="sw learning"></span><strong>{learning}</strong> am Lernen</li>
          <li><span class="sw fresh"></span><strong>{fresh}</strong> noch neu</li>
        </ul>

        <div class="rows">
          <div class="line">
            <span class="label muted">Heute</span>
            <span class="value">
              {#if todo === 0}
                alles erledigt
              {:else}
                {#each todayParts as p, i (p.label)}
                  {#if i}<span class="muted">{' · '}</span>{/if}<strong>{p.n}</strong>{' ' + p.label}
                {/each}
              {/if}
            </span>
          </div>
          {#if ov.next.length}
            <div class="line">
              <span class="label muted">Als Nächstes</span>
              <span class="next" lang="zh-Hans">
                {#each ov.next as w, i (i)}<span class="w"><Hanzi s={w.s} n={w.n} /></span>{/each}{#if ov.newToday > ov.next.length}<span
                    class="more muted">…</span
                  >{/if}
              </span>
            </div>
          {/if}
          {#if source === 'own'}
            <div class="line">
              <span class="label muted">Aus</span>
              <span class="value decks">
                {own.map(deckName).join(', ')}
                <button class="link" onclick={() => go('/zeichen/decks', { replace: true })}>Ändern</button>
              </span>
            </div>
          {/if}
        </div>
      {/if}
    {/if}
  </section>

  <section class="card week" aria-label="Deine Übung der letzten sieben Tage">
    <div class="week-head">
      <span class="title">Letzte 7 Tage</span>
      {#if streak.days > 0}
        <span class="streak small" class:lit={streak.today}>
          <Icon name="flame" size={16} />
          {streak.days}
          {streak.days === 1 ? 'Tag' : 'Tage'} in Folge
        </span>
      {/if}
    </div>
    <ol class="cols">
      {#each days as d, i (d.day)}
        {@const today = i === days.length - 1}
        <li class="col" title="{today ? 'Heute' : d.weekday}: {answers(d.count)}" aria-label="{today ? 'Heute' : d.weekday}: {answers(d.count)}">
          <span class="val small" aria-hidden="true">{today && d.count ? d.count : ''}</span>
          <span class="area" aria-hidden="true">
            {#if d.count}<span class="bar" class:today style:height="{(d.count / maxDay) * 100}%"></span>{/if}
          </span>
          <span class="wd small" class:today aria-hidden="true">{today ? 'heute' : d.weekday}</span>
        </li>
      {/each}
    </ol>
    <p class="sum small muted">
      {week ? `${answers(week)} in Zeichen üben` : 'Noch nichts geübt. Jede Antwort in einer Übungsrunde zählt hier.'}
    </p>
  </section>
</div>

<div class="dock tall">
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
  .stand {
    display: flex;
    flex-direction: column;
    padding: 14px 16px 16px;
  }

  /* Lernstand: eine große Zahl, daneben wovon */
  .figure {
    display: flex;
    align-items: center;
    gap: 12px;
    margin-top: 16px;
  }
  .big {
    font-size: 3.6rem;
    font-weight: 750;
    line-height: 1;
    letter-spacing: -0.02em;
  }
  .of {
    color: var(--muted);
    line-height: 1.25;
  }

  /* sicher · am Lernen · noch neu: dünner geteilter Balken, 2px Fuge zwischen den Teilen */
  .split {
    display: flex;
    gap: 2px;
    height: 10px;
    margin-top: 16px;
  }
  .part {
    flex: 0 1 0;
    min-width: 4px;
    border-radius: 5px;
  }
  .secure {
    background: var(--good);
  }
  .learning {
    background: color-mix(in oklab, var(--good) 42%, var(--surface));
  }
  .fresh {
    background: var(--surface-2);
  }
  .legend {
    list-style: none;
    display: flex;
    flex-wrap: wrap;
    gap: 4px 16px;
    margin: 10px 0 0;
    padding: 0;
  }
  .legend li {
    display: inline-flex;
    align-items: center;
    gap: 6px;
  }
  .sw {
    width: 10px;
    height: 10px;
    border-radius: 50%;
    flex-shrink: 0;
  }
  .sw.fresh {
    box-shadow: inset 0 0 0 1px var(--line);
  }

  .rows {
    margin-top: 16px;
    border-top: 1px solid var(--line);
  }
  .line {
    display: flex;
    align-items: baseline;
    gap: 12px;
    padding-top: 12px;
  }
  .label {
    flex: 0 0 7em;
  }
  .value {
    flex: 1;
    min-width: 0;
  }
  .next {
    flex: 1;
    min-width: 0;
    display: flex;
    flex-wrap: wrap;
    align-items: baseline;
    gap: 2px 12px;
    font-size: 1.55rem;
    line-height: 1.2;
  }
  .more {
    font-size: 1rem;
  }
  .link {
    border: none;
    background: none;
    padding: 2px 0 2px 6px;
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
    padding: 20px 4px 8px;
  }
  .empty p {
    margin: 0;
    max-width: 30em;
  }
  .small-btn {
    min-height: 44px;
    margin-top: 8px;
  }

  /* Übung der letzten sieben Tage: eine Reihe, heute hervorgehoben, die übrigen Tage zurückgenommen */
  .week-head {
    display: flex;
    align-items: center;
    gap: 8px;
  }
  .title {
    font-weight: 650;
    flex: 1;
  }
  .streak {
    display: inline-flex;
    align-items: center;
    gap: 4px;
    color: var(--muted);
  }
  .streak.lit :global(svg) {
    color: var(--hint);
  }
  .cols {
    list-style: none;
    display: grid;
    grid-template-columns: repeat(7, 1fr);
    margin: 10px 0 0;
    padding: 0;
  }
  .col {
    display: flex;
    flex-direction: column;
    align-items: center;
  }
  .val {
    height: 1.4em;
    font-weight: 650;
  }
  .area {
    position: relative;
    width: 100%;
    height: 72px;
    display: flex;
    justify-content: center;
    align-items: flex-end;
    border-bottom: 1px solid var(--line);
  }
  .bar {
    width: min(22px, 60%);
    min-height: 3px;
    border-radius: 4px 4px 0 0;
    background: color-mix(in oklab, var(--muted) 40%, var(--surface));
  }
  .bar.today {
    background: var(--accent);
  }
  .wd {
    margin-top: 6px;
    color: var(--muted);
  }
  .wd.today {
    color: var(--ink);
    font-weight: 650;
  }
  .sum {
    margin: 10px 0 0;
  }

  /* „Frei zeichnen“ klein und ruhig über dem Knopf zum Üben; der Grund des Docks deckt auch diese Zeile */
  .tall {
    background: linear-gradient(to top, var(--bg) calc(100% - 14px), transparent);
  }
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

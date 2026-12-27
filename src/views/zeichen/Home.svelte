<script lang="ts">
  // Reiter „Schreiben“ (#/zeichen). Beim ersten Öffnen erklärt Momo kurz, was man hier tut. Eine Karte mit dem Lernstand der gewählten Quelle: oben die Aufklapp-Auswahl
  // (Zeichen aus den Lektionen oder Meine Decks, lib/zeichen/settings.ts), dann wie viele Wörter gelernt sind,
  // aufgeteilt in sicher, gefestigt, am Lernen und noch neu, was heute fällig ist und welche Zeichen als Nächstes kommen. Ab HSK 2 darunter die Zeile
  // „Bausteine“ (Bausteine.svelte), der einzige Weg dorthin. Unten „Üben starten“ (oder eine offene Runde fortsetzen) und darüber klein „Frei zeichnen“. Die Zahlen rechnet
  // lib/zeichen/plan.ts.
  import Hanzi from '../../components/Hanzi.svelte'
  import Icon from '../../components/Icon.svelte'
  import BausteinGlyph from '../../components/zeichen/BausteinGlyph.svelte'
  import SourceMenu from '../../components/zeichen/SourceMenu.svelte'
  import ZeichenNav from '../../components/zeichen/ZeichenNav.svelte'
  import { momoWants, queueMomo } from '../../lib/momo/momo.svelte'
  import { go } from '../../lib/router.svelte'
  import type { Overview } from '../../lib/zeichen/plan'
  import { sessionMatches } from '../../lib/zeichen/settings'
  import { introducedKeys, overview, resumableSession } from '../../lib/zeichen/srs'
  import { deckName, lessonWords, practiceDecks, reachedBausteine, setSource, zeichen } from '../../lib/zeichen/state.svelte'
  import type { PracticeSource } from '../../lib/zeichen/types'

  let ov = $state<Overview | null>(null)
  let resumeLeft = $state(0)
  let resumeDeck = $state('')
  /** schon kennengelernte Wörter (alle Decks) */
  let known = $state(0)
  /** frei zeichnen lassen sich die Wörter aus geschafften Lektionen und Teilen und alle kennengelernten (sketchGroups) */
  const canSketch = $derived(known > 0 || lessonWords().length > 0)

  const source = $derived(zeichen.settings.source)
  /** unter „Meine Decks“ eingeschaltete Decks */
  const own = $derived(source === 'own' ? practiceDecks() : [])
  const fromLessons = $derived(lessonWords().length)

  const details = $derived<Record<PracticeSource, string>>({
    lessons: fromLessons
      ? `${count(fromLessons)} aus deinen Lektionen`
      : 'Kommen mit deinem ersten geschafften Teil',
    own: zeichen.settings.activeDecks.length
      ? zeichen.settings.activeDecks.map(deckName).join(', ')
      : 'Noch kein Deck eingeschaltet',
  })

  // neu rechnen, sobald sich die Einstellungen ändern (Auswahl, Zahnrad: neue Wörter am Tag, Abfragearten)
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

  // Erstes Öffnen: Momo erklärt kurz, was man hier tut (lib/momo/hints.ts), sobald der Lernstand steht; nichts bleibt
  // scharf. Höchstens einmal, solange die Seite offen ist.
  let momoShown = false
  $effect(() => {
    if (!ov || momoShown || !momoWants('zeichenueben')) return
    return queueMomo(['zeichenueben'], { onshow: () => (momoShown = true) })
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
  const learning = $derived(ov ? ov.learned - ov.secure - ov.firm : 0)
  const fresh = $derived(ov ? ov.total - ov.learned : 0)

  function count(n: number) {
    return `${n} ${n === 1 ? 'Wort' : 'Wörter'}`
  }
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
          <p class="muted small">
            Sobald du im Lernpfad einen Teil einer Lektion schaffst, kommen seine neuen Wörter zum Schreiben hierher. Bis dahin
            kannst du unter „Decks“ eine HSK-Liste einschalten.
          </p>
          <button class="btn small-btn" onclick={() => go('/zeichen/decks', { replace: true })}>Decks wählen</button>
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
        <!-- ein Ganzes in vier Teilen (sicher, gefestigt, am Lernen, noch neu), eine Farbe von dunkel nach hell -->
        <div class="split" role="img" aria-label="{ov.secure} sicher, {ov.firm} gefestigt, {learning} am Lernen, {fresh} noch neu">
          {#if ov.secure}<span class="part secure" style:flex-grow={ov.secure}></span>{/if}
          {#if ov.firm}<span class="part firm" style:flex-grow={ov.firm}></span>{/if}
          {#if learning}<span class="part learning" style:flex-grow={learning}></span>{/if}
          {#if fresh}<span class="part fresh" style:flex-grow={fresh}></span>{/if}
        </div>
        <ul class="legend small">
          <li title="Jede Abfrage sitzt, die nächste kommt frühestens in drei Wochen">
            <span class="sw secure"></span><strong>{ov.secure}</strong> sicher
          </li>
          <li title="Jede Abfrage sitzt schon mindestens eine Woche">
            <span class="sw firm"></span><strong>{ov.firm}</strong> gefestigt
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

  {#if reachedBausteine().length}
    <div class="list bausteine">
      <button class="list-item" onclick={() => go('/zeichen/bausteine')}>
        <span class="b-icon"><BausteinGlyph part="氵" /></span>
        <span class="grow">
          <span class="block b-title">Bausteine</span>
          <span class="muted small block">Teile der Zeichen, auch Radikale genannt</span>
        </span>
        <Icon name="chevron" size={20} />
      </button>
    </div>
  {/if}
</div>

<div class="dock tall">
  <div class="dock-inner stacked">
    <div class="links">
      {#if canSketch}
        <button class="sketch" onclick={() => go('/zeichen/frei')}>
          <Icon name="pencil" size={18} /> Frei zeichnen
        </button>
      {/if}
      {#if reachedBausteine().length}
        <button class="sketch b-link" onclick={() => go('/zeichen/bausteine')}>
          <span class="b-mini"><BausteinGlyph part="氵" /></span> Bausteine
        </button>
      {/if}
    </div>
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
  /* Die Seite passt ohne Scrollen auf den Bildschirm wie eine App: unten genau Platz für das Dock (12 + „Frei zeichnen“ 40
     + 6 + Knopf 56 + 12) und etwas Luft; an kleinen Handys rückt der Lernstand enger zusammen (siehe unten) */
  .home {
    display: flex;
    flex-direction: column;
    gap: 14px;
    padding-bottom: calc(var(--tabbar-space) + 138px);
  }
  /* Bausteine (ab HSK 2): eine Zeile unter dem Lernstand, der Baustein im getönten Kreis wie die Kacheln unter „Üben“.
     Wo die Höhe dafür nicht reicht (kleine Handys), steht stattdessen ein kurzer Link neben „Frei zeichnen“, damit die
     Seite ohne Scrollen passt. */
  .sketch.b-link {
    display: none;
  }
  .b-mini {
    color: var(--good);
    font-size: 1.15rem;
  }
  @media (max-height: 719px) {
    .bausteine {
      display: none;
    }
    .sketch.b-link {
      display: inline-flex;
    }
  }
  .links {
    display: flex;
    justify-content: center;
    gap: 4px;
  }
  .bausteine .list-item {
    min-height: 0;
  }
  .b-icon {
    display: grid;
    place-items: center;
    flex: none;
    width: 42px;
    height: 42px;
    border-radius: 50%;
    background: color-mix(in oklab, var(--good) 14%, var(--surface));
    color: var(--good);
    font-size: 1.6rem;
  }
  .b-title {
    font-weight: 650;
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

  /* sicher · gefestigt · am Lernen · noch neu: dünner geteilter Balken, 2px Fuge zwischen den Teilen */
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
  .firm {
    background: color-mix(in oklab, var(--good) 50%, var(--surface));
  }
  /* am Lernen hellblau: zwei Grüntöne nebeneinander reichen, ein dritter ließ sich kaum unterscheiden */
  .learning {
    background: color-mix(in oklab, var(--tone3) 32%, var(--surface));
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
    border-top: var(--hair) solid var(--line);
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
  /* eine Zeile, was nicht passt, läuft weich aus: so bleibt die Höhe der Karte gleich, egal wie lang die Wörter sind */
  .next {
    flex: 1;
    min-width: 0;
    display: flex;
    flex-wrap: nowrap;
    align-items: baseline;
    gap: 12px;
    overflow: hidden;
    white-space: nowrap;
    font-size: 1.55rem;
    line-height: 1.2;
    mask-image: linear-gradient(to right, #000 calc(100% - 28px), transparent);
  }
  .w,
  .more {
    flex: none;
  }
  .decks {
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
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
  .sketch:global(.pressed) {
    background: var(--press-tint);
  }
  @media (hover: hover) and (pointer: fine) {
    .sketch:hover {
      color: var(--ink);
    }
  }

  /* kleine Handys (iPhone SE im Browser, 375 × 548): alles enger, damit nichts unter dem Dock verschwindet */
  @media (max-height: 620px) {
    .home {
      padding-top: 6px;
      padding-bottom: calc(var(--tabbar-space) + 122px);
    }
    .stand {
      padding: 10px 14px 12px;
    }
    .figure {
      margin-top: 8px;
    }
    .big {
      font-size: 2.6rem;
    }
    .split {
      margin-top: 10px;
      height: 8px;
    }
    .legend {
      margin-top: 8px;
      gap: 4px 12px;
    }
    .rows {
      margin-top: 10px;
    }
    .line {
      padding-top: 8px;
    }
    .next {
      font-size: 1.35rem;
    }
    .tall :global(.dock-inner) {
      gap: 2px;
    }
    .tall {
      padding-top: 6px;
    }
    .sketch {
      min-height: 36px;
    }
  }
</style>

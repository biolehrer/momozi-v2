<script module lang="ts">
  /** zuletzt gezeigter Reiter (-1: keiner); der Bereich wird bei jedem Seitenwechsel neu aufgebaut (App.svelte) */
  let lastTab = -1
</script>

<script lang="ts">
  // Bereich „Zeichen üben“ (Kachel unter „Üben“), aus Momozì übernommen: Zeichen mit Strichfolge schreiben, Pinyin, Töne
  // und Bedeutung abfragen (FSRS), eigene Decks. Oben zwei Reiter (Schreiben · Decks) und die Lupe für die Wortsuche
  // (ZeichenNav.svelte); unten bleibt die Tab-Leiste. Übungsrunde und freies Zeichnen laufen im Vollbild wie eine Lektion.
  //   #/zeichen                Schreiben: Lektionen oder Meine Decks, Lernstand, Üben starten, frei zeichnen
  //   #/zeichen/woerter        Suche (Lupe): geprüfte Wörter, auf Wunsch das Wörterbuch, Auswahl, Vokabelliste einfügen
  //   #/zeichen/decks          Decks: aus den Lektionen, markiert, eigene, HSK 1–6
  //   #/zeichen/deck?id=…      ein Deck
  //   #/zeichen/geteilt?d=…    ein geteiltes Deck (Link von Freunden): Vorschau und übernehmen
  //   #/zeichen/auswahl?deck=… Wörter für ein Deck aussuchen
  //   #/zeichen/wort?k=…       ein Wort
  //   #/zeichen/ueben          Übungsrunde (?deck=…, ?fortsetzen=1)
  //   #/zeichen/pfad?id=…      Zeichen-Knoten im Lernpfad (Zeichen schreiben, dieselbe Übungsrunde)
  //   #/zeichen/frei           frei zeichnen
  // Der Bereich lädt seinen Zustand erst beim ersten Öffnen (initZeichen), damit der Start der App nicht wartet. Er übt
  //   #/zeichen/bausteine      Bausteine (ab HSK 2, eigene Kachel unter „Üben“, kein Reiter): alle bis zur erreichten Rolle
  //   #/zeichen/baustein?p=…   ein Baustein
  //   #/zeichen/bausteine-ueben  Bausteine üben (Vollbild)
  // im Akzentrot der App, wie alles unter „Üben“, das zu keiner Einheit gehört. Zwischen den Reitern wechselt man
  // auch mit einem Wisch, am Rechner mit Trackpad oder Pfeiltasten (lib/zeichen/tab-drag.ts); der Wechsel läuft wie ein Folienwechsel (lib/zeichen/slide.ts).
  import { onDestroy } from 'svelte'
  import { route } from '../../lib/router.svelte'
  import { initZeichen, zeichen } from '../../lib/zeichen/state.svelte'
  import { sliding } from '../../lib/zeichen/slide'
  import { tabIndex } from '../../lib/zeichen/swipe'
  import { tabDrag } from '../../lib/zeichen/tab-drag'
  import BausteinPage from './BausteinPage.svelte'
  import BausteinQuiz from './BausteinQuiz.svelte'
  import Bausteine from './Bausteine.svelte'
  import Deck from './Deck.svelte'
  import Decks from './Decks.svelte'
  import Home from './Home.svelte'
  import Library from './Library.svelte'
  import Practice from './Practice.svelte'
  import SharedDeck from './SharedDeck.svelte'
  import Sketch from './Sketch.svelte'
  import WordPage from './WordPage.svelte'

  let error = $state('')

  initZeichen().catch((e) => (error = e instanceof Error ? e.message : String(e)))

  /**
   * Richtung, aus der der neue Reiter hereingleitet (Wechsel Schreiben ↔ Decks, per Wisch oder Antippen), nur ohne
   * Folienwechsel (lib/zeichen/slide.ts): in Browsern ohne View Transitions
   */
  const tab = tabIndex(route.path)
  const slide = tab >= 0 && lastTab >= 0 && tab !== lastTab && !sliding() ? (tab > lastTab ? 'left' : 'right') : null
  lastTab = tab
  // wer den Bereich verlässt und wiederkommt, sieht kein Gleiten. Beim Abbau liefert route noch die alte Seite,
  // die Adresse zeigt schon die neue.
  onDestroy(() => {
    const next = location.hash.replace(/^#/, '').split('?')[0]
    if (next !== '/zeichen' && !next.startsWith('/zeichen/')) lastTab = -1
  })

</script>

<svelte:head><title>Zeichen üben – Momozì 2</title></svelte:head>

<div class="area zeichen-area" class:slide-left={slide === 'left'} class:slide-right={slide === 'right'} {@attach tabDrag()}>
  {#if error}
    <div class="page stack">
      <p>„Zeichen üben“ konnte nicht laden: {error}</p>
      <button class="btn" onclick={() => location.reload()}>Neu laden</button>
    </div>
  {:else if !zeichen.ready}
    <!-- meist schon im Hintergrund geladen (App.svelte); sonst ein Gerüst der Seite statt „Lädt …“ -->
    <div class="page skeleton" role="status" aria-label="Lädt">
      <span class="sk head"></span>
      <span class="sk card"></span>
      <span class="sk row"></span>
      <span class="sk row"></span>
    </div>
  {:else if route.path === '/zeichen/ueben' || route.path === '/zeichen/pfad'}
    <Practice />
  {:else if route.path === '/zeichen/frei'}
    <Sketch />
  {:else if route.path === '/zeichen/woerter' || route.path === '/zeichen/auswahl'}
    <Library />
  {:else if route.path === '/zeichen/decks'}
    <Decks />
  {:else if route.path === '/zeichen/deck'}
    <Deck />
  {:else if route.path === '/zeichen/geteilt'}
    <SharedDeck />
  {:else if route.path === '/zeichen/wort'}
    <WordPage />
  {:else if route.path === '/zeichen/bausteine'}
    <Bausteine />
  {:else if route.path === '/zeichen/baustein'}
    <BausteinPage />
  {:else if route.path === '/zeichen/bausteine-ueben'}
    <BausteinQuiz />
  {:else}
    <Home />
  {/if}
</div>

<style>
  /* ohne Folienwechsel: der neue Reiter gleitet herein, nach rechts gewechselt (Wisch nach links) von rechts, sonst von
     links */
  .area {
    overflow-x: clip;
  }
  .slide-left :global(.page) {
    animation: from-right var(--dur-calm) var(--spring-calm) both;
  }
  .slide-right :global(.page) {
    animation: from-left var(--dur-calm) var(--spring-calm) both;
  }
  @keyframes from-right {
    from {
      transform: translateX(100vw);
    }
  }
  @keyframes from-left {
    from {
      transform: translateX(-100vw);
    }
  }
  @media (prefers-reduced-motion: reduce) {
    .slide-left :global(.page),
    .slide-right :global(.page) {
      animation: none;
    }
  }
  .skeleton {
    display: flex;
    flex-direction: column;
    gap: 12px;
    padding-top: calc(var(--safe-top) + 16px);
  }
  .sk {
    display: block;
    border-radius: var(--radius);
    background: var(--surface-2);
    animation: sk-in 0.3s 0.15s ease both;
  }
  .sk.head {
    height: 40px;
    width: 55%;
  }
  .sk.card {
    height: 150px;
  }
  .sk.row {
    height: 56px;
  }
  @keyframes sk-in {
    from {
      opacity: 0;
    }
  }
</style>

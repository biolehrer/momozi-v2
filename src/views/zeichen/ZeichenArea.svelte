<script module lang="ts">
  /** zuletzt gezeigter Reiter (-1: keiner); der Bereich wird bei jedem Seitenwechsel neu aufgebaut (App.svelte) */
  let lastTab = -1
</script>

<script lang="ts">
  // Bereich „Zeichen üben“ (Kachel unter „Üben“), aus Momozì übernommen: Zeichen mit Strichfolge schreiben, Pinyin, Töne
  // und Bedeutung abfragen (FSRS), eigene Decks. Oben zwei Reiter (Schreiben · Decks) und die Lupe für die Wortsuche
  // (ZeichenNav.svelte), ab HSK 2 dazu Bausteine; unten bleibt die Tab-Leiste. Übungsrunde und freies Zeichnen laufen im Vollbild wie eine Lektion.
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
  //   #/zeichen/bausteine      Bausteine (ab HSK 2): alle Bausteine bis zur erreichten Rolle
  //   #/zeichen/baustein?p=…   ein Baustein
  //   #/zeichen/bausteine-ueben  Bausteine üben (Vollbild)
  // im Akzentrot der App, wie alles unter „Üben“, das zu keiner Einheit gehört. Zwischen den Reitern wechselt man
  // auch mit einem Wisch (lib/zeichen/swipe.ts); der Wechsel läuft wie ein Folienwechsel (lib/zeichen/slide.ts).
  import { onDestroy } from 'svelte'
  import { route } from '../../lib/router.svelte'
  import { initZeichen, reachedBausteine, zeichen } from '../../lib/zeichen/state.svelte'
  import { sliding, switchTab } from '../../lib/zeichen/slide'
  import { EDGE, swipeTarget, tabIndex } from '../../lib/zeichen/swipe'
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

  let area = $state<HTMLElement | null>(null)
  let start: { x: number; y: number; t: number } | null = null

  /** Nur Wische auf dem Bereich selbst; die in Feldern, Menüs und Fenstern (samt abgedunkeltem Grund) gehören dorthin */
  function ownGesture(t: EventTarget | null): boolean {
    if (!(t instanceof Element) || !area?.contains(t)) return true
    return !!t.closest('input, textarea, select, [role="menu"], [role="dialog"], [data-backdrop]')
  }

  function onTouchStart(e: TouchEvent) {
    const p = e.touches[0]
    const inside = p.clientX > EDGE && p.clientX < innerWidth - EDGE
    start =
      e.touches.length === 1 && tabIndex(route.path) >= 0 && inside && !ownGesture(e.target)
        ? { x: p.clientX, y: p.clientY, t: e.timeStamp }
        : null
  }

  function onTouchEnd(e: TouchEvent) {
    if (!start) return
    const p = e.changedTouches[0]
    const to = swipeTarget(route.path, p.clientX - start.x, p.clientY - start.y, e.timeStamp - start.t, (t) =>
      t === '/zeichen/bausteine' ? reachedBausteine().length > 0 : true,
    )
    start = null
    if (to) switchTab(to, route.path)
  }
</script>

<svelte:head><title>Zeichen üben – Momozì 2</title></svelte:head>

<svelte:window ontouchstart={onTouchStart} ontouchend={onTouchEnd} ontouchcancel={() => (start = null)} />

<div class="area zeichen-area" class:slide-left={slide === 'left'} class:slide-right={slide === 'right'} bind:this={area}>
  {#if error}
    <div class="page stack">
      <p>„Zeichen üben“ konnte nicht laden: {error}</p>
      <button class="btn" onclick={() => location.reload()}>Neu laden</button>
    </div>
  {:else if !zeichen.ready}
    <p class="muted loading" role="status">Lädt …</p>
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
     links, und federt leicht nach */
  .area {
    overflow-x: clip;
  }
  .slide-left :global(.page) {
    animation: from-right 0.45s both;
  }
  .slide-right :global(.page) {
    animation: from-left 0.45s both;
  }
  @keyframes from-right {
    0% {
      transform: translateX(100vw);
      animation-timing-function: cubic-bezier(0.2, 0.7, 0.3, 1);
    }
    70% {
      transform: translateX(-8px);
      animation-timing-function: ease-in-out;
    }
    100% {
      transform: none;
    }
  }
  @keyframes from-left {
    0% {
      transform: translateX(-100vw);
      animation-timing-function: cubic-bezier(0.2, 0.7, 0.3, 1);
    }
    70% {
      transform: translateX(8px);
      animation-timing-function: ease-in-out;
    }
    100% {
      transform: none;
    }
  }
  @media (prefers-reduced-motion: reduce) {
    .slide-left :global(.page),
    .slide-right :global(.page) {
      animation: none;
    }
  }
  .loading {
    text-align: center;
    padding-top: 30vh;
  }
</style>

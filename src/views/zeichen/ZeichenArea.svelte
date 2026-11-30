<script lang="ts">
  // Bereich „Zeichen üben“ (Kachel unter „Üben“), aus Momozì übernommen: Zeichen mit Strichfolge schreiben, Pinyin, Töne
  // und Bedeutung abfragen (FSRS), eigene Decks. Oben zwei Reiter (Zeichnen · Decks) und die Lupe für die Wortsuche
  // (ZeichenNav.svelte), unten bleibt die Tab-Leiste. Übungsrunde und freies Zeichnen laufen im Vollbild wie eine Lektion.
  //   #/zeichen                Zeichnen: Lektionen oder Meine Decks, Lernstand, Üben starten, frei zeichnen
  //   #/zeichen/woerter        Suche (Lupe): geprüfte Wörter, auf Wunsch das Wörterbuch, Auswahl, Vokabelliste einfügen
  //   #/zeichen/decks          Decks: aus den Lektionen, markiert, eigene, HSK 1–6
  //   #/zeichen/deck?id=…      ein Deck
  //   #/zeichen/auswahl?deck=… Wörter für ein Deck aussuchen
  //   #/zeichen/wort?k=…       ein Wort
  //   #/zeichen/ueben          Übungsrunde (?deck=…, ?fortsetzen=1)
  //   #/zeichen/frei           frei zeichnen
  // Der Bereich lädt seinen Zustand erst beim ersten Öffnen (initZeichen), damit der Start der App nicht wartet. Alles
  // steht in Tusche (.ink), ohne Rot.
  import { route } from '../../lib/router.svelte'
  import { initZeichen, zeichen } from '../../lib/zeichen/state.svelte'
  import Deck from './Deck.svelte'
  import Decks from './Decks.svelte'
  import Home from './Home.svelte'
  import Library from './Library.svelte'
  import Practice from './Practice.svelte'
  import Sketch from './Sketch.svelte'
  import WordPage from './WordPage.svelte'

  let error = $state('')

  initZeichen().catch((e) => (error = e instanceof Error ? e.message : String(e)))
</script>

<svelte:head><title>Zeichen üben – Momozì 2</title></svelte:head>

<div class="ink">
  {#if error}
    <div class="page stack">
      <p>„Zeichen üben“ konnte nicht laden: {error}</p>
      <button class="btn" onclick={() => location.reload()}>Neu laden</button>
    </div>
  {:else if !zeichen.ready}
    <p class="muted loading" role="status">Lädt …</p>
  {:else if route.path === '/zeichen/ueben'}
    <Practice />
  {:else if route.path === '/zeichen/frei'}
    <Sketch />
  {:else if route.path === '/zeichen/woerter' || route.path === '/zeichen/auswahl'}
    <Library />
  {:else if route.path === '/zeichen/decks'}
    <Decks />
  {:else if route.path === '/zeichen/deck'}
    <Deck />
  {:else if route.path === '/zeichen/wort'}
    <WordPage />
  {:else}
    <Home />
  {/if}
</div>

<style>
  .loading {
    text-align: center;
    padding-top: 30vh;
  }
</style>

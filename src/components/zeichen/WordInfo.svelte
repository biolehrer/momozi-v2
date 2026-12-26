<script lang="ts">
  // Fenster zu einem Wort unter „Zeichen üben“: auf der Karte „Neues Wort“ hinter „Mehr ›“ und in den Abfragen hinter
  // „Beispiel ›“ (WordInfoButton.svelte). Oben, wenn `examples`, der Beispielsatz von Hand zur obersten Bedeutung
  // (content/hskN/word-examples.json, das Wort darin unterstrichen; WordExampleCard.svelte); auf der Lernkarte steht er
  // schon im Kasten daneben. Darunter der Gebrauch, Sätze aus den Lektionen (lib/word-examples.ts),
  // „Nicht verwechseln“ und „Mehr auf der Wortseite“. Die Runde ist gespeichert, „Zurück“ macht bei derselben Karte
  // weiter; in einem Zeichen-Knoten des Lernpfads (`wordLink` aus) fehlt der Verweis, diese Runde wird nicht gespeichert.
  import Popup from '../Popup.svelte'
  import UsageNotes from '../UsageNotes.svelte'
  import WordExampleCard from './WordExampleCard.svelte'
  import WordExamples from '../WordExamples.svelte'
  import { course } from '../../lib/course.svelte'
  import { courseExamples } from '../../lib/examples.svelte'
  import { go } from '../../lib/router.svelte'
  import { wordKey, type Word } from '../../lib/types'
  import { WINDOW, wordExamples } from '../../lib/word-examples'
  import { referenceView } from '../../lib/word-usage'

  let {
    word,
    examples = false,
    wordLink = true,
    onclose,
  }: { word: Word; examples?: boolean; wordLink?: boolean; onclose: () => void } = $props()

  const key = $derived(wordKey(word))
  const usage = $derived(course.data ? referenceView(key, course.data.usage) : { own: [], confusable: [] })
  const lessons = $derived.by(() => {
    const src = courseExamples()
    return src ? wordExamples(key, src, WINDOW).length > 0 : false
  })

  function toWordPage() {
    // erst die Adresse, dann schließen: Die Runde ist gespeichert und macht nach „Zurück“ bei dieser Karte weiter
    const to = `/zeichen/wort?k=${encodeURIComponent(key)}`
    onclose()
    go(to)
  }
</script>

<Popup title={word.s} sheet {onclose}>
  <div class="info-pop">
    {#if examples}<WordExampleCard {word} />{/if}
    {#if usage.own.length}
      <section>
        <p class="sec-head">Gebrauch</p>
        <UsageNotes wordKey={key} view={{ own: usage.own, confusable: [] }} />
      </section>
    {/if}
    {#if lessons}
      <section>
        <p class="sec-head">Aus deinen Lektionen</p>
        <WordExamples wordKey={key} />
      </section>
    {/if}
    {#if usage.confusable.length}<UsageNotes wordKey={key} view={{ own: [], confusable: usage.confusable }} />{/if}
    {#if wordLink}<button class="to-page" onclick={toWordPage}>Mehr auf der Wortseite ›</button>{/if}
  </div>
</Popup>

<style>
  .info-pop {
    display: flex;
    flex-direction: column;
    gap: 14px;
    text-align: left;
  }
  section {
    display: flex;
    flex-direction: column;
    gap: 6px;
  }
  .sec-head {
    margin: 0;
    font-size: 0.72rem;
    font-weight: 700;
    letter-spacing: 0.05em;
    text-transform: uppercase;
    color: var(--accent);
  }
  .to-page {
    align-self: flex-start;
    border: none;
    background: none;
    padding: 0;
    font: inherit;
    font-size: 0.9rem;
    font-weight: 600;
    color: var(--link);
    cursor: pointer;
  }
</style>

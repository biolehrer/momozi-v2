<script lang="ts">
  // Knopf unter der Lösung einer Abfrage (Bedeutung, Pinyin, Schreiben, Töne): öffnet das Fenster zum Wort mit dem
  // Beispielsatz oben (WordInfo.svelte). Er erscheint erst, wenn die Lösung zu sehen ist, damit der Satz nichts verrät,
  // und heißt nach dem, was oben im Fenster steht. Ohne Satz, Gebrauch und „Nicht verwechseln“ fehlt er.
  import WordInfo from './WordInfo.svelte'
  import { course } from '../../lib/course.svelte'
  import { courseExamples } from '../../lib/examples.svelte'
  import { wordKey, type Word } from '../../lib/types'
  import { WINDOW, wordExamples } from '../../lib/word-examples'
  import { referenceView } from '../../lib/word-usage'

  let { word, wordLink = true }: { word: Word; wordLink?: boolean } = $props()

  let open = $state(false)
  const key = $derived(wordKey(word))
  const label = $derived.by(() => {
    const data = course.data
    if (!data) return ''
    if (data.examples.get(key)?.length) return 'Beispiel'
    const src = courseExamples()
    if (src && wordExamples(key, src, WINDOW).length) return 'Beispiele'
    const usage = referenceView(key, data.usage)
    return usage.own.length ? 'Gebrauch' : usage.confusable.length ? 'Nicht verwechseln' : ''
  })
</script>

{#if label}<button class="info-btn" onclick={() => (open = true)}>{label} ›</button>{/if}
{#if open}<WordInfo {word} examples {wordLink} onclose={() => (open = false)} />{/if}

<style>
  .info-btn {
    align-self: center;
    border: 1px dashed var(--line);
    background: var(--surface-2);
    color: var(--ink);
    font: inherit;
    font-size: 0.85rem;
    font-weight: 600;
    padding: 4px 12px;
    border-radius: 999px;
    cursor: pointer;
  }
</style>

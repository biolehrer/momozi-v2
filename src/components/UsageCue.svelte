<script lang="ts">
  // Kurzhinweis zum Gebrauch auf den Übungskarten (lib/word-usage.ts, usageCue), direkt unter der Bedeutung. Nur für
  // Wörter aus einer Wortgruppe: Dort teilen sich mehrere Wörter eine deutsche Bedeutung (对不起 und 不好意思 beide
  // „Entschuldigung!“), und erst der Hinweis sagt, welches gemeint ist. Er steht nur, wenn man ein anderes Wort der
  // Gruppe schon kennt (im Lernpfad geschafft oder im Kurs vor diesem Wort dran), sonst wiederholt er nur die Bedeutung.
  // Ohne chinesische Zeichen, darf also auch dort stehen, wo das Wort selbst die Frage ist.
  import { course } from '../lib/course.svelte'
  import { learnedContent } from '../lib/grammar'
  import { partsDoneOf } from '../lib/progress.svelte'
  import { usageCue } from '../lib/word-usage'

  let { wordKey }: { wordKey: string } = $props()

  const cue = $derived.by(() => {
    const data = course.data
    if (!data) return ''
    const learned = learnedContent(data.path, partsDoneOf).words
    const at = data.wordOrder.get(wordKey) ?? Infinity
    return usageCue(wordKey, data.usage, (k) => learned.has(k) || (data.wordOrder.get(k) ?? Infinity) < at)
  })
</script>

{#if cue}<p class="usage-cue"><span class="lead">Gebrauch</span> {cue}</p>{/if}
<style>
  .usage-cue {
    margin: 0;
    display: inline-block;
    max-width: 34em;
    padding: 3px 10px;
    border-radius: 12px;
    background: var(--accent-soft);
    color: var(--accent);
    font-size: 0.85rem;
    font-weight: 600;
    line-height: 1.35;
    text-wrap: pretty;
  }
  .lead {
    font-size: 0.72rem;
    font-weight: 700;
    letter-spacing: 0.05em;
    text-transform: uppercase;
    opacity: 0.75;
    margin-right: 2px;
  }
</style>

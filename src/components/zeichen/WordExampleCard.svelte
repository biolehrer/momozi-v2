<script lang="ts">
  // Beispielsätze von Hand zu einem Wort (content/hskN/word-examples.json) als Kärtchen: der Satz zur obersten
  // Bedeutung, auf der Wortseite (`senses`) darunter die zu weiteren Bedeutungen mit ihrer Bedeutung darüber; das Wort
  // ist im Satz unterstrichen. Im Fenster zum Wort aus den Abfragen (WordInfo.svelte) nur der eine Satz: Das Fenster
  // bleibt kurz, die weiteren Bedeutungen stehen dort schon unter der Lösung. Ohne Sätze leer.
  import RichText from '../RichText.svelte'
  import { course, zhReaderFor } from '../../lib/course.svelte'
  import { app } from '../../lib/state.svelte'
  import { wordKey, type Word } from '../../lib/types'
  import { cardExamples, type WordExample } from '../../lib/word-examples'

  let { word, senses = false }: { word: Word; senses?: boolean } = $props()

  const key = $derived(wordKey(word))
  const all = $derived(course.data ? cardExamples(key, course.data.examples) : { more: [] as WordExample[] })
  const ex = $derived(senses ? all : { top: all.top, more: [] })
  const reader = $derived(zhReaderFor(course.data?.wordLevel.get(key) ?? 1))
  const pinyin = $derived(app.settings.pinyin !== 'aus')
</script>

{#snippet line(e: WordExample)}<p class="ex-line">
    <span class="ex-zh"><RichText text={e.zh} {reader} {pinyin} mark={word.s} /></span><span class="ex-de">{e.de}</span>
  </p>{/snippet}

{#if ex.top || ex.more.length}
  <div class="ex-card">
    {#if ex.top}{@render line(ex.top)}{/if}
    {#each ex.more as e, i (i)}<p class="sense-head">{e.sense}</p>{@render line(e)}{/each}
  </div>
{/if}

<style>
  .ex-card {
    display: flex;
    flex-direction: column;
    gap: 4px;
    padding: 10px 14px;
    border-radius: 14px;
    background: var(--surface-2);
    border: 1px solid var(--line);
    text-align: left;
  }
  .ex-line {
    margin: 0;
    text-wrap: pretty;
  }
  .ex-zh {
    display: block;
    font-size: 1.05rem;
  }
  .ex-de {
    display: block;
    margin-top: 2px;
    font-size: 0.88rem;
    color: var(--muted);
  }
  .sense-head {
    margin: 8px 0 0;
    font-size: 0.8rem;
    font-weight: 700;
    color: var(--accent);
  }
  .sense-head:first-child {
    margin-top: 0;
  }
</style>

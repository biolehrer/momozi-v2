<script lang="ts">
  // Gebrauch eines Wortes zum Nachschlagen unter „Zeichen üben“ (lib/word-usage.ts, referenceView): wie man das Wort
  // gebraucht und, wenn es auf Deutsch anderen Wörtern gleicht, „Nicht verwechseln“ mit deren Gebrauch.
  import Hanzi from './Hanzi.svelte'
  import Pinyin from './Pinyin.svelte'
  import RichText from './RichText.svelte'
  import { course, zhReaderFor } from '../lib/course.svelte'
  import { app } from '../lib/state.svelte'
  import { referenceView, type UsageView } from '../lib/word-usage'

  let { wordKey, view: given }: { wordKey: string; view?: UsageView } = $props()

  const data = course.data
  const view = $derived(given ?? (data ? referenceView(wordKey, data.usage) : { own: [], confusable: [] }))
  const reader = $derived(zhReaderFor(data?.wordLevel.get(wordKey) ?? 1))
  const pinyin = $derived(app.settings.pinyin !== 'aus')
</script>

{#each view.own as text, i (i)}<p class="usage"><RichText {text} {reader} {pinyin} /></p>{/each}
{#each view.confusable as c (c.id)}
  <div class="confuse">
    <p class="head">Nicht verwechseln · auch „{c.de}“</p>
    {#each c.lines as line, i (i)}
      <p class="line">
        <span class="words" lang="zh-Hans"
          >{#each line.words as k, j (k)}{@const w = data?.words.get(k)}{#if w}{#if j}<span class="sep"> / </span>{/if}<span class="hz"
                ><Hanzi s={w.s} n={w.n} /></span
              ><span class="py"><Pinyin tip s={w.s} n={w.n} /></span>{/if}{/each}</span
        >
        <RichText text={line.text} {reader} {pinyin} />
      </p>
    {/each}
    {#if c.tip}<p class="tip"><RichText text={c.tip} {reader} {pinyin} /></p>{/if}
  </div>
{/each}

<style>
  .usage {
    margin: 0;
    text-wrap: pretty;
  }
  .confuse {
    padding: 10px 14px;
    border-radius: 12px;
    border: 1px dashed var(--line);
    background: var(--surface-2);
    text-align: left;
    display: flex;
    flex-direction: column;
    gap: 6px;
    font-size: 0.92rem;
  }
  .confuse p {
    margin: 0;
  }
  .head {
    font-weight: 700;
    font-size: 0.8rem;
    color: var(--muted);
  }
  .words {
    font-weight: 600;
    margin-right: 4px;
  }
  .hz {
    font-family: var(--font-zh);
    font-size: 1.1em;
  }
  .py {
    margin-left: 3px;
    font-size: 0.85em;
    color: var(--muted);
    font-weight: 400;
  }
  .sep,
  .tip {
    color: var(--muted);
  }
</style>

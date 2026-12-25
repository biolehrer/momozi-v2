<script lang="ts">
  // Beispielsätze zu einem Wort (lib/word-examples.ts): im Fenster auf der Karte „Neues Wort“ (size „window“: wenige
  // Sätze, je Bedeutung einer) und auf der Wortseite (size „page“: je Bedeutung zwei, mit „Regel ›“ zur Grammatikkarte;
  // bei gewöhnlichen Wörtern „Mehr Beispiele“). Hat ein Wort mehrere Bedeutungen, steht jede nummeriert mit kurzer
  // Überschrift über ihren Sätzen. Das Wort ist im Satz markiert; der Lautsprecher spielt die Aufnahme des Lernsatzes.
  import GrammarPopup from './GrammarPopup.svelte'
  import RichText from './RichText.svelte'
  import SentenceText from './SentenceText.svelte'
  import SpeakButton from './SpeakButton.svelte'
  import { audio, canPlaySentence, playSentence } from '../lib/audio/audio.svelte'
  import type { Sentence } from '../lib/content'
  import { course, zhReaderFor } from '../lib/course.svelte'
  import { courseExamples } from '../lib/examples.svelte'
  import { app } from '../lib/state.svelte'
  import { hasMore, PAGE, PAGE_MORE, WINDOW, wordExamples, type ExampleBlock } from '../lib/word-examples'

  let { wordKey, size = 'window' }: { wordKey: string; size?: 'window' | 'page' } = $props()

  let more = $state(false)
  let rule = $state<string | null>(null)
  const src = $derived(courseExamples())
  const blocks: ExampleBlock[] = $derived(src ? wordExamples(wordKey, src, size === 'window' ? WINDOW : more ? PAGE_MORE : PAGE) : [])
  const canMore = $derived(size === 'page' && !more && !!src && hasMore(wordKey, src))
  const numbered = $derived(blocks.length > 1)
  const pinyin = $derived(app.settings.pinyin !== 'aus')
  /** Chinesisch in der Überschrift (还没 … 呢) liest sich auf der Stufe des Wortes oder seiner Regel */
  const reader = (b: ExampleBlock) => zhReaderFor(Math.max(course.data?.wordLevel.get(wordKey) ?? 1, Number(b.grammar?.match(/^h(\d+)-/)?.[1] ?? 0)))
  const marks = (s: Sentence) => s.words.flatMap((k, i) => (k === wordKey ? [i] : []))
</script>

{#snippet sentence(s: Sentence)}
  <div class="example">
    <div class="example-text">
      <SentenceText {s} size="sm" {pinyin} marks={marks(s)} />
      <p class="de">{s.de}</p>
    </div>
    <SpeakButton size="sm" onclick={() => playSentence(s)} active={audio.playing === `s:${s.id}`} disabled={!audio.ready || !canPlaySentence(s)} />
  </div>
{/snippet}

{#each blocks as b, i (i)}
  {#if b.de}
    <div class="sense">
      <p class="head">
        {#if numbered}<span class="num">{i + 1}</span>{/if}<span class="grow"><RichText text={b.de} reader={reader(b)} {pinyin} /></span>
        {#if size === 'page' && b.grammar}<button class="rule" onclick={() => (rule = b.grammar ?? null)}>Regel ›</button>{/if}
      </p>
      {#each b.sentences as s (s.id)}{@render sentence(s)}{/each}
    </div>
  {:else}
    <div class="plain">{#each b.sentences as s (s.id)}{@render sentence(s)}{/each}</div>
  {/if}
{/each}
{#if canMore}<button class="more" onclick={() => (more = true)}>Mehr Beispiele</button>{/if}
{#if rule}<GrammarPopup id={rule} onclose={() => (rule = null)} />{/if}

<style>
  .sense,
  .plain {
    display: flex;
    flex-direction: column;
    text-align: left;
  }
  .sense {
    padding: 8px 12px 4px;
    border-radius: 12px;
    background: var(--surface-2);
  }
  .head {
    margin: 0;
    display: flex;
    align-items: baseline;
    gap: 8px;
    font-size: 0.9rem;
    font-weight: 650;
  }
  .grow {
    flex: 1;
  }
  .num {
    flex: none;
    width: 20px;
    height: 20px;
    border-radius: 50%;
    display: grid;
    place-items: center;
    background: var(--accent-soft);
    color: var(--accent);
    font-size: 0.75rem;
    font-weight: 700;
    transform: translateY(-1px);
  }
  .rule,
  .more {
    border: none;
    background: none;
    padding: 0;
    font: inherit;
    font-size: 0.85rem;
    font-weight: 600;
    color: var(--link);
    cursor: pointer;
    white-space: nowrap;
  }
  .more {
    align-self: flex-start;
  }
  .example {
    display: flex;
    align-items: center;
    gap: 10px;
    padding: 4px 0;
  }
  .example + .example {
    border-top: 1px solid var(--hair);
  }
  .example-text {
    flex: 1;
    min-width: 0;
  }
  /* kleiner als in den Übungen: Nachschlagen, das Fenster soll klein bleiben */
  .example-text :global(.sentence) {
    --hz: 1.2rem;
    justify-content: flex-start;
  }
  .de {
    margin: 2px 0 0;
    color: var(--muted);
    font-size: 0.92rem;
  }
</style>

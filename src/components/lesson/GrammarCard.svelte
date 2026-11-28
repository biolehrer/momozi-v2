<script lang="ts">
  // Grammatikpunkt erklären: Kurzfassung, Erklärung auf Deutsch, Satzmuster, Beispielsätze (anhörbar), Stolperfallen.
  // Kultur-Einschübe (Titel „Kultur: …“) haben dieselbe Form und heißen in der Überschrift „Kultur“.
  import RichText from '../RichText.svelte'
  import SentenceText from '../SentenceText.svelte'
  import SpeakButton from '../SpeakButton.svelte'
  import { audio, canPlaySentence, playSentence } from '../../lib/audio.svelte'
  import { insertKind } from '../../lib/content'
  import { course } from '../../lib/course.svelte'

  let { id, pinyin, onnext }: { id: string; pinyin: boolean; onnext: () => void } = $props()

  const data = course.data!
  const g = $derived(data.grammar.get(id)!)
  const examples = $derived(g.examples.map((x) => data.sentences.get(x)).filter((s) => !!s))
  const kind = $derived(insertKind(g.title))

  function onkeydown(e: KeyboardEvent) {
    if (e.key === 'Enter' && !e.repeat) {
      e.preventDefault()
      onnext()
    }
  }
</script>

<svelte:window {onkeydown} />

<div class="ex grammar">
  <p class="ex-label">{kind.label}</p>
  <h2><RichText text={kind.title} /></h2>
  <p class="summary"><RichText text={g.summary} /></p>
  {#each g.explain as p, i (i)}<p><RichText text={p} /></p>{/each}

  <div class="patterns">
    {#each g.patterns as pt, i (i)}
      <div class="pattern">
        <span class="form"><RichText text={pt.form} /></span>
        <span class="pde">{pt.de}</span>
      </div>
    {/each}
  </div>

  {#if examples.length}
    <p class="section-title">Beispiele</p>
    <div class="examples">
      {#each examples as s (s.id)}
        <div class="example">
          <div class="ex-text">
            <SentenceText {s} size="sm" {pinyin} />
            <p class="de">{s.de}</p>
          </div>
          <SpeakButton size="sm" onclick={() => playSentence(s)} active={audio.playing === `s:${s.id}`} disabled={!audio.ready || !canPlaySentence(s)} />
        </div>
      {/each}
    </div>
  {/if}

  {#if g.pitfalls?.length}
    <div class="pitfalls">
      <strong>Achtung</strong>
      <ul>
        {#each g.pitfalls as p, i (i)}<li><RichText text={p} /></li>{/each}
      </ul>
    </div>
  {/if}
</div>

<div class="dock bottom">
  <div class="dock-inner"><button class="btn primary" onclick={onnext}>Verstanden <kbd class="key">↵</kbd></button></div>
</div>

<style>
  .grammar {
    gap: 10px;
  }
  .grammar h2 {
    font-size: 1.45rem;
  }
  .grammar p {
    margin: 0;
    line-height: 1.55;
  }
  .summary {
    font-weight: 650;
    font-size: 1.08rem;
  }
  .patterns {
    display: flex;
    flex-direction: column;
    gap: 8px;
    margin: 6px 0;
  }
  .pattern {
    display: flex;
    flex-direction: column;
    gap: 2px;
    padding: 10px 14px;
    border-left: 4px solid var(--accent);
    background: var(--surface);
    border-radius: 0 12px 12px 0;
  }
  .form {
    font-weight: 650;
  }
  .pde {
    color: var(--muted);
    font-size: 0.95rem;
  }
  .examples {
    display: flex;
    flex-direction: column;
    gap: 8px;
  }
  .example {
    display: flex;
    align-items: center;
    gap: 10px;
    padding: 10px 12px;
    background: var(--surface);
    border: 1px solid var(--line);
    border-radius: 14px;
  }
  .ex-text {
    flex: 1;
    min-width: 0;
  }
  .ex-text :global(.sentence) {
    justify-content: flex-start;
  }
  .de {
    color: var(--muted);
    font-size: 0.95rem;
    margin-top: 2px !important;
  }
  .pitfalls {
    margin-top: 8px;
    padding: 12px 14px;
    border-radius: 14px;
    background: var(--accent-soft);
  }
  .pitfalls ul {
    margin: 6px 0 0;
    padding-left: 20px;
    display: flex;
    flex-direction: column;
    gap: 4px;
  }
  .section-title {
    margin: 12px 4px 0 !important;
  }
</style>

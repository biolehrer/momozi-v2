<script lang="ts">
  // Neues Wort vorstellen: Zeichen, Pinyin, Bedeutung, Aussprache (spielt automatisch, wenn eingestellt). Das Abzeichen
  // nennt die HSK-Stufe, bei Wörtern aus einer höheren Stufe als die Lektion mit „vorgezogen“, sonst „Zusatzwort“.
  // Die großen Zeichen gibt es nur einmal: Sie schreiben sich beim Erscheinen selbst und gehen dann in die Druckschrift
  // über (IntroHanzi.svelte); bei Wörtern aus mehreren Zeichen steht darunter klein die Zerlegung (你 du + 好 gut,
  // content/hskN/word-parts.json). Neben dem Lautsprecher schreibt die Pinsel-Taste das Wort noch einmal, ein Tipp auf
  // ein Zeichen nur dieses. Weitere Bedeutungen sind eingeklappt („Weitere Bedeutungen“): Ihre Beispiele enthalten oft
  // Zeichen, die man noch nicht kennt.
  // Darunter der Gebrauch (content/hskN/word-usage.json, lib/word-usage.ts): wann und wie man das Wort sagt, nicht nur
  // was es heißt. Gleicht das Wort auf Deutsch einem bekannten (对不起, jetzt 不好意思), kommt nach den neuen Wörtern
  // ein Einschub „Unterschied“ (UsageCompare.svelte).
  // Bringt das Wort ein bekanntes Zeichen mit neuer Lesung (方便 biàn, wo man 便 aus 便宜 als pián kennt), sagt eine
  // Zeile unter der Bedeutung, wie man es hier liest (lib/pinyin/new-reading.ts).
  import { onMount } from 'svelte'
  import Pinyin from '../Pinyin.svelte'
  import SpeakButton from '../SpeakButton.svelte'
  import IntroHanzi from './IntroHanzi.svelte'
  import RichText from '../RichText.svelte'
  import { audio, hasWordAudio, isProvisionalWord, playKey } from '../../lib/audio/audio.svelte'
  import { autoplayOn } from '../../lib/audio/hearing.svelte'
  import { course, zhReaderFor } from '../../lib/course.svelte'
  import { app } from '../../lib/state.svelte'
  import { exampleTranslations, usageView } from '../../lib/word-usage'
  import { readingHint } from '../../lib/pinyin/new-reading'
  import { newReadingsOf } from '../../lib/pinyin/pinyin-mode.svelte'
  import { levelBadge } from '../../lib/words'

  let { key, lessonLevel, onnext }: { key: string; lessonLevel?: number; onnext: () => void } = $props()

  const data = course.data!
  const w = $derived(data.words.get(key)!)
  const level = $derived(data.wordLevel.get(key))
  const also = $derived(w.x?.split(' / ').slice(0, 2).join(' · '))
  let alsoOpen = $state(false)
  const view = $derived(usageView(key, data.usage, data.wordOrder))
  const readings = $derived(newReadingsOf(key).map(readingHint))
  const reader = $derived(zhReaderFor(level ?? lessonLevel ?? 1))
  // Pinyin über chinesischen Stellen wie auf den Grammatikkarten
  const pinyin = $derived(app.settings.pinyin !== 'aus')
  let writer = $state<ReturnType<typeof IntroHanzi>>()
  let playable = $state(false)
  let writing = $state(false)

  onMount(() => {
    if (autoplayOn()) playKey(key)
  })

  function onkeydown(e: KeyboardEvent) {
    if (e.key === 'Enter' && !e.repeat) {
      e.preventDefault()
      onnext()
    }
  }
</script>

<svelte:window {onkeydown} />

<div class="ex intro">
  <div class="ex-side">
  <p class="ex-label">Neues Wort</p>
  <div class="prompt">
    <div class="py-big"><Pinyin tip s={w.s} n={w.n} /></div>
    {#key key}<IntroHanzi bind:this={writer} bind:playable bind:writing s={w.s} n={w.n} parts={data.parts.get(key)} />{/key}
    <div class="buttons">
      <SpeakButton onclick={() => playKey(key)} active={audio.playing === key} disabled={!audio.ready || !hasWordAudio(key)} />
      <SpeakButton icon="brush" label="Strichfolge abspielen" active={writing} disabled={!playable} onclick={() => writer?.replayAll()} />
    </div>
  </div>
  </div>
  <!-- Bedeutung: am Handy direkt unter den Tasten, im Querformat rechts -->
  <div class="ex-stage">
  <div class="prompt intro-more">
    <p class="de-big">{w.m}</p>
    {#if also}
      <button class="also-toggle" aria-expanded={alsoOpen} onclick={() => (alsoOpen = !alsoOpen)}>
        Weitere Bedeutungen<span class="caret" class:open={alsoOpen} aria-hidden="true">›</span>
      </button>
      {#if alsoOpen}<p class="also-line">{also}</p>{/if}
    {/if}
    {#each readings as text, i (i)}<p class="reading"><RichText {text} /></p>{/each}
    {#each view.own as text, i (i)}{@const de = exampleTranslations(text, data.usage)}<p class="usage">
        <RichText {text} {reader} {pinyin} />{#if de.length}<span class="usage-de">{de.join(' ')}</span>{/if}
      </p>{/each}
    <div class="tags">
      <span class="badge">{levelBadge(level, lessonLevel)}</span>
      {#if audio.ready && isProvisionalWord(key)}<span class="badge">Aussprache vorläufig</span>{/if}
    </div>
  </div>
  </div>
</div>

<div class="dock bottom">
  <div class="dock-inner"><button class="btn primary" onclick={onnext}>Weiter <kbd class="key">↵</kbd></button></div>
</div>

<style>
  .also-toggle {
    margin: -4px 0 0;
    padding: 4px 10px;
    border: 0;
    border-radius: 999px;
    background: none;
    font: inherit;
    font-size: 0.8rem;
    color: var(--muted);
    cursor: pointer;
    display: inline-flex;
    align-items: center;
    gap: 4px;
  }
  .also-toggle .caret {
    display: inline-block;
    transition: transform 0.15s;
  }
  .also-toggle .caret.open {
    transform: rotate(90deg);
  }
  .also-line {
    margin-top: -6px !important;
  }
  .buttons {
    display: flex;
    gap: 12px;
    justify-content: center;
  }
  /* neue Lesung eines bekannten Zeichens: als Hinweis abgesetzt, nicht als weitere Bedeutung */
  .reading {
    font-size: 0.95rem;
    max-width: 30em;
    padding: 6px 12px;
    border-radius: 10px;
    background: var(--accent-soft);
    text-wrap: pretty;
  }
  .usage {
    font-size: 0.95rem;
    max-width: 30em;
    text-wrap: pretty;
  }
  /* Übersetzung der Beispielsätze: leise unter der Zeile, damit sie nicht wie eine zweite Gebrauchsregel wirkt */
  .usage-de {
    display: block;
    margin-top: 2px;
    font-size: 0.85rem;
    color: var(--muted);
  }
  .tags {
    display: flex;
    gap: 6px;
    flex-wrap: wrap;
    justify-content: center;
  }
</style>

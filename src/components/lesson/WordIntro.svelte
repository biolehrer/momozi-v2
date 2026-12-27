<script lang="ts">
  // Neues Wort vorstellen: Zeichen, Pinyin, Bedeutung, Aussprache (spielt automatisch, wenn eingestellt). Das Abzeichen
  // nennt die HSK-Stufe, bei Wörtern aus einer höheren Stufe als die Lektion mit „vorgezogen“, sonst „Zusatzwort“.
  // Die großen Zeichen gibt es nur einmal: Sie schreiben sich beim Erscheinen selbst und gehen dann in die Druckschrift
  // über (IntroHanzi.svelte); bei Wörtern aus mehreren Zeichen steht darunter klein die Zerlegung (你 du + 好 gut,
  // content/hskN/word-parts.json). Neben dem Lautsprecher schreibt die Pinsel-Taste das Wort noch einmal, ein Tipp auf
  // ein Zeichen nur dieses. Die Stufe steht klein neben „Neues Wort“. Weitere Bedeutungen sind eingeklappt: Ihre
  // Beispiele enthalten oft Zeichen, die man noch nicht kennt.
  // Den Gebrauch (content/hskN/word-usage.json, lib/word-usage.ts: wann und wie man das Wort sagt, nicht nur was es
  // heißt) zeigt ein abgesetzter Kasten „Gebrauch“ unter der Bedeutung, aber nur die erste Zeile mit ihrem Beispielsatz;
  // weitere Zeilen öffnet „Mehr zum Gebrauch“ in einem kleinen Fenster. So bleibt die Karte bei jedem Wort kurz und man
  // sieht, wohin man schauen soll. Gleicht das Wort auf Deutsch einem bekannten (对不起, jetzt 不好意思), kommt nach den neuen Wörtern
  // ein Einschub „Unterschied“ (UsageCompare.svelte).
  // Jedes Wort bringt dazu einen kurzen Beispielsatz zur obersten Bedeutung mit (content/hskN/word-examples.json,
  // lib/word-examples.ts): im selben Kasten, der dann „Beispiel“ heißt, oder unter der Gebrauchszeile, wenn diese keinen
  // eigenen Satz hat. Sätze zu weiteren Bedeutungen (爱 „gern tun“) stehen mit ihrer Bedeutung beim Aufklappen von
  // „Weitere Bedeutungen“, vor den übrigen Bedeutungen aus der Liste; eine Bedeutung der Liste, zu der ein Satz dasteht,
  // fällt dort weg (listedMeanings).
  // Bringt das Wort ein bekanntes Zeichen mit neuer Lesung (方便 biàn, wo man 便 aus 便宜 als pián kennt), sagt eine
  // Zeile unter der Bedeutung, wie man es hier liest (lib/pinyin/new-reading.ts).
  import { unfold } from '../../lib/disclose'
  import { onMount } from 'svelte'
  import Pinyin from '../Pinyin.svelte'
  import Popup from '../Popup.svelte'
  import SpeakButton from '../SpeakButton.svelte'
  import IntroHanzi from './IntroHanzi.svelte'
  import RichText from '../RichText.svelte'
  import { audio, hasWordAudio, playKey } from '../../lib/audio/audio.svelte'
  import { autoplay } from '../../lib/audio/hearing.svelte'
  import { course, zhReaderFor } from '../../lib/course.svelte'
  import { app } from '../../lib/state.svelte'
  import { usageParts, usageView } from '../../lib/word-usage'
  import { cardExamples, listedMeanings, type WordExample } from '../../lib/word-examples'
  import { readingHint } from '../../lib/pinyin/new-reading'
  import { newReadingsOf } from '../../lib/pinyin/pinyin-mode.svelte'
  import type { PinyinShow } from '../../lib/pinyin/pinyin-mode'
  import { levelBadge } from '../../lib/words'

  let { key, lessonLevel, pinyin: pinyinRule, onnext }: { key: string; lessonLevel?: number; pinyin?: PinyinShow; onnext: () => void } = $props()

  const data = course.data!
  const w = $derived(data.words.get(key)!)
  const level = $derived(data.wordLevel.get(key))
  const view = $derived(usageView(key, data.usage, data.wordOrder))
  const ex = $derived(cardExamples(key, data.examples))
  /** weitere Bedeutungen der Liste, ohne die, zu denen ein Satz dasteht */
  const also = $derived(listedMeanings(w.x, ex.more).join(' · '))
  let alsoOpen = $state(false)
  let usageOpen = $state(false)
  const readings = $derived(newReadingsOf(key).map(readingHint))
  const reader = $derived(zhReaderFor(level ?? lessonLevel ?? 1))
  // Pinyin über chinesischen Stellen wie auf den Grammatikkarten: bis HSK 2 außer bei „Aus“ überall, ab HSK 3 nach der
  // Regel der Lektion (Lesson.svelte, explainPinyin)
  const pinyin = $derived<PinyinShow>(pinyinRule ?? app.settings.pinyin !== 'aus')
  let writer = $state<ReturnType<typeof IntroHanzi>>()
  let playable = $state(false)
  let writing = $state(false)

  onMount(() => {
    return autoplay(() => playKey(key))
  })

  function onkeydown(e: KeyboardEvent) {
    if (e.key === 'Enter' && !e.repeat && !usageOpen) {
      e.preventDefault()
      onnext()
    }
  }
</script>

<svelte:window {onkeydown} />

<div class="ex intro">
  <div class="ex-side">
  <p class="ex-label">Neues Wort <span class="badge level">{levelBadge(level, lessonLevel)}</span></p>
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
    <!-- weitere Bedeutungen klappen hier auf, mit Beispielsätzen; der Gebrauch steht abgesetzt im Kasten darunter -->
    {#if also || ex.more.length}
      <div class="more-row">
        <button class="chip" aria-expanded={alsoOpen} onclick={() => (alsoOpen = !alsoOpen)}>
          Weitere Bedeutungen<span class="caret" class:open={alsoOpen} aria-hidden="true">›</span>
        </button>
      </div>
      {#if alsoOpen}
        <div class="more-open" transition:unfold>
          {#each ex.more as e, i (i)}<div class="sense">
              <p class="sense-head">{e.sense}</p>
              {@render example(e)}
            </div>{/each}
          {#if also}<p class="also-line">{also}</p>{/if}
        </div>
      {/if}
    {/if}
    {#if view.own.length || ex.top}
      <section class="usage-box">
        <p class="usage-head">{view.own.length ? 'Gebrauch' : 'Beispiel'}</p>
        {#each view.own.slice(0, 1) as text, i (i)}<p class="usage">
            {#each usageParts(text, data.usage) as part, j (j)}{#if j}{' '}{/if}{#if part.de}<span class="usage-ex"
                  ><RichText text={part.text} {reader} {pinyin} /><span class="usage-de">{part.de}</span></span
                >{:else}<RichText text={part.text} {reader} {pinyin} />{/if}{/each}
          </p>{/each}
        {#if ex.top}{@render example(ex.top)}{/if}
        {#if view.own.length > 1}<button class="chip more" onclick={() => (usageOpen = true)}>Mehr zum Gebrauch ›</button>{/if}
      </section>
    {/if}
    {#each readings as text, i (i)}<p class="reading"><RichText {text} /></p>{/each}
  </div>
  </div>
</div>

<!-- Beispielsatz: Satz in eigener Zeile mit Pinyin, die Übersetzung leise darunter, wie die Sätze der Gebrauchszeilen.
     Das Pinyin steht je Wort über den Zeichen und darf überstehen (RichText overhang), sonst würden Wörter mit Pinyin
     so breit wie ihr Pinyin und der Satz sähe gesperrt aus -->
{#snippet example(e: WordExample)}<p class="usage">
    <span class="usage-ex"><RichText text={e.zh} {reader} {pinyin} overhang /><span class="usage-de">{e.de}</span></span>
  </p>{/snippet}

{#if usageOpen}
  <Popup title={w.s} sheet onclose={() => (usageOpen = false)}>
    <!-- ein übersetzter Beispielsatz steht in eigener Zeile, seine Übersetzung direkt darunter (lib/word-usage.ts, usageParts) -->
    <div class="usage-pop">
      {#each view.own as text, i (i)}<p class="usage">
          {#each usageParts(text, data.usage) as part, j (j)}{#if j}{' '}{/if}{#if part.de}<span class="usage-ex"
                ><RichText text={part.text} {reader} {pinyin} /><span class="usage-de">{part.de}</span></span
              >{:else}<RichText text={part.text} {reader} {pinyin} />{/if}{/each}
        </p>{/each}
    </div>
  </Popup>
{/if}

<div class="dock bottom">
  <div class="dock-inner"><button class="btn primary" onclick={onnext}>Weiter <kbd class="key">↵</kbd></button></div>
</div>

<style>
  .more-row {
    display: flex;
    flex-wrap: wrap;
    gap: 8px;
    justify-content: inherit;
  }
  /* im selben Look wie der Knopf „Nicht verwechseln“ unter „Zeichen üben“ (zeichen/LearnCard.svelte) */
  .chip {
    border: 1px dashed var(--line);
    background: var(--surface-2);
    color: var(--ink);
    font: inherit;
    font-size: 0.85rem;
    font-weight: 600;
    padding: 4px 12px;
    border-radius: 999px;
    cursor: pointer;
    display: inline-flex;
    align-items: center;
    gap: 4px;
  }
  .chip .caret {
    display: inline-block;
    transition: transform 0.15s;
  }
  .chip .caret.open {
    transform: rotate(90deg);
  }
  .level {
    margin-left: 6px;
    vertical-align: 2px;
    font-weight: 600;
  }
  .also-line {
    margin-top: -6px !important;
  }
  /* Hülle zum Aufklappen (lib/disclose.ts, unfold): steht wie ihre Kinder direkt in der Spalte, der Abstand des ersten
     sitzt an ihr */
  .more-open {
    align-self: stretch;
    display: flex;
    flex-direction: column;
    align-items: inherit;
    gap: 12px;
    margin-top: -4px;
  }
  .more-open:has(> .also-line:first-child) {
    margin-top: -6px;
  }
  .more-open > :first-child {
    margin-top: 0 !important;
  }
  /* Beispielsatz zu einer weiteren Bedeutung: die Bedeutung klein darüber, der Satz wie im Kasten */
  .sense {
    width: 100%;
    max-width: 30em;
    margin-top: -4px;
    text-align: left;
    display: flex;
    flex-direction: column;
    gap: 2px;
  }
  .sense-head {
    margin: 0;
    font-size: 0.8rem;
    font-weight: 700;
    color: var(--accent);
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
  .usage-box {
    width: 100%;
    max-width: 30em;
    margin-top: 10px;
    padding: 12px 14px;
    border-radius: 14px;
    background: var(--surface-2);
    border: 1px solid var(--line);
    text-align: left;
    display: flex;
    flex-direction: column;
    gap: 10px;
  }
  .usage-head {
    margin: 0;
    font-size: 0.72rem;
    font-weight: 700;
    letter-spacing: 0.05em;
    text-transform: uppercase;
    color: var(--accent);
  }
  .usage-box .more {
    align-self: flex-start;
  }
  .usage-pop {
    display: flex;
    flex-direction: column;
    gap: 12px;
    text-align: left;
  }
  .usage {
    margin: 0;
    font-size: 0.95rem;
    max-width: 30em;
    text-wrap: pretty;
  }
  /* übersetzter Beispielsatz in eigener Zeile, damit er nicht nach drei Zeichen umbricht */
  .usage-ex {
    display: block;
    margin: 2px 0;
  }
  /* Übersetzung der Beispielsätze: leise unter dem Satz, damit sie nicht wie eine zweite Gebrauchsregel wirkt */
  .usage-de {
    display: block;
    margin-top: 2px;
    font-size: 0.85rem;
    color: var(--muted);
  }
  /* iPad und Rechner quer: der Beispielsatz bekommt etwas mehr Größe (22 statt 18 px), weil die Karte dort viel Platz hat */
  @media (orientation: landscape) and (min-width: 700px) and (min-height: 340px) {
    .usage-box .usage-ex :global(.zh-inline) {
      font-size: 1.4rem;
    }
  }
</style>

<script lang="ts">
  // Neues Wort kennenlernen: Wort, Pinyin, Bedeutung; je Zeichen Strichfolge ansehen und nachzeichnen. Die Aussprache
  // spielt beim Erscheinen und noch einmal, wenn das letzte Zeichen nachgezeichnet ist (replayWord).
  // Wie auf der Lernpfad-Karte (lesson/WordIntro.svelte) steht der Beispielsatz zur obersten Bedeutung
  // (content/hskN/word-examples.json, das Wort darin unterstrichen) in einem Kasten, mit der ersten Gebrauchszeile,
  // wenn es eine gibt; „Weitere Bedeutungen“ klappt im Kasten die Sätze zu weiteren Bedeutungen und die übrigen
  // Bedeutungen auf. Im Querformat steht der Kasten fest in der linken Spalte. Am Handy hochkant fehlt neben der
  // Zeichenfläche der Platz: Dort erscheint er erst nach dem Nachzeichnen des letzten Zeichens über den Tasten, wo er
  // nichts mehr verdeckt, was man braucht. „Mehr ›“ öffnet ein kleines Fenster mit Gebrauch, Sätzen aus den Lektionen
  // und Wörtern gleicher deutscher Bedeutung (WordInfo.svelte), bei solchen Wörtern „Mehr · Nicht verwechseln ›“.
  // Ohne Satz und Gebrauchszeile (Stufen ohne word-examples.json) bleibt es bei der Zeile „auch: …“ und dem Knopf, der
  // nach dem Inhalt des Fensters heißt („Beispiele“, „Nicht verwechseln“ …).
  // Führt eine Einheit mit dem gerade gezeigten Zeichen einen Baustein ein (lib/zeichen/bausteine.ts), steht er mit
  // Bedeutung und den schon bekannten Zeichen, die ihn teilen, über dem Zeichenfeld; `onchar` meldet das Zeichen, damit
  // Momo beim ersten Baustein erklären kann, was das ist. Trägt der Baustein nichts zur Bedeutung des Zeichens bei
  // (noMeaning in content/bausteine.json, etwa 田 in 鱼), sagt die Zeile das, damit die Bedeutung keine falsche Eselsbrücke wird.
  import WordSpeak from './WordSpeak.svelte'
  import Hanzi from '../Hanzi.svelte'
  import Pinyin from '../Pinyin.svelte'
  import WritingPad from './WritingPad.svelte'
  import { consume, isPrimary, shortcut } from '../../lib/zeichen/keys'
  import { alsoPinyin } from '../../lib/pinyin/pinyin'
  import { otherReadings } from '../../lib/pinyin/tone-shift'
  import { alsoMeanings } from '../../lib/zeichen/meaning'
  import { replayWord } from '../../lib/zeichen/speech'
  import { wordKey, type Word } from '../../lib/types'
  import { course, zhReaderFor } from '../../lib/course.svelte'
  import { referenceView, usageParts, usageView } from '../../lib/word-usage'
  import { bausteinLines, noMeaning } from '../../lib/zeichen/bausteine'
  import BausteinGlyph from './BausteinGlyph.svelte'
  import RichText from '../RichText.svelte'
  import UsageCue from '../UsageCue.svelte'
  import WordInfo from './WordInfo.svelte'
  import { courseExamples } from '../../lib/examples.svelte'
  import { cardExamples, listedMeanings, WINDOW, wordExamples, type WordExample } from '../../lib/word-examples'
  import { app } from '../../lib/state.svelte'
  import { unfold } from '../../lib/disclose'
  import { enter, leave } from '../../lib/motion'
  import { holdPage } from '../../lib/hold-page'
  import { WIDE_PRACTICE } from '../../lib/zeichen/layout'
  import { MediaQuery } from 'svelte/reactivity'

  let {
    word,
    ondone,
    onchar,
    wordLink = true,
  }: {
    word: Word
    /** skipped: kein Zeichen nachgezeichnet, nur übersprungen (das Wort bleibt dann neu) */
    ondone: (skipped: boolean) => void
    onchar?: (ch: string) => void
    wordLink?: boolean
  } = $props()

  const chars = $derived([...word.s])
  const also = $derived(alsoMeanings(word))
  const usage = $derived(course.data ? referenceView(wordKey(word), course.data.usage) : { own: [], confusable: [] })
  const examples = $derived.by(() => {
    const src = courseExamples()
    return src ? wordExamples(wordKey(word), src, WINDOW).length > 0 : false
  })
  /** Name des Knopfs nach dem, was im Fenster steht */
  const usageLabel = $derived(
    examples ? (usage.confusable.length ? 'Beispiele · Nicht verwechseln' : 'Beispiele') : usage.confusable.length ? 'Nicht verwechseln' : 'Gebrauch',
  )
  let usageOpen = $state(false)

  // Kasten mit Beispielsatz und erster Gebrauchszeile
  const ex = $derived(course.data ? cardExamples(wordKey(word), course.data.examples) : { more: [] as WordExample[] })
  const own = $derived(course.data ? usageView(wordKey(word), course.data.usage, course.data.wordOrder).own : [])
  const hasBox = $derived(own.length > 0 || !!ex.top)
  /** weitere Bedeutungen der Liste, ohne die, zu denen ein Satz dasteht */
  const alsoList = $derived(listedMeanings(word.x, ex.more).join(' · '))
  const reader = $derived(zhReaderFor(course.data?.wordLevel.get(wordKey(word)) ?? 1))
  const pinyin = $derived(app.settings.pinyin !== 'aus')
  let alsoOpen = $state(false)
  const wide = new MediaQuery(WIDE_PRACTICE)
  let idx = $state(0)
  let traced = $state(false)
  /** wenigstens ein Zeichen dieses Wortes nachgezeichnet */
  let anyTraced = false
  /** Vorführung des laufenden Zeichens vorbei: Der Hinweis sagt „Jetzt du“ */
  let yourTurn = $state(false)
  $effect(() => {
    void idx
    void run
    yourTurn = false
  })
  let run = $state(0)
  const bausteine = $derived(course.data ? bausteinLines(chars[idx], course.data.bausteine) : [])
  $effect(() => onchar?.(chars[idx]))

  function charDone() {
    traced = true
    anyTraced = true
    if (idx < chars.length - 1) {
      setTimeout(() => {
        idx++
        traced = false
      }, 700)
    } else replayWord(word)
  }

  const last = $derived(idx === chars.length - 1)

  function next() {
    if (last) {
      ondone(!anyTraced)
    } else {
      idx++
      traced = false
    }
  }

  function onKey(e: KeyboardEvent) {
    if (usageOpen) return
    const k = shortcut(e)
    // Enter erst nach dem Nachzeichnen: Davor heißt der Knopf „Überspringen“ und braucht einen Tipp
    if (k && isPrimary(k) && traced) {
      consume(e)
      next()
    }
  }
</script>

<svelte:window onkeydown={onKey} />

<div class="learn quiz-layout fade-in">
  <div class="q-side">
    <span class="badge accent">Neues Wort</span>
    <div class="head">
      <div class="word zh" lang="zh-Hans"><Hanzi s={word.s} n={word.n} /></div>
      <!-- Lautsprecher neben dem Pinyin statt als eigenes Stück: bricht sonst bei längerer Bedeutung in eine eigene
           Zeile um und nimmt der Zeichenfläche am kleinen Handy den Platz -->
      <div class="info">
        <div class="sound">
          {#if word.n}<span class="pinyin"><Pinyin tip s={word.s} n={word.n} /></span>{/if}
          <WordSpeak {word} auto size="sm" />
        </div>
        {#if otherReadings(word).length}<div class="muted small">{alsoPinyin(otherReadings(word))}</div>{/if}
        <div class="meaning">{word.m}</div>
      </div>
    </div>
    <UsageCue wordKey={wordKey(word)} />
    {#if !hasBox}
      {#if also}<p class="also-line">{also}</p>{/if}
      {#if examples || usage.own.length || usage.confusable.length}
        <button class="usage-btn" onclick={() => (usageOpen = true)}>{usageLabel} ›</button>
      {/if}
    {:else if wide.current}
      <section class="usage-box side">{@render box()}</section>
    {/if}

    {#if chars.length > 1}
      <p class="muted small step">Zeichen {idx + 1} von {chars.length}: <span class="zh">{chars[idx]}</span></p>
    {/if}
    {#each bausteine as b (b.part)}
      <p class="baustein">
        <span class="part"><BausteinGlyph part={b.part} label="Baustein {b.de}" /></span>
        <span>Baustein „{b.de}“{#if noMeaning(course.data?.bausteinCards.find((c) => c.part === b.part), chars[idx])}, hier ohne diese Bedeutung{/if}{#if b.also.length}, auch in <span class="zh" lang="zh-Hans">{b.also.join(' ')}</span>{/if}</span>
      </p>
    {/each}
  </div>

  <div class="q-stage">
    {#key `${idx}-${run}`}
      <WritingPad char={chars[idx]} mode="learn" fit oncomplete={charDone} onerror={() => (traced = true)} ontrace={() => (yourTurn = true)} />
    {/key}
  </div>
  <div class="q-after">
    <p class="muted small hint">{yourTurn ? 'Jetzt du: nachzeichnen.' : 'Erst zuschauen, dann nachzeichnen.'}</p>
  </div>
</div>

{#if hasBox && !wide.current && traced && last}
  <section class="usage-box sheet" in:enter={{ y: 24 }} out:leave={{ y: 24 }} {@attach holdPage}>{@render box()}</section>
{/if}

{#snippet box()}
  <p class="usage-head">{own.length ? 'Gebrauch' : 'Beispiel'}</p>
  {#each own.slice(0, 1) as text, i (i)}<p class="usage">
      {#each usageParts(text, course.data!.usage) as part, j (j)}{#if j}{' '}{/if}{#if part.de}<span class="usage-ex"
            ><RichText text={part.text} {reader} {pinyin} /><span class="usage-de">{part.de}</span></span
          >{:else}<RichText text={part.text} {reader} {pinyin} />{/if}{/each}
    </p>{/each}
  {#if ex.top}{@render example(ex.top)}{/if}
  {#if alsoOpen}
    <div class="more-open" transition:unfold>
      {#each ex.more as e, i (i)}<div class="sense"><p class="sense-head">{e.sense}</p>{@render example(e)}</div>{/each}
      {#if alsoList}<p class="also-line">{alsoList}</p>{/if}
    </div>
  {/if}
  <div class="chips">
    {#if alsoList || ex.more.length}<button class="usage-btn" aria-expanded={alsoOpen} onclick={() => (alsoOpen = !alsoOpen)}
        >Weitere Bedeutungen <span class="caret" class:open={alsoOpen} aria-hidden="true">›</span></button
      >{/if}
    {#if examples || usage.own.length > 1 || usage.confusable.length}<button class="usage-btn" onclick={() => (usageOpen = true)}
        >Mehr{usage.confusable.length ? ' · Nicht verwechseln' : ''} ›</button
      >{/if}
  </div>
{/snippet}

<!-- Beispielsatz: Satz mit Pinyin, das Wort unterstrichen, die Übersetzung leise darunter -->
{#snippet example(e: WordExample)}<p class="usage">
    <span class="usage-ex"><RichText text={e.zh} {reader} {pinyin} mark={word.s} /><span class="usage-de">{e.de}</span></span>
  </p>{/snippet}

<div class="dock bottom">
  <div class="dock-inner">
    <button
      class="btn"
      onclick={() => {
        traced = false
        run++
      }}>Nochmal zeigen</button
    >
    <button class="btn" class:primary={last && traced} onclick={next}>
      {#if traced}{last ? 'Weiter' : 'Nächstes Zeichen'} <kbd class="key">↵</kbd>{:else}Überspringen{/if}
    </button>
  </div>
</div>

{#if usageOpen}<WordInfo {word} {wordLink} onclose={() => (usageOpen = false)} />{/if}

<style>
  .usage-btn {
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
  /* Baustein: klein unter dem Wort, der Teil selbst gezeichnet im Kästchen (BausteinGlyph: auch ⻊ ohne Kästchen-Ersatz) */
  .baustein {
    margin: 0;
    display: inline-flex;
    align-items: center;
    gap: 8px;
    font-size: 0.85rem;
    color: var(--muted);
  }
  .baustein .part {
    display: inline-grid;
    place-items: center;
    width: 1.9em;
    height: 1.9em;
    border: 1px solid var(--line);
    border-radius: 8px;
    background: var(--surface-2);
    color: var(--ink);
    font-size: 1.05rem;
  }
  .caret {
    display: inline-block;
    transition: transform 0.15s;
  }
  .caret.open {
    transform: rotate(90deg);
  }
  /* Kasten wie auf der Lernpfad-Karte (WordIntro.svelte) */
  .usage-box {
    align-self: stretch;
    padding: 10px 14px;
    border-radius: 14px;
    background: var(--surface-2);
    border: 1px solid var(--line);
    text-align: left;
    display: flex;
    flex-direction: column;
    gap: 6px;
  }
  /* Querformat: in der linken Spalte, langer Inhalt (aufgeklappt) scrollt im Kasten */
  .usage-box.side {
    max-height: 30vh;
    overflow-y: auto;
    overscroll-behavior: contain;
  }
  /* Handy: nach dem Nachzeichnen über den Tasten */
  .usage-box.sheet {
    position: fixed;
    left: 16px;
    right: 16px;
    bottom: calc(92px + var(--safe-bottom));
    z-index: 7;
    max-width: 528px;
    max-height: calc(100dvh - 200px);
    margin: 0 auto;
    overflow-y: auto;
    overscroll-behavior: contain;
    background: var(--surface);
    box-shadow: 0 10px 30px rgb(0 0 0 / 0.12);
  }
  .usage-head {
    margin: 0;
    font-size: 0.72rem;
    font-weight: 700;
    letter-spacing: 0.05em;
    text-transform: uppercase;
    color: var(--accent);
  }
  .usage {
    margin: 0;
    font-size: 0.95rem;
    text-wrap: pretty;
  }
  .usage-ex {
    display: block;
    margin: 2px 0;
  }
  .usage-de {
    display: block;
    margin-top: 2px;
    font-size: 0.85rem;
    color: var(--muted);
  }
  .more-open {
    display: flex;
    flex-direction: column;
    gap: 10px;
  }
  .sense {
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
  .usage-box .also-line {
    margin: 0;
    font-size: 0.85rem;
    color: var(--muted);
  }
  .chips {
    display: flex;
    flex-wrap: wrap;
    gap: 8px;
    margin-top: 4px;
  }
  .learn {
    display: flex;
    flex-direction: column;
    align-items: center;
    gap: 10px;
    text-align: center;
  }
  /* volle Breite (sonst schrumpft die Zeile auf ihr breitestes Stück und bricht immer um), Wort und Angaben mittig */
  .head {
    align-self: stretch;
    display: flex;
    align-items: center;
    gap: 16px;
    justify-content: center;
    flex-wrap: wrap;
  }
  .word {
    font-size: 3.2rem;
    line-height: 1.1;
  }
  /* neben dem Wort, solange dort gut 9em frei sind (kurze Wörter), sonst darunter: spart am Handy eine Zeile */
  .info {
    flex: 1 1 9em;
    min-width: 0;
    max-width: max-content;
    text-align: left;
  }
  .sound {
    display: flex;
    align-items: center;
    gap: 8px;
  }
  .pinyin {
    font-size: 1.25rem;
    font-weight: 650;
  }
  .meaning {
    color: var(--muted);
  }
  .step,
  .hint {
    margin: 0;
  }
  /* Querformat: Wort groß in der linken Spalte, Zeichenfläche rechts */
  @media (min-width: 900px) and (min-height: 560px) and (orientation: landscape) {
    .head {
      flex-direction: column;
      gap: 10px;
    }
    .word {
      font-size: 5rem;
    }
    .info {
      flex: none;
      max-width: none;
      text-align: center;
    }
    .sound {
      justify-content: center;
    }
    .pinyin {
      font-size: 1.5rem;
    }
    .meaning {
      max-width: none;
      font-size: 1.15rem;
    }
  }
</style>

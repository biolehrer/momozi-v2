<script lang="ts">
  // Neues Wort kennenlernen: Wort, Pinyin, Bedeutung; je Zeichen Strichfolge ansehen und nachzeichnen. Die Aussprache
  // spielt beim Erscheinen und noch einmal, wenn das letzte Zeichen nachgezeichnet ist (replayWord). Hat das Wort einen
  // Gebrauchshinweis, Beispielsätze aus den Lektionen (lib/word-examples.ts) oder Wörter mit gleicher deutscher Bedeutung
  // (lib/word-usage.ts), öffnet ein Knopf unter der Bedeutung ein kleines Fenster damit; er heißt nach dem, was drinsteht
  // („Beispiele“, „Beispiele · Nicht verwechseln“, „Gebrauch“). Auf der Karte selbst ist dafür kein Platz neben dem
  // Zeichenfeld. Unten im Fenster führt „Mehr auf der Wortseite“ zur Wortseite; die Runde ist gespeichert, „Zurück“ macht
  // bei derselben Karte weiter. In einem Zeichen-Knoten des Lernpfads (`wordLink` aus) fehlt der Verweis: Diese Runde
  // wird nicht gespeichert.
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
  import { course } from '../../lib/course.svelte'
  import { referenceView } from '../../lib/word-usage'
  import { bausteinLines, noMeaning } from '../../lib/zeichen/bausteine'
  import BausteinGlyph from './BausteinGlyph.svelte'
  import Popup from '../Popup.svelte'
  import UsageNotes from '../UsageNotes.svelte'
  import UsageCue from '../UsageCue.svelte'
  import WordExamples from '../WordExamples.svelte'
  import { courseExamples } from '../../lib/examples.svelte'
  import { go } from '../../lib/router.svelte'
  import { WINDOW, wordExamples } from '../../lib/word-examples'

  let {
    word,
    ondone,
    onchar,
    wordLink = true,
  }: { word: Word; ondone: () => void; onchar?: (ch: string) => void; wordLink?: boolean } = $props()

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

  function toWordPage() {
    // erst die Adresse, dann schließen: Die Runde ist gespeichert und macht nach „Zurück“ bei dieser Karte weiter
    const to = `/zeichen/wort?k=${encodeURIComponent(wordKey(word))}`
    usageOpen = false
    go(to)
  }
  let idx = $state(0)
  let traced = $state(false)
  let run = $state(0)
  const bausteine = $derived(course.data ? bausteinLines(chars[idx], course.data.bausteine) : [])
  $effect(() => onchar?.(chars[idx]))

  function charDone() {
    traced = true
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
      ondone()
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
    {#if also}<p class="also-line">{also}</p>{/if}
    {#if examples || usage.own.length || usage.confusable.length}
      <button class="usage-btn" onclick={() => (usageOpen = true)}>{usageLabel} ›</button>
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
      <WritingPad char={chars[idx]} mode="learn" fit oncomplete={charDone} onerror={() => (traced = true)} />
    {/key}
  </div>
  <div class="q-after">
    <p class="muted small hint">Erst zuschauen, dann nachzeichnen.</p>
  </div>
</div>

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

{#if usageOpen}
  <Popup title={word.s} sheet onclose={() => (usageOpen = false)}>
    <div class="usage-pop">
      <UsageNotes wordKey={wordKey(word)} view={{ own: usage.own, confusable: [] }} />
      <WordExamples wordKey={wordKey(word)} />
      <UsageNotes wordKey={wordKey(word)} view={{ own: [], confusable: usage.confusable }} />
      {#if wordLink}<button class="to-page" onclick={toWordPage}>Mehr auf der Wortseite ›</button>{/if}
    </div>
  </Popup>
{/if}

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
  .usage-pop {
    display: flex;
    flex-direction: column;
    gap: 10px;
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

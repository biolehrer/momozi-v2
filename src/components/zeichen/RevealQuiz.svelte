<script lang="ts">
  // Abfragen „Pinyin“ und „Bedeutung“: Zeichen sehen, Antwort erinnern, aufdecken, selbst bewerten (Nochmal, Schwer,
  // Gut, Leicht; GradeButtons, ohne Vorauswahl). In der Wiederholung nach „Nochmal“ nur Nochmal und Gewusst: Die Karte
  // bleibt dort ohnehin, wie die erste Antwort sie geplant hat. Nach dem Aufdecken öffnet „Beispiel ›“ den Beispielsatz
  // und den Gebrauch (WordInfoButton.svelte).
  import GradeButtons from './GradeButtons.svelte'
  import WordSpeak from './WordSpeak.svelte'
  import Hanzi from '../Hanzi.svelte'
  import Pinyin from '../Pinyin.svelte'
  import UsageCue from '../UsageCue.svelte'
  import WordInfoButton from './WordInfoButton.svelte'
  import { consume, isPrimary, shortcut } from '../../lib/zeichen/keys'
  import { alsoPinyin } from '../../lib/pinyin/pinyin'
  import { otherReadings } from '../../lib/pinyin/tone-shift'
  import { alsoMeanings } from '../../lib/zeichen/meaning'
  import type { Comeback } from '../../lib/zeichen/comeback'
  import type { Grade4 } from '../../lib/zeichen/scheduler'
  import { wordKey, type Word } from '../../lib/types'

  let {
    word,
    type,
    repeat = false,
    comebacks,
    wordLink = true,
    onrate,
  }: {
    word: Word
    type: 'pinyin' | 'meaning'
    /** Verweis auf die Wortseite im Fenster (aus im Zeichen-Knoten des Lernpfads) */
    wordLink?: boolean
    /** Wiederholung nach „Nochmal“ (plant nicht neu): nur Nochmal und Gewusst */
    repeat?: boolean
    /** wann die Karte nach jeder Bewertung wiederkommt (Practice.svelte) */
    comebacks?: Partial<Record<Grade4, Comeback>>
    onrate: (grade: Grade4) => void
  } = $props()

  let shown = $state(false)
  const size = $derived([...word.s].length > 3 ? 'm' : 'l')
  const also = $derived(alsoMeanings(word))

  function onKey(e: KeyboardEvent) {
    const k = shortcut(e)
    if (!k) return
    if (!shown && isPrimary(k)) {
      consume(e)
      shown = true
    }
    // nach dem Aufdecken bewertet GradeButtons (1–4, in der Wiederholung 1–2)
  }
</script>

<svelte:window onkeydown={onKey} />

<div class="quiz quiz-layout fade-in">
  <div class="q-side">
    <p class="label">{type === 'pinyin' ? 'Wie spricht man das aus?' : 'Was bedeutet das?'}</p>
  </div>
  <div class="q-stage">
    <div class="chars zh {size}" lang="zh-Hans"><Hanzi s={word.s} n={word.n} color={shown} /></div>
  </div>

  <div class="q-after">
    <!-- Bei der Pinyin-Abfrage erst nach dem Aufdecken – sonst wäre die Antwort hörbar -->
    <div class="speak-slot">
      {#if type === 'meaning' || shown}
        {#key shown}
          <WordSpeak {word} auto={shown} />
        {/key}
      {/if}
    </div>

    <div class="answer" class:shown>
      {#if shown}
        {#if type === 'pinyin'}
          <div class="main"><Pinyin tip s={word.s} n={word.n} /></div>
          {#if otherReadings(word).length}<div class="sub">{alsoPinyin(otherReadings(word))}</div>{/if}
          <div class="sub">{word.m}</div>
          <UsageCue wordKey={wordKey(word)} />
          {#if also}<p class="also-line">{also}</p>{/if}
        {:else}
          <div class="main">{word.m}</div>
          <UsageCue wordKey={wordKey(word)} />
          {#if also}<p class="also-line">{also}</p>{/if}
          {#if word.n}<div class="sub"><Pinyin tip s={word.s} n={word.n} /></div>{/if}
        {/if}
        <div class="info"><WordInfoButton {word} {wordLink} /></div>
      {:else}
        <div class="placeholder">Antwort im Kopf überlegen …</div>
      {/if}
    </div>
  </div>
</div>

<div class="dock bottom">
  <div class="dock-inner">
    {#if !shown}
      <button class="btn primary" onclick={() => (shown = true)}>Aufdecken <kbd class="key">↵</kbd></button>
    {:else}
      <GradeButtons kind={repeat ? 'two' : 'four'} {comebacks} {onrate} />
    {/if}
  </div>
</div>

<style>
  .info {
    margin-top: 10px;
  }
  .quiz {
    display: flex;
    flex-direction: column;
    align-items: center;
    gap: 16px;
    text-align: center;
    padding-top: 12px;
  }
  .label {
    margin: 0;
    font-size: 0.8rem;
    font-weight: 700;
    letter-spacing: 0.06em;
    text-transform: uppercase;
    color: var(--muted);
  }
  .chars {
    line-height: 1.15;
    word-break: break-all;
  }
  .chars.l {
    font-size: clamp(4.5rem, 24vw, 7rem);
  }
  .chars.m {
    font-size: clamp(3rem, 15vw, 4.5rem);
  }
  .speak-slot {
    min-height: 48px;
    margin-top: -6px;
  }
  .answer {
    min-height: 120px;
    width: 100%;
    border-radius: var(--radius);
    border: 1.5px dashed var(--line);
    display: flex;
    flex-direction: column;
    align-items: center;
    justify-content: center;
    padding: 16px;
    gap: 6px;
  }
  .answer.shown {
    border-style: solid;
    background: var(--surface);
  }
  .main {
    font-size: 1.6rem;
    font-weight: 650;
  }
  .sub {
    color: var(--muted);
  }
  .placeholder {
    color: var(--muted);
  }
  /* niedriger Bildschirm (kleines Handy mit Browserleisten): Zeichen und Abstände etwas kleiner, damit auch eine lange
     Antwort ohne Scrollen passt */
  @media (max-height: 620px) {
    .quiz {
      gap: 10px;
      padding-top: 4px;
    }
    .chars.l {
      font-size: clamp(4rem, 20vw, 5.5rem);
    }
    .chars.m {
      font-size: clamp(2.8rem, 13vw, 4rem);
    }
    .answer {
      min-height: 100px;
      padding: 12px;
    }
    .main {
      font-size: 1.4rem;
    }
  }
  /* Querformat: Zeichen groß auf einer eigenen Fläche rechts */
  @media (min-width: 900px) and (min-height: 560px) and (orientation: landscape) {
    .q-stage {
      width: 100%;
      min-height: calc(100dvh - 160px);
      justify-content: center;
      background: var(--surface);
      border: 1px solid var(--line);
      border-radius: var(--radius);
      padding: 24px;
    }
    .chars.l {
      font-size: clamp(8rem, 28vh, 15rem);
    }
    .chars.m {
      font-size: clamp(5rem, 14vh, 8rem);
    }
  }
</style>

<script lang="ts">
  // Zeichen in die Lücke schreiben (lib/lesson/write-gap.ts): ein bekannter Satz, in einem Wort fehlt ein Zeichen, darüber
  // steht immer sein Pinyin (der einzige Hinweis auf das Zeichen, wie in der HSK-Prüfung), über den anderen Wörtern je
  // nach Pinyin-Stufe; darunter die Übersetzung. Man schreibt das Zeichen auf der Zeichenfläche aus dem Gedächtnis (wie
  // die Abfrage „Schreiben“, components/zeichen/WriteQuiz.svelte): „Tipp“ zeigt den nächsten Strich, „Lösung zeigen“ führt
  // das Zeichen vor, dann wird es nachgezeichnet. Fertig geschrieben steht das Zeichen im Satz, und die Lektion zeigt die
  // Rückmeldung: richtig mit höchstens einem Fehler oder Tipp und ohne Lösung (gapWrittenRight). Kürzel: T für Tipp, L
  // für die Lösung. Enter und Leertaste tun hier nichts: In den Lektionen heißen sie sonst „Weiter“ oder „Prüfen“, und
  // wer sie aus Gewohnheit drückt, soll nicht die Aufgabe verlieren (unter „Zeichen üben“ zeigt Enter die Lösung, dort
  // gibt es kein „Weiter“ mitten im Schreiben).
  import { onDestroy } from 'svelte'
  import Icon from '../Icon.svelte'
  import SentenceText from '../SentenceText.svelte'
  import WritingPad from '../zeichen/WritingPad.svelte'
  import { answerCue } from '../../lib/cues'
  import { course } from '../../lib/course.svelte'
  import type { Exercise } from '../../lib/lesson/exercises'
  import { gapChar, gapWrittenRight } from '../../lib/lesson/write-gap'
  import type { PinyinShow } from '../../lib/pinyin/pinyin-mode'
  import { consume, isPrimary, shortcut } from '../../lib/zeichen/keys'

  type WriteGap = Extract<Exercise, { kind: 'write-gap' }>
  let {
    ex,
    pinyin,
    onresult,
    onskip,
  }: {
    ex: WriteGap
    pinyin: PinyinShow
    onresult?: (correct: boolean) => void
    /** keine Strichdaten für das Zeichen: ohne Wertung weiter */
    onskip?: () => void
  } = $props()

  const data = course.data!
  const s = $derived(data.sentences.get(ex.id)!)
  const char = $derived(gapChar(s, ex.gap, ex.char))
  let pad: WritingPad | undefined = $state()
  let finished = $state(false)
  let noData = $state(false)
  /** „Lösung zeigen“ gedrückt: Das Zeichen wird vorgeführt und nachgezeichnet */
  let revealed = $state(false)
  let gone = false
  onDestroy(() => (gone = true))

  function done(r: { mistakes: number; tips: number; hinted: boolean }) {
    finished = true
    const right = gapWrittenRight(r)
    // kurz stehen lassen, damit man das fertige Zeichen sieht, bevor die Rückmeldung kommt
    setTimeout(() => {
      if (gone) return
      answerCue(right)
      onresult?.(right)
    }, 450)
  }

  function showSolution() {
    if (finished || revealed) return
    revealed = true
    pad?.reveal()
  }

  function onkeydown(e: KeyboardEvent) {
    if (finished || noData) return
    const k = shortcut(e)
    if (!k) return
    if (isPrimary(k)) consume(e)
    else if (k === 'l' && !revealed) {
      consume(e)
      showSolution()
    } else if (k === 't' && !revealed) {
      consume(e)
      pad?.hint()
    }
  }
</script>

<svelte:window {onkeydown} />

<div class="quiz quiz-layout">
  <div class="q-side">
    <p class="ex-label">Schreib das fehlende Zeichen</p>
    <div class="prompt">
      {#if finished}
        <SentenceText {s} size="lg" {pinyin} marks={[ex.gap]} />
      {:else}
        <SentenceText {s} size="lg" {pinyin} hole={{ word: ex.gap, char: ex.char }} />
      {/if}
      <p class="muted">{s.de}</p>
    </div>
  </div>

  <div class="q-stage">
    {#if noData}
      <div class="card center">
        <p>Für „<span lang="zh-Hans">{char}</span>“ gibt es keine Strichdaten.</p>
      </div>
    {:else}
      <WritingPad bind:this={pad} {char} mode="test" fit oncomplete={done} onerror={() => (noData = true)} />
    {/if}
  </div>
  <div class="q-after"><div class="after" aria-hidden="true"></div></div>
</div>

<div class="dock bottom">
  <div class="dock-inner">
    {#if noData}
      <button class="btn primary" onclick={() => onskip?.()}>Weiter</button>
    {:else if !finished && !revealed}
      <button class="btn tip" onclick={() => pad?.hint()} aria-label="Tipp: nächsten Strich zeigen" title="Nächsten Strich zeigen (T)">
        <Icon name="bulb" size={22} /> Tipp <kbd class="key">T</kbd>
      </button>
      <button class="btn" onclick={showSolution}>Lösung zeigen <kbd class="key">L</kbd></button>
    {/if}
  </div>
</div>

<style>
  .quiz {
    display: flex;
    flex-direction: column;
    align-items: center;
    gap: 12px;
    text-align: center;
  }
  .prompt {
    display: flex;
    flex-direction: column;
    align-items: center;
    gap: 6px;
  }
  .prompt p {
    margin: 0;
  }
  /* Platz unter der Fläche wie bei „Schreiben“: Die Fläche ist darauf eingepasst */
  .after {
    min-height: 8px;
  }
  .center {
    width: 100%;
    text-align: center;
  }
  /* Tipp-Taste schmal, „Lösung zeigen“ nimmt den Rest */
  .dock-inner > .tip {
    flex: 0 0 auto;
    padding: 0 18px;
  }
</style>

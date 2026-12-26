<script lang="ts">
  // Abfrage „Schreiben“: Bedeutung + Pinyin sehen, Zeichen für Zeichen aus dem Gedächtnis schreiben.
  // Auch für den Zeichenmodus (free): ohne Bewertung, mit „Weiter“, wahlweise mit Umriss zum Nachzeichnen.
  // Die Aussprache spielt beim Erscheinen und noch einmal, sobald das Wort fertig geschrieben ist (replayWord), auch
  // nach „Neu zeichnen“. Unter der Bedeutung steht bei Wörtern aus einer Wortgruppe der Kurzhinweis zum Gebrauch
  // (UsageCue): Ohne ihn ließe „Entschuldigung!“ offen, ob 对不起 oder 不好意思 zu schreiben ist. showPinyin={false}: das Pinyin erst mit der Lösung (Pinyin-Stufe im Zahnrad, Practice.svelte).
  // Bewertung (GradeButtons): War der erste Durchgang falsch (Lösung gezeigt, zwei Fehler oder Tipps oder mehr), gibt
  // es nur „Weiter“, und das zählt als Nochmal: Wie leicht es war, muss man dann nicht mehr sagen. Sonst wählt man
  // unter „Zeichen üben“ selbst aus vier Tasten (in der Wiederholung nach „Nochmal“ aus Nochmal und Gewusst), daneben
  // steht, was der erste Durchgang gemessen hat („fehlerfrei“, „1 Fehler“, „1 Tipp“). Im Lernpfad (simple) gibt es nur
  // „Nochmal“ und „Gewusst“; Gewusst ist als gemessene Wahl kräftig grün und zählt fehlerfrei als Gut, sonst als
  // Schwer.
  // Unter „Zeichen üben“ (info) öffnet nach dem Schreiben „Beispiel ›“ den Beispielsatz und den Gebrauch
  // (WordInfoButton.svelte); in den Übungen einer Lektion nicht, dort kommt das Wort ohnehin in Sätzen.
  import { onDestroy } from 'svelte'
  import Icon from '../Icon.svelte'
  import GradeButtons from './GradeButtons.svelte'
  import WordSpeak from './WordSpeak.svelte'
  import Hanzi from '../Hanzi.svelte'
  import { alsoMeanings, maskWord } from '../../lib/zeichen/meaning'
  import Pinyin from '../Pinyin.svelte'
  import WritingPad from './WritingPad.svelte'
  import UsageCue from '../UsageCue.svelte'
  import WordInfoButton from './WordInfoButton.svelte'
  import { consume, isPrimary, shortcut } from '../../lib/zeichen/keys'
  import { replayWord } from '../../lib/zeichen/speech'
  import type { Comeback } from '../../lib/zeichen/comeback'
  import type { Grade4 } from '../../lib/zeichen/scheduler'
  import { wordKey, type Word } from '../../lib/types'

  let {
    word,
    startChar = 0,
    free = false,
    outline = false,
    showPinyin = true,
    simple = false,
    repeat = false,
    comebacks,
    info = false,
    wordLink = true,
    onrate,
    onnext,
    onfinish,
    onprogress,
  }: {
    word: Word
    startChar?: number
    /** Zeichenmodus: keine Bewertung, stattdessen „Weiter“ (onnext) */
    free?: boolean
    /** Umriss zeigen – nachzeichnen statt aus dem Kopf schreiben */
    outline?: boolean
    /** Pinyin schon in der Aufgabe zeigen (sonst erst mit dem Wort, wenn es geschrieben oder aufgedeckt ist) */
    showPinyin?: boolean
    /** nur „Nochmal“ und „Gewusst“ (Zeichen-Knoten im Lernpfad) */
    simple?: boolean
    /** Wiederholung nach „Nochmal“ (plant nicht neu): nur Nochmal und Gewusst */
    repeat?: boolean
    /** wann die Karte nach jeder Bewertung wiederkommt (Practice.svelte; im Lernpfad keine Zeile) */
    comebacks?: Partial<Record<Grade4, Comeback>>
    /** nach dem Schreiben „Beispiel ›“ zum Fenster mit Beispielsatz und Gebrauch (unter „Zeichen üben“) */
    info?: boolean
    /** darin der Verweis auf die Wortseite (aus im Zeichen-Knoten des Lernpfads) */
    wordLink?: boolean
    /** `flawless`: erster Durchgang ohne Fehler, Tipp und Lösung (ohne Strichdaten nicht messbar: true) */
    onrate?: (grade: Grade4, flawless: boolean) => void
    onnext?: () => void
    /** ein Durchgang ist fertig geschrieben (auch nach „Neu zeichnen“) */
    onfinish?: () => void
    onprogress?: (charIndex: number) => void
  } = $props()

  interface Result {
    mistakes: number
    /** angesehene Tipps (nächster Strich), zählen wie Fehler */
    tips: number
    /** „Lösung zeigen“ benutzt */
    hinted: boolean
  }
  const blank = (): Result => ({ mistakes: 0, tips: 0, hinted: false })

  const chars = $derived([...word.s])
  // Startwert genügt: die Komponente wird für jede Karte neu erzeugt
  // svelte-ignore state_referenced_locally
  let idx = $state(Math.min(startChar, [...word.s].length - 1))
  /** laufender Durchgang */
  let cur = $state<Result>(blank())
  /** erster Durchgang – nur er zählt für die Bewertung */
  let first = $state<Result | null>(null)
  /** 0 = erster Durchgang, danach je „Neu zeichnen“ eins mehr */
  let attempt = $state(0)
  let finished = $state(false)
  let noData = $state(false)
  let paperRevealed = $state(false)
  /** Zeichen, bei dem „Lösung zeigen“ gedrückt wurde */
  let revealedAt = $state(-1)
  let pad: WritingPad | undefined = $state()
  /** Karte schon weg (etwa „Überspringen“ kurz nach dem letzten Strich): dann nichts mehr abspielen */
  let gone = false
  onDestroy(() => (gone = true))

  const rated = $derived(first ?? cur)
  /**
   * gemessen am ersten Durchgang: 1 falsch (zählt ohne Wahl als Nochmal), 2 ein Fehler oder Tipp, 3 fehlerfrei; auf
   * Papier geschrieben (keine Strichdaten) gibt es nichts zu messen: 3, man bewertet selbst
   */
  const measured = $derived<Grade4>(noData ? 3 : measureGrade(rated))
  /** „Gewusst“ (Lernpfad, Wiederholung nach „Nochmal“): fehlerfrei Gut, sonst Schwer */
  const pass = $derived<Exclude<Grade4, 1>>(measured === 3 ? 3 : 2)
  // Druckschrift vor dem Pinyin erst, wenn das ganze Wort bekannt ist – vorher würde man es nur abschreiben.
  // Mit Umriss ist das Zeichen ohnehin zu sehen.
  const showWord = $derived(outline || finished || paperRevealed || revealedAt === chars.length - 1)
  /** weitere Bedeutungen erst nach dem Schreiben – vorher wären es zusätzliche Hinweise */
  const also = $derived(alsoMeanings(word))
  const alsoShown = $derived(finished || paperRevealed)
  // Die Bedeutung ist hier die Frage: Beispiele darin verraten das Wort erst, wenn es ohnehin zu sehen ist
  const prompt = $derived(showWord ? word.m : maskWord(word.m, word.s))

  function measureGrade(r: Result): Grade4 {
    if (r.hinted) return 1
    const slips = r.mistakes + r.tips
    return slips === 0 ? 3 : slips === 1 ? 2 : 1
  }

  function resultLabel(r: Result): string {
    if (r.hinted) return 'mit Hilfe'
    const parts = [r.mistakes && `${r.mistakes} Fehler`, r.tips && `${r.tips} ${r.tips === 1 ? 'Tipp' : 'Tipps'}`]
    return parts.filter(Boolean).join(' · ') || 'fehlerfrei'
  }
  /** falsch (zählt als Nochmal): in der Akzentfarbe wie „Weiter“ darunter; fehlerfrei grün */
  const resultClass = (r: Result) => (measureGrade(r) === 1 ? 'accent' : !r.mistakes && !r.tips ? 'good' : '')

  function charDone(r: Result) {
    cur.mistakes += r.mistakes
    cur.tips += r.tips
    if (r.hinted) cur.hinted = true
    if (idx < chars.length - 1) {
      setTimeout(() => {
        idx++
        if (attempt === 0) onprogress?.(idx)
      }, 600)
    } else {
      setTimeout(() => {
        finished = true
        if (attempt === 0) first = $state.snapshot(cur)
        onfinish?.()
        if (!gone) replayWord(word)
      }, 450)
    }
  }

  function showSolution() {
    cur.hinted = true
    revealedAt = idx
    pad?.reveal()
  }

  /** ohne Strichdaten: auf Papier geschrieben, jetzt aufdecken (zählt wie fertig geschrieben) */
  function revealPaper() {
    paperRevealed = true
    replayWord(word)
  }

  function tip() {
    pad?.hint()
  }

  /** Noch einmal von vorn und aus dem Kopf schreiben – ändert die Bewertung nicht */
  function redraw() {
    attempt++
    cur = blank()
    idx = 0
    revealedAt = -1
    finished = false
  }

  function onKey(e: KeyboardEvent) {
    const k = shortcut(e)
    if (!k) return
    if (free && k === 'ArrowRight') {
      consume(e)
      onnext?.()
    } else if (noData && !paperRevealed) {
      if (isPrimary(k)) {
        consume(e)
        revealPaper()
      }
    } else if (!finished && !noData) {
      if (isPrimary(k)) {
        consume(e)
        showSolution()
      } else if (k === 't') {
        consume(e)
        tip()
      }
    } else if (k === 'n' && finished && !noData) {
      consume(e)
      redraw()
    } else if (free) {
      if (isPrimary(k)) {
        consume(e)
        onnext?.()
      }
    }
    // Bewerten übernimmt GradeButtons (1–4; im Lernpfad und in der Wiederholung 1–2; falsch: Eingabe für „Weiter“)
  }
</script>

<svelte:window onkeydown={onKey} />

<div class="quiz quiz-layout fade-in">
  <div class="q-side">
    <p class="label">{free ? (outline ? 'Nachzeichnen' : 'Zeichnen') : 'Schreiben'}</p>
    <div class="prompt">
      <div class="meaning">{prompt}</div>
      <UsageCue wordKey={wordKey(word)} />
      <div class="pinyin-row">
        {#if showWord}<span class="hanzi zh fade-in" lang="zh-Hans"><Hanzi s={word.s} n={word.n} /></span>{/if}
        {#if word.n && (showPinyin || showWord)}<span class="pinyin" class:fade-in={!showPinyin}><Pinyin s={word.s} n={word.n} /></span>{/if}
        <WordSpeak {word} auto />
      </div>
    </div>

    {#if chars.length > 1}
      <div class="slots zh" aria-hidden="true">
        {#each chars as c, i (i)}
          <span class="slot" class:current={i === idx && !finished} class:filled={i < idx || finished}>
            {i < idx || finished ? c : ''}
          </span>
        {/each}
      </div>
    {/if}
  </div>

  <div class="q-stage">
    {#if noData}
      <div class="card center">
        {#if paperRevealed}
          <div class="big zh">{word.s}</div>
        {:else}
          <p>Für dieses Wort gibt es keine Strichdaten. Schreib es auf Papier und deck dann auf.</p>
        {/if}
      </div>
    {:else}
      {#key `${attempt}-${idx}`}
        <WritingPad bind:this={pad} char={chars[idx]} mode="test" fit {outline} oncomplete={charDone} onerror={() => (noData = true)} />
      {/key}
    {/if}
  </div>

  <div class="q-after">
    <!-- vorher unsichtbar, aber mit seinem Platz: Die Zeichenfläche ist darauf eingepasst und springt nicht -->
    {#if also}<p class="also-line" class:fade-in={alsoShown} class:pending={!alsoShown} aria-hidden={!alsoShown}>{also}</p>{/if}
    {#if finished}
      <div class="result fade-in">
        {#if free || !first}
          <span class="badge {resultClass(cur)}">{resultLabel(cur)}</span>
        {:else}
          <span class="badge {resultClass(first)}">{resultLabel(first)}</span>
          {#if attempt > 0}<span class="badge {resultClass(cur)}">neu: {resultLabel(cur)}</span>{/if}
        {/if}
        {#if !noData}
          <button class="btn ghost small redo" onclick={redraw} title="Noch einmal aus dem Kopf schreiben (N)">
            <Icon name="replay" size={18} /> Neu zeichnen <kbd class="key">N</kbd>
          </button>
        {/if}
        {#if info}<WordInfoButton {word} {wordLink} />{/if}
      </div>
    {:else if free && !noData}
      <div class="result">
        <button class="btn ghost small" onclick={() => onnext?.()}>Überspringen <kbd class="key">→</kbd></button>
      </div>
    {:else}
      <!-- Platz für das Ergebnis schon vorher: Die Zeichenfläche ist darauf eingepasst und springt beim Fertigwerden nicht -->
      <div class="result" aria-hidden="true"></div>
    {/if}
  </div>
</div>

<div class="dock bottom">
  <div class="dock-inner">
    {#if noData && !paperRevealed}
      <button class="btn primary" onclick={revealPaper}>Aufdecken <kbd class="key">↵</kbd></button>
    {:else if !finished && !noData}
      <button class="btn tip" onclick={tip} aria-label="Tipp: nächsten Strich zeigen" title="Nächsten Strich zeigen (T)">
        <Icon name="bulb" size={22} /> Tipp <kbd class="key">T</kbd>
      </button>
      <button class="btn" onclick={showSolution}>Lösung zeigen <kbd class="key">↵</kbd></button>
    {:else if free}
      <button class="btn primary" onclick={() => onnext?.()}>Weiter <kbd class="key">↵</kbd></button>
    {:else if measured === 1}
      <GradeButtons kind="one" only={1} {comebacks} onrate={(g) => onrate?.(g, false)} />
    {:else}
      <GradeButtons kind={simple || repeat ? 'two' : 'four'} marked={simple} {pass} {comebacks} onrate={(g) => onrate?.(g, measured === 3)} />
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
  .label {
    margin: 0;
    font-size: 0.8rem;
    font-weight: 700;
    letter-spacing: 0.06em;
    text-transform: uppercase;
    color: var(--muted);
  }
  .meaning {
    font-size: 1.35rem;
    font-weight: 650;
  }
  .pinyin-row {
    display: flex;
    align-items: center;
    justify-content: center;
    gap: 10px;
    margin-top: 4px;
    min-height: 40px;
  }
  .pinyin,
  .hanzi {
    color: var(--muted);
    font-size: 1.1rem;
  }
  .hanzi {
    color: var(--ink);
  }
  /* Tipp-Taste schmal, „Lösung zeigen“ nimmt den Rest */
  .dock-inner > .tip {
    flex: 0 0 auto;
    padding: 0 18px;
  }
  .slots {
    display: flex;
    gap: 6px;
  }
  .slot {
    width: 44px;
    height: 44px;
    border-radius: 10px;
    border: 1.5px dashed var(--line);
    display: flex;
    align-items: center;
    justify-content: center;
    font-size: 1.8rem;
  }
  .slot.current {
    border: 2px solid var(--accent);
  }
  .slot.filled {
    border-style: solid;
    background: var(--surface);
  }
  .center {
    width: 100%;
    text-align: center;
  }
  .big {
    font-size: 5rem;
    line-height: 1.2;
  }
  .result {
    min-height: 40px;
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    justify-content: center;
    gap: 8px;
  }
  .redo {
    min-height: 40px;
  }
  .pending {
    visibility: hidden;
  }
  /* niedriger Bildschirm (kleines Handy mit Browserleisten): etwas enger, damit die Zeichenfläche groß bleibt */
  @media (max-height: 620px) {
    .quiz {
      gap: 8px;
    }
    .slot {
      width: 38px;
      height: 38px;
      font-size: 1.55rem;
    }
    .meaning {
      font-size: 1.2rem;
    }
  }
  /* Querformat: linke Spalte mit größerer Schrift */
  @media (min-width: 900px) and (min-height: 560px) and (orientation: landscape) {
    .meaning {
      font-size: 1.9rem;
    }
    .pinyin,
    .hanzi {
      font-size: 1.35rem;
    }
    .slot {
      width: 56px;
      height: 56px;
      font-size: 2.3rem;
    }
  }
</style>

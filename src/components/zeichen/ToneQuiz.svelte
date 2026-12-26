<script lang="ts">
  // Abfrage „Töne“: Zeichen sehen, Ton jeder Silbe angeben, mit den Tasten unten (oder 1–5 auf der Tastatur).
  // Früher ließ sich der Ton auch als Geste auf die Zeichen wischen; das war zu verwirrend, weil die Fläche wie eine
  // Zeichenfläche aussah. Die Zeichen stehen jetzt nur noch zum Ansehen da. Bewertet wird hier nicht von Hand: Alle
  // Töne richtig zählt als Gut, sonst als Nochmal, und „Weiter“ sagt, wann die Karte wiederkommt (GradeButtons, one).
  // Erst eine Ton-Taste und dann noch eine Taste für „wie leicht“ wäre zu viel.
  import GradeButtons from './GradeButtons.svelte'
  import WordSpeak from './WordSpeak.svelte'
  import Pinyin from '../Pinyin.svelte'
  import UsageCue from '../UsageCue.svelte'
  import WordInfoButton from './WordInfoButton.svelte'
  import { app } from '../../lib/state.svelte'
  import { consume, shortcut } from '../../lib/zeichen/keys'
  import { alsoPinyin, markedSyllables, splitNumeric, tonesOf } from '../../lib/pinyin/pinyin'
  import { otherReadings, wordSyllables } from '../../lib/pinyin/tone-shift'
  import { alsoMeanings } from '../../lib/zeichen/meaning'
  import type { Comeback } from '../../lib/zeichen/comeback'
  import type { Grade4 } from '../../lib/zeichen/scheduler'
  import { wordKey, type Word } from '../../lib/types'

  let {
    word,
    comebacks,
    wordLink = true,
    onrate,
  }: {
    word: Word
    /** Verweis auf die Wortseite im Fenster zum Wort (aus im Zeichen-Knoten des Lernpfads) */
    wordLink?: boolean
    /** wann die Karte nach jeder Bewertung wiederkommt (Practice.svelte) */
    comebacks?: Partial<Record<Grade4, Comeback>>
    onrate: (grade: Grade4) => void
  } = $props()

  const chars = $derived([...word.s])
  const also = $derived(alsoMeanings(word))
  const tones = $derived(tonesOf(word.n))
  /** Silben wie gesprochen (你好: ní hǎo), wie überall in der App */
  const syls = $derived(markedSyllables(wordSyllables(word.s, word.n).map((x) => x.syl).join(' ')))
  const toneColors = $derived(!!app.settings.toneColors)
  /**
   * Hauptlesung und weitere richtige Lesungen (wahlweise neutral, Grundform von 一/不) mit gleicher Silbenzahl, dazu das
   * Wort wie gesprochen und in der Grundform: Bei 你好 zählt 3 wie 2, bei 不客气 4 wie 2 (lib/pinyin/tone-shift.ts).
   */
  const variants = $derived.by(() => {
    const shifts = wordSyllables(word.s, word.n)
    const said = shifts.map((x) => x.syl).join(' ')
    const base = shifts.map((x) => x.base ?? x.syl).join(' ')
    return [...new Set([word.n, ...(word.a ?? []), said, base])].filter((v) => splitNumeric(v).length === tones.length)
  })
  /** Positionen, die abgefragt werden (Erhua-„r“ nicht) */
  const order = $derived(tones.map((t, i) => (t === null ? -1 : i)).filter((i) => i >= 0))

  let pos = $state(0)
  let answers = $state<(number | null)[]>([])
  let finished = $state(false)
  const current = $derived(finished ? -1 : order[pos])

  /** Lesung, zu der die Antwort an Stelle i passt (Hauptlesung bevorzugt), sonst null */
  function matching(i: number): string | null {
    return variants.find((v) => tonesOf(v)[i] === answers[i]) ?? null
  }
  const wrongCount = $derived(order.filter((i) => matching(i) === null).length)

  const BUTTONS = [
    { tone: 1, mark: 'ˉ', label: '1' },
    { tone: 2, mark: 'ˊ', label: '2' },
    { tone: 3, mark: 'ˇ', label: '3' },
    { tone: 4, mark: 'ˋ', label: '4' },
    { tone: 5, mark: '·', label: 'neutral' },
  ]

  function answer(t: number) {
    if (finished) return
    answers[order[pos]] = t
    if (pos < order.length - 1) pos++
    else finished = true
  }

  function onKey(e: KeyboardEvent) {
    const k = shortcut(e)
    if (!k) return
    if (!finished && /^[0-5]$/.test(k)) {
      consume(e)
      answer(k === '0' ? 5 : Number(k))
    }
    // danach „Weiter“ mit der Eingabetaste (GradeButtons)
  }
</script>

<svelte:window onkeydown={onKey} />

<div class="quiz quiz-layout fade-in">
  <div class="q-side">
    <p class="label">Welcher Ton?</p>
  </div>

  <div class="q-stage">
    <div class="area">
      <div class="chars" lang="zh-Hans">
        {#each chars as c, i (i)}
          {@const answered = answers[i] != null}
          {@const hit = answered ? matching(i) : null}
          {@const ok = hit !== null}
          <div class="cell" class:current={i === current} class:skip={tones[i] === null}>
            <div class="syl" class:ok={answered && ok} class:wrong={answered && !ok}>
              {#if tones[i] === null}
                {finished ? syls[i] : ''}
              {:else if answered}
                {hit ? markedSyllables(hit)[i] : syls[i]}
              {:else}
                &nbsp;
              {/if}
            </div>
            <div class="zh char {finished && toneColors && tones[i] ? `tone${tones[i]}` : ''}">{c}</div>
          </div>
        {/each}
      </div>
    </div>
  </div>

  <div class="q-after">
    {#if finished}
      <div class="summary card">
        <div class="pinyin-row">
          <span class="pinyin"><Pinyin tip s={word.s} n={word.n} /></span>
          <WordSpeak {word} auto />
        </div>
        {#if otherReadings(word).length}<div class="muted small">{alsoPinyin(otherReadings(word))}</div>{/if}
        <div class="muted">{word.m}</div>
        <UsageCue wordKey={wordKey(word)} />
        {#if also}<p class="also-line">{also}</p>{/if}
        <div class="verdict" class:ok={wrongCount === 0}>
          {wrongCount === 0 ? 'Alle Töne richtig' : `${wrongCount} von ${order.length} falsch`}
        </div>
        <WordInfoButton {word} {wordLink} />
      </div>
    {:else}
      <p class="muted small hint">
        Ton unten antippen<span class="fine-only"> oder Taste 1–5</span>.<br />Töne wie im Pinyin (3. Ton ohne Tonsandhi). Bei 一, 不 und wahlweise neutralen Silben zählen beide Formen.
      </p>
    {/if}
  </div>
</div>

<div class="dock bottom">
  <div class="dock-inner">
    {#if finished}
      <GradeButtons kind="one" only={wrongCount === 0 ? 3 : 1} {comebacks} {onrate} />
    {:else}
      <div class="tones">
        {#each BUTTONS as b (b.tone)}
          <button class="btn tone" onclick={() => answer(b.tone)} aria-label={b.tone === 5 ? 'neutraler Ton' : `${b.tone}. Ton`}>
            <span class="mark">{b.mark}</span>
            <span class="num">{b.label}</span>
          </button>
        {/each}
      </div>
    {/if}
  </div>
</div>

<style>
  .quiz {
    display: flex;
    flex-direction: column;
    align-items: center;
    gap: 14px;
    text-align: center;
    padding-top: 8px;
  }
  .label {
    margin: 0;
    font-size: 0.8rem;
    font-weight: 700;
    letter-spacing: 0.06em;
    text-transform: uppercase;
    color: var(--muted);
  }
  /* nur zum Ansehen: ohne Rahmen und Grund, damit nichts nach Zeichenfläche aussieht */
  .area {
    width: 100%;
    min-height: 180px;
    display: flex;
    align-items: center;
    justify-content: center;
    padding: 12px 0;
  }
  .chars {
    display: flex;
    gap: 8px;
    flex-wrap: wrap;
    justify-content: center;
  }
  .cell {
    display: flex;
    flex-direction: column;
    align-items: center;
    padding: 6px 8px;
    border-radius: 12px;
  }
  .cell.current {
    background: var(--accent-soft);
  }
  .cell.skip {
    opacity: 0.6;
  }
  .syl {
    font-size: 1.25rem;
    font-weight: 650;
    min-height: 1.6em;
  }
  .syl.ok {
    color: var(--good);
  }
  .syl.wrong {
    color: var(--bad);
  }
  .char {
    font-size: clamp(3rem, 16vw, 4.5rem);
    line-height: 1.1;
  }
  .hint {
    margin: 0;
  }
  .summary {
    width: 100%;
    display: flex;
    flex-direction: column;
    gap: 4px;
  }
  .pinyin-row {
    display: flex;
    align-items: center;
    justify-content: center;
    gap: 10px;
  }
  .pinyin {
    font-size: 1.4rem;
    font-weight: 650;
  }
  .verdict {
    margin-top: 6px;
    font-weight: 650;
    color: var(--bad);
  }
  .verdict.ok {
    color: var(--good);
  }
  .tones {
    display: flex;
    gap: 6px;
    width: 100%;
  }
  .btn.tone {
    flex: 1;
    min-width: 0;
    padding: 0;
    min-height: 64px;
    flex-direction: column;
    gap: 0;
  }
  .mark {
    font-size: 1.6rem;
    line-height: 1;
    height: 1.1em;
  }
  .num {
    font-size: 0.75rem;
    color: var(--muted);
  }
  /* niedriger Bildschirm (kleines Handy mit Browserleisten): weniger Luft um die Zeichen, damit die Auflösung passt */
  @media (max-height: 620px) {
    .quiz {
      gap: 10px;
      padding-top: 0;
    }
    .area {
      min-height: 150px;
      padding: 4px 0;
    }
  }
  /* Querformat: Zeichen groß rechts */
  @media (min-width: 900px) and (min-height: 560px) and (orientation: landscape) {
    .q-stage {
      width: 100%;
    }
    .area {
      min-height: calc(100dvh - 160px);
    }
    .char {
      font-size: clamp(5rem, 20vh, 10rem);
    }
    .syl {
      font-size: 1.6rem;
    }
  }
</style>

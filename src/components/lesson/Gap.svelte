<script lang="ts">
  // Lücke füllen: Satz mit Lücke und Übersetzung, feste Auswahl aus den Lerninhalten (drills). Tasten 1–3 wählen.
  // Pinyin im Satz je Wort (Pinyin-Stufe); bei den Antworten richtet es sich nach dem gesuchten Wort, damit es nicht
  // verrät, welche Antwort neu ist. Nach der Antwort steht es überall.
  // Im Abschlusstest (onpick, views/Exam.svelte) ohne Übersetzung und ohne Rückmeldung: Die gewählte Antwort steht in
  // der Lücke, lässt sich ändern und verrät weder richtig noch falsch noch Pinyin; Antippen der Wörter (Pinyin, Aussprache)
  // gibt es dort nicht. Geht man zur Aufgabe zurück, steht die Wahl wieder da (initial).
  import Hanzi from '../Hanzi.svelte'
  import Pinyin from '../Pinyin.svelte'
  import SentenceText from '../SentenceText.svelte'
  import OptionMark from './OptionMark.svelte'
  import { course } from '../../lib/course.svelte'
  import { answerCue } from '../../lib/cues'
  import { haptic } from '../../lib/haptics'
  import type { ExamAnswer } from '../../lib/exam'
  import type { Exercise } from '../../lib/lesson/exercises'
  import { showsPinyin, type PinyinShow } from '../../lib/pinyin-mode'

  type Gap = Extract<Exercise, { kind: 'gap' }>
  let {
    ex,
    pinyin,
    onresult,
    onpick,
    initial,
  }: {
    ex: Gap
    pinyin: PinyinShow
    onresult?: (correct: boolean) => void
    onpick?: (pick: ExamAnswer) => void
    /** Abschlusstest: Stelle der schon gewählten Antwort in `options` */
    initial?: number
  } = $props()

  const data = course.data!
  const s = $derived(data.sentences.get(ex.id)!)
  const right = $derived(s.words[ex.gap])
  const optionPinyin = $derived(showsPinyin(pinyin, right))
  let chosen = $state<string | null>(firstChoice())
  /** Lösung zeigen: nach der Antwort, nicht im Abschlusstest */
  const solved = $derived(!!chosen && !onpick)

  function firstChoice(): string | null {
    return initial === undefined ? null : (ex.options[initial] ?? null)
  }

  function choose(k: string) {
    if (onpick) {
      chosen = k
      haptic('tap')
      onpick({ correct: k === right, given: data.words.get(k)!.s, choice: ex.options.indexOf(k) })
      return
    }
    if (chosen) return
    chosen = k
    answerCue(k === right)
    onresult?.(k === right)
  }

  function onkeydown(e: KeyboardEvent) {
    const n = Number(e.key)
    if (!solved && n >= 1 && n <= ex.options.length) choose(ex.options[n - 1])
  }
</script>

<svelte:window {onkeydown} />

<div class="ex thumb" class:sheet-room={!onpick}>
  <p class="ex-label">Ergänze die Lücke</p>
  <div class="prompt">
    <SentenceText
      {s}
      size="lg"
      {pinyin}
      gap={ex.gap}
      tappable={!onpick}
      fill={solved ? right : onpick ? chosen : null}
      fillState={solved ? (chosen === right ? 'good' : 'bad') : null}
    />
    {#if !onpick}<p class="muted">{s.de}</p>{/if}
  </div>
  <div class="options zh">
    {#each ex.options as k, i (k)}
      {@const w = data.words.get(k)!}
      <button
        class="option"
        class:selected={!!onpick && chosen === k}
        class:good={solved && k === right}
        class:bad={solved && chosen === k && k !== right}
        class:dim={solved && k !== right && chosen !== k}
        class:picked={solved && chosen === k}
        disabled={solved}
        aria-pressed={onpick ? chosen === k : undefined}
        onclick={() => choose(k)}
      >
        <kbd class="key">{i + 1}</kbd>
        {#if optionPinyin || solved}<span class="opt-py"><Pinyin n={w.n} /></span>{/if}
        <span class="opt-hz" lang="zh-Hans"><Hanzi s={w.s} n={w.n} /></span>
        <OptionMark mark={!solved ? null : k === right ? 'good' : chosen === k ? 'bad' : null} />
      </button>
    {/each}
  </div>
</div>

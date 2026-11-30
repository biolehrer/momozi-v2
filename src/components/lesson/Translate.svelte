<script lang="ts">
  // Übersetzung wählen: zum chinesischen Satz oder zum Gehörten. Antippen prüft sofort, Tasten 1–3 wählen.
  // Ein „Satz“ aus nur einem Wort (你好！) heißt nicht Satz.
  // Im Abschlusstest (onpick, views/Exam.svelte) keine Rückmeldung: Die Wahl ist nur markiert und lässt sich ändern;
  // geht man zur Aufgabe zurück, steht sie wieder da (initial).
  // Der chinesische Satz ist dort eine Leseaufgabe: kein Abspielen, kein Antippen der Wörter.
  import { onMount } from 'svelte'
  import SentenceText from '../SentenceText.svelte'
  import SpeakButton from '../SpeakButton.svelte'
  import OptionMark from './OptionMark.svelte'
  import { audio, canPlaySentence, playSentence } from '../../lib/audio.svelte'
  import { autoplayOn } from '../../lib/hearing.svelte'
  import { course } from '../../lib/course.svelte'
  import { answerCue } from '../../lib/cues'
  import { haptic } from '../../lib/haptics'
  import type { ExamAnswer } from '../../lib/exam'
  import type { Exercise } from '../../lib/lesson/exercises'
  import { canBuild } from '../../lib/lesson/plan'
  import type { PinyinShow } from '../../lib/pinyin-mode'

  type Translate = Extract<Exercise, { kind: 'translate' }>
  let {
    ex,
    pinyin,
    onresult,
    onpick,
    initial,
  }: {
    ex: Translate
    pinyin: PinyinShow
    onresult?: (correct: boolean) => void
    onpick?: (pick: ExamAnswer) => void
    /** Abschlusstest: Stelle der schon gewählten Antwort in `options` */
    initial?: number
  } = $props()

  const data = course.data!
  const s = $derived(data.sentences.get(ex.id)!)
  let chosen = $state<string | null>(firstChoice())
  /** Lösung zeigen: nach der Antwort, nicht im Abschlusstest */
  const solved = $derived(!!chosen && !onpick)

  function firstChoice(): string | null {
    return initial === undefined ? null : (ex.options[initial] ?? null)
  }

  onMount(() => {
    if (autoplayOn() && !(onpick && ex.prompt === 'zh')) playSentence(s)
  })

  function choose(id: string) {
    if (onpick) {
      chosen = id
      haptic('tap')
      onpick({ correct: id === ex.id, given: data.sentences.get(id)!.de, choice: ex.options.indexOf(id) })
      return
    }
    if (chosen) return
    chosen = id
    answerCue(id === ex.id)
    onresult?.(id === ex.id)
  }

  function onkeydown(e: KeyboardEvent) {
    const n = Number(e.key)
    if (!solved && n >= 1 && n <= ex.options.length) choose(ex.options[n - 1])
  }
</script>

<svelte:window {onkeydown} />

<div class="ex thumb" class:sheet-room={!onpick} style:--sheet-room="110px">
  <p class="ex-label">{ex.prompt === 'audio' ? 'Was hörst du?' : canBuild(s) ? 'Was bedeutet der Satz?' : 'Was bedeutet das?'}</p>
  <div class="prompt">
    {#if ex.prompt === 'zh'}
      <SentenceText {s} size="lg" {pinyin} tappable={!onpick} />
      {#if !onpick}
        <SpeakButton size="sm" onclick={() => playSentence(s)} active={audio.playing === `s:${s.id}`} disabled={!audio.ready || !canPlaySentence(s)} />
      {/if}
    {:else}
      <SpeakButton size="lg" label="Noch einmal anhören" onclick={() => playSentence(s)} active={audio.playing === `s:${s.id}`} />
    {/if}
  </div>
  <div class="options one">
    {#each ex.options as id, i (id)}
      <button
        class="option"
        class:selected={!!onpick && chosen === id}
        class:good={solved && id === ex.id}
        class:bad={solved && chosen === id && id !== ex.id}
        class:dim={solved && id !== ex.id && chosen !== id}
        class:picked={solved && chosen === id}
        disabled={solved}
        aria-pressed={onpick ? chosen === id : undefined}
        onclick={() => choose(id)}
      >
        <kbd class="key">{i + 1}</kbd>
        <span>{data.sentences.get(id)!.de}</span>
        <OptionMark mark={!solved ? null : id === ex.id ? 'good' : chosen === id ? 'bad' : null} />
      </button>
    {/each}
  </div>
</div>

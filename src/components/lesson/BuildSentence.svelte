<script lang="ts">
  // Satz aus Wort-Bausteinen bauen – nach der deutschen Übersetzung oder nach dem Gehörten, mit ein paar Ablenkern
  // (lib/lesson/distractors.ts). Antippen eines Bausteins spielt nur dieses Wort; nach der Lösung spielt die Lektion
  // den ganzen Satz (views/Lesson.svelte). Richtig ist jede Folge, die den Satz, eine weitere Wortstellung (alt) oder
  // die Anrede am anderen Ende ergibt (lib/lesson/answer.ts). Satzzeichen stehen von selbst im Antwortfeld. Ist die
  // Antwort „auch richtig“, markiert das Antwortfeld, was anders steht als im Kurs, und die Rückmeldung (Lesson.svelte)
  // markiert dasselbe im Satz des Kurses (differingParts).
  // Pinyin je Baustein nach der Pinyin-Stufe (lib/pinyin-mode.ts).
  // Im Abschlusstest (onpick, views/Exam.svelte) gibt es kein „Prüfen“: Jede Änderung meldet die Antwort, wie sie gerade
  // steht (gewertet wie sonst, aber ohne Rückmeldung); weiter geht es mit dem Knopf der Prüfungsseite. Antippen spielt
  // dort nichts (sonst wäre die Aussprache eine Hilfe, wo Pinyin fehlt), und geht man zur Aufgabe zurück, stehen die
  // gewählten Bausteine wieder im Antwortfeld (initial).
  import { onMount } from 'svelte'
  import Hanzi from '../Hanzi.svelte'
  import Pinyin from '../Pinyin.svelte'
  import SpeakButton from '../SpeakButton.svelte'
  import { audio, playKey, playSentence } from '../../lib/audio.svelte'
  import { autoplayOn, tapSounds } from '../../lib/hearing.svelte'
  import { course } from '../../lib/course.svelte'
  import { haptic } from '../../lib/haptics'
  import type { ExamAnswer } from '../../lib/exam'
  import { addressCheck, answerLayout, checkBuild, differingParts, type AlsoRight } from '../../lib/lesson/answer'
  import type { Exercise } from '../../lib/lesson/exercises'
  import { showsPinyin, type PinyinShow } from '../../lib/pinyin-mode'

  type Build = Extract<Exercise, { kind: 'build' }>
  let {
    ex,
    pinyin,
    onresult,
    onpick,
    initial,
  }: {
    ex: Build
    pinyin: PinyinShow
    onresult?: (correct: boolean, also?: AlsoRight) => void
    /** Abschlusstest: die Antwort nach jeder Änderung (null: nichts gewählt) */
    onpick?: (pick: ExamAnswer | null) => void
    /** Abschlusstest: schon gewählte Bausteine der Reihe nach (Stellen in `tiles`) */
    initial?: readonly number[]
  } = $props()

  const data = course.data!
  const s = $derived(data.sentences.get(ex.id)!)
  const tiles = $derived(ex.tiles.map((key, id) => ({ id, key, w: data.words.get(key)! })))
  let chosen = $state<number[]>(firstTiles())
  let checked = $state<boolean | null>(null)
  /** Stellen im Antwortfeld, die bei „auch richtig“ anders stehen als im Kurs */
  let marked = $state<number[]>([])
  const isAddress = addressCheck(data.names)
  /** Antwortfeld: gewählte Bausteine mit den Satzzeichen des Satzes an ihrer Stelle */
  const layout = $derived(answerLayout(s.zh, chosen.map((id) => tiles[id].w.s)))

  onMount(() => {
    if (ex.prompt === 'audio' && autoplayOn()) playSentence(s)
  })

  /** Abschlusstest: Bausteine, die schon im Antwortfeld standen (gültige Stellen, jede einmal) */
  function firstTiles(): number[] {
    return (initial ?? []).filter((id, i, all) => Number.isInteger(id) && id >= 0 && id < ex.tiles.length && all.indexOf(id) === i)
  }

  function tap(id: number) {
    if (checked !== null) return
    haptic('tap')
    if (chosen.includes(id)) chosen = chosen.filter((x) => x !== id)
    else {
      chosen = [...chosen, id]
      if (tapSounds() && !onpick) playKey(tiles[id].key)
    }
    picked()
  }

  /** Abschlusstest: die Antwort, wie sie gerade steht, mit Satzzeichen wie im Antwortfeld */
  function picked() {
    if (!onpick) return
    if (!chosen.length) return onpick(null)
    const words = chosen.map((id) => tiles[id].w)
    const given = answerLayout(s.zh, words.map((w) => w.s))
      .map((part) => words[part.tile].s + part.marks)
      .join('')
    onpick({ correct: checkBuild(s, words, isAddress) !== false, given, choice: [...chosen] })
  }

  function check() {
    if (!chosen.length || checked !== null || onpick) return
    const words = chosen.map((id) => tiles[id].w)
    const res = checkBuild(s, words, isAddress)
    checked = res !== false
    haptic(checked ? 'good' : 'bad')
    if (res === 'alt' || res === 'anrede') {
      const diff = differingParts(s, words, res, isAddress)
      marked = diff.answer
      onresult?.(true, { note: res, marks: diff.course })
    } else onresult?.(res !== false)
  }

  function onkeydown(e: KeyboardEvent) {
    if (checked !== null) return
    if (e.key === 'Enter' && !e.repeat) {
      // im Abschlusstest geht Enter an die Prüfungsseite (weiter)
      if (onpick) return
      e.preventDefault()
      check()
    } else if (e.key === 'Backspace' && chosen.length) {
      e.preventDefault()
      chosen = chosen.slice(0, -1)
      picked()
    } else {
      const n = Number(e.key)
      const free = tiles.filter((t) => !chosen.includes(t.id))
      if (n >= 1 && n <= free.length) tap(free[n - 1].id)
    }
  }
</script>

<svelte:window {onkeydown} />

<div class="ex">
  <p class="ex-label">{ex.prompt === 'de' ? 'Übersetze ins Chinesische' : 'Was hörst du? Bilde den Satz'}</p>
  <div class="prompt">
    {#if ex.prompt === 'de'}
      <p class="de-big">{s.de}</p>
    {:else}
      <SpeakButton size="lg" label="Noch einmal anhören" onclick={() => playSentence(s)} active={audio.playing === `s:${s.id}`} />
    {/if}
  </div>

  <div class="answer-line" class:good={checked === true} class:bad={checked === false} aria-label="Deine Antwort">
    {#each layout as part (chosen[part.tile])}
      {@const id = chosen[part.tile]}
      <!-- Baustein und folgendes Satzzeichen bleiben beim Umbruch zusammen -->
      <span class="answer-word">
        <button class="tile" class:mark={marked.includes(part.tile)} disabled={checked !== null} onclick={() => tap(id)}>
          {#if showsPinyin(pinyin, tiles[id].key)}<span class="t-py"><Pinyin n={tiles[id].w.n} /></span>{/if}
          <span class="t-hz" lang="zh-Hans"><Hanzi s={tiles[id].w.s} n={tiles[id].w.n} /></span>
        </button>
        {#if part.marks}<span class="punct" lang="zh-Hans" aria-hidden="true">{part.marks}</span>{/if}
      </span>
    {/each}
    {#if !chosen.length}<span class="placeholder">Tippe die Wörter in der richtigen Reihenfolge an.</span>{/if}
  </div>

  <div class="bank">
    {#each tiles as t (t.id)}
      <button class="tile" class:used={chosen.includes(t.id)} disabled={chosen.includes(t.id) || checked !== null} onclick={() => tap(t.id)}>
        {#if showsPinyin(pinyin, t.key)}<span class="t-py"><Pinyin n={t.w.n} /></span>{/if}
        <span class="t-hz" lang="zh-Hans"><Hanzi s={t.w.s} n={t.w.n} color={!chosen.includes(t.id)} /></span>
      </button>
    {/each}
  </div>
</div>

{#if !onpick}
  <div class="dock bottom">
    <div class="dock-inner">
      <button class="btn primary" disabled={!chosen.length || checked !== null} onclick={check}>Prüfen <kbd class="key">↵</kbd></button>
    </div>
  </div>
{/if}

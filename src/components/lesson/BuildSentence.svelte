<script lang="ts">
  // Satz aus Wort-Bausteinen bauen – nach der deutschen Übersetzung oder nach dem Gehörten. Antippen eines Bausteins
  // spielt nur dieses Wort; nach der richtigen Lösung spielt die Lektion den ganzen Satz (views/Lesson.svelte).
  // Richtig ist jede Folge, die den Satz oder eine weitere Wortstellung (alt) ergibt (lib/lesson/answer.ts).
  import { onMount } from 'svelte'
  import Pinyin from '../Pinyin.svelte'
  import SpeakButton from '../SpeakButton.svelte'
  import { audio, playKey, playSentence } from '../../lib/audio.svelte'
  import { course } from '../../lib/course.svelte'
  import { buildIsCorrect } from '../../lib/lesson/answer'
  import type { Exercise } from '../../lib/lesson/exercises'
  import { plainHanzi } from '../../lib/sentence'
  import { app } from '../../lib/state.svelte'

  type Build = Extract<Exercise, { kind: 'build' }>
  let { ex, pinyin, onresult }: { ex: Build; pinyin: boolean; onresult: (correct: boolean, note?: string) => void } = $props()

  const data = course.data!
  const s = $derived(data.sentences.get(ex.id)!)
  const tiles = $derived(ex.tiles.map((key, id) => ({ id, key, w: data.words.get(key)! })))
  let chosen = $state<number[]>([])
  let checked = $state<boolean | null>(null)

  onMount(() => {
    if (ex.prompt === 'audio' && app.settings.autoplay) playSentence(s)
  })

  function tap(id: number) {
    if (checked !== null) return
    if (chosen.includes(id)) chosen = chosen.filter((x) => x !== id)
    else {
      chosen = [...chosen, id]
      playKey(tiles[id].key)
    }
  }

  function check() {
    if (!chosen.length || checked !== null) return
    const words = chosen.map((id) => tiles[id].w)
    const ok = buildIsCorrect(s, words)
    checked = ok
    const built = words.map((w) => w.s).join('')
    onresult(ok, ok && built !== plainHanzi(s.zh) ? 'alt' : undefined)
  }

  function onkeydown(e: KeyboardEvent) {
    if (checked !== null) return
    if (e.key === 'Enter' && !e.repeat) {
      e.preventDefault()
      check()
    } else if (e.key === 'Backspace' && chosen.length) {
      e.preventDefault()
      chosen = chosen.slice(0, -1)
    } else {
      const n = Number(e.key)
      const free = tiles.filter((t) => !chosen.includes(t.id))
      if (n >= 1 && n <= free.length) tap(free[n - 1].id)
    }
  }
</script>

<svelte:window {onkeydown} />

<div class="ex">
  <p class="ex-label">{ex.prompt === 'de' ? 'Bilde den Satz' : 'Was hörst du? Bilde den Satz'}</p>
  <div class="prompt">
    {#if ex.prompt === 'de'}
      <p class="de-big">{s.de}</p>
    {:else}
      <SpeakButton size="lg" label="Noch einmal anhören" onclick={() => playSentence(s)} active={audio.playing === `s:${s.id}`} />
    {/if}
  </div>

  <div class="answer-line" class:good={checked === true} class:bad={checked === false} aria-label="Deine Antwort">
    {#each chosen as id (id)}
      <button class="tile" disabled={checked !== null} onclick={() => tap(id)}>
        {#if pinyin}<span class="t-py"><Pinyin n={tiles[id].w.n} /></span>{/if}
        <span class="t-hz" lang="zh-Hans">{tiles[id].w.s}</span>
      </button>
    {/each}
    {#if !chosen.length}<span class="placeholder">Tippe die Wörter in der richtigen Reihenfolge an.</span>{/if}
  </div>

  <div class="bank">
    {#each tiles as t (t.id)}
      <button class="tile" class:used={chosen.includes(t.id)} disabled={chosen.includes(t.id) || checked !== null} onclick={() => tap(t.id)}>
        {#if pinyin}<span class="t-py"><Pinyin n={t.w.n} /></span>{/if}
        <span class="t-hz" lang="zh-Hans">{t.w.s}</span>
      </button>
    {/each}
  </div>
</div>

<div class="dock bottom">
  <div class="dock-inner">
    <button class="btn primary" disabled={!chosen.length || checked !== null} onclick={check}>Prüfen <kbd class="key">↵</kbd></button>
  </div>
</div>

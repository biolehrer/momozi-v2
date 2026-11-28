<script lang="ts">
  // Neuen Satz vorstellen: Zeichen mit Pinyin (immer), Übersetzung, wörtlich, Hinweis. Wörter einzeln antippbar.
  // Ein „Satz“ aus nur einem Wort (你好！) heißt hier Ausdruck.
  import { onMount } from 'svelte'
  import SentenceText from '../SentenceText.svelte'
  import SpeakButton from '../SpeakButton.svelte'
  import { audio, canPlaySentence, isProvisionalSentence, playSentence } from '../../lib/audio.svelte'
  import { course } from '../../lib/course.svelte'
  import { canBuild } from '../../lib/lesson/plan'
  import { app } from '../../lib/state.svelte'

  let { id, onnext }: { id: string; onnext: () => void } = $props()

  const s = $derived(course.data!.sentences.get(id)!)

  onMount(() => {
    if (app.settings.autoplay) playSentence(s)
  })

  function onkeydown(e: KeyboardEvent) {
    if (e.key === 'Enter' && !e.repeat) {
      e.preventDefault()
      onnext()
    }
  }
</script>

<svelte:window {onkeydown} />

<div class="ex">
  <p class="ex-label">{canBuild(s) ? 'Neuer Satz' : 'Neuer Ausdruck'}</p>
  <div class="prompt">
    <SentenceText {s} size="lg" pinyin />
    <SpeakButton onclick={() => playSentence(s)} active={audio.playing === `s:${s.id}`} disabled={!audio.ready || !canPlaySentence(s)} />
    <p class="de-big">{s.de}</p>
    {#if s.lit}<p class="muted">Wörtlich: {s.lit}</p>{/if}
    {#if s.note}<p class="note">{s.note}</p>{/if}
  </div>
  <p class="muted small center">
    Tippe auf ein Wort, um es einzeln zu hören.
    {#if audio.ready && isProvisionalSentence(s)}<br /><span class="badge">Satz vorläufig aus Wort-Aufnahmen zusammengesetzt</span>{/if}
  </p>
</div>

<div class="dock bottom">
  <div class="dock-inner"><button class="btn primary" onclick={onnext}>Weiter <kbd class="key">↵</kbd></button></div>
</div>

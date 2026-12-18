<script lang="ts">
  // Lautsprecher-Taste für ein Wort unter „Zeichen üben“. Die Aussprache kommt nur aus der Audiodatenbank (einheitliche
  // KI-Stimme, lib/audio/audio.svelte.ts), nicht aus der vorläufigen Momozì-Aussprache; Wörter ohne Aufnahme dort (etwa aus
  // dem Wörterbuch) bekommen keine Taste. auto: beim Erscheinen einmal abspielen, wenn in den Optionen erlaubt und im
  // Zahnrad nicht „Gerade nicht hören“ an ist (lib/audio/hearing.svelte.ts).
  import { onMount } from 'svelte'
  import SpeakButton from '../SpeakButton.svelte'
  import { audio, playKey } from '../../lib/audio/audio.svelte'
  import { autoplay } from '../../lib/audio/hearing.svelte'
  import { wordKey, type Word } from '../../lib/types'
  import { hasOwnAudio } from '../../lib/zeichen/speech'

  let { word, auto = false, size = 'md' }: { word: Word; auto?: boolean; size?: 'sm' | 'md' | 'lg' } = $props()

  const key = $derived(wordKey(word))
  const has = $derived(hasOwnAudio(key))

  onMount(() => {
    if (auto && hasOwnAudio(wordKey(word))) return autoplay(() => void playKey(wordKey(word)))
  })
</script>

{#if has}
  <SpeakButton {size} active={audio.playing === key} onclick={() => playKey(key)} />
{/if}

<script lang="ts">
  // Lautsprecher-Taste für ein Wort unter „Zeichen üben“. Die Aussprache kommt nur aus der Audiodatenbank (einheitliche
  // KI-Stimme, lib/audio.svelte.ts), nicht aus der vorläufigen Momozì-Aussprache; Wörter ohne Aufnahme dort (etwa aus
  // dem Wörterbuch) bekommen keine Taste. auto: beim Erscheinen einmal abspielen, wenn in den Optionen erlaubt.
  import { onMount } from 'svelte'
  import SpeakButton from '../SpeakButton.svelte'
  import { audio, playKey } from '../../lib/audio.svelte'
  import { app } from '../../lib/state.svelte'
  import { wordKey, type Word } from '../../lib/types'
  import { hasOwnAudio } from '../../lib/zeichen/speech'

  let { word, auto = false, size = 'md' }: { word: Word; auto?: boolean; size?: 'sm' | 'md' | 'lg' } = $props()

  const key = $derived(wordKey(word))
  const has = $derived(hasOwnAudio(key))

  onMount(() => {
    if (auto && app.settings.autoplay && hasOwnAudio(wordKey(word))) void playKey(wordKey(word))
  })
</script>

{#if has}
  <SpeakButton {size} active={audio.playing === key} onclick={() => playKey(key)} />
{/if}

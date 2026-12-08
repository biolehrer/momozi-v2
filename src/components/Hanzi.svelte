<script lang="ts">
  // Schriftzeichen eines Wortes; mit der Einstellung „Töne farbig“ jedes Zeichen in der Farbe seines Tons
  // (lib/tones/tone-colors.ts). n: das Pinyin, das an derselben Stelle steht. color={false}: ungefärbt, etwa solange eine
  // Bewertung die Zeichen in ihren eigenen Farben zeigt oder ein Baustein schon benutzt ist.
  import { app } from '../lib/state.svelte'
  import { coloredChars, toneClass } from '../lib/tones/tone-colors'

  let { s, n, color = true }: { s: string; n: string; color?: boolean } = $props()

  const chars = $derived(color && app.settings.toneColors ? coloredChars(s, n) : null)
</script>

{#if chars}{#each chars as c, i (i)}<span class={toneClass(c.tone)}>{c.ch}</span>{/each}{:else}{s}{/if}

<script lang="ts">
  // Zeichen ergänzen: ein bekanntes Wort mit Pinyin und Bedeutung, ein Zeichen darin nur halb (HalfGlyph), darunter
  // Bausteine zur Wahl. Antippen prüft sofort, Tasten 1–4 wählen. Nach der Antwort zeichnet sich der fehlende Baustein
  // ein, und jede Kachel zeigt die Bedeutung ihres Bausteins.
  import Pinyin from '../Pinyin.svelte'
  import SpeakButton from '../SpeakButton.svelte'
  import OptionMark from './OptionMark.svelte'
  import BausteinGlyph from '../zeichen/BausteinGlyph.svelte'
  import HalfGlyph from '../zeichen/HalfGlyph.svelte'
  import { audio, hasWordAudio, playKey } from '../../lib/audio/audio.svelte'
  import { answerCue } from '../../lib/cues'
  import { course } from '../../lib/course.svelte'
  import type { Exercise } from '../../lib/lesson/exercises'

  type Complete = Extract<Exercise, { kind: 'complete' }>
  let { ex, onresult }: { ex: Complete; onresult?: (correct: boolean, chosen: string) => void } = $props()

  const data = course.data!
  const w = $derived(data.words.get(ex.key)!)
  const chars = $derived([...w.s])
  let chosen = $state<string | null>(null)
  const solved = $derived(!!chosen)

  function choose(p: string) {
    if (chosen) return
    chosen = p
    answerCue(p === ex.part)
    onresult?.(p === ex.part, p)
  }

  function onkeydown(e: KeyboardEvent) {
    const n = Number(e.key)
    if (!solved && n >= 1 && n <= ex.options.length) choose(ex.options[n - 1].part)
  }
</script>

<svelte:window {onkeydown} />

<div class="ex thumb sheet-room">
  <div class="ex-side">
    <p class="ex-label">Welcher Baustein fehlt?</p>
    <div class="prompt">
      <div class="py-big"><Pinyin tip s={w.s} n={w.n} /></div>
      <div class="word" lang="zh-Hans">
        {#each chars as c, i (i)}
          {#if i === ex.at}
            <span class="cell box"><HalfGlyph char={c} hide={ex.hide} filled={solved} tone={chosen === ex.part ? 'good' : 'bad'} /></span>
          {:else}
            <span class="cell"><HalfGlyph char={c} frame={false} /></span>
          {/if}
        {/each}
      </div>
      <p class="de">{w.m}</p>
      <SpeakButton size="sm" onclick={() => playKey(ex.key)} active={audio.playing === ex.key} disabled={!audio.ready || !hasWordAudio(ex.key)} />
    </div>
  </div>
  <div class="ex-stage">
    <div class="options parts">
      {#each ex.options as o, i (o.part)}
        <button
          class="option"
          class:good={solved && o.part === ex.part}
          class:bad={solved && chosen === o.part && o.part !== ex.part}
          class:dim={solved && o.part !== ex.part && chosen !== o.part}
          class:picked={solved && chosen === o.part}
          disabled={solved}
          aria-label="Baustein {o.part}"
          onclick={() => choose(o.part)}
        >
          <kbd class="key">{i + 1}</kbd>
          <span class="glyph"><BausteinGlyph part={o.part} /></span>
          <span class="meaning" class:shown={solved}>{o.de}</span>
          <OptionMark mark={!solved ? null : o.part === ex.part ? 'good' : chosen === o.part ? 'bad' : null} />
        </button>
      {/each}
    </div>
  </div>
</div>

<style>
  .word {
    display: flex;
    align-items: center;
    gap: 6px;
    margin-top: 2px;
  }
  .cell {
    width: 92px;
    height: 92px;
    display: grid;
    place-items: center;
  }
  .de {
    margin: 6px 0 0;
    font-size: 1.2rem;
    font-weight: 650;
    text-align: center;
  }
  /* Bausteine als Kacheln zu zweit nebeneinander, wie Antworten in Zeichen (.options.zh in app.css) */
  .options.parts {
    grid-template-columns: repeat(2, minmax(0, 1fr));
  }
  .parts .option {
    flex-direction: column;
    justify-content: center;
    text-align: center;
    gap: 4px;
    min-height: 92px;
  }
  .glyph {
    font-size: 2.6rem;
    line-height: 1;
    color: var(--ink);
  }
  .meaning {
    font-size: 0.85rem;
    font-weight: 500;
    color: var(--muted);
    visibility: hidden;
  }
  .meaning.shown {
    visibility: visible;
  }
</style>

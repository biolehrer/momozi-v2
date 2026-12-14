<script lang="ts">
  // Gegenüberstellung, „Welcher Satz passt?“ (lib/lesson/contrast.ts): Oben die Lage auf Deutsch, darunter zwei oder
  // drei fast gleiche Sätze. Alle sind richtiges Chinesisch, nur einer passt zur Lage; deshalb steht hier kein „Fehler
  // finden“, und die Sätze sind nicht markiert: Man soll sie ganz lesen. Antippen prüft sofort, Tasten 1–3 wählen.
  // Antippen eines Wortes spielt es (wie überall), der Lautsprecher neben einem Satz den ganzen Satz. Die Rückmeldung
  // (views/Lesson.svelte) sagt, warum der passende passt, und bei einem Fehler, was der gewählte Satz bedeutet.
  import SentenceText from '../SentenceText.svelte'
  import SpeakButton from '../SpeakButton.svelte'
  import OptionMark from './OptionMark.svelte'
  import { audio, canPlaySentence, playSentence } from '../../lib/audio/audio.svelte'
  import { course } from '../../lib/course.svelte'
  import { answerCue } from '../../lib/cues'
  import type { Fits } from '../../lib/lesson/contrast'
  import type { PinyinShow } from '../../lib/pinyin/pinyin-mode'

  let { ex, pinyin, onresult }: { ex: Fits; pinyin: PinyinShow; onresult?: (correct: boolean, chosen: string) => void } = $props()

  const data = course.data!
  const task = $derived(data.grammar.get(ex.card)?.contrast?.choose[ex.index])
  let chosen = $state<string | null>(null)
  const solved = $derived(!!chosen)

  function choose(id: string) {
    if (chosen) return
    chosen = id
    answerCue(id === ex.id)
    onresult?.(id === ex.id, id)
  }

  function onkeydown(e: KeyboardEvent) {
    const n = Number(e.key)
    if (!solved && n >= 1 && n <= ex.options.length) choose(ex.options[n - 1])
  }
</script>

<svelte:window {onkeydown} />

{#if task}
  <div class="ex thumb sheet-room" style:--sheet-room="150px">
    <div class="ex-side">
      <p class="ex-label">Welcher Satz passt?</p>
      <p class="situation">{task.situation}</p>
    </div>
    <div class="ex-stage">
      <div class="options one fits">
        {#each ex.options as id, i (id)}
          {@const s = data.sentences.get(id)!}
          <div class="fit-row">
            <button
              class="option"
              class:good={solved && id === ex.id}
              class:bad={solved && chosen === id && id !== ex.id}
              class:dim={solved && id !== ex.id && chosen !== id}
              class:picked={solved && chosen === id}
              disabled={solved}
              onclick={() => choose(id)}
            >
              <kbd class="key">{i + 1}</kbd>
              <span class="fit-zh"><SentenceText {s} size="sm" {pinyin} tappable={false} /></span>
              <OptionMark mark={!solved ? null : id === ex.id ? 'good' : chosen === id ? 'bad' : null} />
            </button>
            <SpeakButton size="sm" label="Satz anhören" onclick={() => playSentence(s)} active={audio.playing === `s:${s.id}`} disabled={!audio.ready || !canPlaySentence(s)} />
          </div>
        {/each}
      </div>
    </div>
  </div>
{/if}

<style>
  /* die Lage: deutlich als Aufgabe abgesetzt, nicht als Antwort */
  .situation {
    margin: 0;
    padding: 12px 14px;
    border-radius: 14px;
    background: var(--surface-2);
    border-left: 4px solid var(--accent);
    font-size: 1.1rem;
    font-weight: 600;
    line-height: 1.45;
    text-wrap: pretty;
  }
  .fit-row {
    display: flex;
    align-items: center;
    gap: 8px;
  }
  /* Platz für Häkchen oder Kreuz von Anfang an frei: Nach der Antwort bricht der Satz nicht neu um */
  .fit-row .option {
    flex: 1;
    min-width: 0;
    position: relative;
    padding-right: 40px;
  }
  .fit-row .option :global(.opt-mark) {
    position: absolute;
    right: 10px;
    top: 50%;
    translate: 0 -50%;
  }
  .fit-zh {
    flex: 1;
    min-width: 0;
  }
  .fit-zh :global(.sentence) {
    justify-content: flex-start;
  }
</style>

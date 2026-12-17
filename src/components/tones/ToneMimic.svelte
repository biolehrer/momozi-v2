<script lang="ts">
  // Selbst nachsprechen in einer Etappe unter „Töne“ (Etappe mit `speak`, Wörter aus lib/tones/tone-stages.ts → speakWords,
  // nur mit Aufnahmen, die der Ton-Check sicher erkennt; `main`: Wort spielt in der Hauptstimme, weil nur deren
  // Aufnahme geprüft ist): ein Einsilber, anhören, sprechen, und die eigene Tonkurve legt sich über die richtige (PitchChart, wie bei den
  // Sprechübungen der Lektionen). Anders als dort steht die Soll-Kurve hier von Anfang an da, denn um die Kurve geht es
  // in dieser Etappe. Geprüft wird nur der Ton (lib/speech/word-check.ts, ohne Lautvergleich), auf dem Gerät, ohne KI;
  // die Aufnahme bleibt im Arbeitsspeicher. Nichts zählt als Fehler und nichts wird gespeichert: ein freiwilliger Teil
  // der Etappe, bewusst kein eigener Bereich „Sprechen“.
  import { onDestroy } from 'svelte'
  import Hanzi from '../Hanzi.svelte'
  import Icon from '../Icon.svelte'
  import Pinyin from '../Pinyin.svelte'
  import SpeakButton from '../SpeakButton.svelte'
  import PitchChart from '../speech/PitchChart.svelte'
  import { audio, playKey } from '../../lib/audio/audio.svelte'
  import { course } from '../../lib/course.svelte'
  import { shortMeaning } from '../../lib/lesson/distractors'
  import { toneLine } from '../../lib/speech/feedback'
  import { mic, micSupported, record, releaseAudio, stopRecording } from '../../lib/speech/mic.svelte'
  import { targetCurve, type Tone } from '../../lib/speech/tone-check'
  import { checkWord, tonesOfKey, type SyllableVerdict } from '../../lib/speech/word-check'

  let { words, main }: { words: string[]; main: ReadonlyMap<string, boolean> } = $props()

  const supported = micSupported()
  let index = $state(0)
  const key = $derived(words[index % words.length])
  const w = $derived(course.data?.words.get(key))
  const tone = $derived(tonesOfKey(key)[0] as Tone)
  /** letzte bewertete Silbe des aktuellen Worts */
  let heard = $state.raw<SyllableVerdict | null>(null)
  let missed = $state<'silent' | 'short' | null>(null)
  const listening = $derived(mic.phase !== 'idle')
  const line = $derived(heard ? (heard.ok ? `Gut getroffen: ${tone}. Ton` : toneLine(heard)) : null)
  const chart = $derived([{ target: targetCurve(tone, 'alone', 20), tone, own: heard?.contour, ok: heard?.ok }])

  function next() {
    if (listening) stopRecording()
    heard = null
    missed = null
    index = (index + 1) % words.length
  }

  async function onMic() {
    if (listening) return stopRecording()
    missed = null
    const take = await record({ silence: 0.6, max: 3, timeout: 6 })
    if (!take) {
      if (!mic.error) missed = 'silent'
      return
    }
    const c = checkWord(take.samples, take.sampleRate, key)
    if (c.status === 'silent' || c.status === 'short') missed = c.status
    else if (c.status === 'ok') heard = c.syllables[0] ?? null
  }

  onDestroy(() => {
    if (mic.phase !== 'idle') stopRecording()
    releaseAudio()
  })
</script>

{#if supported && w && words.length}
  <section class="card mimic">
    <h2>Selbst sprechen</h2>
    <p class="muted small lead">Hör zu und sprich nach. Deine Stimme zeichnet sich als dunkle Linie über die richtige Kurve.</p>

    <div class="row">
      <div class="word">
        <span class="py"><Pinyin tip s={w.s} n={w.n} /></span>
        <span class="hz" lang="zh-Hans"><Hanzi s={w.s} n={w.n} /></span>
        <span class="muted small">{shortMeaning(w.m)}</span>
      </div>
      <div class="chart">
        <PitchChart syllables={chart} />
        <p class="legend small muted">
          <span class="swatch target" style:--c="var(--tone{tone})"></span>{tone}. Ton
          <span class="swatch own" class:bad={heard?.ok === false}></span>du
        </p>
      </div>
    </div>

    <p class="status" class:idle={!listening && !mic.error && !missed && !line} class:good={heard?.ok} class:bad={heard?.ok === false} role="status">
      {#if mic.phase === 'starting'}
        Mikrofon wird geöffnet …
      {:else if mic.phase === 'listening'}
        {mic.heard ? 'Ich höre dich …' : 'Sprich jetzt.'}
      {:else if mic.error}
        {mic.error === 'denied' ? 'Das Mikrofon ist hier gesperrt.' : mic.error === 'nodevice' ? 'Kein Mikrofon gefunden.' : 'Das Mikrofon ließ sich nicht öffnen.'}
      {:else if missed}
        {missed === 'silent' ? 'Nichts gehört. Noch einmal?' : 'Zu kurz. Sprich etwas gedehnter.'}
      {:else if line}
        {line}
      {:else}
        Die Aufnahme bleibt auf deinem Gerät.
      {/if}
    </p>

    <div class="controls">
      <SpeakButton onclick={() => playKey(key, !!main.get(key))} active={audio.playing === key} disabled={!audio.ready || listening} label="Anhören" />
      <button class="mic" class:recording={listening} style:--level={mic.level} onclick={onMic} aria-label={listening ? 'Aufnahme beenden' : heard ? 'Noch einmal sprechen' : 'Sprechen'}>
        <Icon name={listening ? 'stop' : 'mic'} size={28} />
      </button>
      <button class="btn next" onclick={next} disabled={words.length < 2}>Nächstes <Icon name="next" size={18} /></button>
    </div>
  </section>
{/if}

<style>
  .mimic {
    display: flex;
    flex-direction: column;
    gap: 10px;
    padding: 16px;
  }
  h2 {
    margin: 0;
    font-size: 1.05rem;
  }
  .lead {
    margin: 0;
  }
  .row {
    display: flex;
    align-items: center;
    gap: 14px;
  }
  .word {
    flex: none;
    width: 84px;
    display: flex;
    flex-direction: column;
    align-items: center;
    gap: 2px;
    text-align: center;
  }
  .py {
    font-size: 1.05rem;
    font-weight: 600;
  }
  .hz {
    font-family: var(--font-zh);
    font-size: 2.8rem;
    line-height: 1.1;
  }
  .chart {
    flex: 1;
    min-width: 0;
  }
  .legend {
    display: flex;
    align-items: center;
    justify-content: center;
    gap: 10px;
    margin: 6px 0 0;
  }
  .swatch {
    display: inline-block;
    width: 18px;
    border-radius: 3px;
    margin-right: -4px;
  }
  .swatch.target {
    height: 10px;
    border-radius: 5px;
    background: var(--c);
    opacity: 0.35;
  }
  .swatch.own {
    height: 3px;
    background: var(--ink);
  }
  .swatch.own.bad {
    background: var(--bad);
  }
  .status {
    margin: 0;
    min-height: 1.4em;
    text-align: center;
    font-weight: 650;
    color: var(--muted);
  }
  .status.idle {
    font-size: 0.85rem;
    font-weight: 500;
  }
  .status.good {
    color: var(--good);
  }
  .status.bad {
    color: var(--bad);
  }
  .controls {
    display: grid;
    grid-template-columns: 1fr auto 1fr;
    align-items: center;
    justify-items: center;
    gap: 12px;
  }
  .controls > :first-child {
    justify-self: end;
  }
  .next {
    justify-self: start;
    display: inline-flex;
    align-items: center;
    gap: 4px;
  }
  .mic {
    width: 68px;
    height: 68px;
    border-radius: 50%;
    border: none;
    background: var(--accent);
    color: var(--accent-ink);
    display: inline-flex;
    align-items: center;
    justify-content: center;
    cursor: pointer;
    transition: transform var(--dur-release) var(--spring-snappy);
  }
  .mic:global(.pressed) {
    transform: scale(0.94);
  }
  /* Pegel als Ring um die Aufnahmetaste */
  .mic.recording {
    box-shadow: 0 0 0 calc(4px + var(--level, 0) * 16px) var(--accent-soft);
    transition: box-shadow 0.08s linear;
  }
</style>

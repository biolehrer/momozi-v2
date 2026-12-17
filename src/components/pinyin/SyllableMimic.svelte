<script lang="ts">
  // Selbst nachsprechen in einer Etappe unter „Pinyin üben“ (views/pinyin/PinyinStage.svelte): je Laut eine Silbe
  // (lib/pinyin/pinyin-course.ts, mimicSyllables), anhören, sprechen, und gleich danach erklingen Vorlage und eigene Aufnahme
  // hintereinander, gleich laut und ohne Stille davor (lib/speech/trial.ts, clipAndGain). Die App urteilt hier nicht:
  // Die Lautprüfung ohne KI trennt gerade die Paare dieses Pfads (z/zh, j/q) zu unsicher, und ein falsches Lob wäre
  // schlimmer als keins. Selbst hören und vergleichen hilft trotzdem. Die Aufnahme bleibt im Arbeitsspeicher, nichts
  // zählt und nichts wird gespeichert.
  import { onDestroy } from 'svelte'
  import Icon from '../Icon.svelte'
  import SpeakButton from '../SpeakButton.svelte'
  import { syllableAudioUrl } from '../../lib/audio/audio.svelte'
  import { markSyllable, splitSyllableKey } from '../../lib/pinyin/pinyin-table'
  import { mic, micSupported, loadBuffer, playClips, record, releaseAudio, stopPlayback, stopRecording, toBuffer, type Clip } from '../../lib/speech/mic.svelte'
  import { trackPitch } from '../../lib/speech/pitch'
  import { clipAndGain } from '../../lib/speech/trial'

  let {
    items,
    heading = true,
  }: {
    items: readonly { sound: string; key: string }[]
    /** eigene Überschrift „Selbst sprechen“ (aus, wenn eine aufklappbare Zeile sie schon trägt) */
    heading?: boolean
  } = $props()

  const supported = micSupported()
  let index = $state(0)
  const item = $derived(items[index % Math.max(1, items.length)])
  const label = $derived.by(() => {
    const p = item && splitSyllableKey(item.key)
    return p ? markSyllable(p.syllable, p.tone) : (item?.key ?? '')
  })
  let ref = $state.raw<Clip | null>(null)
  let own = $state.raw<Clip | null>(null)
  let missed = $state(false)
  const listening = $derived(mic.phase !== 'idle')

  /** Ausschnitt mit Sprache und passende Lautstärke, damit Vorlage und Aufnahme gleich klingen */
  function toClip(buffer: AudioBuffer): Clip {
    const samples = buffer.getChannelData(0)
    const { clip, gain } = clipAndGain(samples, buffer.sampleRate, trackPitch(samples, buffer.sampleRate))
    return { buffer, from: clip[0], to: clip[1], gain }
  }

  const key = $derived(item?.key)
  $effect(() => {
    const url = key && syllableAudioUrl(key)
    ref = null
    own = null
    missed = false
    if (!url) return
    let alive = true
    loadBuffer(url).then(
      (b) => alive && (ref = toClip(b)),
      () => {},
    )
    return () => {
      alive = false
    }
  })

  function listen() {
    if (ref) void playClips('ref', [ref])
  }
  function compare() {
    if (ref && own) void playClips('both', [ref, own], 0.45)
  }
  function playOwn() {
    if (own) void playClips('own', [own])
  }

  async function onMic() {
    if (listening) return stopRecording()
    stopPlayback()
    missed = false
    const forKey = item?.key
    const take = await record({ silence: 0.6, max: 3, timeout: 6 })
    if (forKey !== item?.key) return
    if (!take) {
      if (!mic.error) missed = true
      return
    }
    own = toClip(toBuffer(take))
    compare()
  }

  function next() {
    if (listening) stopRecording()
    stopPlayback()
    index = (index + 1) % items.length
  }

  onDestroy(() => {
    if (mic.phase !== 'idle') stopRecording()
    stopPlayback()
    releaseAudio()
  })
</script>

{#if supported && item}
  <section class="mimic">
    {#if heading}<h2>Selbst sprechen</h2>{/if}
    <p class="muted small lead">Hör zu und sprich nach. Danach hörst du die Vorlage und dich direkt hintereinander.</p>

    <div class="syllable">
      <span class="py">{label}</span>
      <span class="focus small">Achte auf <strong>{item.sound}</strong></span>
    </div>

    <p class="status" class:idle={!listening && !mic.error && !missed && !own} role="status">
      {#if mic.phase === 'starting'}
        Mikrofon wird geöffnet …
      {:else if mic.phase === 'listening'}
        {mic.heard ? 'Ich höre dich …' : 'Sprich jetzt.'}
      {:else if mic.error}
        {mic.error === 'denied' ? 'Das Mikrofon ist hier gesperrt.' : mic.error === 'nodevice' ? 'Kein Mikrofon gefunden.' : 'Das Mikrofon ließ sich nicht öffnen.'}
      {:else if missed}
        Nichts gehört. Noch einmal?
      {:else if own}
        Klingt {item.sound} bei dir wie in der Vorlage?
      {:else}
        Die App bewertet hier nichts. Die Aufnahme bleibt auf deinem Gerät.
      {/if}
    </p>

    <div class="controls">
      <SpeakButton onclick={listen} active={mic.playing === 'ref'} disabled={!ref || listening} label="Anhören" />
      <button class="mic" class:recording={listening} style:--level={mic.level} onclick={onMic} aria-label={listening ? 'Aufnahme beenden' : own ? 'Noch einmal sprechen' : 'Sprechen'}>
        <Icon name={listening ? 'stop' : 'mic'} size={28} />
      </button>
      <button class="btn next" onclick={next} disabled={items.length < 2}>Nächste <Icon name="next" size={18} /></button>
    </div>

    {#if own}
      <div class="replay">
        <button class="btn small-btn" class:active={mic.playing === 'both'} onclick={compare} disabled={listening}>
          <Icon name="speaker" size={16} /> Vorlage und du
        </button>
        <button class="btn small-btn" class:active={mic.playing === 'own'} onclick={playOwn} disabled={listening}>
          <Icon name="speaker" size={16} /> Nur du
        </button>
      </div>
    {/if}
  </section>
{/if}

<style>
  .mimic {
    display: flex;
    flex-direction: column;
    gap: 10px;
    margin-top: 18px;
    padding: 16px;
    border-radius: 16px;
    background: var(--surface);
    border: 1px solid var(--line);
  }
  h2 {
    margin: 0;
    font-size: 1.05rem;
  }
  .lead {
    margin: 0;
  }
  .syllable {
    display: flex;
    flex-direction: column;
    align-items: center;
    gap: 2px;
    padding: 4px 0;
  }
  .py {
    font-size: 2.4rem;
    font-weight: 700;
    line-height: 1.15;
  }
  .focus {
    color: var(--muted);
  }
  .focus strong {
    color: var(--accent);
  }
  .status {
    margin: 0;
    min-height: 1.4em;
    text-align: center;
    font-weight: 650;
    color: var(--ink);
  }
  .status.idle {
    font-size: 0.85rem;
    font-weight: 500;
    color: var(--muted);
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
  .replay {
    display: flex;
    justify-content: center;
    gap: 10px;
    flex-wrap: wrap;
  }
  .small-btn {
    display: inline-flex;
    align-items: center;
    gap: 6px;
    min-height: 40px;
    padding: 6px 14px;
    font-size: 0.92rem;
  }
  .small-btn.active {
    border-color: var(--accent);
    color: var(--accent);
  }
</style>

<script lang="ts">
  // Sprechübung in der Lektion (lib/lesson/speak.ts): ein Wort hören und nachsprechen. Die App prüft auf dem Gerät Ton,
  // groben Laut und Hauch (lib/speech/word-check.ts, nachsichtiges Urteil lessonOk: bei Zweisilbern zählt nur die
  // erste Silbe). Nichts davon zählt als Fehler. Unten links „Gerade nicht“ (blendet Sprechübungen eine Weile aus),
  // rechts „Weiter“: erst aktiv, wenn das Wort passte (grün mit Häkchen), nach dem zweiten Fehlversuch zurückhaltend
  // grau als „Trotzdem weiter“, damit Weitergehen nicht wie ein Erfolg aussieht. Die Rückmeldung ist eine kurze
  // Zeile; war der Ton falsch, zeigt die Tonhöhen-Grafik die eigene Kurve über der Soll-Kurve. Die Aufnahme bleibt im
  // Arbeitsspeicher.
  // Pinyin nach der Pinyin-Stufe wie bei den Wortabfragen, nach dem ersten Versuch immer.
  import { onDestroy, onMount } from 'svelte'
  import Hanzi from '../Hanzi.svelte'
  import Icon from '../Icon.svelte'
  import Pinyin from '../Pinyin.svelte'
  import SpeakButton from '../SpeakButton.svelte'
  import PitchChart, { type ChartSyllable } from '../speech/PitchChart.svelte'
  import { audio, hasWordAudio, playKey, wordAudioUrl } from '../../lib/audio.svelte'
  import { course } from '../../lib/course.svelte'
  import { shortMeaning } from '../../lib/lesson/distractors'
  import { SPEAK_PAUSE_MINUTES, SPEAK_TRIES } from '../../lib/lesson/speak'
  import { Peek } from '../../lib/peek.svelte'
  import { showsPinyin, type PinyinShow } from '../../lib/pinyin-mode'
  import { soundLine, toneLine } from '../../lib/speech/feedback'
  import { loadBuffer, mic, record, releaseAudio, stopRecording } from '../../lib/speech/mic.svelte'
  import { soundFeatures, type Features, type Template } from '../../lib/speech/sound'
  import { loadTemplates } from '../../lib/speech/templates'
  import { targetCurve, type Tone } from '../../lib/speech/tone-check'
  import { checkWord, lessonOk, tonesOfKey, type WordCheck } from '../../lib/speech/word-check'
  import { app } from '../../lib/state.svelte'
  import { coloredChars, toneClass } from '../../lib/tone-colors'

  let { key, pinyin, onnext, onpause }: { key: string; pinyin: PinyinShow; onnext: () => void; onpause: () => void } = $props()

  const data = course.data!
  const w = $derived(data.words.get(key)!)
  const chars = $derived([...w.s])
  /** Tonfarben der Zeichen („Töne farbig“), bis ein Versuch bewertet ist; danach zeigen sie die Bewertung */
  const charTones = $derived(app.settings.toneColors ? (coloredChars(w.s, w.n)?.map((c) => c.tone) ?? []) : [])
  const tones = $derived(tonesOfKey(key))
  const oneSyllable = $derived(tones.length === 1)

  /** Klangbild der Vorlage für den Lautvergleich (nur Einsilber) */
  let reference: Features | null = null
  let check = $state.raw<WordCheck | null>(null)
  /** bewertete Versuche */
  let tries = $state(0)
  /** letzter Versuch ohne Urteil: nichts gehört oder zu kurz */
  let missed = $state<'silent' | 'short' | null>(null)

  const own = $derived(showsPinyin(pinyin, key))
  const peek = new Peek()

  const ok = $derived(!!check && lessonOk(check))
  const finished = $derived(ok || tries >= SPEAK_TRIES)
  const listening = $derived(mic.phase !== 'idle')
  /** kurze Rückmeldung: Ton der ersten Silbe, Laut */
  const lines = $derived(check && check.status === 'ok' ? [toneLine(check.syllables[0]), soundLine(check)].filter((l): l is string => !!l) : [])
  const soundWrong = $derived(!!check && !!soundLine(check))
  /** Ton der ersten Silbe falsch: Grafik zeigen */
  const toneWrong = $derived(check?.status === 'ok' && check.syllables[0]?.ok === false)

  // Soll und Ist für die Grafik; bei Zweisilbern ist nur die erste Silbe rot markierbar (nur sie zählt)
  const chart = $derived.by((): ChartSyllable[] => {
    if (!check || check.status !== 'ok') return []
    const c = check
    return tones.map((t, i) => ({
      target: targetCurve(t, tones.length === 1 ? 'alone' : i === 0 ? 'first' : 'last', 20, i > 0 && tones[i - 1] !== 5 ? (tones[i - 1] as Tone) : undefined),
      tone: t,
      own: c.syllables[i]?.contour,
      ok: i === 0 ? c.syllables[0]?.ok : undefined,
    }))
  })

  onMount(() => {
    if (app.settings.autoplay) playKey(key)
    if (!oneSyllable) return
    void loadTemplates().catch(() => {})
    const url = wordAudioUrl(key)
    if (url)
      loadBuffer(url).then(
        (b) => (reference = soundFeatures(b.getChannelData(0), b.sampleRate)),
        () => {},
      )
  })

  onDestroy(() => {
    peek.clear()
    if (mic.phase !== 'idle') stopRecording()
    releaseAudio()
  })

  async function onMic() {
    if (listening) {
      stopRecording()
      return
    }
    if (finished) return
    missed = null
    const take = await record({ silence: 0.6, max: 4, timeout: 6 })
    if (!take) {
      if (!mic.error) missed = 'silent'
      return
    }
    let templates: Template[] | undefined
    if (oneSyllable) {
      try {
        templates = await loadTemplates()
      } catch {
        templates = undefined
      }
    }
    const c = checkWord(take.samples, take.sampleRate, key, { templates, reference })
    if (c.status === 'silent' || c.status === 'short') {
      missed = c.status
      return
    }
    check = c
    tries++
  }

  /** Farbe eines Zeichens: die erste Silbe zählt (Ton, Laut, Hauch), die zweite nur, wenn sie passt */
  function charState(i: number): 'good' | 'bad' | null {
    if (!check || check.status !== 'ok') return null
    const s = check.syllables[i]
    if (i === 0) return s?.ok === false || soundWrong ? 'bad' : s?.ok ? 'good' : null
    return s?.ok ? 'good' : null
  }

  function onkeydown(e: KeyboardEvent) {
    if (e.key === 'Enter' && !e.repeat && finished) {
      e.preventDefault()
      onnext()
    }
  }
</script>

<svelte:window {onkeydown} />

<!-- mit Grafik etwas enger, damit alles ohne Scrollen auf einen Handy-Bildschirm passt -->
<div class="ex" class:tight={!ok && toneWrong}>
  <p class="ex-label">Sprich nach</p>
  <div class="prompt">
    {#if own || check}
      <div class="py-big"><Pinyin n={w.n} /></div>
      <div class="hz-big" lang="zh-Hans">
        {#each chars as ch, i (i)}<span
            class={check ? undefined : toneClass(charTones[i])}
            class:good={charState(i) === 'good'}
            class:bad={charState(i) === 'bad'}>{ch}</span
          >{/each}
      </div>
    {:else}
      <!-- ohne Pinyin: Antippen zeigt es kurz; der Platz bleibt, damit nichts springt -->
      <button class="peek-word" aria-label="{w.s}: Pinyin kurz zeigen" onclick={() => peek.show(key)}>
        <span class="py-big" class:peeked={peek.has(key)}><Pinyin n={w.n} /></span>
        <span class="hz-big" lang="zh-Hans"><Hanzi s={w.s} n={w.n} /></span>
      </button>
    {/if}
    <p class="muted meaning">{shortMeaning(w.m)}</p>
  </div>

  <div class="controls">
    <SpeakButton onclick={() => playKey(key)} active={audio.playing === key} disabled={!audio.ready || !hasWordAudio(key) || listening} label="Vorlage anhören" />
    <button
      class="mic"
      class:recording={listening}
      style:--level={mic.level}
      disabled={finished}
      onclick={onMic}
      aria-label={listening ? 'Aufnahme beenden' : tries ? 'Noch einmal sprechen' : 'Sprechen'}
    >
      <Icon name={listening ? 'stop' : 'mic'} size={34} />
    </button>
  </div>

  <div class="result">
    {#if mic.phase === 'starting'}
      <p class="status small" role="status">Mikrofon wird geöffnet …</p>
    {:else if mic.phase === 'listening'}
      <p class="status small" role="status">{mic.heard ? 'Ich höre dich …' : 'Sprich jetzt.'}</p>
    {:else if mic.error}
      <p class="status small" role="status">
        {mic.error === 'denied' ? 'Das Mikrofon ist hier gesperrt.' : mic.error === 'nodevice' ? 'Kein Mikrofon gefunden.' : 'Das Mikrofon ließ sich nicht öffnen.'}
      </p>
    {:else if missed}
      <p class="status small" role="status">{missed === 'silent' ? 'Nichts gehört. Noch einmal?' : 'Zu kurz. Sprich das Wort etwas gedehnter.'}</p>
    {:else if check && check.status === 'ok'}
      <p class="verdict" class:good={ok} role="status">
        <Icon name={ok ? 'check' : 'close'} size={18} stroke={3} />
        <span>{ok ? 'Gut gesprochen!' : lines.join(' · ')}</span>
      </p>
      {#if !ok && toneWrong}
        <div class="chart">
          <PitchChart syllables={chart} />
          <p class="legend small muted"><span class="swatch target"></span>so soll es klingen <span class="swatch own"></span>du</p>
        </div>
      {/if}
    {:else}
      <p class="status small">Tippe aufs Mikrofon und sprich nach.</p>
    {/if}
  </div>
</div>

<div class="dock bottom">
  <div class="dock-inner">
    <button class="btn later" disabled={listening} onclick={onpause} aria-label="Gerade nicht sprechen: Sprechübungen {SPEAK_PAUSE_MINUTES} Minuten pausieren">
      <span class="later-text">Gerade nicht<span class="sub">{SPEAK_PAUSE_MINUTES} Min. Pause</span></span>
    </button>
    <!-- geschafft: kräftig mit Häkchen; nach zwei Fehlversuchen: grau „Trotzdem weiter“, damit Weitergehen nicht nach
         Erfolg aussieht; vorher ohne Funktion -->
    {#if finished && ok}
      <button class="btn good" onclick={onnext}><Icon name="check" size={20} stroke={3} /> Weiter <kbd class="key">↵</kbd></button>
    {:else if finished}
      <button class="btn later" onclick={onnext}>Trotzdem weiter <kbd class="key">↵</kbd></button>
    {:else}
      <button class="btn" disabled>Weiter</button>
    {/if}
  </div>
</div>

<style>
  .controls {
    display: flex;
    justify-content: center;
    align-items: center;
    gap: 22px;
    margin-top: 8px;
  }
  .mic {
    width: 88px;
    height: 88px;
    border-radius: 50%;
    border: none;
    background: var(--accent);
    color: var(--accent-ink);
    display: inline-flex;
    align-items: center;
    justify-content: center;
    cursor: pointer;
    transition:
      transform 0.08s,
      opacity 0.15s;
  }
  .mic:active {
    transform: scale(0.94);
  }
  .mic:disabled {
    opacity: 0.35;
    cursor: default;
  }
  /* Pegel als Ring um die Aufnahmetaste */
  .mic.recording {
    box-shadow: 0 0 0 calc(4px + var(--level, 0) * 18px) var(--accent-soft);
    transition: box-shadow 0.08s linear;
  }
  .tight .prompt {
    gap: 4px;
    padding-top: 2px;
  }
  .tight .hz-big {
    font-size: 2.8rem;
  }
  .tight .meaning {
    display: none;
  }
  .tight .mic {
    width: 68px;
    height: 68px;
  }
  .tight .controls {
    margin-top: 4px;
  }
  .tight .result {
    margin-top: 8px;
    gap: 6px;
  }
  .result {
    margin-top: 12px;
    display: flex;
    flex-direction: column;
    align-items: center;
    gap: 8px;
    text-align: center;
  }
  .status {
    margin: 0;
    color: var(--muted);
  }
  .hz-big .good {
    color: var(--good);
  }
  .hz-big .bad {
    color: var(--bad);
  }
  .verdict {
    margin: 0;
    display: inline-flex;
    align-items: center;
    gap: 8px;
    padding: 8px 14px;
    border-radius: 999px;
    background: var(--bad-soft);
    color: var(--bad);
    font-weight: 700;
    text-wrap: balance;
  }
  .verdict.good {
    background: var(--good-soft);
    color: var(--good);
  }
  .chart {
    width: 100%;
    max-width: 270px;
  }
  .legend {
    margin: 2px 0 0;
    display: flex;
    gap: 6px 10px;
    align-items: center;
    justify-content: center;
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
    background: var(--muted);
    opacity: 0.3;
  }
  .swatch.own {
    height: 3px;
    background: var(--ink);
  }
  /* „Gerade nicht“: zurückhaltend grau, zweizeilig */
  .btn.later {
    background: var(--surface-2);
    border-color: transparent;
    color: var(--muted);
  }
  .later-text {
    display: flex;
    flex-direction: column;
    align-items: center;
    line-height: 1.15;
  }
  .sub {
    font-size: 0.75rem;
    font-weight: 500;
  }
</style>

<script lang="ts">
  // Sprechübung in der Lektion (lib/lesson/speak.ts): ein Wort hören und nachsprechen. Die App prüft auf dem Gerät Ton,
  // groben Laut und Hauch (lib/speech/word-check.ts, Urteil lessonOk: bei Zweisilbern zählt nur die erste Silbe).
  // Nichts davon zählt als Fehler, und sprechen darf man so oft man will: Das Mikrofon wird nie gesperrt, es zählt der
  // letzte Versuch. Unten links „Gerade nicht“ (blendet Sprechübungen eine Weile aus), rechts „Weiter“: erst aktiv, wenn
  // das Wort passte (grün mit Häkchen), nach dem zweiten Fehlversuch zusätzlich als Ausweg zurückhaltend grau als
  // „Trotzdem weiter“, damit Weitergehen nicht wie ein Erfolg aussieht. Die Rückmeldung ist je Befund eine kurze Zeile; war der
  // Ton falsch oder unklar, zeigt ab dann die Tonhöhen-Grafik die eigene Kurve über der Soll-Kurve (vorher nicht, das
  // wäre beim ersten Versuch zu viel). Die Aufnahme bleibt im Arbeitsspeicher.
  // Geht das Mikrofon nicht (gesperrt, keins gefunden, Fehler), wird „Weiter“ zu „Ohne Mikrofon weiter“: Die Übung zählt
  // dann nicht, und bis zur nächsten gelungenen Aufnahme kommen keine Sprechübungen mehr (lib/speak.svelte.ts).
  // Pinyin nach der Pinyin-Stufe wie bei den Wortabfragen, nach dem ersten Versuch immer.
  import UsageCue from '../UsageCue.svelte'
  import { onDestroy, onMount } from 'svelte'
  import Hanzi from '../Hanzi.svelte'
  import Icon from '../Icon.svelte'
  import Pinyin from '../Pinyin.svelte'
  import SpeakButton from '../SpeakButton.svelte'
  import PitchChart, { type ChartSyllable } from '../speech/PitchChart.svelte'
  import { audio, hasWordAudio, playKey, wordAudioUrl } from '../../lib/audio/audio.svelte'
  import { autoplayOn } from '../../lib/audio/hearing.svelte'
  import { course } from '../../lib/course.svelte'
  import { shortMeaning } from '../../lib/lesson/distractors'
  import { SPEAK_PAUSE_MINUTES, SPEAK_TRIES } from '../../lib/lesson/speak'
  import { Peek } from '../../lib/peek.svelte'
  import { showsPinyin, type PinyinShow } from '../../lib/pinyin/pinyin-mode'
  import { lessonLines } from '../../lib/speech/feedback'
  import { loadBuffer, mic, record, releaseAudio, stopRecording } from '../../lib/speech/mic.svelte'
  import { soundFeatures, type Features, type Template } from '../../lib/speech/sound'
  import { loadTemplates } from '../../lib/speech/templates'
  import { targetCurve, type Tone } from '../../lib/speech/tone-check'
  import { borderline, checkWord, lessonOk, tonesOfKey, type WordCheck } from '../../lib/speech/word-check'

  let {
    key,
    pinyin,
    onnext,
    onpause,
    onskip,
  }: { key: string; pinyin: PinyinShow; onnext: (ok: boolean) => void; onpause: () => void; onskip: () => void } = $props()

  const data = course.data!
  const w = $derived(data.words.get(key)!)
  const tones = $derived(tonesOfKey(key))
  const oneSyllable = $derived(tones.length === 1)

  /** Klangbild der Vorlage für den Lautvergleich (nur Einsilber) */
  let reference: Features | null = null
  let check = $state.raw<WordCheck | null>(null)
  /** bewertete Versuche (ab SPEAK_TRIES gibt es „Trotzdem weiter“) */
  let tries = $state(0)
  /** letzter Versuch ohne Urteil: nichts gehört oder zu kurz */
  let missed = $state<'silent' | 'short' | null>(null)

  const own = $derived(showsPinyin(pinyin, key))
  const peek = new Peek()

  const ok = $derived(!!check && lessonOk(check))
  const finished = $derived(ok || tries >= SPEAK_TRIES)
  const listening = $derived(mic.phase !== 'idle')
  /** das Mikrofon ging nicht: ohne es weiter (die Übung zählt nicht) */
  const noMic = $derived(!listening && !!mic.error)
  /** kurze Rückmeldung: Ton der ersten Silbe, Laut */
  const lines = $derived(check ? lessonLines(check, w.s) : [])
  /** Ton der ersten Silbe falsch: Grafik zeigen */
  const toneWrong = $derived(check?.status === 'ok' && !check.extraSyllables && check.syllables[0]?.ok === false)
  /** Tonhöhen-Grafik erst nach einem Versuch mit falschem oder unklarem Ton (als Hilfe), danach bleibt sie */
  let showChart = $state(false)

  // Soll und Ist für die Grafik; bei Zweisilbern ist nur die erste Silbe rot markierbar (nur sie zählt)
  const chart = $derived.by((): ChartSyllable[] => {
    const c = check?.status === 'ok' ? check : null
    return tones.map((t, i) => ({
      target: targetCurve(t, tones.length === 1 ? 'alone' : i === 0 ? 'first' : 'last', 20, i > 0 && tones[i - 1] !== 5 ? (tones[i - 1] as Tone) : undefined),
      tone: t,
      own: c?.syllables[i]?.contour,
      ok: c && i === 0 ? c.syllables[0]?.ok : undefined,
    }))
  })

  onMount(() => {
    if (autoplayOn()) playKey(key)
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
    if (!c.extraSyllables && (c.syllables[0]?.ok === false || borderline(c))) showChart = true
  }

  function onkeydown(e: KeyboardEvent) {
    if (e.key !== 'Enter' || e.repeat) return
    if (finished) {
      e.preventDefault()
      onnext(ok)
    } else if (noMic) {
      e.preventDefault()
      onskip()
    }
  }
</script>

<svelte:window {onkeydown} />

<!-- Aufteilung von oben nach unten: Wort, Rückmeldung, Tasten zum Anhören und Sprechen (über „Gerade nicht“ und
     „Weiter“ im Daumenbereich). Die Übung füllt den Bildschirm: ohne Grafik steht das Wort groß in der Mitte, mit
     Grafik rückt es nach oben und die Grafik füllt die Mitte. -->
<div class="ex say" class:with-chart={showChart}>
  <div class="ex-side">
  <p class="ex-label">Sprich nach</p>
  <div class="prompt">
    {#if own || check}
      <div class="py-big"><Pinyin tip s={w.s} n={w.n} /></div>
      <!-- die Zeichen behalten ihre Farbe („Töne farbig“); das Urteil steht nur in der Rückmeldung darunter -->
      <div class="hz-word" lang="zh-Hans"><Hanzi s={w.s} n={w.n} /></div>
    {:else}
      <!-- ohne Pinyin: Antippen zeigt es kurz; der Platz bleibt, damit nichts springt -->
      <button class="peek-word" aria-label="{w.s}: Pinyin kurz zeigen" onclick={() => peek.show(key)}>
        <span class="py-big" class:peeked={peek.has(key)}><Pinyin s={w.s} n={w.n} /></span>
        <span class="hz-word" lang="zh-Hans"><Hanzi s={w.s} n={w.n} /></span>
      </button>
    {/if}
    <p class="muted meaning">{shortMeaning(w.m)}</p>
    <UsageCue wordKey={key} />
  </div>
  </div>
  <div class="ex-stage">

  <div class="result">
    {#if mic.phase === 'starting'}
      <p class="status" role="status">Mikrofon wird geöffnet …</p>
    {:else if mic.phase === 'listening'}
      <p class="status" role="status">{mic.heard ? 'Ich höre dich …' : 'Sprich jetzt.'}</p>
    {:else if mic.error}
      <p class="status mic-error" role="status">
        <span>{mic.error === 'denied' ? 'Das Mikrofon ist hier gesperrt.' : mic.error === 'nodevice' ? 'Kein Mikrofon gefunden.' : 'Das Mikrofon ließ sich nicht öffnen.'}</span>
        <span class="small">
          {mic.error === 'denied'
            ? 'Freigeben kannst du es in den Einstellungen des Browsers. Bis dahin geht es ohne Sprechübungen weiter.'
            : 'Es geht ohne Sprechübungen weiter.'}
        </span>
      </p>
    {:else if missed}
      <p class="status" role="status">{missed === 'silent' ? 'Nichts gehört. Noch einmal?' : 'Zu kurz. Sprich das Wort etwas gedehnter.'}</p>
    {:else if check && check.status === 'ok'}
      <div class="verdict" class:good={ok} role="status">
        <span class="v-icon"><Icon name={ok ? 'check' : 'close'} size={16} stroke={3} /></span>
        <span class="v-lines">
          {#if ok}<span>Gut gesprochen!</span>{:else}{#each lines as l (l)}<span>{l}</span>{/each}{/if}
        </span>
      </div>
    {:else}
      <p class="status">Tippe aufs Mikrofon und sprich nach.</p>
    {/if}
    {#if showChart}
      <div class="chart">
        <PitchChart syllables={chart} />
        <p class="legend small muted">
          <span class="swatch target" style:--c="var(--tone{tones[0]})"></span>so soll es klingen
          <span class="swatch own" class:bad={toneWrong}></span>du
        </p>
      </div>
    {/if}
  </div>

  <div class="controls">
    <SpeakButton onclick={() => playKey(key)} active={audio.playing === key} disabled={!audio.ready || !hasWordAudio(key) || listening} label="Vorlage anhören" />
    <button
      class="mic"
      class:recording={listening}
      style:--level={mic.level}
      onclick={onMic}
      aria-label={listening ? 'Aufnahme beenden' : tries ? 'Noch einmal sprechen' : 'Sprechen'}
    >
      <Icon name={listening ? 'stop' : 'mic'} size={34} />
    </button>
    <!-- Platzhalter in Breite der Anhören-Taste, damit das Mikrofon mittig steht -->
    <span class="balance" aria-hidden="true"></span>
  </div>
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
      <button class="btn good" onclick={() => onnext(true)}><Icon name="check" size={20} stroke={3} /> Weiter <kbd class="key">↵</kbd></button>
    {:else if finished}
      <button class="btn later" onclick={() => onnext(false)}>Trotzdem weiter <kbd class="key">↵</kbd></button>
    {:else if noMic}
      <button class="btn primary" onclick={onskip}>Ohne Mikrofon weiter <kbd class="key">↵</kbd></button>
    {:else}
      <button class="btn" disabled>Weiter</button>
    {/if}
  </div>
</div>

<style>
  /* Bildschirmhoch zwischen Kopfzeile (60px) und Tasten unten; der untere Rand der Lektion (130px) wird zum Teil
     genutzt. Auf großen Bildschirmen nicht höher als nötig. */
  .say {
    min-height: min(760px, calc(100dvh - var(--safe-top) - var(--safe-bottom) - 164px));
    margin-bottom: -30px;
  }
  /* ohne Grafik: Wort mittig im freien Raum, Rückmeldung direkt darunter */
  .say .prompt {
    flex: 1;
    justify-content: center;
    gap: 6px;
    padding: 4px 0 0;
  }
  .with-chart .prompt {
    flex: none;
  }
  .hz-word {
    font-family: var(--font-zh);
    font-size: clamp(4.4rem, 22vw, 6.4rem);
    line-height: 1.1;
  }
  .with-chart .hz-word {
    font-size: clamp(3.6rem, 17vw, 5.4rem);
  }
  .meaning {
    margin: 0;
  }
  /* ohne Pinyin: wie bei den Wortabfragen (WordChoice) verdeckt, Antippen zeigt es kurz */
  .peek-word {
    display: flex;
    flex-direction: column;
    align-items: center;
    gap: 6px;
    border: none;
    background: transparent;
    color: inherit;
    font: inherit;
    padding: 0 12px;
    border-radius: 14px;
    cursor: pointer;
    touch-action: manipulation;
  }
  .peek-word .py-big {
    visibility: hidden;
  }
  .peek-word .py-big.peeked {
    visibility: visible;
    color: var(--accent);
  }
  .peek-word:focus-visible {
    outline: 2px solid var(--accent);
  }
  .result {
    display: flex;
    flex-direction: column;
    align-items: center;
    justify-content: center;
    gap: 10px;
    text-align: center;
  }
  .with-chart .result {
    flex: 1;
  }
  .status {
    margin: 0;
    min-height: 2.4em;
    display: flex;
    align-items: center;
    color: var(--muted);
  }
  /* Mikrofon geht nicht: Grund, darunter klein, wie es weitergeht */
  .mic-error {
    flex-direction: column;
    gap: 4px;
    text-wrap: balance;
  }
  /* Urteil: eine Zeile je Befund, ohne Erklärsätze */
  .verdict {
    min-height: 2.4em;
    display: flex;
    align-items: center;
    gap: 10px;
    color: var(--bad);
    font-weight: 700;
    text-align: left;
  }
  .verdict.good {
    color: var(--good);
  }
  .v-icon {
    flex: none;
    width: 28px;
    height: 28px;
    border-radius: 50%;
    display: inline-flex;
    align-items: center;
    justify-content: center;
    background: currentColor;
  }
  .v-icon :global(svg) {
    color: var(--surface);
  }
  .v-lines {
    display: flex;
    flex-direction: column;
    line-height: 1.25;
    text-wrap: balance;
  }
  .chart {
    width: 100%;
    max-width: 320px;
  }
  .legend {
    margin: 4px 0 0;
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
  .controls {
    display: flex;
    justify-content: center;
    align-items: center;
    gap: 28px;
    padding-bottom: 4px;
  }
  .balance {
    width: 48px;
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
      transform var(--dur-release) var(--spring-snappy),
      opacity 0.15s;
  }
  .mic:global(.pressed) {
    transform: scale(0.94);
  }
  .mic:disabled {
    opacity: 0.35;
    cursor: default;
  }
  /* Lektion im Querformat: Wort links, Aufnahme und Ergebnis rechts als Bühne (app.css, „Lektion im Querformat“) */
  @media (orientation: landscape) and (min-width: 700px) and (min-height: 340px) {
    .say {
      min-height: 0;
      margin-bottom: 0;
    }
    .hz-word {
      font-size: clamp(4.4rem, 15vh, 8rem);
    }
  }
  /* Pegel als Ring um die Aufnahmetaste */
  .mic.recording {
    box-shadow: 0 0 0 calc(4px + var(--level, 0) * 18px) var(--accent-soft);
    transition: box-shadow 0.08s linear;
  }
  /* kleine Handys: alles etwas kleiner, damit nichts scrollt */
  @media (max-height: 700px) {
    .say {
      gap: 10px;
    }
    .with-chart .hz-word {
      font-size: 3.2rem;
    }
    .py-big {
      font-size: 1.15rem;
    }
    .chart {
      max-width: 250px;
    }
    .mic {
      width: 72px;
      height: 72px;
    }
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

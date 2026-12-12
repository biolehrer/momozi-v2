<script lang="ts">
  // Versuch „Sprechen“ (#/sprechen, erreichbar über die Optionen): Vorlage hören, nachsprechen, beide Aufnahmen
  // nacheinander vergleichen. Bei Wörtern prüft die App auf dem Gerät Ton, groben Laut und Behauchung
  // (lib/speech/word-check.ts), bei ganzen Sätzen legt sie die Aufnahme auf die Vorlage und vergleicht je Wort Melodie
  // und groben Klang (lib/speech/shadow.ts). Ohne KI, ohne Netz für die Auswertung, nichts wird hochgeladen – nur das
  // Ergebnisprotokoll des Versuchs (Wort, Zielton, gemessener Ton, Daumen) bleibt im Browser. Eine Aufnahme lässt sich
  // auf Wunsch als WAV-Datei sichern.
  import { onDestroy } from 'svelte'
  import Hanzi from '../components/Hanzi.svelte'
  import Header from '../components/Header.svelte'
  import Icon from '../components/Icon.svelte'
  import Pinyin from '../components/Pinyin.svelte'
  import PitchChart, { type ChartSyllable } from '../components/speech/PitchChart.svelte'
  import SentenceChart from '../components/speech/SentenceChart.svelte'
  import { audio, sentenceAudioUrl, sentenceTimes, wordAudioUrl } from '../lib/audio/audio.svelte'
  import { course } from '../lib/course.svelte'
  import { shortMeaning } from '../lib/lesson/distractors'
  import { sentenceParts } from '../lib/sentence'
  import { trackPitch, type PitchTrack } from '../lib/speech/pitch'
  import { compareSentence, pitchCurve, type ShadowResult } from '../lib/speech/shadow'
  import { shadowFeedback } from '../lib/speech/shadow-feedback'
  import { mic, micSupported, playClips, loadBuffer, record, releaseAudio, stopRecording, toBuffer, type Clip } from '../lib/speech/mic.svelte'
  import { EXTRA_HINT, EXTRA_LINE, NEUTRAL_HINT, sandhiNote, soundFeedback, toneHead, toneHint } from '../lib/speech/feedback'
  import { soundFeatures, type Features, type SoundCheck, type Template } from '../lib/speech/sound'
  import { loadTemplates } from '../lib/speech/templates'
  import { targetCurve, type Tone } from '../lib/speech/tone-check'
  import { encodeWav } from '../lib/speech/wav'
  import {
    analyseTake,
    clipAndGain,
    sentenceLessons,
    speechDuration,
    tonesOfKey,
    TRIAL_ITEMS,
    type TakeAnalysis,
    type TrialItem,
    type TrialKind,
  } from '../lib/speech/trial'
  import { app } from '../lib/state.svelte'
  import { coloredChars, toneClass } from '../lib/tones/tone-colors'
  import { spokenNumeric } from '../lib/pinyin/tone-shift'

  const data = course.data!

  const KINDS: { id: TrialKind; label: string }[] = [
    { id: 'one', label: 'Einsilber' },
    { id: 'two', label: 'Zweisilber' },
    { id: 'sentence', label: 'Sätze' },
  ]

  /** Kurzform für die Silbenliste bei Zweisilbern */
  const toneShort = (head: string) => head.replace(/^Ton /, '')

  let kind = $state<TrialKind>('one')
  let pos = $state(0)

  function urlOf(it: TrialItem): string | undefined {
    if (it.kind === 'sentence') {
      const s = data.sentences.get(it.id)
      // nur Sätze mit eigener Aufnahme und Wortzeiten (zusammengesetzte Sätze haben keine)
      return s && sentenceTimes(s)?.length === s.words.length ? sentenceAudioUrl(s) : undefined
    }
    return data.words.has(it.id) ? wordAudioUrl(it.id) : undefined
  }

  // Sätze: Lernsätze einer Lektion, die Auswahl bleibt im Browser
  const LESSONS = sentenceLessons(data.path)
  const LESSON_KEY = 'm2-sprechen-satz-lektion'
  let lessonId = $state(readLesson())
  function readLesson(): string {
    try {
      const id = localStorage.getItem(LESSON_KEY)
      if (id && LESSONS.some((l) => l.id === id)) return id
    } catch {
      /* privater Modus */
    }
    return LESSONS[0]?.id ?? ''
  }
  function setLesson(id: string) {
    if (mic.phase !== 'idle') return
    lessonId = id
    pos = 0
    try {
      localStorage.setItem(LESSON_KEY, id)
    } catch {
      /* privater Modus */
    }
  }
  const lessonItems = $derived((LESSONS.find((l) => l.id === lessonId)?.sentences ?? []).map((id): TrialItem => ({ kind: 'sentence', id })))

  const items = $derived(audio.ready ? (kind === 'sentence' ? lessonItems : TRIAL_ITEMS[kind]).filter((it) => !!urlOf(it)) : [])
  const item = $derived(items.length ? items[pos % items.length] : undefined)
  const word = $derived(item && item.kind !== 'sentence' ? data.words.get(item.id) : undefined)
  const sentence = $derived(item?.kind === 'sentence' ? data.sentences.get(item.id) : undefined)
  const tones = $derived(item && item.kind !== 'sentence' ? tonesOfKey(item.id) : [])
  const chars = $derived(word ? [...word.s] : [])
  /** Tonfarben der Zeichen („Töne farbig“), bis ein Versuch bewertet ist; danach zeigen sie die Bewertung */
  const charTones = $derived(word && app.settings.toneColors ? (coloredChars(word.s, spokenNumeric(word.s, word.n))?.map((c) => c.tone) ?? []) : [])
  /** Silben des Satzes wie über den Zeichen in der App (wie gesprochen), für „Töne farbig“ */
  const sentenceWords = $derived(sentence ? sentenceParts(sentence, (k) => data.words.get(k)).flatMap((p) => (p.kind === 'word' ? [p] : [])) : [])
  const sentenceSyllables = $derived(sentenceWords.flatMap((p) => p.chars.map((c) => c.syl)).join(' '))
  /** Zeichen je Wort, in der Reihenfolge der Wortzeiten */
  const wordLabels = $derived(sentenceWords.map((p) => p.chars.map((c) => c.ch).join('')))

  interface Reference {
    buffer: AudioBuffer
    track: PitchTrack
    clip: [number, number]
    gain: number
    /** Sätze: Tonhöhe der Vorlage und Wortzeiten (s) */
    curve: { values: (number | null)[]; start: number }
    words: [number, number][]
    duration: number
    /** Klangbild der Vorlage für den Lautvergleich (nur Einsilber) */
    sound: Features | null
  }
  let reference = $state.raw<Reference | null>(null)
  let referenceFailed = $state(false)
  let take = $state.raw<{ buffer: AudioBuffer; samples: Float32Array; analysis: TakeAnalysis; shadow?: ShadowResult } | null>(null)
  /** Hinweis, wenn nichts zu hören war */
  let nothing = $state(false)
  /** Daumen zum letzten Urteil (Ton und Laut) */
  let judged = $state<boolean | null>(null)
  let soundJudged = $state<boolean | null>(null)

  // Vorlage laden und messen, sobald das Wort wechselt
  $effect(() => {
    const it = item
    reference = null
    referenceFailed = false
    take = null
    nothing = false
    judged = null
    soundJudged = null
    const url = it && urlOf(it)
    if (it?.kind === 'one') void loadTemplates().catch(() => {})
    if (!url) return
    let alive = true
    loadBuffer(url).then(
      (buffer) => {
        if (!alive) return
        const samples = buffer.getChannelData(0)
        const track = trackPitch(samples, buffer.sampleRate)
        const { clip, gain } = clipAndGain(samples, buffer.sampleRate, track)
        const sound = it!.kind === 'one' ? soundFeatures(samples, buffer.sampleRate) : null
        const s = it!.kind === 'sentence' ? data.sentences.get(it!.id) : undefined
        const words = (s && sentenceTimes(s)?.map(([a, b]): [number, number] => [a / 1000, b / 1000])) ?? []
        reference = { buffer, track, clip, gain, curve: pitchCurve(track), words, duration: speechDuration(track), sound }
      },
      () => {
        if (alive) referenceFailed = true
      },
    )
    return () => {
      alive = false
    }
  })

  onDestroy(releaseAudio)

  const refClip = (): Clip | null => (reference ? { buffer: reference.buffer, from: reference.clip[0], to: reference.clip[1], gain: reference.gain } : null)
  const ownClip = (): Clip | null => {
    if (!take) return null
    const { clip, gain } = take.analysis
    return { buffer: take.buffer, from: clip[0], to: clip[1], gain }
  }

  function playRef() {
    const c = refClip()
    if (c) void playClips('ref', [c])
  }
  function playOwn() {
    const c = ownClip()
    if (c) void playClips('own', [c])
  }
  function playBoth() {
    const a = refClip()
    const b = ownClip()
    if (a && b) void playClips('both', [a, b], 0.45)
  }

  async function onMic() {
    if (mic.phase !== 'idle') {
      stopRecording()
      return
    }
    if (!item) return
    nothing = false
    judged = null
    soundJudged = null
    const forItem = item
    const sentenceMax = Math.max(5, (reference?.duration ?? 2) * 2.5 + 1.5)
    const t = await record(
      forItem.kind === 'sentence' ? { silence: 0.9, max: sentenceMax, timeout: 6 } : { silence: 0.6, max: 4, timeout: 6 },
    )
    if (forItem !== item) return
    if (!t) {
      if (!mic.error) nothing = true
      return
    }
    let templates: Template[] | undefined
    if (forItem.kind === 'one') {
      try {
        templates = await loadTemplates()
      } catch {
        templates = undefined
      }
      if (forItem !== item) return
    }
    const analysis = analyseTake(t.samples, t.sampleRate, forItem, { templates, reference: reference?.sound })
    const ref = reference
    const shadow =
      forItem.kind === 'sentence' && ref?.words.length
        ? compareSentence(
            { samples: ref.buffer.getChannelData(0), sampleRate: ref.buffer.sampleRate, track: ref.track },
            { samples: t.samples, sampleRate: t.sampleRate, track: analysis.track },
            ref.words,
          )
        : undefined
    take = { buffer: toBuffer(t), samples: t.samples, analysis, shadow }
    if (forItem.kind !== 'sentence') log({ kind: forItem.kind, id: forItem.id, analysis })
    else if (shadow) logSentence(forItem.id, shadow)
  }

  /** eigene Aufnahme als WAV-Datei sichern (z. B. um ein falsches Urteil zu melden) */
  function saveTake() {
    if (!take || !item) return
    const name = (item.id.split('|')[1] ?? 'satz').replace(/\s+/g, '-')
    const d = new Date()
    const two = (n: number) => String(n).padStart(2, '0')
    const stamp = `${d.getFullYear()}${two(d.getMonth() + 1)}${two(d.getDate())}-${two(d.getHours())}${two(d.getMinutes())}`
    const blob = new Blob([encodeWav(take.samples, take.buffer.sampleRate)], { type: 'audio/wav' })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = `sprechen-${name}-${stamp}.wav`
    a.click()
    setTimeout(() => URL.revokeObjectURL(url), 5000)
  }

  function go(step: number) {
    if (mic.phase !== 'idle' || !items.length) return
    pos = (pos + step + items.length) % items.length
  }

  function setKind(k: TrialKind) {
    if (mic.phase !== 'idle' || k === kind) return
    kind = k
    pos = 0
  }

  // Soll und Ist für die Kurve
  const chart = $derived.by((): ChartSyllable[] => {
    if (!item || item.kind === 'sentence') return []
    const sylls = take?.analysis.status === 'ok' ? take.analysis.syllables : null
    return tones.map((t, i) => ({
      target: targetCurve(t, tones.length === 1 ? 'alone' : i === 0 ? 'first' : 'last', 20, i > 0 && tones[i - 1] !== 5 ? (tones[i - 1] as Tone) : undefined),
      tone: t,
      own: sylls?.[i]?.contour,
      ok: sylls?.[i]?.ok,
    }))
  })
  /** Rückmeldung zum Satz */
  const sentenceFeedback = $derived(take?.shadow ? shadowFeedback(take.shadow, wordLabels) : null)
  /** Wörter für die Satzkurve: Zeitraum in der Vorlage */
  const chartWords = $derived(reference ? reference.words.map(([from, to], i) => ({ label: wordLabels[i] ?? '', from, to })) : [])

  const verdict = $derived.by(() => {
    const a = take?.analysis
    if (!a || !item || item.kind === 'sentence') return null
    if (a.status === 'silent') return { kind: 'none' as const, text: 'Keine Stimme erkannt. Etwas lauter oder näher ans Mikrofon.' }
    if (a.status === 'short') return { kind: 'none' as const, text: 'Zu kurz, um den Ton zu erkennen. Das Wort etwas gedehnter sprechen.' }
    if (a.status !== 'ok') return null
    return { kind: a.ok ? ('good' as const) : ('bad' as const), syllables: a.syllables, sound: soundFeedback(a, item.id), neutral: a.neutralTooLong, extra: !!a.extraSyllables }
  })
  /** Farbe eines Zeichens: Ton der Silbe, beim ersten Zeichen auch der Laut (Anfang des Worts) */
  function charState(i: number): 'good' | 'bad' | null {
    if (!verdict || verdict.kind === 'none') return null
    if (verdict.extra) return 'bad'
    const s = verdict.syllables[i]
    if (s?.ok === false || (i === 0 && verdict.sound?.ok === false)) return 'bad'
    return s?.ok ? 'good' : null
  }
  /** Laut wurde wirklich beurteilt (nicht nur „nicht geprüft“) */
  const soundRated = $derived(!!take && (take.analysis.sound?.verdict === 'ok' || take.analysis.sound?.verdict === 'wrong' || !!take.analysis.aspiration))

  // ---- Protokoll des Versuchs (nur im Browser) ----
  interface LogEntry {
    /** Zeitpunkt */
    at: string
    kind: TrialKind
    id: string
    targets: (Tone | 5)[]
    heard: (Tone | null)[]
    ok: (boolean | null)[]
    /** Daumen: Lag die App beim Ton richtig? */
    fair?: boolean
    /** Lautvergleich (nur Einsilber) */
    sound?: SoundCheck['verdict']
    /** bei falschem Laut: ganze Silbe oder nur der Anfang */
    stage?: SoundCheck['stage']
    /** nächste grob andere Silbe, wenn der Laut nicht passte (nur fürs Protokoll) */
    closest?: string
    /** Behauchung am Wortanfang */
    aspiration?: 'ok' | 'weak'
    /** Daumen: Lag die App beim Laut richtig? */
    soundFair?: boolean
    /** Sätze: Ergebnis je Wort und gesamt */
    sentence?: { status: ShadowResult['status']; words: string[]; tempo: number; flat: boolean }
  }
  const LOG_KEY = 'm2-sprechen-versuch'
  let entries = $state<LogEntry[]>(readLog())

  function readLog(): LogEntry[] {
    try {
      const raw = localStorage.getItem(LOG_KEY)
      return raw ? (JSON.parse(raw) as LogEntry[]) : []
    } catch {
      return []
    }
  }
  function saveLog() {
    try {
      localStorage.setItem(LOG_KEY, JSON.stringify(entries.slice(-300)))
    } catch {
      /* privater Modus: Protokoll nur für diese Sitzung */
    }
  }
  function log({ kind, id, analysis }: { kind: TrialKind; id: string; analysis: TakeAnalysis }) {
    const sound = analysis.sound
    const targets = tonesOfKey(id)
    entries.push({
      at: new Date().toISOString(),
      kind,
      id,
      targets,
      heard: targets.map((_, i) => analysis.syllables[i]?.heard ?? null),
      ok: targets.map((_, i) => analysis.syllables[i]?.ok ?? null),
      sound: sound?.verdict,
      stage: sound?.stage,
      closest: sound?.verdict === 'wrong' ? sound.closest : undefined,
      aspiration: analysis.aspiration,
    })
    saveLog()
  }
  function logSentence(id: string, r: ShadowResult) {
    entries.push({
      at: new Date().toISOString(),
      kind: 'sentence',
      id,
      targets: [],
      heard: [],
      ok: [],
      sentence: { status: r.status, words: r.words.map((w) => w.verdict), tempo: Math.round(r.tempo * 100) / 100, flat: r.flat },
    })
    saveLog()
  }
  function judgeSound(fair: boolean) {
    soundJudged = fair
    const last = entries[entries.length - 1]
    if (last && item && last.id === item.id) {
      last.soundFair = fair
      saveLog()
    }
  }
  function judge(fair: boolean) {
    judged = fair
    const last = entries[entries.length - 1]
    if (last && item && last.id === item.id) {
      last.fair = fair
      saveLog()
    }
  }

  const stats = $derived.by(() => {
    const withVerdict = entries.filter((e) => e.ok.some((o) => o !== null))
    const words = entries.filter((e) => !e.sentence)
    const fair = words.filter((e) => e.fair === true).length
    const unfair = words.filter((e) => e.fair === false).length
    const sentences = entries.filter((e) => e.sentence)
    const soundFair = entries.filter((e) => e.soundFair === true).length
    const soundUnfair = entries.filter((e) => e.soundFair === false).length
    return {
      total: withVerdict.length,
      fair,
      unfair,
      soundFair,
      soundUnfair,
      sentences: sentences.length,
      sentenceFair: sentences.filter((e) => e.fair === true).length,
      sentenceUnfair: sentences.filter((e) => e.fair === false).length,
    }
  })

  let copied = $state(false)
  async function copyLog() {
    const word = (id: string) => id.replace('|', ' ')
    const lines = entries.map((e) => {
      if (e.sentence) {
        const s = data.sentences.get(e.id)
        const judged = e.fair === undefined ? '' : e.fair ? ' · Urteil stimmt' : ' · Urteil falsch'
        return `${e.id} ${s?.zh ?? ''}: ${e.sentence.status === 'other' ? 'anderer Satz' : e.sentence.words.join(' ')} · Tempo ${e.sentence.tempo}${e.sentence.flat ? ' · flach' : ''}${judged}`
      }
      const res = e.targets
        .map((t, i) => (t === 5 ? 'neutral' : `Ziel ${t}, gemessen ${e.heard[i] ?? '–'}, ${e.ok[i] ? 'richtig' : e.ok[i] === false ? 'falsch' : '–'}`))
        .join(' / ')
      const fair = e.fair === undefined ? '' : e.fair ? ' · Ton-Urteil stimmt' : ' · Ton-Urteil falsch'
      const sound =
        e.sound === 'ok'
          ? ' · Laut passt'
          : e.sound === 'wrong'
            ? ` · Laut falsch (${e.stage === 'onset' ? 'Anfang, ' : ''}nahe ${e.closest ?? '–'})`
            : e.sound === 'noisy'
              ? ' · Laut nicht geprüft (laut)'
              : ''
      const hauch = e.aspiration === 'weak' ? ' · Hauch zu schwach' : e.aspiration === 'ok' ? ' · Hauch passt' : ''
      const soundFair = e.soundFair === undefined ? '' : e.soundFair ? ', Laut-Urteil stimmt' : ', Laut-Urteil falsch'
      return `${word(e.id)}: ${res}${fair}${sound}${hauch}${soundFair}`
    })
    const text = `Sprechübung (Versuch) – ${stats.total} Wörter · Ton-Urteil ${stats.fair}× richtig, ${stats.unfair}× falsch · Laut-Urteil ${stats.soundFair}× richtig, ${stats.soundUnfair}× falsch · ${stats.sentences} Sätze · Satz-Urteil ${stats.sentenceFair}× richtig, ${stats.sentenceUnfair}× falsch\n${lines.join('\n')}`
    try {
      await navigator.clipboard.writeText(text)
      copied = true
      setTimeout(() => (copied = false), 2500)
    } catch {
      copied = false
    }
  }
  let confirmClear = $state(false)
  function clearLog() {
    if (!confirmClear) {
      confirmClear = true
      return
    }
    entries = []
    saveLog()
    confirmClear = false
  }

  const listening = $derived(mic.phase !== 'idle')
</script>

<svelte:head><title>Sprechen (Versuch) – Momozì 2</title></svelte:head>

<Header title="Sprechen · Versuch" backTo="/einstellungen" />

<div class="page no-dock trial">
  <p class="notice small">
    Versuch: Hör die Vorlage, sprich nach und vergleiche. Bei Wörtern misst die App deine Tonhöhe direkt auf dem Gerät und
    prüft den Ton. Bei Einsilbern prüft sie grob auch den Laut: Eine ganz andere Silbe fällt meist auf, feine Unterschiede
    wie zh/j oder an/ang nicht. Bei p, t, k, q, c, ch am Wortanfang hört sie, ob genug Hauch kommt. Bei Sätzen legt sie deine
    Aufnahme auf die Vorlage und vergleicht Wort für Wort. Die Aufnahmen bleiben auf diesem Gerät und verschwinden, wenn du
    die Seite verlässt; „Aufnahme sichern“ speichert eine als Datei.
  </p>

  <div class="segmented" role="group" aria-label="Übungsart">
    {#each KINDS as k (k.id)}
      <button aria-pressed={kind === k.id} disabled={listening} onclick={() => setKind(k.id)}>{k.label}</button>
    {/each}
  </div>
  {#if kind === 'two'}
    <p class="muted small">Bei zwei Silben ist die Tonprüfung noch unsicher. Vom Laut prüft die App hier nur den Hauch am Wortanfang.</p>
  {:else if kind === 'sentence'}
    <p class="muted small">
      Erst zuhören, dann den ganzen Satz nachsprechen (nicht gleichzeitig). Die App merkt meist, wenn ein Wort fehlt oder du
      einen anderen Satz sprichst, und zeigt, wo deine Melodie stark abweicht. Ein falscher Ton in einem kurzen Wort fällt im
      Satzfluss oft nicht auf; dafür sind die Wörter da.
    </p>
    <label class="lesson-pick">
      <span class="small muted">Lektion</span>
      <select value={lessonId} disabled={listening} onchange={(e) => setLesson(e.currentTarget.value)}>
        {#each LESSONS as l (l.id)}
          <option value={l.id}>{l.label}</option>
        {/each}
      </select>
    </label>
  {/if}

  {#if !micSupported()}
    <p class="card small">Dieser Browser erlaubt hier kein Mikrofon. Die Seite muss über https geöffnet sein.</p>
  {/if}

  {#if !audio.ready}
    <p class="muted center">Aussprache wird geladen …</p>
  {:else if !item}
    <p class="card small">Für diese Übungen ist gerade keine Aussprache erreichbar. Mit Internetverbindung noch einmal versuchen.</p>
  {:else}
    <div class="card take-card">
      <div class="prompt">
        {#if word}
          <p class="hz zh" lang="zh-Hans">
            {#each chars as ch, i (i)}<span
              class={verdict && verdict.kind !== 'none' ? undefined : toneClass(charTones[i])}
              class:good={charState(i) === 'good'}
              class:bad={charState(i) === 'bad'}>{ch}</span
            >{/each}
          </p>
          <p class="py"><Pinyin tip s={word.s} n={word.n} /></p>
          <p class="muted">{shortMeaning(word.m)}</p>
        {:else if sentence}
          <p class="hz-sentence zh" lang="zh-Hans"><Hanzi s={sentence.zh} n={sentenceSyllables} spoken /></p>
          <p class="muted">{sentence.de}</p>
        {/if}
      </div>

      <div class="controls">
        <button class="round" class:active={mic.playing === 'ref'} disabled={!reference || listening} onclick={playRef} aria-label="Vorlage anhören">
          <Icon name="speaker" size={26} />
          <span class="label">Vorlage</span>
        </button>
        <button
          class="round mic"
          class:recording={listening}
          style:--level={mic.level}
          disabled={!micSupported()}
          onclick={onMic}
          aria-label={listening ? 'Aufnahme beenden' : 'Aufnehmen'}
        >
          <Icon name={listening ? 'stop' : 'mic'} size={34} />
        </button>
        <button class="round" class:active={mic.playing === 'both'} disabled={!take || !reference || listening} onclick={playBoth} aria-label="Vorlage und eigene Aufnahme nacheinander">
          <Icon name="replay" size={26} />
          <span class="label">Beide</span>
        </button>
      </div>

      <p class="status small" role="status">
        {#if mic.phase === 'starting'}
          Mikrofon wird geöffnet …
        {:else if mic.phase === 'listening'}
          {mic.heard ? 'Ich höre dich … (stoppt von selbst)' : 'Sprich jetzt.'}
        {:else if mic.error === 'denied'}
          Das Mikrofon ist für diese Seite gesperrt. In den Website-Einstellungen des Browsers erlauben und neu laden.
        {:else if mic.error === 'nodevice'}
          Kein Mikrofon gefunden.
        {:else if mic.error}
          Das Mikrofon ließ sich nicht öffnen. Noch einmal versuchen.
        {:else if nothing}
          Nichts gehört. Tippe aufs Mikrofon und sprich gleich danach.
        {:else if referenceFailed}
          Die Vorlage konnte nicht geladen werden.
        {:else if !take}
          Erst die Vorlage anhören, dann aufs Mikrofon tippen und nachsprechen.
        {/if}
      </p>

      {#if item.kind === 'sentence'}
        {#if reference}
          {@const sh = take?.shadow?.status === 'ok' ? take.shadow : null}
          <SentenceChart
            reference={sh ? sh.refCurve : reference.curve.values}
            own={sh?.ownCurve ?? []}
            start={sh ? sh.curveStart : reference.curve.start}
            words={chartWords}
            marked={sentenceFeedback?.marked ?? []}
          />
          <p class="legend small muted"><span class="swatch ref"></span>Vorlage <span class="swatch own"></span>du, auf die Vorlage gelegt</p>
        {/if}
      {:else}
        <PitchChart syllables={chart} />
        <p class="legend small muted"><span class="swatch target"></span>so soll der Ton laufen <span class="swatch own"></span>du</p>
      {/if}

      {#if sentenceFeedback}
        {@const fb = sentenceFeedback}
        <div class="verdict {fb.kind === 'hint' ? 'hint' : fb.kind}">
          {#if fb.kind === 'none'}
            <p>{fb.head}</p>
          {:else}
            <p class="head" class:ok={fb.kind === 'good'} class:no={fb.kind === 'bad'}>
              <Icon name={fb.kind === 'good' ? 'check' : fb.kind === 'bad' ? 'close' : 'bulb'} size={20} stroke={3} />
              {fb.head}
            </p>
            {#each fb.lines as line, i (i)}<p class="small">{line}</p>{/each}
            {#each fb.notes as note, i (i)}<p class="small muted">{note}</p>{/each}
          {/if}
        </div>
      {/if}

      {#if verdict}
        <div class="verdict {verdict.kind}">
          {#if verdict.kind === 'none'}
            <p>{verdict.text}</p>
          {:else if verdict.extra}
            <p class="head no"><Icon name="close" size={20} stroke={3} /> {EXTRA_LINE}</p>
            <p class="small">{EXTRA_HINT}</p>
          {:else if item.kind === 'one'}
            {@const s = verdict.syllables[0]}
            <p class="head" class:ok={s.ok} class:no={!s.ok}>
              <Icon name={s.ok ? 'check' : 'close'} size={20} stroke={3} />
              {toneHead(s)}
            </p>
            {#if !s.ok && s.target !== 5}<p class="small">{toneHint(s, 0, 1)}</p>{/if}
            {@render soundLine(verdict.sound, true)}
          {:else}
            <ul class="sylls">
              {#each verdict.syllables as s, i (i)}
                <li>
                  <span class="zh" lang="zh-Hans">{chars[i]}</span>
                  {#if s.ok === undefined}
                    <span class="muted small">neutraler Ton, nicht geprüft</span>
                  {:else if s.ok}
                    <span class="ok"><Icon name="check" size={16} stroke={3} /> {s.target}. Ton passt</span>
                  {:else}
                    <span class="no"><Icon name="close" size={16} stroke={3} /> {s.target}. Ton {toneShort(toneHead(s))}</span>
                  {/if}
                </li>
              {/each}
            </ul>
            {#each verdict.syllables as s, i (i)}
              {#if s.ok === false && s.target !== 5}<p class="small">{chars[i]}: {`${sandhiNote(item.id, i, s)} ${toneHint(s, i, verdict.syllables.length)}`.trim()}</p>{/if}
            {/each}
            {#if verdict.neutral}<p class="small muted">{NEUTRAL_HINT}</p>{/if}
            {@render soundLine(verdict.sound, false)}
          {/if}
        </div>
      {/if}

      {#snippet soundLine(fb: ReturnType<typeof soundFeedback>, always: boolean)}
        {#if fb && (fb.text || fb.head.startsWith('Laut passt'))}
          <p class="head sound-line" class:ok={fb.ok} class:no={!fb.ok}><Icon name={fb.ok ? 'check' : 'close'} size={18} stroke={3} /> {fb.head}</p>
          {#if fb.text}<p class="small">{fb.text}</p>{/if}
        {:else if fb}
          <p class="small muted">{fb.head}</p>
        {:else if always}
          <p class="small muted">Laut nicht geprüft.</p>
        {/if}
      {/snippet}

      {#if take}
        <div class="after">
          <button class="btn small" class:primary={mic.playing === 'own'} disabled={listening} onclick={playOwn}>
            <Icon name="play" size={16} /> Nur ich
          </button>
          <button class="btn small ghost" disabled={listening} onclick={saveTake}>Aufnahme sichern</button>
          {#if sentenceFeedback && sentenceFeedback.kind !== 'none'}
            <div class="judges">
              <div class="judge">
                <span class="small muted">Urteil richtig?</span>
                <button class="btn small" class:good={judged === true} onclick={() => judge(true)} aria-label="Ja, das Urteil zum Satz stimmt">Ja</button>
                <button class="btn small" class:bad={judged === false} onclick={() => judge(false)} aria-label="Nein, das Urteil zum Satz stimmt nicht">Nein</button>
              </div>
            </div>
          {/if}
          {#if verdict && verdict.kind !== 'none'}
            <div class="judges">
              <div class="judge">
                <span class="small muted">Ton-Urteil richtig?</span>
                <button class="btn small" class:good={judged === true} onclick={() => judge(true)} aria-label="Ja, das Ton-Urteil stimmt">Ja</button>
                <button class="btn small" class:bad={judged === false} onclick={() => judge(false)} aria-label="Nein, das Ton-Urteil stimmt nicht">Nein</button>
              </div>
              {#if soundRated}
                <div class="judge">
                  <span class="small muted">Laut-Urteil richtig?</span>
                  <button class="btn small" class:good={soundJudged === true} onclick={() => judgeSound(true)} aria-label="Ja, das Laut-Urteil stimmt">Ja</button>
                  <button class="btn small" class:bad={soundJudged === false} onclick={() => judgeSound(false)} aria-label="Nein, das Laut-Urteil stimmt nicht">Nein</button>
                </div>
              {/if}
            </div>
          {/if}
        </div>
      {/if}
    </div>

    <div class="nav">
      <button class="btn" disabled={listening} onclick={() => go(-1)}><Icon name="back" size={18} /> Zurück</button>
      <span class="muted small">{(pos % items.length) + 1} / {items.length}</span>
      <button class="btn primary" disabled={listening} onclick={() => go(1)}>Weiter <Icon name="chevron" size={18} /></button>
    </div>
  {/if}

  <p class="section-title">Auswertung des Versuchs</p>
  <div class="card stack">
    {#if stats.total || stats.sentences}
      {#if stats.total}
        <span>{stats.total} {stats.total === 1 ? 'Wort' : 'Wörter'} geprüft · Ton-Urteil {stats.fair}× richtig, {stats.unfair}× falsch · Laut-Urteil {stats.soundFair}× richtig, {stats.soundUnfair}× falsch</span>
      {/if}
      {#if stats.sentences}
        <span>{stats.sentences} {stats.sentences === 1 ? 'Satz' : 'Sätze'} geprüft · Urteil {stats.sentenceFair}× richtig, {stats.sentenceUnfair}× falsch</span>
      {/if}
      <span class="muted small">Zählt nur, wo du „richtig?“ beantwortet hast. Tipp: Sprich auch mal absichtlich einen falschen Ton oder eine ganz andere Silbe.</span>
      <div class="row wrap">
        <button class="btn small" onclick={copyLog}><Icon name="clipboard" size={16} /> {copied ? 'Kopiert' : 'Ergebnis kopieren'}</button>
        <button class="btn small ghost" class:bad={confirmClear} onclick={clearLog}>{confirmClear ? 'Wirklich löschen?' : 'Protokoll löschen'}</button>
      </div>
    {:else}
      <span class="muted small">Noch nichts geprüft. Das Protokoll (Wort oder Satz, was die App gemessen hat, dein Daumen) bleibt nur in diesem Browser.</span>
    {/if}
  </div>
</div>

<style>
  .trial {
    display: flex;
    flex-direction: column;
    gap: 12px;
  }
  .trial .notice {
    margin: 0;
  }
  .trial > p {
    margin: 0;
  }
  .center {
    text-align: center;
  }
  .take-card {
    display: flex;
    flex-direction: column;
    gap: 14px;
  }
  .prompt {
    text-align: center;
  }
  .prompt p {
    margin: 0;
  }
  .hz {
    font-size: clamp(3.4rem, 16vw, 4.6rem);
    line-height: 1.15;
  }
  .hz span {
    transition: color 0.2s;
  }
  .hz .good {
    color: var(--good);
  }
  .hz .bad {
    color: var(--bad);
  }
  .hz-sentence {
    font-size: clamp(1.9rem, 8vw, 2.4rem);
    line-height: 1.3;
  }
  .py {
    font-size: 1.3rem;
    font-weight: 600;
  }
  .controls {
    display: flex;
    justify-content: center;
    align-items: center;
    gap: 22px;
  }
  .round {
    width: 64px;
    height: 64px;
    border-radius: 50%;
    border: 1px solid var(--line);
    background: var(--surface);
    color: var(--accent);
    display: inline-flex;
    flex-direction: column;
    align-items: center;
    justify-content: center;
    gap: 1px;
    cursor: pointer;
    position: relative;
    transition:
      background 0.15s,
      color 0.15s,
      transform 0.08s;
  }
  .round:active {
    transform: scale(0.94);
  }
  .round:disabled {
    opacity: 0.35;
    cursor: default;
  }
  .round .label {
    position: absolute;
    top: calc(100% + 4px);
    font-size: 0.75rem;
    font-weight: 600;
    color: var(--muted);
    white-space: nowrap;
  }
  .round.active {
    background: var(--accent);
    border-color: var(--accent);
    color: var(--accent-ink);
  }
  .round.mic {
    width: 92px;
    height: 92px;
    background: var(--accent);
    border-color: var(--accent);
    color: var(--accent-ink);
  }
  /* Pegel als Ring um die Aufnahmetaste */
  .round.mic.recording {
    box-shadow: 0 0 0 calc(4px + var(--level, 0) * 18px) var(--accent-soft);
    transition: box-shadow 0.08s linear;
  }
  .status {
    margin: 10px 0 0;
    min-height: 1.45em;
    text-align: center;
    color: var(--muted);
  }
  .legend {
    margin: -6px 0 0;
    display: flex;
    gap: 6px 10px;
    align-items: center;
    justify-content: center;
    flex-wrap: wrap;
  }
  .swatch {
    display: inline-block;
    width: 18px;
    height: 6px;
    border-radius: 3px;
    margin-right: -4px;
  }
  .swatch.target {
    height: 10px;
    border-radius: 5px;
    background: var(--muted);
    opacity: 0.3;
  }
  .swatch.ref {
    background: var(--muted);
    opacity: 0.45;
  }
  .swatch.own {
    height: 3px;
    background: var(--ink);
  }
  .verdict {
    border-radius: 12px;
    padding: 10px 14px;
    display: flex;
    flex-direction: column;
    gap: 6px;
  }
  .verdict p {
    margin: 0;
  }
  .verdict.good {
    background: var(--good-soft);
  }
  .verdict.bad {
    background: var(--bad-soft);
  }
  .verdict.none {
    background: var(--surface-2);
  }
  .verdict.hint {
    background: var(--mark);
  }
  .verdict.hint .head {
    color: var(--ink);
  }
  .lesson-pick {
    display: flex;
    flex-direction: column;
    gap: 4px;
  }
  .lesson-pick select {
    font: inherit;
    padding: 8px 10px;
    border-radius: 10px;
    border: 1px solid var(--line);
    background: var(--surface);
    color: var(--ink);
  }
  .verdict .head {
    display: flex;
    align-items: center;
    gap: 8px;
    font-weight: 700;
    font-size: 1.1rem;
  }
  .verdict.good .head {
    color: var(--good);
  }
  .verdict.bad .head {
    color: var(--bad);
  }
  .sylls {
    list-style: none;
    margin: 0;
    padding: 0;
    display: flex;
    flex-direction: column;
    gap: 4px;
  }
  .sylls li {
    display: flex;
    align-items: center;
    gap: 10px;
  }
  .sylls .zh {
    font-size: 1.6rem;
  }
  .sylls .ok,
  .sylls .no {
    display: inline-flex;
    align-items: center;
    gap: 4px;
    font-weight: 600;
  }
  .sylls .ok {
    color: var(--good);
  }
  .sylls .no {
    color: var(--bad);
  }
  .after {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 8px;
    flex-wrap: wrap;
  }
  .verdict .sound-line {
    font-size: 1rem;
  }
  .verdict .head.ok {
    color: var(--good);
  }
  .verdict .head.no {
    color: var(--bad);
  }
  .judges {
    display: flex;
    flex-direction: column;
    align-items: flex-end;
    gap: 6px;
    margin-left: auto;
  }
  .judge {
    display: flex;
    align-items: center;
    gap: 6px;
  }
  .nav {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 10px;
  }
  .row.wrap {
    flex-wrap: wrap;
    gap: 8px;
  }
</style>

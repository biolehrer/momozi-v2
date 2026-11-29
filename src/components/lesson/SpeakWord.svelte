<script lang="ts">
  // Sprechübung in der Lektion (lib/lesson/speak.ts): ein Wort hören und nachsprechen. Die App prüft auf dem Gerät Ton,
  // groben Laut und Hauch (lib/speech/word-check.ts, nachsichtiges Urteil lessonOk: bei Zweisilbern zählt nur die
  // erste Silbe). Nichts davon zählt als Fehler: Überspringen geht immer, nach höchstens zwei Versuchen geht es weiter,
  // „Ich kann gerade nicht sprechen“ blendet Sprechübungen für eine Weile aus. Die Aufnahme bleibt im Arbeitsspeicher.
  // Pinyin nach der Pinyin-Stufe wie bei den Wortabfragen, nach dem ersten Versuch immer.
  import { onDestroy, onMount } from 'svelte'
  import Hanzi from '../Hanzi.svelte'
  import Icon from '../Icon.svelte'
  import Pinyin from '../Pinyin.svelte'
  import SpeakButton from '../SpeakButton.svelte'
  import { audio, hasWordAudio, playKey, wordAudioUrl } from '../../lib/audio.svelte'
  import { course } from '../../lib/course.svelte'
  import { shortMeaning } from '../../lib/lesson/distractors'
  import { SPEAK_PAUSE_MINUTES, SPEAK_TRIES } from '../../lib/lesson/speak'
  import { Peek } from '../../lib/peek.svelte'
  import { showsPinyin, type PinyinShow } from '../../lib/pinyin-mode'
  import { NEUTRAL_HINT, sandhiNote, secondSyllableHint, soundFeedback, toneHead, toneHint } from '../../lib/speech/feedback'
  import { loadBuffer, mic, record, releaseAudio, stopRecording } from '../../lib/speech/mic.svelte'
  import { soundFeatures, type Features, type Template } from '../../lib/speech/sound'
  import { loadTemplates } from '../../lib/speech/templates'
  import { checkWord, lessonOk, secondSyllableSlip, tonesOfKey, type WordCheck } from '../../lib/speech/word-check'
  import { app } from '../../lib/state.svelte'
  import { coloredChars, toneClass } from '../../lib/tone-colors'

  let { key, pinyin, onnext, onpause }: { key: string; pinyin: PinyinShow; onnext: () => void; onpause: () => void } = $props()

  const data = course.data!
  const w = $derived(data.words.get(key)!)
  const chars = $derived([...w.s])
  /** Tonfarben der Zeichen („Töne farbig“), bis ein Versuch bewertet ist; danach zeigen sie die Bewertung */
  const charTones = $derived(app.settings.toneColors ? (coloredChars(w.s, w.n)?.map((c) => c.tone) ?? []) : [])
  const oneSyllable = $derived(tonesOfKey(key).length === 1)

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
  const sound = $derived(check ? soundFeedback(check, key) : null)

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
    if (i === 0) return s?.ok === false || sound?.ok === false ? 'bad' : s?.ok ? 'good' : null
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

<div class="ex">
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
    <p class="muted">{shortMeaning(w.m)}</p>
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

  <p class="status small" role="status">
    {#if mic.phase === 'starting'}
      Mikrofon wird geöffnet …
    {:else if mic.phase === 'listening'}
      {mic.heard ? 'Ich höre dich …' : 'Sprich jetzt.'}
    {:else if mic.error === 'denied'}
      Das Mikrofon ist für diese Seite gesperrt. Überspring die Übung oder erlaube es in den Website-Einstellungen des Browsers.
    {:else if mic.error === 'nodevice'}
      Kein Mikrofon gefunden. Überspring die Übung einfach.
    {:else if mic.error}
      Das Mikrofon ließ sich nicht öffnen. Noch einmal versuchen oder überspringen.
    {:else if missed === 'silent'}
      Nichts gehört. Tippe aufs Mikrofon und sprich gleich danach.
    {:else if missed === 'short'}
      Zu kurz, um den Ton zu hören. Sprich das Wort etwas gedehnter.
    {:else if !check}
      Hör dir das Wort an, tippe aufs Mikrofon und sprich nach.
    {/if}
  </p>

  {#if !finished}
    <p class="pause">
      <button class="link" disabled={listening} onclick={onpause}>Ich kann gerade nicht sprechen</button>
      <span class="small muted">(Sprechübungen {SPEAK_PAUSE_MINUTES} Minuten aus)</span>
    </p>
  {/if}

  {#if check && check.status === 'ok'}
    {@const first = check.syllables[0]}
    {@const count = check.syllables.length}
    <div class="verdict" class:good={ok} class:bad={!ok} role="status">
      <p class="head">
        <Icon name={ok ? 'check' : 'close'} size={20} stroke={3} />
        {ok ? 'Gut gesprochen!' : 'Noch nicht ganz.'}
      </p>
      {#if first.ok === false}
        <p class="small">
          <strong>{count > 1 ? `${chars[0]}: ` : ''}{toneHead(first)}.</strong>
          {`${sandhiNote(key, 0, first)} ${toneHint(first, 0, count)}`.trim()}
        </p>
      {/if}
      {#if sound && !sound.ok}
        <p class="small"><strong>{sound.head}.</strong> {sound.text ?? ''}</p>
      {/if}
      <!-- zur zweiten Silbe nur ein Hinweis, und nur, wenn die erste passt: ein Tipp auf einmal -->
      {#if first.ok !== false && secondSyllableSlip(check)}<p class="small muted">{secondSyllableHint(check.syllables[1])}</p>{/if}
      {#if check.neutralTooLong}<p class="small muted">{NEUTRAL_HINT}</p>{/if}
      {#if !ok}
        <p class="small muted">{tries < SPEAK_TRIES ? 'Hör noch einmal hin und versuch es erneut.' : 'Kein Problem, weiter geht’s.'}</p>
      {/if}
    </div>
  {/if}
</div>

<div class="dock bottom">
  <div class="dock-inner">
    {#if finished}
      <button class="btn primary" class:good={ok} onclick={onnext}>Weiter <kbd class="key">↵</kbd></button>
    {:else}
      <button class="btn" disabled={listening} onclick={onnext}>{tries ? 'Weiter' : 'Überspringen'}</button>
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
  .status {
    margin: 12px 0 0;
    min-height: 1.45em;
    text-align: center;
    color: var(--muted);
  }
  .pause {
    margin: 6px 0 0;
    text-align: center;
  }
  .link {
    border: none;
    background: none;
    padding: 6px 4px;
    font: inherit;
    font-weight: 600;
    color: var(--accent);
    text-decoration: underline;
    text-underline-offset: 3px;
    cursor: pointer;
  }
  .link:disabled {
    opacity: 0.4;
    cursor: default;
  }
  .hz-big .good {
    color: var(--good);
  }
  .hz-big .bad {
    color: var(--bad);
  }
  .verdict {
    margin-top: 12px;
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
    background: var(--surface-2);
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
</style>

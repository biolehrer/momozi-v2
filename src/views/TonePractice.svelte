<script lang="ts">
  // Hörübung Töne (#/toene-ueben), Vollbild wie eine Lektion: Ein Wort erklingt, man wählt seinen Ton.
  // Wörter aus content/toene.json (practice), nur mit Aufnahme, die vier Töne gleich oft (lib/tones.ts toneRound).
  // Falsch erkannte Wörter kommen am Ende der Runde noch einmal. Keine XP, die Übung zählt für die Tagesserie.
  import { onDestroy, onMount } from 'svelte'
  import Hanzi from '../components/Hanzi.svelte'
  import Icon from '../components/Icon.svelte'
  import RollNumber from '../components/RollNumber.svelte'
  import Pinyin from '../components/Pinyin.svelte'
  import SpeakButton from '../components/SpeakButton.svelte'
  import ToneContour from '../components/tones/ToneContour.svelte'
  import { audio, hasWordAudio, playKey, preloadKeys, stopAudio } from '../lib/audio.svelte'
  import { course } from '../lib/course.svelte'
  import { shortMeaning } from '../lib/lesson/distractors'
  import { numSyllableToMarked } from '../lib/pinyin'
  import { makeRng, seedFrom } from '../lib/rng'
  import { back } from '../lib/router.svelte'
  import { app } from '../lib/state.svelte'
  import { learnedNow, streak, streakStep } from '../lib/streak.svelte'
  import {
    answerDrill,
    drillFinished,
    drillKey,
    drillProgress,
    singleTone,
    startDrill,
    syllablesOfKey,
    toneRound,
    type ToneDrill,
    type ToneNumber,
  } from '../lib/tones'

  const ROUND = 10
  const CHOICES = [1, 2, 3, 4] as const
  const data = course.data!

  let drill = $state.raw<ToneDrill | null>(null)
  /** das Wort, das gerade zu hören ist (bleibt bei der Rückmeldung stehen, während die Runde schon weiterzählt) */
  let current = $state<string | null>(null)
  let step = $state(0)
  let chosen = $state<ToneNumber | null>(null)
  let chosenAt = 0
  let finished = $state(false)
  let streakStarted = $state(false)
  // erste Übung des Tages: Die Serie zählt sichtbar weiter, die Anzeige leuchtet kurz auf
  const streakRise = $derived(streakStarted ? streakStep(streak) : undefined)
  const streakDays = $derived(streakRise?.to ?? streak.days)

  async function waitForAudio(ms: number) {
    const until = Date.now() + ms
    while (!audio.ready && Date.now() < until) await new Promise((r) => setTimeout(r, 50))
  }

  onMount(async () => {
    await waitForAudio(4000)
    newRound()
  })

  onDestroy(stopAudio)

  function newRound() {
    const pool = data.tones?.practice ?? []
    const keys = audio.ready ? toneRound(pool, ROUND, makeRng(seedFrom(`toene:${Date.now()}`)), hasWordAudio) : []
    drill = startDrill(keys)
    finished = false
    chosen = null
    current = drillKey(drill) ?? null
    step++
    present()
  }

  /** aktuelles Wort abspielen und die nächsten vorab laden */
  function present() {
    if (!drill || !current) return
    if (app.settings.autoplay) playKey(current)
    preloadKeys(drill.queue.slice(drill.pos + 1, drill.pos + 3))
  }

  const word = $derived(current ? data.words.get(current) : undefined)
  const tone = $derived(current ? singleTone(current) : null)
  /** Silbe ohne Ton in Zahlenschreibweise ("mai", "nv") */
  const bare = $derived(current ? (syllablesOfKey(current)[0] ?? '').replace(/[1-5]$/, '') : '')
  const withTone = (t: number) => numSyllableToMarked(`${bare}${t}`)

  function choose(t: ToneNumber) {
    if (chosen || !drill || !tone) return
    chosen = t
    chosenAt = performance.now()
    drill = answerDrill(drill, t === tone)
    // Falsch: das Wort gleich noch einmal hören, jetzt mit dem richtigen Ton vor Augen
    if (t !== tone && current && app.settings.autoplay) playKey(current)
  }

  function next() {
    if (!drill) return
    chosen = null
    if (drillFinished(drill)) {
      void finish()
      return
    }
    current = drillKey(drill) ?? null
    step++
    present()
  }

  async function finish() {
    stopAudio()
    streakStarted = !streak.today
    finished = true
    await learnedNow().catch(() => {})
  }

  function leave() {
    stopAudio()
    back('/toene')
  }

  function onkeydown(e: KeyboardEvent) {
    if (e.key === 'Escape') return leave()
    if (finished) {
      if (e.key === 'Enter' && !e.repeat) {
        e.preventDefault()
        newRound()
      }
      return
    }
    const n = Number(e.key)
    if (!chosen && n >= 1 && n <= 4) choose(n as ToneNumber)
    // kurz warten, damit dieselbe Taste nicht gleich die Rückmeldung überspringt
    else if (chosen && e.key === 'Enter' && !e.repeat && performance.now() - chosenAt > 150) {
      e.preventDefault()
      next()
    }
  }

  const correct = $derived(chosen !== null && chosen === tone)
</script>

<svelte:window {onkeydown} />

<svelte:head><title>Töne üben – Momozì 2</title></svelte:head>

<div class="drill">
  <div class="top">
    <button class="icon-btn" aria-label="Übung schließen" onclick={leave}><Icon name="close" /></button>
    {#if !finished}
      <div
        class="progress"
        role="progressbar"
        aria-label="Fortschritt"
        aria-valuemin={0}
        aria-valuemax={100}
        aria-valuenow={Math.round(100 * (drill ? drillProgress(drill) : 0))}
      >
        <span style="width: {100 * (drill ? drillProgress(drill) : 0)}%"></span>
      </div>
    {/if}
  </div>

  <div class="body">
    {#if !drill}
      <p class="muted center loading">Übung wird vorbereitet …</p>
    {:else if finished}
      <div class="done">
        <div class="seal" aria-hidden="true"><span lang="zh-Hans">好</span></div>
        <h1>Runde geschafft!</h1>
        <p class="muted">Beim ersten Versuch richtig: {drill.firstRight} von {drill.total}</p>
        <div class="scores">
          {#each CHOICES as t (t)}
            {@const s = drill.score[t]}
            {#if s.total}
              <div class="score" class:perfect={s.right === s.total}>
                <ToneContour tone={t} size={36} />
                <span class="grow">{t}. Ton</span>
                <span><strong>{s.right}</strong> von {s.total}</span>
              </div>
            {/if}
          {/each}
        </div>
        <div class="streak" class:ignite={streakStarted} class:streak-pop={streakStarted} style="--pop-delay: 0.45s">
          <span class="flame"><Icon name="flame" size={24} /></span>
          <span><strong><RollNumber from={streakRise?.from} to={streakDays} delay={500} /></strong> {streakDays === 1 ? 'Tag' : 'Tage'} in Folge</span>
        </div>
      </div>
      <div class="dock bottom">
        <div class="dock-inner">
          <button class="btn" onclick={leave}>Fertig</button>
          <button class="btn primary" onclick={newRound}>Noch eine Runde <kbd class="key">↵</kbd></button>
        </div>
      </div>
    {:else if !current || !word || !tone}
      <div class="empty">
        <p>
          {data.tones
            ? 'Die Aussprache konnte nicht geladen werden. Ohne Ton geht die Hörübung nicht. Mit Internetverbindung noch einmal versuchen.'
            : 'Die Hörübung ist noch nicht verfügbar.'}
        </p>
        <button class="btn primary" onclick={leave}>Zurück</button>
      </div>
    {:else}
      {#key step}
        <div class="ex card-in">
          <p class="ex-label">Welchen Ton hörst du?</p>
          <div class="prompt">
            <SpeakButton size="lg" label="Noch einmal anhören" onclick={() => playKey(current!)} active={audio.playing === current} />
            <p class="syllable" class:revealed={!!chosen}>
              {#if chosen}<span class="tone{tone}">{withTone(tone)}</span>{:else}{withTone(5)}{/if}
            </p>
          </div>
          <div class="choices">
            {#each CHOICES as t (t)}
              <button
                class="option choice"
                class:good={!!chosen && t === tone}
                class:bad={chosen === t && t !== tone}
                class:dim={!!chosen && t !== tone && chosen !== t}
                disabled={!!chosen}
                onclick={() => choose(t)}
              >
                <kbd class="key">{t}</kbd>
                <ToneContour tone={t} size={44} />
                <span class="choice-py">{withTone(t)}</span>
                <span class="muted small">{t}. Ton</span>
              </button>
            {/each}
          </div>
        </div>
      {/key}
    {/if}
  </div>

  {#if chosen && word && tone && !finished}
    <div class="feedback" class:good={correct} class:bad={!correct} role="status">
      <div class="fb-inner">
        <div class="fb-head">
          <span class="fb-icon"><Icon name={correct ? 'check' : 'close'} size={20} stroke={3} /></span>
          <strong>{correct ? 'Richtig!' : `Das war der ${tone}. Ton.`}</strong>
        </div>
        <div class="fb-word">
          <span class="zh" lang="zh-Hans"><Hanzi s={word.s} n={word.n} /></span>
          <span class="muted"><Pinyin n={word.n} /></span>
          <span>{shortMeaning(word.m)}</span>
        </div>
        <button class="btn block" class:good={correct} class:primary={!correct} onclick={next}>
          Weiter <kbd class="key">↵</kbd>
        </button>
      </div>
    </div>
  {/if}
</div>

<style>
  .drill {
    min-height: 100dvh;
  }
  .top {
    position: sticky;
    top: 0;
    z-index: 6;
    background: var(--bg);
    display: flex;
    align-items: center;
    gap: 10px;
    padding: calc(var(--safe-top) + 6px) 14px 6px 6px;
    max-width: 760px;
    margin: 0 auto;
    min-height: 56px;
  }
  .progress {
    flex: 1;
    height: 12px;
    border-radius: 6px;
    background: var(--surface-2);
    overflow: hidden;
  }
  .progress span {
    display: block;
    height: 100%;
    background: var(--accent);
    border-radius: 6px;
    transition: width 0.35s ease;
  }
  .body {
    max-width: 680px;
    margin: 0 auto;
    padding: 4px 20px calc(190px + var(--safe-bottom));
  }
  .card-in {
    animation: card-in 0.2s ease-out;
  }
  .loading {
    padding-top: 30vh;
  }
  .empty {
    padding-top: 20vh;
    display: flex;
    flex-direction: column;
    align-items: center;
    gap: 16px;
    text-align: center;
  }
  .syllable {
    font-size: 2.2rem;
    font-weight: 600;
    letter-spacing: 0.02em;
    min-height: 1.3em;
  }
  .choices {
    display: grid;
    gap: 10px;
    grid-template-columns: repeat(2, minmax(0, 1fr));
  }
  .choice {
    flex-direction: column;
    justify-content: center;
    text-align: center;
    gap: 4px;
    min-height: 120px;
  }
  .choice-py {
    font-size: 1.5rem;
    font-weight: 600;
  }
  @media (min-width: 700px) {
    .choices {
      grid-template-columns: repeat(4, minmax(0, 1fr));
    }
  }

  /* Rückmeldung unten (wie in der Lektion) */
  .feedback {
    position: fixed;
    left: 0;
    right: 0;
    bottom: 0;
    z-index: 30;
    padding: 16px 20px calc(16px + var(--safe-bottom));
    border-top: 1px solid var(--line);
    animation: slide-up 0.2s ease-out;
  }
  .feedback.good {
    background: var(--good-soft);
  }
  .feedback.bad {
    background: var(--bad-soft);
  }
  .fb-inner {
    max-width: 680px;
    margin: 0 auto;
    display: flex;
    flex-direction: column;
    gap: 10px;
  }
  .fb-head {
    display: flex;
    align-items: center;
    gap: 10px;
    font-size: 1.2rem;
  }
  .good .fb-head {
    color: var(--good);
  }
  .bad .fb-head {
    color: var(--bad);
  }
  .fb-icon {
    width: 32px;
    height: 32px;
    border-radius: 50%;
    display: inline-flex;
    align-items: center;
    justify-content: center;
    background: currentColor;
  }
  .fb-icon :global(svg) {
    color: var(--surface);
  }
  .fb-word {
    display: flex;
    flex-wrap: wrap;
    align-items: baseline;
    gap: 4px 10px;
  }
  .fb-word .zh {
    font-size: 1.7rem;
  }
  @keyframes slide-up {
    from {
      transform: translateY(100%);
    }
  }

  /* Abschluss */
  .done {
    display: flex;
    flex-direction: column;
    align-items: center;
    gap: 14px;
    padding-top: 6vh;
    text-align: center;
  }
  .done h1 {
    margin: 0;
  }
  .done p {
    margin: 0;
  }
  /* Siegel wie am Ende einer Lektion (components/lesson/Done.svelte) */
  .seal {
    width: 116px;
    height: 116px;
    border-radius: 22px;
    background: var(--seal);
    color: var(--seal-ink);
    display: flex;
    align-items: center;
    justify-content: center;
    box-shadow:
      inset 0 0 0 5px rgb(255 255 255 / 0.18),
      0 10px 30px rgb(184 67 44 / 0.3);
    transform: rotate(-4deg);
    animation: stamp 0.45s cubic-bezier(0.2, 0.8, 0.3, 1.2) both;
  }
  .seal span {
    font-family: var(--font-zh);
    font-size: 76px;
    line-height: 1;
  }
  @keyframes stamp {
    from {
      opacity: 0;
      transform: scale(1.7) rotate(-14deg);
    }
    70% {
      opacity: 1;
      transform: scale(0.94) rotate(-3deg);
    }
  }
  .scores {
    width: 100%;
    max-width: 360px;
    display: flex;
    flex-direction: column;
    gap: 8px;
  }
  .score {
    display: flex;
    align-items: center;
    gap: 12px;
    padding: 8px 14px;
    border-radius: 12px;
    background: var(--surface);
    border: 1px solid var(--line);
    text-align: left;
  }
  .score.perfect {
    border-color: var(--good);
  }
  .grow {
    flex: 1;
  }
  .streak {
    display: flex;
    align-items: center;
    gap: 8px;
  }
  .flame {
    color: var(--accent);
    display: inline-flex;
  }
  .streak.ignite .flame {
    animation: ignite 0.6s ease-out 0.35s both;
  }
  @keyframes ignite {
    from {
      transform: scale(0.4);
      opacity: 0;
    }
    60% {
      transform: scale(1.25);
    }
  }
</style>

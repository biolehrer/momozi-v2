<script lang="ts">
  // Eine Etappe unter „Pinyin üben“ (#/pinyin/etappe?id=…), Vollbild wie eine Lektion. Erst die Laute der Etappe mit
  // Aussprachehilfen und Beispielsilben zum Antippen, dann eine kurze Runde (lib/pinyin-course.ts, drillItems):
  // „Welche Silbe hörst du?“ mit ähnlichen Silben im selben Ton und in den Schreib-Etappen „Wie schreibt man das?“ mit
  // falschen Schreibweisen daneben. Nur Silben mit Aufnahme erklingen; falsche Antworten kommen am Ende noch einmal.
  // Keine XP, die Runde zählt für die Tagesserie und hakt die Etappe im Pfad ab.
  import { onDestroy, onMount } from 'svelte'
  import Icon from '../../components/Icon.svelte'
  import RichText from '../../components/RichText.svelte'
  import SpeakButton from '../../components/SpeakButton.svelte'
  import SyllableChip from '../../components/pinyin/SyllableChip.svelte'
  import { audio, hasSyllableAudio, playSyllable, preloadSyllables, stopAudio } from '../../lib/audio.svelte'
  import { course } from '../../lib/course.svelte'
  import {
    allStages,
    answerRun,
    drillItems,
    MIN_ROUND,
    ROUND_SIZE,
    runFinished,
    runItem,
    runProgress,
    stageAfter,
    startRun,
    type DrillItem,
    type PinyinRun,
  } from '../../lib/pinyin-course'
  import { finishStage, loadPinyinProgress, pinyinProgress } from '../../lib/pinyin-progress.svelte'
  import { markSyllable, splitSyllableKey } from '../../lib/pinyin-table'
  import { makeRng, seedFrom } from '../../lib/rng'
  import { back, go, route } from '../../lib/router.svelte'
  import { app } from '../../lib/state.svelte'
  import { learnedNow, streak } from '../../lib/streak.svelte'

  const file = course.data?.pinyin ?? null
  const stage = file ? allStages(file).find((s) => s.id === route.query.get('id')) : undefined
  const after = file && stage ? stageAfter(file, stage.id) : undefined

  type Phase = 'learn' | 'drill' | 'done'
  let phase = $state<Phase>('learn')
  let run = $state.raw<PinyinRun | null>(null)
  /** Aufgabe, die gerade zu sehen ist (bleibt bei der Rückmeldung stehen, während die Runde schon weiterzählt) */
  let item = $state.raw<DrillItem | null>(null)
  let step = $state(0)
  let chosen = $state<string | null>(null)
  let chosenAt = 0
  let streakStarted = $state(false)
  /** zu wenige Aufnahmen für eine Runde */
  let tooFew = $state(false)

  void loadPinyinProgress()
  const wasDone = $derived(!!stage && !!pinyinProgress.value.stages[stage.id])

  onMount(() => {
    if (stage && audio.ready) preloadSyllables(stage.sounds.flatMap((s) => s.examples))
  })
  onDestroy(stopAudio)

  /** Anzeige mit Tonzeichen („jv3“ → jǚ) */
  function show(key: string): string {
    const p = splitSyllableKey(key)
    return p ? markSyllable(p.syllable, p.tone) : key
  }

  async function startDrill() {
    if (!stage) return
    // Aufnahmen kommen mit dem Index; kurz warten, falls er noch lädt
    const until = Date.now() + 4000
    while (!audio.ready && Date.now() < until) await new Promise((r) => setTimeout(r, 50))
    const items = drillItems(stage, ROUND_SIZE, makeRng(seedFrom(`pinyin:${stage.id}:${Date.now()}`)), hasSyllableAudio)
    if (items.length < MIN_ROUND) {
      tooFew = true
      return
    }
    tooFew = false
    run = startRun(items)
    phase = 'drill'
    present()
  }

  function present() {
    if (!run) return
    item = runItem(run) ?? null
    chosen = null
    step++
    if (!item) return
    if (app.settings.autoplay) playSyllable(item.say)
    preloadSyllables(run.queue.slice(run.pos + 1, run.pos + 3).map((x) => x.say))
  }

  function choose(option: string) {
    if (chosen || !run || !item) return
    chosen = option
    chosenAt = performance.now()
    run = answerRun(run, option === item.say)
    // falsch: gleich noch einmal hören, jetzt mit der richtigen Silbe vor Augen
    if (option !== item.say && app.settings.autoplay) playSyllable(item.say)
  }

  /** nach der Antwort: Silben zum Vergleichen anhören */
  function listenTo(option: string) {
    if (hasSyllableAudio(option)) playSyllable(option)
  }

  async function next() {
    if (!run) return
    if (runFinished(run)) {
      await finish()
      return
    }
    present()
  }

  async function finish() {
    if (!run || !stage) return
    stopAudio()
    streakStarted = !streak.today
    phase = 'done'
    item = null
    await Promise.all([finishStage(stage.id, run.total ? run.firstRight / run.total : 0), learnedNow()]).catch(() => {})
  }

  function leave() {
    stopAudio()
    back('/pinyin')
  }

  function onkeydown(e: KeyboardEvent) {
    if (e.key === 'Escape') return leave()
    if (phase === 'learn') {
      if (e.key === 'Enter' && !e.repeat && !(e.target instanceof HTMLButtonElement)) void startDrill()
      return
    }
    if (phase === 'done') {
      if (e.key === 'Enter' && !e.repeat) {
        e.preventDefault()
        void startDrill()
      }
      return
    }
    if (!item) return
    const n = Number(e.key)
    if (!chosen && n >= 1 && n <= item.options.length) choose(item.options[n - 1])
    else if (chosen && e.key === 'Enter' && !e.repeat && performance.now() - chosenAt > 150) {
      e.preventDefault()
      void next()
    }
  }

  const correct = $derived(!!item && chosen === item.say)
</script>

<svelte:window {onkeydown} />

<svelte:head><title>{stage ? `${stage.title} – Pinyin üben` : 'Pinyin üben'} – Momozì 2</title></svelte:head>

<div class="stage">
  <div class="top">
    <button class="icon-btn" aria-label={phase === 'drill' ? 'Übung schließen' : 'Schließen'} onclick={leave}><Icon name="close" /></button>
    {#if phase === 'drill' && run}
      <div class="progress" role="progressbar" aria-label="Fortschritt" aria-valuemin={0} aria-valuemax={100} aria-valuenow={Math.round(100 * runProgress(run))}>
        <span style="width: {100 * runProgress(run)}%"></span>
      </div>
    {/if}
  </div>

  <div class="body">
    {#if !stage}
      <div class="empty">
        <p>Diese Etappe gibt es nicht.</p>
        <button class="btn primary" onclick={() => go('/pinyin', { replace: true })}>Zum Pinyin-Pfad</button>
      </div>
    {:else if phase === 'learn'}
      <div class="learn card-in">
        <h1>{stage.title}</h1>
        <p class="goal">{stage.goal}</p>
        {#if stage.intro}<p class="intro"><RichText text={stage.intro} /></p>{/if}
        <div class="sounds">
          {#each stage.sounds as s (s.sound)}
            <section class="sound">
              <h2 class="sound-name">{s.sound}</h2>
              <p class="sound-text"><RichText text={s.text} /></p>
              <div class="chips">
                {#each s.examples as k (k)}<SyllableChip key={k} />{/each}
              </div>
            </section>
          {/each}
        </div>
        {#if stage.tip}<p class="tip"><RichText text={stage.tip} /></p>{/if}
        <p class="muted small">Tipp: Silben antippen zum Anhören.</p>
        {#if tooFew}
          <p class="notice" role="status">Für diese Etappe fehlen noch Aufnahmen. Die Hörübung kommt, sobald die Töne da sind.</p>
        {/if}
      </div>
      <div class="dock bottom">
        <div class="dock-inner">
          <button class="btn primary" onclick={startDrill}>{wasDone ? 'Noch einmal üben' : 'Üben'} <kbd class="key">↵</kbd></button>
        </div>
      </div>
    {:else if phase === 'done' && run}
      <div class="done">
        <div class="seal" aria-hidden="true"><span lang="zh-Hans">好</span></div>
        <h1>Etappe geschafft!</h1>
        <p class="muted">Beim ersten Versuch richtig: {run.firstRight} von {run.total}</p>
        <div class="streak" class:ignite={streakStarted}>
          <span class="flame"><Icon name="flame" size={24} /></span>
          <span><strong>{streak.days}</strong> {streak.days === 1 ? 'Tag' : 'Tage'} in Folge</span>
        </div>
      </div>
      <div class="dock bottom">
        <div class="dock-inner">
          <button class="btn" onclick={startDrill}>Noch eine Runde</button>
          {#if after}
            <button class="btn primary" onclick={() => go(`/pinyin/etappe?id=${after.id}`, { replace: true })}>Nächste Etappe</button>
          {:else}
            <button class="btn primary" onclick={leave}>Fertig</button>
          {/if}
        </div>
      </div>
    {:else if item}
      {#key step}
        <div class="ex card-in">
          <p class="ex-label">{item.kind === 'spell' ? 'Wie schreibt man, was du hörst?' : 'Welche Silbe hörst du?'}</p>
          <div class="prompt">
            <SpeakButton size="lg" label="Noch einmal anhören" onclick={() => playSyllable(item!.say)} active={audio.playing === `p:${item.say}`} />
          </div>
          <div class="choices" class:three={item.options.length === 3}>
            {#each item.options as o, i (o)}
              <button
                class="option choice"
                class:good={!!chosen && o === item.say}
                class:bad={chosen === o && o !== item.say}
                class:dim={!!chosen && o !== item.say && chosen !== o}
                class:playing={audio.playing === `p:${o}`}
                aria-disabled={!!chosen}
                onclick={() => (chosen ? listenTo(o) : choose(o))}
              >
                <kbd class="key">{i + 1}</kbd>
                <span class="choice-py">{show(o)}</span>
              </button>
            {/each}
          </div>
          {#if chosen && item.kind === 'listen'}<p class="muted small center">Tippe die Silben an, um sie zu vergleichen.</p>{/if}
        </div>
      {/key}
    {/if}
  </div>

  {#if phase === 'drill' && chosen && item}
    <div class="feedback" class:good={correct} class:bad={!correct} role="status">
      <div class="fb-inner">
        <div class="fb-head">
          <span class="fb-icon"><Icon name={correct ? 'check' : 'close'} size={20} stroke={3} /></span>
          <strong>{correct ? 'Richtig!' : item.kind === 'spell' ? `Richtig geschrieben: ${show(item.say)}` : `Das war ${show(item.say)}.`}</strong>
        </div>
        <button class="btn block" class:good={correct} class:primary={!correct} onclick={next}>
          Weiter <kbd class="key">↵</kbd>
        </button>
      </div>
    </div>
  {/if}
</div>

<style>
  .stage {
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
  .empty {
    padding-top: 20vh;
    display: flex;
    flex-direction: column;
    align-items: center;
    gap: 16px;
    text-align: center;
  }
  .center {
    text-align: center;
  }

  /* Laute der Etappe */
  .learn h1 {
    margin: 4px 0 4px;
    font-size: 1.7rem;
  }
  .goal {
    margin: 0 0 12px;
    font-weight: 600;
    color: var(--accent);
  }
  .intro {
    margin: 0 0 14px;
    line-height: 1.5;
  }
  .sounds {
    display: flex;
    flex-direction: column;
    gap: 10px;
    margin-bottom: 12px;
  }
  .sound {
    padding: 12px 14px 14px;
    border-radius: 16px;
    background: var(--surface);
    border: 1px solid var(--line);
  }
  .sound-name {
    margin: 0 0 4px;
    font-size: 1.45rem;
    font-weight: 750;
    color: var(--accent);
  }
  .sound-text {
    margin: 0 0 10px;
    line-height: 1.5;
  }
  .chips {
    display: flex;
    flex-wrap: wrap;
    gap: 8px;
  }
  .tip {
    margin: 0 0 12px;
    padding: 10px 14px;
    border-radius: 14px;
    background: var(--accent-soft);
    line-height: 1.5;
  }
  .notice {
    margin-top: 12px;
  }

  /* Runde */
  .choices {
    display: grid;
    gap: 10px;
    grid-template-columns: repeat(2, minmax(0, 1fr));
  }
  .choices.three {
    grid-template-columns: repeat(3, minmax(0, 1fr));
  }
  .choice {
    justify-content: center;
    text-align: center;
    min-height: 96px;
  }
  .choice-py {
    font-size: 1.7rem;
    font-weight: 600;
  }
  .choice.playing {
    box-shadow: 0 0 0 3px var(--accent-soft);
  }
  /* nach der Antwort nur noch zum Anhören, nicht abgeblendet bedienbar */
  .choice[aria-disabled='true'] {
    cursor: pointer;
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
    animation: ignite 0.6s ease-out 0.2s both;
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

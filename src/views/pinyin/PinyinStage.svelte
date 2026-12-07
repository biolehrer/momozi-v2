<script lang="ts">
  // Eine Etappe unter „Pinyin üben“ (#/pinyin/etappe?id=…), Vollbild wie eine Lektion. Erst die Laute der Etappe mit
  // kurzen Aussprachehilfen (Genaueres auf Antippen) und Beispielsilben zum Anhören, dann eine kurze Runde
  // (lib/pinyin-course.ts, drillItems):
  // „Welche Silbe hörst du?“ mit ähnlichen Silben im selben Ton und in den Schreib-Etappen „Wie schreibt man das?“ mit
  // falschen Schreibweisen daneben; dazu zwei Diktate: eine Silbe hören und ohne Ton selbst tippen, auf derselben
  // Tastatur wie bei „Zeichen tippen“ (components/LetterKeys.svelte), mit Hinweis bei typischen Schreibfehlern (lü, ju,
  // gui). Nur Silben mit Aufnahme erklingen; falsche Antworten kommen am Ende noch einmal. In den Laut-Etappen kann man
  // vor der Runde selbst nachsprechen und sich mit der Vorlage vergleichen (components/pinyin/SyllableMimic.svelte).
  // Die Runde ist gebaut wie eine Lektion (app.css „Lektion“): oben die Hörtaste mit dem Ziel der Etappe als Hinweis,
  // die Antworten unten im Daumenbereich, im Querformat Aufgabe links und Antworten rechts. Nach einer Verwechslung
  // erklingen beide Silben nacheinander, die Rückmeldung zeigt sie zum Vergleichen mit den Hilfen der beiden Laute
  // (contrastSounds).
  // Keine XP, die Runde zählt für die Tagesserie und hakt die Etappe im Pfad ab. Der Abschluss bleibt ruhig, mit einem
  // Häkchen statt Siegel oder Stempel (Wunsch des Nutzers vom 7.12.2026: hier wirkt das eher ablenkend).
  import { onDestroy, onMount } from 'svelte'
  import FeedbackSheet from '../../components/FeedbackSheet.svelte'
  import LetterKeys from '../../components/LetterKeys.svelte'
  import OptionMark from '../../components/lesson/OptionMark.svelte'
  import Icon from '../../components/Icon.svelte'
  import RollNumber from '../../components/RollNumber.svelte'
  import SoundHint from '../../components/SoundHint.svelte'
  import SpeakButton from '../../components/SpeakButton.svelte'
  import SyllableChip from '../../components/pinyin/SyllableChip.svelte'
  import SyllableMimic from '../../components/pinyin/SyllableMimic.svelte'
  import MouthSketches from '../../components/pinyin/MouthSketches.svelte'
  import { audio, hasSyllableAudio, playSyllable, preloadSyllables, stopAudio, syllableQuality } from '../../lib/audio.svelte'
  import { course } from '../../lib/course.svelte'
  import { haptic } from '../../lib/haptics'
  import {
    allStages,
    answerRun,
    contrastSounds,
    checkDictation,
    compareDictation,
    splitTyped,
    DICTATE_PER_ROUND,
    dictationNote,
    drillItems,
    hintFits,
    mimicSyllables,
    missedSyllables,
    MIN_ROUND,
    ROUND_SIZE,
    runFinished,
    runItem,
    runProgress,
    stageAfter,
    soundEntries,
    stageSketches,
    sketchesFor,
    differingParts,
    startRun,
    unitOf,
    type DrillItem,
    type PinyinRun,
  } from '../../lib/pinyin-course'
  import { finishStage, loadPinyinProgress, pinyinProgress } from '../../lib/pinyin-progress.svelte'
  import { markSyllable, splitSyllableKey } from '../../lib/pinyin-table'
  import { makeRng, seedFrom } from '../../lib/rng'
  import { micSupported } from '../../lib/speech/mic.svelte'
  import { back, go, route } from '../../lib/router.svelte'
  import { app } from '../../lib/state.svelte'
  import { learnedNow, streak, streakStep } from '../../lib/streak.svelte'

  const file = course.data?.pinyin ?? null
  const stage = file ? allStages(file).find((s) => s.id === route.query.get('id')) : undefined
  const after = file && stage ? stageAfter(file, stage.id) : undefined
  const unit = file && stage ? unitOf(file, stage.id) : undefined

  type Phase = 'learn' | 'drill' | 'done'
  let phase = $state<Phase>('learn')
  let run = $state.raw<PinyinRun | null>(null)
  /** Aufgabe, die gerade zu sehen ist (bleibt bei der Rückmeldung stehen, während die Runde schon weiterzählt) */
  let item = $state.raw<DrillItem | null>(null)
  let step = $state(0)
  let chosen = $state<string | null>(null)
  /** Diktat: was bisher getippt ist (ü als v) */
  let typed = $state('')
  const MAX_TYPED = 7
  let chosenAt = 0
  let streakStarted = $state(false)
  // erste Übung des Tages: Die Serie zählt sichtbar weiter, die Anzeige leuchtet kurz auf
  const streakRise = $derived(streakStarted ? streakStep(streak) : undefined)
  const streakDays = $derived(streakRise?.to ?? streak.days)
  /** zu wenige Aufnahmen für eine Runde */
  let tooFew = $state(false)
  /** Laute, deren genauere Erklärung aufgeklappt ist */
  let opened = $state<string[]>([])

  /** „Selbst sprechen“ aufgeklappt */
  let mimicOpen = $state(false)
  /** Titel der Etappe sind schon ihre Laute („b p m f d t n l“): dann steht er nicht noch einmal */
  const soundTitle = $derived(!!stage && stage.sounds.map((s) => s.sound).join(' ') === stage.title)
  /** so viele Aufgaben hat die Runde (Silben mit Aufnahme), für die Taste „Üben · 10 Aufgaben“ */
  const roundCount = $derived.by(() => {
    if (!stage || !audio.ready) return 0
    const n = drillItems(stage, ROUND_SIZE, makeRng(1), hasSyllableAudio, DICTATE_PER_ROUND).length
    return n >= MIN_ROUND ? n : 0
  })
  /** Laute der Etappe zum Lesen; die „wie im Deutschen“ zusammen in einer Zeile */
  const entries = $derived(stage ? soundEntries(stage.sounds) : [])
  function jumpTo(i: number) {
    const still = matchMedia('(prefers-reduced-motion: reduce)').matches
    document.getElementById(`laut-${i}`)?.scrollIntoView({ block: 'start', behavior: still ? 'auto' : 'smooth' })
  }

  function toggleMore(sound: string) {
    opened = opened.includes(sound) ? opened.filter((x) => x !== sound) : [...opened, sound]
  }

  /** Silben zum Nachsprechen: nur Aufnahmen, deren Silbe sicher stimmt (nicht nur nach Tonmaß ausgewählt) */
  const mimic = $derived(stage && audio.ready ? mimicSyllables(stage, (k) => hasSyllableAudio(k) && syllableQuality(k) !== 'tonmass') : [])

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
    const items = drillItems(stage, ROUND_SIZE, makeRng(seedFrom(`pinyin:${stage.id}:${Date.now()}`)), hasSyllableAudio, DICTATE_PER_ROUND)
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
    turn++
    item = runItem(run) ?? null
    chosen = null
    typed = ''
    step++
    if (!item) return
    if (app.settings.autoplay) playSyllable(item.say)
    preloadSyllables(run.queue.slice(run.pos + 1, run.pos + 3).map((x) => x.say))
  }

  function choose(option: string) {
    if (chosen || !run || !item) return
    chosen = option
    chosenAt = performance.now()
    haptic(option === item.say ? 'good' : 'bad')
    run = answerRun(run, option === item.say)
    // falsch: gleich noch einmal hören, jetzt mit der richtigen Silbe vor Augen, danach die gewählte zum Vergleich
    if (option !== item.say && app.settings.autoplay) void playInTurn([item.say, option])
  }

  /** zählt hoch, sobald eine neue Aufgabe kommt: Eine laufende Folge (playInTurn) hört dann auf */
  let turn = 0
  /** Silben nacheinander abspielen, jede erst, wenn die vorige verklungen ist */
  async function playInTurn(keys: readonly string[]) {
    const mine = ++turn
    const wait = (ms: number) => new Promise((r) => setTimeout(r, ms))
    for (const [i, k] of keys.entries()) {
      if (mine !== turn) return
      if (i) await wait(250)
      if (!hasSyllableAudio(k)) continue
      await playSyllable(k)
      const until = Date.now() + 4000
      while (mine === turn && audio.playing === `p:${k}` && Date.now() < until) await wait(60)
    }
  }

  /** Diktat: Eingabe prüfen (leer zählt nicht) */
  function checkTyped() {
    if (chosen || !run || !item || !typed) return
    const ok = checkDictation(typed, item.say)
    chosen = typed
    chosenAt = performance.now()
    haptic(ok ? 'good' : 'bad')
    run = answerRun(run, ok)
    if (!ok && app.settings.autoplay) playSyllable(item.say)
  }
  function typeKey(k: string) {
    if (!chosen && typed.length < MAX_TYPED) typed += k
  }
  const eraseKey = () => {
    if (!chosen) typed = typed.slice(0, -1)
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
    if (!run || !stage || !file) return
    stopAudio()
    streakStarted = !streak.today
    await loadPinyinProgress().catch(() => {})
    phase = 'done'
    item = null
    await Promise.all([finishStage(stage.id, run.total ? run.firstRight / run.total : 0), learnedNow()]).catch(() => {})
  }

  function leave() {
    turn++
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
        if (after) go(`/pinyin/etappe?id=${after.id}`, { replace: true })
        else leave()
      }
      return
    }
    if (!item) return
    if (item.kind === 'dictate') {
      if (chosen) {
        if (e.key === 'Enter' && !e.repeat && performance.now() - chosenAt > 150) {
          e.preventDefault()
          void next()
        }
        return
      }
      if (e.ctrlKey || e.metaKey || e.altKey) return
      const k = e.key.length === 1 ? e.key.toLowerCase() : e.key
      if (/^[a-z]$/.test(k)) typeKey(k)
      else if (k === 'ü') typeKey('v')
      else if (k === 'Backspace') eraseKey()
      else if (k === 'Enter') {
        e.preventDefault()
        checkTyped()
      }
      return
    }
    const n = Number(e.key)
    if (!chosen && n >= 1 && n <= item.options.length) choose(item.options[n - 1])
    else if (chosen && e.key === 'Enter' && !e.repeat && performance.now() - chosenAt > 150) {
      e.preventDefault()
      void next()
    }
  }

  const correct = $derived(!!item && !!chosen && (item.kind === 'dictate' ? checkDictation(chosen, item.say) : chosen === item.say))
  const note = $derived(item?.kind === 'dictate' && chosen && !correct ? dictationNote(chosen, item.say) : null)
  /** nach einer Verwechslung: die Laute, in denen sich richtige und gewählte Silbe unterscheiden, mit ihren Hilfen */
  const contrast = $derived(
    item?.kind === 'listen' && chosen && !correct && stage && unit ? contrastSounds(stage, unit.focus, [item.say, chosen]) : [],
  )
  /** im Abschluss: Silben, die beim ersten Versuch falsch waren */
  const missed = $derived(phase === 'done' && run ? missedSyllables(run).slice(0, 6) : [])
  /** Ziel der Etappe als Hinweis unter der Hörtaste: nur, wenn es die Laute der Antworten betrifft (hintFits) */
  const showHint = $derived(!!stage?.goal && !!item && item.kind !== 'dictate' && !!unit && hintFits(stage.goal, unit.focus, item.options))
  /**
   * nach einer Verwechslung: die Mundskizzen zu den beiden Lauten (nicht schon vor der Antwort, Wunsch des Nutzers vom
   * 7.12.2026: das Bild soll nicht dauernd vorsagen, sondern helfen, wenn man es braucht)
   */
  const missSketches = $derived(
    item?.kind === 'listen' && chosen && !correct && file && stage && unit ? sketchesFor(stageSketches(file, stage), unit.focus, [item.say, chosen]) : [],
  )
  const missParts = $derived(item?.kind === 'listen' && chosen && unit ? [...(differingParts(unit.focus, [item.say, chosen]) ?? [])] : [])
  /** Diktat: Getipptes in Anlaut und Auslaut; die Schreibmarke steht im Anlaut-Feld, solange er offen ist */
  const parts = $derived(splitTyped(typed))
  const inInitial = $derived(!typed || (!parts.final && parts.open))
  /** getippt, mit ü statt v */
  const shownTyped = (t: string) => t.replace(/v/g, 'ü')
</script>

<svelte:window {onkeydown} />

<svelte:head><title>{stage ? `${stage.title} – Pinyin` : 'Pinyin'} – Momozì 2</title></svelte:head>

<div class="stage" class:ex-page={phase === 'drill'}>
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
        <!-- Kopf: die Laute selbst sind der Titel und springen zu ihrer Erklärung (UI-Plan vom 7.12.2026: keine eigene
             Leiste mit denselben Buchstaben, keine Legende); in den Schreib-Etappen steht der Titel -->
        <header class="s-head">
          {#if unit}<p class="kicker">{unit.title}{#if !soundTitle && unit.focus !== 'spelling'}{` · ${stage.title}`}{/if}</p>{/if}
          {#if unit?.focus === 'spelling'}
            <h1>{stage.title}</h1>
          {:else}
            <h1 class="sound-title" aria-label={stage.title}>
              {#each entries as e, i (i)}<button class="st" onclick={() => jumpTo(i)}>{e.sounds.join(' ')}</button>{/each}
            </h1>
          {/if}
        </header>
        <p class="summary"><SoundHint text={stage.goal} /></p>
        {#if stage.intro}<p class="intro"><SoundHint text={stage.intro} /></p>{/if}
        <MouthSketches sketches={stageSketches(file!, stage)} />
        <ul class="sounds">
          {#each entries as s, i (s.sounds.join(' '))}
            {@const name = s.sounds.join(' ')}
            {@const isOpen = opened.includes(name)}
            <li class="sound" id="laut-{i}">
              <div class="sound-head" class:stack={[...name].length > 4}>
                <span class="sound-name">{name}</span>
                {#if s.more}
                  <button class="hint more-btn" aria-expanded={isOpen} onclick={() => toggleMore(name)}>
                    <span><SoundHint text={s.text} /></span>
                    <span class="chev" class:up={isOpen} aria-hidden="true"><Icon name="chevron" size={16} /></span>
                    <span class="sr-only">{isOpen ? 'Weniger' : 'Genauer'}</span>
                  </button>
                {:else}
                  <span class="hint"><SoundHint text={s.text} /></span>
                {/if}
              </div>
              {#if s.more && isOpen}<p class="more"><SoundHint text={s.more} /></p>{/if}
              <div class="chips">
                {#each s.examples as k (k)}<SyllableChip key={k} />{/each}
              </div>
            </li>
          {/each}
        </ul>
        {#if stage.tip}<p class="tip"><SoundHint text={stage.tip} /></p>{/if}
        {#if mimic.length && micSupported()}
          <!-- freiwillig: eine eingeklappte Zeile -->
          <div class="mimic-row">
            <button class="mimic-toggle" aria-expanded={mimicOpen} onclick={() => (mimicOpen = !mimicOpen)}>
              <Icon name="mic" size={20} />
              <span class="grow">Selbst sprechen <span class="muted small">freiwillig</span></span>
              <span class="chev" class:up={mimicOpen} aria-hidden="true"><Icon name="chevron" size={16} /></span>
            </button>
            {#if mimicOpen}<SyllableMimic items={mimic} heading={false} />{/if}
          </div>
        {/if}
        {#if tooFew}
          <p class="notice" role="status">Für diese Etappe fehlen noch Aufnahmen. Die Hörübung kommt, sobald die Töne da sind.</p>
        {/if}
      </div>
      <div class="dock bottom">
        <div class="dock-inner">
          <button class="btn primary" onclick={startDrill}>{wasDone ? 'Noch einmal üben' : 'Üben'}{#if roundCount}{` · ${roundCount} Aufgaben`}{/if} <kbd class="key">↵</kbd></button>
        </div>
      </div>
    {:else if phase === 'done' && run}
      <div class="done">
        <span class="done-check" aria-hidden="true"><Icon name="check" size={30} stroke={3} /></span>
        <!-- Ergebnis in einer Zeile, darunter groß die nächste Etappe und klein „Zur Liste“ (UI-Plan vom 7.12.2026) -->
        <h1>{stage.title}</h1>
        <p class="muted">Geschafft: {run.firstRight} von {run.total} beim ersten Mal richtig</p>
        {#if missed.length}
          <div class="missed">
            <p class="muted small">Noch einmal anhören</p>
            <div class="chips">{#each missed as k (k)}<SyllableChip key={k} />{/each}</div>
          </div>
        {/if}
        <!-- die Serie nur, wenn sie mit dieser Runde gewachsen ist (erste Übung des Tages) -->
        {#if streakStarted}
          <div class="streak ignite streak-pop" style="--pop-delay: 0.45s">
            <span class="flame"><Icon name="flame" size={24} /></span>
            <span><strong><RollNumber from={streakRise?.from} to={streakDays} delay={500} /></strong> {streakDays === 1 ? 'Tag' : 'Tage'} in Folge</span>
          </div>
        {/if}
      </div>
      <div class="dock bottom">
        <div class="dock-inner">
          {#if after}
            <button class="btn ghost to-list" onclick={leave}>Zur Liste</button>
            <button class="btn primary next-stage" onclick={() => go(`/pinyin/etappe?id=${after.id}`, { replace: true })}
              ><span class="ns-kicker">Nächste Etappe</span><span class="ns-title">{after.title}</span></button
            >
          {:else}
            <button class="btn primary" onclick={leave}>Zur Liste</button>
          {/if}
        </div>
      </div>
    {:else if item}
      {#key step}
        <div class="card-in">
          <div class="ex" class:thumb={item.kind !== 'dictate'} class:sheet-room={item.kind !== 'dictate'}>
            <!-- Diktat bleibt eine Spalte (die Tastatur steht unten über die ganze Breite), wie „Zeichen tippen“ -->
            <div class:ex-side={item.kind !== 'dictate'}>
              <p class="ex-label">
                {item.kind === 'dictate' ? 'Schreib, was du hörst (ohne Ton)' : item.kind === 'spell' ? 'Wie schreibt man, was du hörst?' : 'Welche Silbe hörst du?'}
              </p>
              <div class="prompt">
                <SpeakButton size="lg" label="Noch einmal anhören" onclick={() => playSyllable(item!.say)} active={audio.playing === `p:${item.say}`} />
                {#if showHint}
                  <p class="ex-hint"><SoundHint text={stage.goal} /></p>
                {/if}
              </div>
            </div>
            <div class:ex-stage={item.kind !== 'dictate'}>
              {#if item.kind === 'dictate'}
                <!-- zwei Felder wie in den Etappen gelehrt: Anlaut und Auslaut, in den Farben der Silbentafel; die
                     Schreibmarke gleitet ins Auslaut-Feld, sobald der Anlaut steht -->
                <div class="fields" class:good={!!chosen && correct} class:bad={!!chosen && !correct} aria-live="polite">
                  <span class="sr-only">{shownTyped(typed)}</span>
                  <div class="field ini" class:active={!chosen && inInitial} aria-hidden="true">
                    <span class="f-label">Anlaut</span>
                    <span class="f-val"
                      >{#if parts.initial}<span class="t-py">{parts.initial}</span>{:else if parts.final}<span class="none">–</span>{/if}{#if !chosen && inInitial}<span
                          class="caret"
                        ></span>{/if}</span
                    >
                  </div>
                  <div class="field fin" class:active={!chosen && !inInitial} aria-hidden="true">
                    <span class="f-label">Auslaut</span>
                    <span class="f-val"
                      >{#if parts.final}<span class="t-py">{shownTyped(parts.final)}</span>{/if}{#if !chosen && !inInitial}<span class="caret"></span>{/if}</span
                    >
                  </div>
                </div>
                <div class="kb-space" aria-hidden="true"></div>
              {:else}
                <div class="choices" class:three={item.options.length === 3}>
                  {#each item.options as o, i (o)}
                    <button
                      class="option choice"
                      class:good={!!chosen && o === item.say}
                      class:bad={chosen === o && o !== item.say}
                      class:dim={!!chosen && o !== item.say && chosen !== o}
                      class:picked={chosen === o}
                      class:playing={!!chosen && audio.playing === `p:${o}`}
                      aria-disabled={!!chosen}
                      onclick={() => (chosen ? listenTo(o) : choose(o))}
                    >
                      <kbd class="key">{i + 1}</kbd>
                      <span class="choice-py">{show(o)}</span>
                      <OptionMark mark={!chosen ? null : o === item.say ? 'good' : chosen === o ? 'bad' : null} />
                    </button>
                  {/each}
                </div>
              {/if}
            </div>
          </div>
        </div>
      {/key}
    {/if}
  </div>

  {#if phase === 'drill' && item?.kind === 'dictate' && !chosen}
    <div class="ime">
      <div class="ime-inner">
        <LetterKeys onkey={typeKey} onerase={eraseKey} canErase={() => !!typed}>
          {#snippet bottom()}
            <button class="k go" aria-disabled={!typed} onmousedown={(e) => e.preventDefault()} onclick={checkTyped}>Prüfen</button>
          {/snippet}
        </LetterKeys>
      </div>
    </div>
  {/if}

  {#if phase === 'drill' && chosen && item}
    <FeedbackSheet
      tone={correct ? 'good' : 'bad'}
      title={correct ? 'Richtig!' : item.kind === 'listen' ? `Das war ${show(item.say)}.` : item.kind === 'dictate' ? 'Nicht ganz.' : `Richtig geschrieben: ${show(item.say)}`}
      onnext={next}
    >
      {#if item.kind === 'dictate' && !correct}
        {@const cmp = compareDictation(chosen, item.say)}
        {@const pieces = [...cmp.initial, ...cmp.final]}
        <!-- Gegenüberstellung statt Legende (UI-Plan vom 7.12.2026): was du geschrieben hast, was richtig ist; nur der
             abweichende Teil ist farbig -->
        <p class="fb-vs">
          <span class="vs"
            ><span class="vs-l">Du</span><span class="vs-py"
              >{#each pieces as piece, i (i)}{#if piece.kind === 'ok'}{piece.text}{:else if piece.kind === 'extra'}<span class="d-bad">{piece.text}</span>{/if}{/each}</span
            ></span
          >
          <span class="vs-dot" aria-hidden="true">·</span>
          <span class="vs"
            ><span class="vs-l">Richtig</span><span class="vs-py"
              >{#each pieces as piece, i (i)}{#if piece.kind === 'ok'}{piece.text}{:else if piece.kind === 'missing'}<span class="d-good">{piece.text}</span>{/if}{/each}</span
            ></span
          >
        </p>
        {#if note}<p class="fb-note">{note}</p>{/if}
      {/if}
      {#if item.kind === 'listen' && !correct}
        <div class="fb-compare">
          <SyllableChip key={item.say} />
          <span class="muted small">statt</span>
          <SyllableChip key={chosen} />
          <button class="icon-btn fb-both" aria-label="Beide nacheinander anhören" title="Beide nacheinander" onclick={() => playInTurn([item!.say, chosen!])}>
            <Icon name="replay" size={20} />
          </button>
        </div>
        {#each contrast as c (c.sound)}
          <p class="fb-sound"><strong class="py">{c.sound}</strong> <SoundHint text={c.text} /></p>
        {/each}
        {#if missSketches.length}<div class="fb-sketch"><MouthSketches sketches={missSketches} only={missParts} small /></div>{/if}
      {/if}
    </FeedbackSheet>
  {/if}
</div>

<style>
  /* fest auf dem Bildschirm wie eine App (wie Lektionen, views/Lesson.svelte): Die Seite lässt sich nicht verschieben,
     nur der Inhalt (.body) scrollt, wenn er länger ist als der Platz */
  .stage {
    height: 100dvh;
    overflow: hidden;
    display: flex;
    flex-direction: column;
  }
  .top {
    flex: none;
    width: 100%;
    position: relative;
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
  /* position: relative hält auch absolut gesetzte Teile (etwa .sr-only) in der Fläche, sonst verlängern sie die Seite */
  .body {
    flex: 1;
    min-height: 0;
    position: relative;
    overflow-y: auto;
    overscroll-behavior: contain;
    width: 100%;
    /* Spalte von höchstens 680 px; die Fläche reicht über die ganze Breite */
    padding: 4px max(20px, calc((100% - 640px) / 2)) calc(190px + var(--safe-bottom));
  }
  .card-in {
    animation: card-in 0.2s ease-out;
  }
  /* Runde wie eine Lektion (app.css „Lektion“): Die Übung füllt die Fläche bis unten, die Antworten rutschen in den
     Daumenbereich (.thumb); darunter bleibt Platz für das Fenster der Rückmeldung (.sheet-room), das bei Pinyin den
     Vergleich und die Hilfen der Laute zeigt */
  .body:has(> .card-in > .ex) {
    display: flex;
    flex-direction: column;
    padding-bottom: calc(16px + var(--safe-bottom));
  }
  @media (max-width: 699px) {
    .ex.thumb > .ex-stage > .choices {
      margin-top: auto;
    }
  }
  .card-in:has(> .ex) {
    flex: 1;
    display: flex;
    flex-direction: column;
    --sheet-room: 150px;
  }
  .ex-hint {
    max-width: 30rem;
    margin: 0;
    color: var(--muted);
    font-size: 0.95rem;
    line-height: 1.4;
    text-align: center;
  }
  .fb-sketch {
    margin-top: 10px;
  }
  .fb-compare {
    display: flex;
    align-items: center;
    flex-wrap: wrap;
    gap: 8px;
    margin-top: 8px;
  }
  .fb-both {
    margin-left: auto;
  }
  .fb-sound {
    margin: 6px 0 0;
    font-size: 0.92rem;
    line-height: 1.4;
  }
  .fb-sound .py {
    display: inline-block;
    min-width: 2.2em;
    color: var(--accent);
  }
  /* Querformat (app.css „Lektion im Querformat“): Kopf und Inhalt bis 1120 px breit, Aufgabe links, Antworten rechts */
  @media (orientation: landscape) and (min-width: 700px) and (min-height: 340px) {
    .stage:has(.ex) .top {
      max-width: 1120px;
      padding-inline: 22px 32px;
    }
    .body:has(> .card-in > .ex) {
      padding-inline: max(32px, calc((100% - 1120px) / 2 + 32px));
    }
    /* größer als die Karten der Lektion (app.css .ex-page .ex-stage .option): hier steht nur eine Silbe darauf */
    .ex-stage .choice {
      min-height: clamp(96px, 18vh, 160px);
    }
    .choice-py {
      font-size: clamp(1.7rem, 4.4vh, 2.4rem);
    }
  }
  .empty {
    padding-top: 20vh;
    display: flex;
    flex-direction: column;
    align-items: center;
    gap: 16px;
    text-align: center;
  }

  /* Laute der Etappe. Kopf wie bei der Grammatikkarte: Teil klein darüber, Titel, feine Linie, darunter das Ziel als
     eigener Kasten (Rückmeldung des Nutzers vom 30.11.2026: Köpfe klar absetzen, wenig Text auf den ersten Blick) */
  .s-head {
    display: flex;
    flex-direction: column;
    gap: 4px;
    margin-top: 4px;
    padding-bottom: 14px;
    border-bottom: 1px solid var(--line);
  }
  .kicker {
    margin: 0;
    font-size: 0.8rem;
    font-weight: 750;
    letter-spacing: 0.06em;
    text-transform: uppercase;
    color: var(--accent);
  }
  .learn h1 {
    margin: 0;
    font-size: 1.6rem;
    line-height: 1.25;
  }
  .summary {
    margin: 16px 0 14px;
    padding: 10px 14px;
    border-radius: 14px;
    background: var(--surface);
    border: 1px solid var(--line);
    font-weight: 650;
    line-height: 1.45;
  }
  .intro {
    margin: 0 0 14px;
    line-height: 1.5;
  }
  /* die Laute als Titel: jeder springt zu seiner Erklärung */
  .sound-title {
    display: flex;
    flex-wrap: wrap;
    gap: 2px 10px;
    margin-left: -8px !important;
  }
  .st {
    min-width: 40px;
    min-height: 44px;
    padding: 0 8px;
    border: none;
    border-radius: 10px;
    background: none;
    color: var(--ink);
    font: inherit;
    font-size: 1.6rem;
    font-weight: 750;
    word-spacing: 0.12em;
    cursor: pointer;
    touch-action: manipulation;
    -webkit-tap-highlight-color: transparent;
  }
  .st:active {
    background: var(--accent-soft);
    color: var(--accent);
  }
  /* „Selbst sprechen“: eine eingeklappte Zeile */
  .mimic-row {
    margin-top: 4px;
    border-radius: 16px;
    background: var(--surface);
    border: 1px solid var(--line);
  }
  .mimic-row :global(.mimic) {
    margin-top: 0;
    border: none;
    background: none;
    padding-top: 0;
  }
  .mimic-toggle {
    width: 100%;
    display: flex;
    align-items: center;
    gap: 10px;
    min-height: 52px;
    padding: 0 14px;
    border: none;
    background: none;
    color: var(--ink);
    font: inherit;
    font-weight: 650;
    text-align: left;
    cursor: pointer;
  }
  .mimic-toggle .grow {
    flex: 1;
  }
  .sound {
    scroll-margin-top: 12px;
  }
  .sounds {
    list-style: none;
    margin: 0 0 14px;
    padding: 0;
    border-radius: 16px;
    background: var(--surface);
    border: 1px solid var(--line);
  }
  .sound {
    padding: 10px 14px 12px;
  }
  .sound + .sound {
    border-top: 1px solid var(--line);
  }
  .sound-head {
    display: flex;
    align-items: baseline;
    gap: 12px;
    margin-bottom: 8px;
  }
  /* lange Namen (Schreibregeln wie „i → yi, ya …“): Aussprachehilfe darunter statt daneben */
  .sound-head.stack {
    flex-direction: column;
    align-items: stretch;
    gap: 2px;
  }
  .sound-name {
    flex-shrink: 0;
    min-width: 2.2em;
    font-size: 1.3rem;
    font-weight: 750;
    color: var(--accent);
  }
  .hint {
    flex: 1;
    min-width: 0;
    line-height: 1.4;
  }
  .more-btn {
    display: flex;
    align-items: baseline;
    justify-content: space-between;
    gap: 8px;
    padding: 0;
    border: 0;
    background: none;
    color: inherit;
    font: inherit;
    text-align: left;
    cursor: pointer;
    touch-action: manipulation;
    -webkit-tap-highlight-color: transparent;
  }
  .more-btn:focus-visible {
    outline: 2px solid var(--accent);
    outline-offset: 3px;
    border-radius: 6px;
  }
  .chev {
    flex-shrink: 0;
    display: inline-flex;
    align-self: center;
    color: var(--muted);
    transform: rotate(90deg);
    transition: transform 0.15s;
  }
  .chev.up {
    transform: rotate(-90deg);
  }
  .more {
    margin: -2px 0 12px;
    color: var(--muted);
    font-size: 0.95rem;
    line-height: 1.5;
  }
  .sr-only {
    position: absolute;
    width: 1px;
    height: 1px;
    overflow: hidden;
    clip: rect(0 0 0 0);
    white-space: nowrap;
  }
  .chips {
    display: flex;
    flex-wrap: wrap;
    gap: 8px;
  }
  /* Beispielsilben etwas kleiner als sonst, damit die Liste kurz bleibt */
  .chips :global(.syl) {
    min-height: 40px;
    padding: 4px 12px;
    font-size: 1.05rem;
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
  /* Diktat: zwei Felder (Anlaut, Auslaut) in den Farben der Silbentafel, die Tastatur steht unten fest */
  .fields {
    display: grid;
    grid-template-columns: minmax(0, 0.8fr) minmax(0, 1.2fr);
    gap: 10px;
    width: min(100%, 340px);
    margin: 8px auto 0;
  }
  .field {
    display: flex;
    flex-direction: column;
    gap: 2px;
    padding: 6px 10px 8px;
    border-radius: 14px;
    border: 2px solid var(--line);
    background: var(--surface);
    transition:
      border-color 0.15s,
      background 0.15s;
  }
  .field.ini {
    --c: var(--initial-c);
  }
  .field.fin {
    --c: var(--final-c);
  }
  .field.active {
    border-color: var(--c);
    background: color-mix(in srgb, var(--c) 8%, var(--surface));
  }
  .f-label {
    font-size: 0.72rem;
    font-weight: 750;
    letter-spacing: 0.04em;
    color: var(--c);
  }
  .f-val {
    min-height: 2.6rem;
    display: flex;
    align-items: center;
    justify-content: center;
    gap: 2px;
  }
  .field .t-py {
    color: var(--c);
  }
  .none {
    color: var(--muted);
    font-size: 1.6rem;
  }
  .fields.good .field {
    border-color: var(--good);
  }
  .fields.bad .field {
    border-color: var(--bad);
  }
  .fields.bad {
    animation: answer-shake 0.3s ease-in-out;
  }
  /* Rückmeldung im Diktat: „Du · Richtig“, nur der abweichende Teil farbig */
  .fb-vs {
    display: flex;
    flex-wrap: wrap;
    align-items: baseline;
    gap: 4px 12px;
    margin: 6px 0 0;
  }
  .vs {
    display: inline-flex;
    align-items: baseline;
    gap: 8px;
  }
  .vs-l {
    font-size: 0.85rem;
    font-weight: 650;
    color: var(--muted);
  }
  .vs-py {
    font-size: 1.5rem;
    font-weight: 700;
  }
  .vs-dot {
    color: var(--muted);
  }
  .d-bad {
    color: var(--bad);
  }
  .d-good {
    color: var(--good);
  }
  .t-py {
    font-size: 2rem;
    font-weight: 650;
    color: var(--accent);
    letter-spacing: 0.02em;
  }
  .caret {
    width: 2px;
    height: 1.8rem;
    background: var(--c, var(--accent));
    animation: caret 1s steps(1) infinite;
  }
  @keyframes caret {
    50% {
      opacity: 0;
    }
  }
  /* hält den Platz unter der festen Tastatur frei */
  .kb-space {
    height: 230px;
  }
  .ime {
    position: fixed;
    left: 0;
    right: 0;
    bottom: 0;
    z-index: 5;
    background: var(--surface-2);
    border-top: 1px solid var(--line);
    user-select: none;
    -webkit-user-select: none;
    -webkit-touch-callout: none;
  }
  .ime-inner {
    max-width: 640px;
    margin: 0 auto;
  }
  .fb-note {
    margin: 4px 0 0;
  }
  @media (prefers-reduced-motion: reduce) {
    .caret,
    .fields.bad {
      animation: none;
    }
  }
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
  /* „Zur Liste“ klein neben der großen Taste zur nächsten Etappe */
  .to-list {
    flex: 0 0 auto;
    color: var(--muted);
  }
  .missed {
    display: flex;
    flex-direction: column;
    align-items: center;
    gap: 8px;
  }
  .missed .chips {
    justify-content: center;
  }
  /* große Taste zur nächsten Etappe mit ihrem Namen */
  .next-stage {
    flex-direction: column;
    gap: 0;
    line-height: 1.2;
  }
  .ns-kicker {
    font-size: 0.75rem;
    font-weight: 650;
    opacity: 0.85;
  }
  .ns-title {
    font-weight: 750;
  }
  .done p {
    margin: 0;
  }
  /* ruhiger Abschluss: ein Häkchen statt Siegel oder Stempel (Wunsch des Nutzers vom 7.12.2026) */
  .done-check {
    width: 64px;
    height: 64px;
    border-radius: 50%;
    display: inline-flex;
    align-items: center;
    justify-content: center;
    background: var(--accent-soft);
    color: var(--accent);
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

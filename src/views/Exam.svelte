<script lang="ts">
  // Abschlusstest einer HSK-Stufe (#/pruefung?id=…, lib/exam.ts) als Vollbild ohne Tab-Leiste. Keine Lektion, sondern
  // eine Prüfung: Erst eine Startseite mit Umfang, Dauer und Grenze zum Bestehen, dann die Aufgaben der Reihe nach, Teil
  // für Teil (Hören, Lesen, Lesetext, Satzbau). Während des Tests keine Rückmeldung: Die Übungen laufen im Prüfungsmodus
  // (onpick), die Wahl lässt sich bis „Weiter“ ändern, falsche Antworten kommen nicht noch einmal, der Lesetext steht
  // ohne Übersetzung und ohne Worthilfen. Kein Zeitlimit. Nach jeder Antwort ist der Versuch gespeichert
  // (progress.svelte.ts saveExam): Wer unterbricht, macht beim nächsten Öffnen an derselben Stelle weiter.
  // Hören braucht die Aussprache, unabhängig von „Automatisch abspielen“; ohne sie lässt sich der Test nicht starten.
  // Am Ende die Auswertung (components/lesson/ExamDone.svelte).
  import { onDestroy, onMount } from 'svelte'
  import Icon from '../components/Icon.svelte'
  import Popup from '../components/Popup.svelte'
  import QuickMenu from '../components/QuickMenu.svelte'
  import SentenceText from '../components/SentenceText.svelte'
  import BuildSentence from '../components/lesson/BuildSentence.svelte'
  import ExamDone from '../components/lesson/ExamDone.svelte'
  import Gap from '../components/lesson/Gap.svelte'
  import Translate from '../components/lesson/Translate.svelte'
  import WordChoice from '../components/lesson/WordChoice.svelte'
  import { audio, canPlaySentence, hasWordAudio, preloadKeys, preloadSentence, stopAudio } from '../lib/audio.svelte'
  import { unitHue } from '../lib/colors'
  import type { TextQuestion } from '../lib/content'
  import { course } from '../lib/course.svelte'
  import {
    EXAM_MINUTES,
    EXAM_PARTS,
    EXAM_PASS,
    examAnswers,
    examNeeded,
    examParts,
    examResult,
    examTaskCount,
    resumable,
    type ExamAnswer,
    type ExamContent,
    type ExamResult,
    type ExamState,
  } from '../lib/exam'
  import { planForExam, type AudioCheck } from '../lib/lesson/setup'
  import { queueMomo } from '../lib/momo/momo.svelte'
  import { currentPinyin } from '../lib/pinyin-mode.svelte'
  import { dropExam, finishExam, loadExam, progress, saveExam } from '../lib/progress.svelte'
  import { makeRng, seedFrom, shuffle } from '../lib/rng'
  import { back, go, route } from '../lib/router.svelte'

  const data = course.data!
  const lesson = data.path.find((l) => l.id === route.query.get('id') && l.kind === 'test')
  const level = lesson?.level ?? 0
  const readings = data.readings.get(level) ?? []
  /** Einheiten der Stufe in Pfad-Reihenfolge (für die Auswertung je Einheit) */
  const units = [...new Set(data.path.filter((l) => l.level === level && l.kind === 'neu').map((l) => l.unitId))]
  const tint = lesson ? `tint ${unitHue(lesson.unitNumber)}` : undefined
  const withReading = readings.length > 0
  const total = examTaskCount(withReading)
  const parts = examParts(withReading)
  const NUMBERS = ['null', 'ein', 'zwei', 'drei', 'vier', 'fünf']
  const questions = (n: number) => (n === 1 ? 'eine Frage' : `${NUMBERS[n] ?? n} Fragen`)

  /** Was es im Kurs gibt: Ein gespeicherter Versuch geht nur weiter, wenn alle seine Aufgaben noch passen */
  const has: ExamContent = {
    word: (k) => data.words.has(k),
    sentence: (id) => data.sentences.get(id),
    question: (text, q) => {
      const t = readings.find((r) => r.id === text)?.questions[q]
      return t && !t.type ? t : undefined
    },
  }
  /** Hören: nur mit Aufnahme, unabhängig von „Automatisch abspielen“ */
  const check: AudioCheck = { word: (k) => hasWordAudio(k), sentence: (s) => canPlaySentence(s) }

  let phase = $state<'loading' | 'start' | 'run' | 'result'>('loading')
  /** angefangener Versuch, mit dem es weitergehen kann */
  let saved = $state.raw<ExamState | null>(null)
  let lastReading: string | undefined
  let attempt = $state.raw<ExamState | null>(null)
  /** Antwort auf die Aufgabe, die gerade zu sehen ist (noch änderbar) */
  let pick = $state.raw<ExamAnswer | null>(null)
  /** Lesetext: gewählte Antwort der Verständnisfrage (Stelle in options) */
  let option = $state<number | null>(null)
  /** Lesetext: der Text statt der Frage; `from`: zu Beginn des Teils oder von einer Frage aus geöffnet */
  let textView = $state<'start' | 'question' | null>(null)
  let done = $state.raw<{ result: ExamResult; xp: number } | null>(null)
  /** Aussprache da („ready“ heißt nur: Index geladen oder endgültig nicht erreichbar) */
  const audioOk = $derived(audio.ready && [...data.words.keys()].some((k) => hasWordAudio(k)))
  let saving = $state(false)
  let confirmExit = $state(false)
  let menuOpen = $state(false)
  let error = $state('')

  const index = $derived(attempt?.answers.length ?? 0)
  const task = $derived(attempt?.tasks[index])
  const reading = $derived(readings.find((r) => r.id === attempt?.reading))
  const partName = $derived(task ? (EXAM_PARTS.find((p) => p.id === task.part)?.name ?? '') : '')
  const pinyin = $derived(currentPinyin())

  async function waitForAudio(ms: number) {
    const until = Date.now() + ms
    while (!audio.ready && Date.now() < until) await new Promise((r) => setTimeout(r, 50))
  }

  onMount(async () => {
    if (!lesson) {
      phase = 'start'
      return
    }
    await waitForAudio(4000)
    try {
      const stored = await loadExam(lesson.id)
      lastReading = stored.lastReading
      if (resumable(stored.state, lesson.id, has)) saved = stored.state
    } catch (e) {
      error = e instanceof Error ? e.message : String(e)
    }
    phase = 'start'
  })

  onDestroy(stopAudio)

  // Vor dem ersten Versuch erklärt Momo auf der Startseite, was der Test ist und was nicht (lib/momo/hints.ts)
  $effect(() => {
    if (phase !== 'start' || !lesson || saved) return
    return queueMomo(['pruefung'], { facts: { stufe: String(level) } })
  })

  /** Aufgabe `i` zeigen: am Anfang des Lesetexts erst der Text */
  function show(state: ExamState) {
    attempt = state
    pick = null
    option = null
    const t = state.tasks[state.answers.length]
    const before = state.tasks[state.answers.length - 1]
    textView = t?.part === 'lesetext' && (before?.part !== 'lesetext' || state === saved) ? 'start' : null
    phase = 'run'
    preloadAhead(state)
    window.scrollTo(0, 0)
  }

  /** Aussprache der nächsten Aufgaben vorab laden */
  function preloadAhead(state: ExamState) {
    for (const t of state.tasks.slice(state.answers.length, state.answers.length + 3)) {
      if (t.part === 'lesetext') continue
      const ex = t.ex
      if (ex.kind === 'word-choice') preloadKeys([ex.key, ...ex.options])
      else if (ex.kind === 'build') preloadKeys(ex.tiles)
      if ('id' in ex && ex.kind !== 'grammar') {
        const s = data.sentences.get(ex.id)
        if (s) preloadSentence(s)
      }
    }
  }

  async function begin() {
    if (!lesson || saving || !audioOk) return
    saving = true
    try {
      const plan = planForExam(data, level, readings, lastReading, check, seedFrom(`${lesson.id}:${Date.now()}`))
      // nur vollständig: Fehlen Aufnahmen, blieben Hörteil und Satzbau nach dem Gehörten zu kurz
      if (plan.tasks.length < total) throw new Error('Für den Test fehlen gerade Aufnahmen. Versuch es noch einmal, wenn du online bist.')
      error = ''
      const state: ExamState = { lesson: lesson.id, started: Date.now(), tasks: plan.tasks, answers: [], ...(plan.reading ? { reading: plan.reading } : {}) }
      await saveExam(state)
      saved = null
      show(state)
    } catch (e) {
      error = e instanceof Error ? e.message : String(e)
    } finally {
      saving = false
    }
  }

  function resume() {
    if (saved) show(saved)
  }

  async function restart() {
    if (!lesson || saving) return
    try {
      await dropExam(lesson.id)
    } catch {
      /* wird beim Start ohnehin überschrieben */
    }
    saved = null
    await begin()
  }

  /** Antwort festhalten und weiter; nach der letzten die Auswertung */
  async function next() {
    if (!attempt || !pick || saving || !lesson) return
    const state = { ...attempt, answers: [...attempt.answers, pick] }
    saving = true
    try {
      if (state.answers.length < state.tasks.length) {
        await saveExam(state)
        error = ''
        show(state)
      } else {
        const result = examResult(state.tasks, state.answers, units)
        const res = await finishExam(lesson, result.passed, { first: examAnswers(state.tasks, state.answers), correct: result.correct, answered: result.total }, state.reading)
        attempt = state
        error = ''
        done = { result, xp: res.xp }
        phase = 'result'
        window.scrollTo(0, 0)
      }
    } catch (e) {
      error = e instanceof Error ? e.message : String(e)
    } finally {
      saving = false
    }
  }

  /** Lesetext: Antworten der Frage in fester, je Versuch gemischter Reihenfolge */
  function orderOf(q: TextQuestion): number[] {
    return shuffle([...q.options.keys()], makeRng((attempt?.started ?? 0) + index))
  }

  function chooseOption(q: TextQuestion, o: number) {
    option = o
    pick = { correct: o === q.answer, given: q.options[o] }
  }

  const question = $derived.by(() => {
    if (task?.part !== 'lesetext' || !reading) return undefined
    const q = reading.questions[task.q]
    return q && !q.type ? q : undefined
  })
  const order = $derived(question ? orderOf(question) : [])

  function close() {
    if (phase === 'run') confirmExit = true
    else leave()
  }

  function leave() {
    stopAudio()
    back('/')
  }

  function onkeydown(e: KeyboardEvent) {
    if (confirmExit || menuOpen) return
    if (e.key === 'Escape') return close()
    if (phase === 'start' && e.key === 'Enter' && !e.repeat) {
      e.preventDefault()
      if (saved) resume()
      else void begin()
      return
    }
    if (phase !== 'run') return
    if (e.key === 'Enter' && !e.repeat) {
      if (textView) {
        e.preventDefault()
        textView = null
      } else if (pick) {
        e.preventDefault()
        void next()
      }
      return
    }
    const n = Number(e.key)
    if (question && !textView && n >= 1 && n <= order.length) chooseOption(question, order[n - 1])
  }

  const title = lesson ? lesson.title : 'Abschlusstest'
</script>

<svelte:window {onkeydown} />

<svelte:head><title>{title} – Momozì 2</title></svelte:head>

<div class={tint} style:display="contents">
  <div class="exam">
    <div class="top">
      <button class="icon-btn" aria-label={phase === 'run' ? 'Test unterbrechen' : 'Schließen'} onclick={close}><Icon name="close" /></button>
      {#if phase === 'run' && attempt}
        <div class="progress" role="progressbar" aria-label="Fortschritt" aria-valuemin={0} aria-valuemax={attempt.tasks.length} aria-valuenow={index}>
          <span style="width: {(100 * index) / attempt.tasks.length}%"></span>
        </div>
        <QuickMenu bind:open={menuOpen} />
      {:else}
        <div class="grow"></div>
      {/if}
    </div>

    <div class="body">
      {#if error}
        <p class="notice" role="alert">Das hat nicht geklappt: {error}</p>
      {/if}
      {#if !lesson}
        <div class="empty">
          <p>Diesen Test gibt es nicht (mehr).</p>
          <button class="btn primary" onclick={leave}>Zum Lernpfad</button>
        </div>
      {:else if phase === 'loading'}
        <p class="muted center loading">Test wird vorbereitet …</p>
      {:else if phase === 'start'}
        <!-- Startseite: klar als längere Prüfung erkennbar, nicht als schnelle Lektion -->
        <section class="start-page">
          <span class="trophy" aria-hidden="true"><Icon name="trophy" size={36} /></span>
          <h1>Abschlusstest HSK {level}</h1>
          <p class="lead">Das ist keine normale Lektion, sondern eine Prüfung über alles aus HSK {level}.</p>
          <ul class="facts">
            <li>
              {total} Aufgaben in {NUMBERS[parts.length] === 'ein' ? 'einem Teil' : `${NUMBERS[parts.length] ?? parts.length} Teilen`}:
              {parts.map((p) => p.name).join(', ')}
            </li>
            <li>Plane etwa {EXAM_MINUTES} Minuten ein, am besten mit Kopfhörern.</li>
            <li>Ob deine Antworten richtig sind, siehst du erst am Ende.</li>
            <li>Bestanden hast du ab {Math.round(EXAM_PASS * 100)} Prozent, also mit {examNeeded(total)} von {total} Punkten.</li>
            <li>Musst du unterbrechen, machst du später an derselben Stelle weiter.</li>
          </ul>
          {#if !audioOk}
            <p class="notice">
              Für den Hörteil fehlt gerade die Aussprache. Sie lädt, sobald du online bist; dann kannst du den Test starten.
            </p>
          {:else if saved}
            <p class="notice">
              Du hast schon angefangen: {saved.answers.length} von {saved.tasks.length} Aufgaben beantwortet. Du kannst dort
              weitermachen oder neu anfangen, mit neuen Aufgaben.
            </p>
          {/if}
        </section>
      {:else if phase === 'result' && done && attempt}
        {@const weakest = done.result.weakest.flatMap((id) => {
          const l = data.path.find((x) => x.unitId === id)
          return l ? [{ id, number: l.unitNumber, title: l.unitTitle }] : []
        })}
        <ExamDone
          result={done.result}
          tasks={attempt.tasks}
          answers={attempt.answers}
          {level}
          xp={done.xp}
          {reading}
          {weakest}
          onclose={leave}
          ontrain={(id) => go(`/lektion?einheit=${encodeURIComponent(id)}`, { replace: true })}
        />
      {:else if phase === 'run' && attempt && task}
        <p class="where">
          <span class="part">{partName}</span>
          <span class="muted">Aufgabe {index + 1} von {attempt.tasks.length}</span>
        </p>
        {#key index}
          <div class="card-in">
            {#if task.part === 'lesetext'}
              {#if textView && reading}
                <!-- der Text ohne Übersetzung und ohne Worthilfen; Pinyin wie eingestellt -->
                <section class="reading" aria-labelledby="reading-head">
                  <h2 id="reading-head">{reading.title}</h2>
                  {#if textView === 'start'}
                    <p class="muted small">
                      Lies den Text in Ruhe. Danach kommen {questions(attempt.tasks.filter((t) => t.part === 'lesetext').length)} dazu; den
                      Text kannst du dabei jederzeit wieder aufrufen.
                    </p>
                  {/if}
                  <ol class="lines">
                    {#each reading.lines as line (line.id)}
                      <li class="sentence-left"><SentenceText s={line} {pinyin} size="sm" tappable={false} /></li>
                    {/each}
                  </ol>
                </section>
              {:else if question}
                <section class="question" aria-labelledby="question-head">
                  <h2 class="q" id="question-head">{question.q}</h2>
                  <div class="options one">
                    {#each order as o, k (o)}
                      <button class="option" class:selected={option === o} aria-pressed={option === o} onclick={() => chooseOption(question, o)}>
                        <kbd class="key">{k + 1}</kbd>
                        {question.options[o]}
                      </button>
                    {/each}
                  </div>
                </section>
              {/if}
            {:else if task.ex.kind === 'word-choice'}
              <WordChoice ex={task.ex} {pinyin} onpick={(p) => (pick = p)} />
            {:else if task.ex.kind === 'translate'}
              <Translate ex={task.ex} {pinyin} onpick={(p) => (pick = p)} />
            {:else if task.ex.kind === 'gap'}
              <Gap ex={task.ex} {pinyin} onpick={(p) => (pick = p)} />
            {:else if task.ex.kind === 'build'}
              <BuildSentence ex={task.ex} {pinyin} onpick={(p) => (pick = p)} />
            {/if}
          </div>
        {/key}
      {/if}
    </div>

    {#if lesson && phase === 'start'}
      <div class="dock bottom">
        <div class="dock-inner">
          {#if saved && audioOk}
            <!-- nebeneinander, damit die Leiste nicht höher wird und nichts verdeckt -->
            <button class="btn" disabled={saving} onclick={() => void restart()}>Neu anfangen</button>
            <button class="btn primary" onclick={resume}>Weitermachen <kbd class="key">↵</kbd></button>
          {:else}
            <button class="btn primary" disabled={!audioOk || saving} onclick={() => void begin()}>Prüfung starten <kbd class="key">↵</kbd></button>
          {/if}
        </div>
      </div>
    {:else if phase === 'run' && attempt && task}
      <div class="dock bottom">
        <div class="dock-inner">
          {#if textView}
            <button class="btn primary" onclick={() => (textView = null)}>
              {textView === 'start' ? 'Zu den Fragen' : 'Zurück zur Frage'} <kbd class="key">↵</kbd>
            </button>
          {:else}
            {#if task.part === 'lesetext'}
              <button class="btn to-text" onclick={() => (textView = 'question')}><Icon name="book" size={20} />Text</button>
            {/if}
            <button class="btn primary" disabled={!pick || saving} onclick={() => void next()}>
              {index + 1 < attempt.tasks.length ? 'Weiter' : 'Abgeben'} <kbd class="key">↵</kbd>
            </button>
          {/if}
        </div>
      </div>
    {/if}
  </div>

  {#if confirmExit}
    <Popup title="Test unterbrechen?" onclose={() => (confirmExit = false)}>
      <p>Deine Antworten bis hierhin sind gespeichert. Beim nächsten Öffnen machst du an derselben Stelle weiter.</p>
      <div class="actions">
        <button class="btn" onclick={leave}>Unterbrechen</button>
        <button class="btn primary" onclick={() => (confirmExit = false)}>Weitermachen</button>
      </div>
    </Popup>
  {/if}
</div>

<style>
  .exam {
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
    padding: calc(var(--safe-top) + 6px) 6px 6px;
    max-width: 760px;
    margin: 0 auto;
  }
  .grow {
    flex: 1;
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
    padding: 4px 20px calc(130px + var(--safe-bottom));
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
  /* Startseite */
  .start-page {
    display: flex;
    flex-direction: column;
    gap: 14px;
    padding-top: 3vh;
  }
  .trophy {
    width: 72px;
    height: 72px;
    border-radius: 50%;
    display: inline-flex;
    align-items: center;
    justify-content: center;
    background: var(--u, var(--accent));
    color: var(--unit-ink, var(--accent-ink));
  }
  .start-page h1 {
    margin: 4px 0 0;
    font-size: 1.6rem;
    line-height: 1.2;
  }
  .lead {
    margin: 0;
    font-size: 1.08rem;
    line-height: 1.45;
    font-weight: 650;
  }
  .facts {
    margin: 0;
    padding-left: 1.2em;
    display: flex;
    flex-direction: column;
    gap: 8px;
    line-height: 1.45;
  }
  /* Kopf jeder Aufgabe: Teil und Stand */
  .where {
    display: flex;
    flex-wrap: wrap;
    align-items: baseline;
    justify-content: space-between;
    gap: 4px 12px;
    margin: 6px 0 4px;
    font-size: 0.85rem;
  }
  .part {
    font-size: 0.78rem;
    font-weight: 750;
    letter-spacing: 0.06em;
    text-transform: uppercase;
    color: var(--accent);
  }
  /* Lesetext */
  .reading h2 {
    margin: 8px 0 4px;
    font-size: 1.25rem;
  }
  /* Zeilen wie beim Lesen einer Geschichte (views/Story.svelte) */
  .reading .lines {
    list-style: none;
    margin: 10px 0 0;
    padding: 0;
    display: flex;
    flex-direction: column;
    gap: 6px;
  }
  .reading .lines li {
    padding: 6px 8px;
  }
  .sentence-left :global(.sentence) {
    justify-content: flex-start;
  }
  .question {
    display: flex;
    flex-direction: column;
    gap: 12px;
    padding-top: 8px;
  }
  .q {
    margin: 0 0 6px;
    font-weight: 650;
    font-size: 1.25rem;
    line-height: 1.35;
    text-wrap: balance;
  }
  .question .option {
    min-height: 56px;
    font-size: 1rem;
  }
  .to-text {
    flex: 0 0 auto;
    display: inline-flex;
    align-items: center;
    gap: 8px;
  }
  .actions {
    display: flex;
    gap: 10px;
    margin-top: 16px;
  }
  .actions > * {
    flex: 1;
  }
</style>

<script lang="ts">
  // Abschlusstest einer HSK-Stufe (#/pruefung?id=…, lib/exam.ts) als Vollbild ohne Tab-Leiste. Keine Lektion, sondern
  // eine Prüfung: Erst eine Startseite mit Umfang, Dauer und Grenze zum Bestehen, dann eine kleine Frage, ob mit oder
  // ohne Pinyin (gilt für den ganzen Versuch; das Zahnrad zeigt die Wahl nur an). Danach die Teile (Hören, Lesen,
  // Lesetext, Satzbau), jeder mit einem kurzen Fenster davor. Während des Tests keine Rückmeldung: Die Übungen laufen im
  // Prüfungsmodus (onpick), falsche Antworten kommen nicht noch einmal, der Lesetext steht ohne Übersetzung und ohne
  // Worthilfen. Unten zeigt eine dezente Leiste die Aufgaben des laufenden Teils: Bis zur erreichten Aufgabe kann man
  // zurück und Antworten ändern (die Übung zeigt die Wahl wieder, initial). Nach der letzten Aufgabe eines Teils fragt das
  // Fenster des nächsten Teils „Sicher weiter?“; danach ist der Teil abgeschlossen. Nach dem letzten Teil kommt „Test
  // abgeben?“. Kein Zeitlimit. Jede Antwort ist gespeichert, sobald man die Aufgabe verlässt (progress.svelte.ts
  // saveExam): Wer unterbricht, macht beim nächsten Öffnen an derselben Stelle weiter.
  // Hören braucht die Aussprache, unabhängig von „Automatisch abspielen“; ohne sie lässt sich der Test nicht starten.
  // Am Ende die Auswertung (components/lesson/ExamDone.svelte).
  import { onDestroy, onMount, tick } from 'svelte'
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
    EXAM_PART_INFO,
    EXAM_PASS,
    OFFICIAL_PINYIN_MAX_LEVEL,
    canVisit,
    examAnswers,
    examNeeded,
    examParts,
    examResult,
    examSpans,
    examTaskCount,
    openCount,
    resumeExam,
    spanAt,
    startsWithWindow,
    stepAfter,
    type ExamAnswer,
    type ExamContent,
    type ExamResult,
    type ExamSpan,
    type ExamState,
  } from '../lib/exam'
  import { planForExam, type AudioCheck } from '../lib/lesson/setup'
  import { queueMomo } from '../lib/momo/momo.svelte'
  import { finishExam, loadExam, saveExam } from '../lib/progress.svelte'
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
  const tasksOf = (n: number) => (n === 1 ? 'Eine Aufgabe' : `${n} Aufgaben`)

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
  /** Stelle der Aufgabe, die zu sehen ist (oder deren Teil das Fenster abschließt) */
  let at = $state(0)
  /** Fenster statt einer Aufgabe: vor einem Teil oder beim Abschließen (mit dem nächsten Teil, ohne ihn: Abgabe) */
  let panel = $state.raw<{ kind: 'intro'; span: ExamSpan } | { kind: 'close'; span: ExamSpan; next?: ExamSpan } | null>(null)
  /** Antwort auf die Aufgabe, die gerade zu sehen ist; gespeichert wird sie beim Verlassen der Aufgabe */
  let pick = $state.raw<ExamAnswer | null>(null)
  /** Lesetext: gewählte Antwort der Verständnisfrage (Stelle in options) */
  let option = $state<number | null>(null)
  /** Lesetext: der Text statt der Frage; `start`: beim Betreten des Teils, `question`: von einer Frage aus geöffnet */
  let textView = $state<'start' | 'question' | null>(null)
  let done = $state.raw<{ result: ExamResult; xp: number } | null>(null)
  /** Aussprache da („ready“ heißt nur: Index geladen oder endgültig nicht erreichbar) */
  const audioOk = $derived(audio.ready && [...data.words.keys()].some((k) => hasWordAudio(k)))
  let saving = $state(false)
  let confirmExit = $state(false)
  let menuOpen = $state(false)
  /** kleine Frage vor dem Start: mit oder ohne Pinyin */
  let askPinyin = $state(false)
  let withoutButton = $state<HTMLButtonElement | null>(null)
  let panelButton = $state<HTMLButtonElement | null>(null)
  let error = $state('')

  const spans = $derived(attempt ? examSpans(attempt.tasks) : [])
  /** Teil der Aufgabe, die zu sehen ist */
  const span = $derived(spanAt(spans, at))
  const task = $derived(attempt?.tasks[at])
  const reading = $derived(readings.find((r) => r.id === attempt?.reading))
  const pinyin = $derived(attempt?.pinyin ?? true)
  /** beantwortet: gespeichert, bei der Aufgabe, die zu sehen ist, die Wahl von gerade */
  const answered = (i: number) => (i === at && !panel ? !!pick : !!attempt?.answers[i])
  const filled = (s: ExamSpan) => {
    let n = 0
    for (let i = s.start; i < s.end; i++) if (attempt?.answers[i]) n++
    return n
  }
  const range = (s: ExamSpan) => Array.from({ length: s.end - s.start }, (_, k) => s.start + k)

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
      saved = resumeExam(stored.state, lesson.id, has)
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

  // Die Frage nach Pinyin: „Ohne Pinyin“ hat den Fokus (Enter wählt es)
  $effect(() => {
    if (askPinyin) void tick().then(() => withoutButton?.focus())
  })

  /** Versuch öffnen (Start oder Weitermachen): am Anfang eines Teils, der noch nicht begonnen ist, erst sein Fenster */
  function enter(state: ExamState) {
    attempt = state
    saved = null
    phase = 'run'
    const all = examSpans(state.tasks)
    if (startsWithWindow(all, state.answers, state.reached)) openPanel({ kind: 'intro', span: spanAt(all, state.reached)! }, state.reached)
    else showTask(state.reached, true)
  }

  /** Aufgabe `i` zeigen, mit der Antwort, die schon dasteht; `fresh`: man kommt gerade in den Teil (der Lesetext zuerst) */
  function showTask(i: number, fresh = false) {
    if (!attempt) return
    panel = null
    at = i
    const a = attempt.answers[i] ?? null
    pick = a
    const t = attempt.tasks[i]
    option = t?.part === 'lesetext' && typeof a?.choice === 'number' ? a.choice : null
    textView = t?.part === 'lesetext' && fresh ? 'start' : null
    preloadAhead(attempt, i)
    window.scrollTo(0, 0)
  }

  function openPanel(p: NonNullable<typeof panel>, i: number) {
    at = i
    panel = p
    pick = null
    textView = null
    stopAudio()
    window.scrollTo(0, 0)
    void tick().then(() => panelButton?.focus())
  }

  /** Aussprache der nächsten Aufgaben vorab laden */
  function preloadAhead(state: ExamState, from: number) {
    for (const t of state.tasks.slice(from, from + 3)) {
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

  /** Antwort der Aufgabe, die zu sehen ist, und den erreichten Stand speichern (nur wenn sich etwas geändert hat) */
  async function commit(reached = attempt?.reached ?? 0) {
    if (!attempt) return
    const answer = panel ? (attempt.answers[at] ?? null) : pick
    const to = Math.max(attempt.reached, reached)
    if (answer === (attempt.answers[at] ?? null) && to === attempt.reached) return
    const answers = [...attempt.answers]
    answers[at] = answer
    const state: ExamState = { ...attempt, answers, reached: to }
    await saveExam(state)
    attempt = state
  }

  /** schreibt Fehler in die Seite; `saving` verhindert doppelte Schritte */
  async function step(run: () => Promise<void>) {
    if (saving) return
    saving = true
    try {
      await run()
      error = ''
    } catch (e) {
      error = e instanceof Error ? e.message : String(e)
    } finally {
      saving = false
    }
  }

  function begin(withPinyin: boolean) {
    askPinyin = false
    if (!lesson || !audioOk) return
    void step(async () => {
      const plan = planForExam(data, level, readings, lastReading, check, seedFrom(`${lesson.id}:${Date.now()}`))
      // nur vollständig: Fehlen Aufnahmen, blieben Hörteil und Satzbau nach dem Gehörten zu kurz
      if (plan.tasks.length < total) throw new Error('Für den Test fehlen gerade Aufnahmen. Versuch es noch einmal, wenn du online bist.')
      const state: ExamState = {
        lesson: lesson.id,
        started: Date.now(),
        tasks: plan.tasks,
        answers: plan.tasks.map(() => null),
        reached: 0,
        pinyin: withPinyin,
        ...(plan.reading ? { reading: plan.reading } : {}),
      }
      // ersetzt einen angefangenen Versuch („Neu anfangen“)
      await saveExam(state)
      enter(state)
    })
  }

  function resume() {
    if (saved) enter(saved)
  }

  /** Weiter: die nächste Aufgabe des Teils, nach der letzten das Fenster, das den Teil abschließt */
  function next() {
    if (!attempt || !pick || panel) return
    void step(async () => {
      const after = stepAfter(spans, at)
      await commit('task' in after ? after.task : at)
      if ('task' in after) showTask(after.task)
      else openPanel({ kind: 'close', span: after.close, next: after.next }, at)
    })
  }

  /** Leiste: zu einer Aufgabe des laufenden Teils */
  function jump(i: number) {
    if (!attempt || i === at || !canVisit(spans, attempt.reached, i)) return
    void step(async () => {
      await commit()
      showTask(i)
    })
  }

  /** Hauptknopf im Fenster: Teil beginnen, abschließen und weiter, oder abgeben */
  function confirmPanel() {
    if (!attempt || !panel) return
    const p = panel
    if (p.kind === 'intro') return showTask(p.span.start, true)
    if (!p.next) return submit()
    const nextSpan = p.next
    void step(async () => {
      const state: ExamState = { ...attempt!, reached: Math.max(attempt!.reached, nextSpan.start) }
      await saveExam(state)
      attempt = state
      showTask(nextSpan.start, true)
    })
  }

  function submit() {
    if (!attempt || !lesson) return
    const state = attempt
    void step(async () => {
      const result = examResult(state.tasks, state.answers, units)
      const res = await finishExam(lesson, result.passed, { first: examAnswers(state.tasks, state.answers), correct: result.correct, answered: result.total }, state.reading)
      panel = null
      done = { result, xp: res.xp }
      phase = 'result'
      window.scrollTo(0, 0)
    })
  }

  /** Lesetext: Antworten der Frage in fester, je Versuch gemischter Reihenfolge */
  function orderOf(q: TextQuestion): number[] {
    return shuffle([...q.options.keys()], makeRng((attempt?.started ?? 0) + at))
  }

  function chooseOption(q: TextQuestion, o: number) {
    option = o
    pick = { correct: o === q.answer, given: q.options[o], choice: o }
  }

  /** schon gewählte Antwort der Aufgabe `i` für die Übung (beim Zurückgehen) */
  function choiceOf(i: number): number | undefined {
    const c = attempt?.answers[i]?.choice
    return typeof c === 'number' ? c : undefined
  }

  function tilesOf(i: number): number[] | undefined {
    const c = attempt?.answers[i]?.choice
    return Array.isArray(c) ? c : undefined
  }

  const question = $derived.by(() => {
    if (task?.part !== 'lesetext' || !reading) return undefined
    const q = reading.questions[task.q]
    return q && !q.type ? q : undefined
  })
  const order = $derived(question ? orderOf(question) : [])

  function close() {
    if (phase === 'run') confirmExit = true
    else void leave()
  }

  async function leave() {
    // eine Antwort, die noch nicht gespeichert ist, nicht verlieren
    if (phase === 'run' && attempt && !panel) {
      try {
        await commit()
      } catch {
        /* der Rest des Versuchs ist gespeichert */
      }
    }
    stopAudio()
    back('/')
  }

  function onkeydown(e: KeyboardEvent) {
    if (confirmExit || menuOpen || askPinyin) return
    if (e.key === 'Escape') return close()
    if (e.key === 'Enter' && !e.repeat) {
      if (phase === 'start') {
        e.preventDefault()
        if (saved) resume()
        else if (audioOk && !saving) askPinyin = true
      } else if (phase === 'run' && panel) {
        e.preventDefault()
        confirmPanel()
      } else if (phase === 'run' && textView) {
        e.preventDefault()
        textView = null
      } else if (phase === 'run' && pick) {
        e.preventDefault()
        next()
      }
      return
    }
    if (phase !== 'run' || panel) return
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
        <!-- ein Stück je Teil, gefüllt mit den beantworteten Aufgaben -->
        <div
          class="progress"
          role="progressbar"
          aria-label="Fortschritt"
          aria-valuemin={0}
          aria-valuemax={attempt.tasks.length}
          aria-valuenow={attempt.answers.filter(Boolean).length}
        >
          {#each spans as s (s.start)}
            <span class="seg" style:flex-grow={s.end - s.start}><span style:width="{(100 * filled(s)) / (s.end - s.start)}%"></span></span>
          {/each}
        </div>
        <QuickMenu bind:open={menuOpen} fixedPinyin={attempt.pinyin} />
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
          <button class="btn primary" onclick={() => void leave()}>Zum Lernpfad</button>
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
              Du hast schon angefangen ({saved.pinyin ? 'mit' : 'ohne'} Pinyin): {saved.answers.filter(Boolean).length} von
              {saved.tasks.length} Aufgaben beantwortet. Du kannst dort weitermachen oder neu anfangen, mit neuen Aufgaben.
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
          pinyin={attempt.pinyin}
          onclose={() => void leave()}
          ontrain={(id) => go(`/lektion?einheit=${encodeURIComponent(id)}`, { replace: true })}
        />
      {:else if phase === 'run' && attempt && panel}
        <!-- Fenster vor einem Teil; nach dem letzten Teil „Test abgeben?“ -->
        {@const open = panel.kind === 'close' ? openCount(panel.span, attempt.answers) : 0}
        {@const intro = panel.kind === 'intro' ? panel.span : panel.next}
        <section class="part-window card-in" aria-labelledby="window-head">
          {#if panel.kind === 'close'}
            <h1 id="window-head">{panel.next ? 'Sicher weiter?' : 'Test abgeben?'}</h1>
            <p class="warn">
              {panel.next
                ? `Danach kannst du deine Antworten in „${panel.span.name}“ nicht mehr ändern und nicht mehr dorthin zurück.`
                : 'Danach kannst du nichts mehr ändern und siehst deine Auswertung.'}
            </p>
            {#if open}
              <p class="open">
                {open === 1 ? 'Eine Aufgabe ist noch offen, sie zählt' : `${open} Aufgaben sind noch offen, sie zählen`} als falsch.
              </p>
            {/if}
          {/if}
          {#if intro}
            <div class="intro" class:after={panel.kind === 'close'}>
              <p class="kicker">{panel.kind === 'close' ? 'Als Nächstes: ' : ''}Teil {intro.number} von {spans.length}</p>
              {#if panel.kind === 'intro'}
                <h1 id="window-head">{intro.name}</h1>
              {:else}
                <h2>{intro.name}</h2>
              {/if}
              <p>
                <strong>{intro.id === 'lesetext' ? `Ein Text mit ${questions(intro.end - intro.start)}.` : `${tasksOf(intro.end - intro.start)}.`}</strong>
                {EXAM_PART_INFO[intro.id]}
              </p>
              {#if panel.kind === 'intro' && intro.number === 1}
                <p class="muted small">
                  Unten siehst du die Aufgaben des Teils. Bis du ihn abschließt, kannst du zu jeder schon beantworteten Aufgabe
                  zurück und deine Antwort ändern.
                </p>
              {/if}
            </div>
          {/if}
        </section>
      {:else if phase === 'run' && attempt && task}
        <p class="where">
          <span class="part">{span ? `Teil ${span.number} · ${span.name}` : ''}</span>
          <span class="muted">Aufgabe {at + 1} von {attempt.tasks.length}</span>
        </p>
        {#key at}
          <div class="card-in task">
            {#if task.part === 'lesetext'}
              {#if textView && reading}
                <!-- der Text ohne Übersetzung und ohne Worthilfen; Pinyin wie vor dem Start gewählt -->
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
              <WordChoice ex={task.ex} {pinyin} initial={choiceOf(at)} onpick={(p) => (pick = p)} />
            {:else if task.ex.kind === 'translate'}
              <Translate ex={task.ex} {pinyin} initial={choiceOf(at)} onpick={(p) => (pick = p)} />
            {:else if task.ex.kind === 'gap'}
              <Gap ex={task.ex} {pinyin} initial={choiceOf(at)} onpick={(p) => (pick = p)} />
            {:else if task.ex.kind === 'build'}
              <BuildSentence ex={task.ex} {pinyin} initial={tilesOf(at)} onpick={(p) => (pick = p)} />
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
            <button class="btn" disabled={saving} onclick={() => (askPinyin = true)}>Neu anfangen</button>
            <button class="btn primary" onclick={resume}>Weitermachen <kbd class="key">↵</kbd></button>
          {:else}
            <button class="btn primary" disabled={!audioOk || saving} onclick={() => (askPinyin = true)}>Prüfung starten <kbd class="key">↵</kbd></button>
          {/if}
        </div>
      </div>
    {:else if phase === 'run' && attempt && panel}
      <div class="dock bottom">
        <div class="dock-inner">
          {#if panel.kind === 'close'}
            <button class="btn" disabled={saving} onclick={() => showTask(at)}>Zurück</button>
          {/if}
          <button class="btn primary" disabled={saving} bind:this={panelButton} onclick={confirmPanel}>
            {panel.kind === 'intro' ? 'Los geht’s' : panel.next ? `Weiter zu Teil ${panel.next.number}` : 'Abgeben'} <kbd class="key">↵</kbd>
          </button>
        </div>
      </div>
    {:else if phase === 'run' && attempt && task}
      <div class="dock bottom">
        {#if span && !textView}
          <!-- dezent: die Aufgaben des laufenden Teils; zurück bis zur erreichten Aufgabe -->
          <nav class="task-bar" aria-label="Aufgaben im Teil {span.name}">
            {#each range(span) as i (i)}
              <button
                class="task-chip"
                class:current={i === at}
                class:answered={answered(i)}
                disabled={saving || !canVisit(spans, attempt.reached, i)}
                aria-current={i === at ? 'step' : undefined}
                aria-label="Aufgabe {i + 1}{answered(i) ? ', beantwortet' : ''}"
                onclick={() => jump(i)}>{i + 1}</button
              >
            {/each}
          </nav>
        {/if}
        <div class="dock-inner">
          {#if textView}
            <button class="btn primary" onclick={() => (textView = null)}>
              {textView === 'start' ? 'Zu den Fragen' : 'Zurück zur Frage'} <kbd class="key">↵</kbd>
            </button>
          {:else}
            {#if task.part === 'lesetext'}
              <button class="btn to-text" onclick={() => (textView = 'question')}><Icon name="book" size={20} />Text</button>
            {/if}
            <button class="btn primary" disabled={!pick || saving} onclick={next}>
              Weiter <kbd class="key">↵</kbd>
            </button>
          {/if}
        </div>
      </div>
    {/if}
  </div>

  {#if askPinyin}
    <Popup title="Mit oder ohne Pinyin?" onclose={() => (askPinyin = false)}>
      <p class="ask">
        {#if level <= OFFICIAL_PINYIN_MAX_LEVEL}In der offiziellen Prüfung für HSK 1 und 2 steht bisher Pinyin über den Zeichen.{/if}
        Traust du dich ohne?
      </p>
      <div class="choices">
        <button class="btn primary choice" bind:this={withoutButton} onclick={() => begin(false)}>
          <span class="choice-title">Ohne Pinyin</span>
          <span class="choice-note">Nur Zeichen, die größere Herausforderung</span>
        </button>
        <button class="btn choice" onclick={() => begin(true)}>
          <span class="choice-title">Mit Pinyin</span>
          <span class="choice-note">Pinyin steht über allen Zeichen</span>
        </button>
      </div>
    </Popup>
  {/if}

  {#if confirmExit}
    <Popup title="Test unterbrechen?" onclose={() => (confirmExit = false)}>
      <p>Deine Antworten bis hierhin sind gespeichert. Beim nächsten Öffnen machst du an derselben Stelle weiter.</p>
      <div class="actions">
        <button class="btn" onclick={() => void leave()}>Unterbrechen</button>
        <button class="btn primary" onclick={() => (confirmExit = false)}>Weitermachen</button>
      </div>
    </Popup>
  {/if}
</div>

<style>
  /* von oben bis unten als Spalte: Aufgaben mit Antworten in Daumennähe (.ex.thumb in app.css) füllen den Platz */
  .exam {
    min-height: 100dvh;
    display: flex;
    flex-direction: column;
  }
  .top {
    width: 100%;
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
  /* Fortschritt: ein Stück je Teil */
  .progress {
    flex: 1;
    display: flex;
    gap: 4px;
    height: 12px;
  }
  .progress .seg {
    flex: 1 1 0;
    min-width: 0;
    border-radius: 6px;
    background: var(--surface-2);
    overflow: hidden;
  }
  .progress .seg span {
    display: block;
    height: 100%;
    background: var(--accent);
    border-radius: 6px;
    transition: width 0.35s ease;
  }
  .body {
    flex: 1;
    width: 100%;
    max-width: 680px;
    margin: 0 auto;
    padding: 4px 20px calc(170px + var(--safe-bottom));
  }
  .body:has(> .task) {
    display: flex;
    flex-direction: column;
  }
  .task {
    flex: 1;
    display: flex;
    flex-direction: column;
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
  /* Frage vor dem Start: mit oder ohne Pinyin */
  .ask {
    margin: 0 0 14px;
    line-height: 1.45;
  }
  .choices {
    display: flex;
    flex-direction: column;
    gap: 10px;
  }
  .choice {
    min-height: 64px;
    padding: 10px 18px;
    display: flex;
    flex-direction: column;
    align-items: flex-start;
    justify-content: center;
    gap: 2px;
    text-align: left;
  }
  .choice-title {
    font-size: 1.05rem;
  }
  .choice-note {
    font-size: 0.85rem;
    font-weight: 500;
    opacity: 0.85;
  }
  /* Fenster vor einem Teil und beim Abschließen */
  .part-window {
    margin: 6vh auto 0;
    max-width: 460px;
    padding: 22px 22px 20px;
    border-radius: 22px;
    border: 1px solid var(--line);
    background: var(--surface);
    box-shadow: 0 10px 34px rgb(0 0 0 / 0.08);
  }
  .part-window h1 {
    margin: 0;
    font-size: 1.5rem;
    line-height: 1.2;
    text-wrap: balance;
  }
  .part-window h2 {
    margin: 0;
    font-size: 1.2rem;
  }
  .part-window p {
    margin: 8px 0 0;
    line-height: 1.45;
  }
  .part-window .warn {
    font-weight: 600;
  }
  .part-window .open {
    color: var(--bad);
    font-size: 0.92rem;
  }
  .kicker {
    font-size: 0.78rem;
    font-weight: 750;
    letter-spacing: 0.06em;
    text-transform: uppercase;
    color: var(--accent);
  }
  .part-window .intro > .kicker {
    margin: 0 0 4px;
  }
  .intro.after {
    margin-top: 18px;
    padding-top: 16px;
    border-top: 1px solid var(--line);
  }
  /* Leiste unten: Aufgaben des laufenden Teils, dezent */
  .task-bar {
    max-width: 560px;
    margin: 0 auto 10px;
    display: flex;
    justify-content: center;
    gap: 4px;
  }
  .task-chip {
    flex: 0 1 30px;
    min-width: 0;
    height: 28px;
    padding: 0;
    border-radius: 8px;
    border: 1px solid var(--line);
    background: transparent;
    color: var(--muted);
    font: inherit;
    font-size: 0.72rem;
    font-weight: 650;
    font-variant-numeric: tabular-nums;
    cursor: pointer;
    touch-action: manipulation;
  }
  .task-chip.answered {
    border-color: transparent;
    background: var(--surface-2);
  }
  .task-chip.current {
    border: 2px solid var(--ink);
    color: var(--ink);
  }
  .task-chip:disabled {
    cursor: default;
    opacity: 0.45;
  }
  .task-chip.current:disabled {
    opacity: 1;
  }
  .task-chip:not(:disabled):not(.current):hover {
    color: var(--ink);
    border-color: var(--outline);
  }
  .task-chip:focus-visible {
    outline: 2px solid var(--accent);
    outline-offset: 1px;
  }
</style>

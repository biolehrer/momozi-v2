<script lang="ts">
  // Eine Lektion (#/lektion?id=…) oder die freie Wiederholung (#/wiederholen) als Vollbild ohne Tab-Leiste.
  // Ablauf: lib/lesson/setup.ts stellt die Übungen zusammen, lib/lesson/session.ts führt durch die Runde
  // (Fehler kommen später noch einmal, der Balken hat ein festes Ziel), lib/progress.svelte.ts speichert am Ende.
  // Wer mittendrin abbricht, verliert nur diese Runde.
  import { onDestroy, onMount } from 'svelte'
  import Icon from '../components/Icon.svelte'
  import Pinyin from '../components/Pinyin.svelte'
  import Popup from '../components/Popup.svelte'
  import RichText from '../components/RichText.svelte'
  import SentenceText from '../components/SentenceText.svelte'
  import BuildSentence from '../components/lesson/BuildSentence.svelte'
  import Done from '../components/lesson/Done.svelte'
  import Gap from '../components/lesson/Gap.svelte'
  import GrammarCard from '../components/lesson/GrammarCard.svelte'
  import Pairs from '../components/lesson/Pairs.svelte'
  import SentenceIntro from '../components/lesson/SentenceIntro.svelte'
  import Translate from '../components/lesson/Translate.svelte'
  import WordChoice from '../components/lesson/WordChoice.svelte'
  import WordIntro from '../components/lesson/WordIntro.svelte'
  import { audio, canPlaySentence, hasWordAudio, playKey, playSentence, preloadKeys, preloadSentence, stopAudio } from '../lib/audio.svelte'
  import { course } from '../lib/course.svelte'
  import type { LessonKind } from '../lib/content'
  import type { Exercise } from '../lib/lesson/exercises'
  import { answer, currentEntry, isFinished, progressOf, startSession, type Session, type SessionEntry } from '../lib/lesson/session'
  import { planForLesson, planForReview } from '../lib/lesson/setup'
  import { levelSummaries } from '../lib/progress'
  import { doneLessons, finishLesson, finishReview, progress } from '../lib/progress.svelte'
  import { seedFrom } from '../lib/rng'
  import { back, go, route } from '../lib/router.svelte'
  import { app, saveSettings } from '../lib/state.svelte'
  import { streak } from '../lib/streak.svelte'

  const data = course.data!
  const isReview = route.path === '/wiederholen'
  const lessonId = route.query.get('id') ?? ''
  const index = isReview ? -1 : data.path.findIndex((l) => l.id === lessonId)
  const lesson = index >= 0 ? data.path[index] : undefined

  let session = $state.raw<Session | null>(null)
  /** die Übung, die gerade zu sehen ist (bleibt bei der Rückmeldung stehen, während die Runde schon weiterzählt) */
  let shown = $state.raw<SessionEntry | null>(null)
  let step = $state(0)
  let feedback = $state<{ correct: boolean; note?: string } | null>(null)
  let feedbackAt = 0
  let finished = $state<{
    title: string
    xp: number
    correct: number
    answered: number
    streakStarted: boolean
    level?: { level: number; xp: number; maxXp: number; done: number; lessons: number }
    next?: { label: string; go: () => void }
  } | null>(null)
  let confirmExit = $state(false)
  /** Alltagsszene der Lektion vorab zeigen (lessons.json `scene`); die Runde wird währenddessen vorbereitet */
  let sceneIntro = $state(!!lesson?.scene)
  let saving = $state(false)
  let error = $state('')

  /** Stelle der nächsten offenen Lektion im Pfad */
  function reached(): number {
    const done = doneLessons()
    const i = data.path.findIndex((l) => !done.has(l.id))
    return i < 0 ? data.path.length : i
  }

  async function waitForAudio(ms: number) {
    const until = Date.now() + ms
    while (!audio.ready && Date.now() < until) await new Promise((r) => setTimeout(r, 50))
  }

  onMount(async () => {
    // Hörübungen nur, wenn die Aussprache geladen ist und automatisch spielen darf (sonst: Bus und Bahn)
    await waitForAudio(4000)
    const check = {
      word: (k: string) => app.settings.autoplay && hasWordAudio(k),
      sentence: (s: Parameters<typeof canPlaySentence>[0]) => app.settings.autoplay && canPlaySentence(s),
    }
    const items = [...progress.items.values()]
    const seed = seedFrom(`${lessonId}:${Date.now()}`)
    const plan = lesson
      ? planForLesson(data, index, items, Date.now(), check, seed)
      : isReview
        ? planForReview(data, reached(), items, Date.now(), check, seed)
        : []
    session = startSession(plan)
    shown = currentEntry(session) ?? null
    preloadAhead()
  })

  onDestroy(stopAudio)

  /** Aussprache der nächsten Übungen vorab laden */
  function preloadAhead() {
    if (!session) return
    for (const { ex } of session.queue.slice(0, 3)) {
      if ('key' in ex) preloadKeys([ex.key])
      if (ex.kind === 'pairs') preloadKeys(ex.keys)
      if (ex.kind === 'build') preloadKeys(ex.tiles)
      if ('id' in ex && ex.kind !== 'grammar') {
        const s = data.sentences.get(ex.id)
        if (s) preloadSentence(s)
      }
    }
  }

  function next() {
    feedback = null
    if (!session) return
    if (isFinished(session)) {
      void finish()
      return
    }
    shown = currentEntry(session) ?? null
    step++
    preloadAhead()
  }

  function seen() {
    if (!session) return
    session = answer(session, true)
    next()
  }

  function result(correct: boolean, detail: { wrongItems?: string[]; note?: string } = {}) {
    if (!session || !shown) return
    const ex = shown.ex
    session = answer(session, correct, detail.wrongItems ?? [])
    feedback = { correct, note: detail.note }
    feedbackAt = performance.now()
    // Lösung anhören: der ganze Satz nach dem Bauen und nach der Lücke, das Wort, wenn es gesucht war
    if (!app.settings.autoplay) return
    if (ex.kind === 'build' || ex.kind === 'gap') {
      const s = data.sentences.get(ex.id)
      if (s) playSentence(s)
    } else if (ex.kind === 'word-choice' && ex.mode === 'de-zh') playKey(ex.key)
  }

  const DONE_TITLE: Record<LessonKind, string> = { neu: 'Lektion geschafft!', wiederholung: 'Wiederholung geschafft!', test: 'Test geschafft!' }

  async function finish() {
    if (!session || saving) return
    saving = true
    const before = streak.today
    const r = { first: session.first, correct: session.correct, answered: session.answered }
    try {
      if (lesson) {
        const res = await finishLesson(lesson, r)
        const nextLesson = data.path[index + 1]
        finished = {
          title: res.firstTime ? DONE_TITLE[lesson.kind] : 'Noch einmal geübt!',
          xp: res.xp,
          correct: r.correct,
          answered: r.answered,
          streakStarted: !before,
          level: levelSummaries(data.path, doneLessons(), [lesson.level])[0],
          next: nextLesson ? { label: 'Nächste Lektion', go: () => go(`/lektion?id=${nextLesson.id}`, { replace: true }) } : undefined,
        }
      } else {
        const res = await finishReview(r)
        finished = { title: 'Wiederholung geschafft!', xp: res.xp, correct: r.correct, answered: r.answered, streakStarted: !before }
      }
    } catch (e) {
      error = e instanceof Error ? e.message : String(e)
    } finally {
      saving = false
    }
  }

  function close() {
    if (finished || !session || session.done === 0) leave()
    else confirmExit = true
  }

  function leave() {
    stopAudio()
    back('/')
  }

  async function togglePinyin() {
    app.settings.showPinyin = !app.settings.showPinyin
    await saveSettings()
  }

  function onkeydown(e: KeyboardEvent) {
    if (confirmExit) return
    if (sceneIntro && e.key === 'Enter' && !e.repeat) {
      e.preventDefault()
      sceneIntro = false
      return
    }
    if (e.key === 'Escape') close()
    // kurz warten, damit dieselbe Enter-Taste nicht gleich die Rückmeldung überspringt
    else if (feedback && e.key === 'Enter' && !e.repeat && performance.now() - feedbackAt > 150) {
      e.preventDefault()
      next()
    }
  }

  const pinyin = $derived(app.settings.showPinyin)
  const title = lesson ? `Lektion ${lesson.number}: ${lesson.title}` : 'Wiederholen'
  const asWord = (ex: Exercise) => (ex.kind === 'word-choice' ? data.words.get(ex.key) : undefined)
  const asSentence = (ex: Exercise) => (ex.kind === 'build' || ex.kind === 'translate' || ex.kind === 'gap' ? data.sentences.get(ex.id) : undefined)
</script>

<svelte:window {onkeydown} />

<svelte:head><title>{title} – Momozì 2</title></svelte:head>

<div class="lesson">
  <div class="top">
    <button class="icon-btn" aria-label="Lektion schließen" onclick={close}><Icon name="close" /></button>
    {#if finished}
      <div class="grow"></div>
    {:else}
      <div
        class="progress"
        role="progressbar"
        aria-label="Fortschritt"
        aria-valuemin={0}
        aria-valuemax={100}
        aria-valuenow={Math.round(100 * (session ? progressOf(session) : 0))}
      >
        <span style="width: {100 * (session ? progressOf(session) : 0)}%"></span>
      </div>
      <button class="py-toggle" aria-pressed={pinyin} title="Pinyin anzeigen" aria-label="Pinyin anzeigen" onclick={togglePinyin}>拼</button>
    {/if}
  </div>

  <div class="body">
    {#if error}
      <div class="notice">Das Speichern hat nicht geklappt: {error}</div>
    {:else if finished}
      <Done {...finished} onclose={leave} />
    {:else if !lesson && !isReview}
      <div class="empty">
        <p>Diese Lektion gibt es nicht (mehr).</p>
        <button class="btn primary" onclick={leave}>Zum Lernpfad</button>
      </div>
    {:else if sceneIntro && lesson?.scene}
      <div class="scene-intro card-in">
        <p class="ex-label">Lektion {lesson.number}</p>
        <h1>{lesson.title}</h1>
        <p class="scene"><RichText text={lesson.scene} /></p>
        {#if lesson.goal}<p class="muted goal">{lesson.goal}</p>{/if}
      </div>
      <div class="dock bottom">
        <div class="dock-inner">
          <button class="btn primary" onclick={() => (sceneIntro = false)}>Los geht’s <kbd class="key">↵</kbd></button>
        </div>
      </div>
    {:else if !session}
      <p class="muted center loading">Lektion wird vorbereitet …</p>
    {:else if !shown}
      <div class="empty">
        <p>{isReview ? 'Gerade gibt es nichts zu wiederholen. Mach zuerst eine Lektion.' : 'Diese Lektion hat noch keine Übungen.'}</p>
        <button class="btn primary" onclick={leave}>Zum Lernpfad</button>
      </div>
    {:else}
      {#key step}
        {@const ex = shown.ex}
        <div class="card-in">
          {#if ex.kind === 'word-intro'}
            <WordIntro key={ex.key} lessonLevel={lesson?.level} onnext={seen} />
          {:else if ex.kind === 'word-choice'}
            <WordChoice {ex} {pinyin} onresult={(c) => result(c)} />
          {:else if ex.kind === 'pairs'}
            <Pairs {ex} {pinyin} onresult={(c, wrongItems) => result(c, { wrongItems })} />
          {:else if ex.kind === 'grammar'}
            <GrammarCard id={ex.id} {pinyin} onnext={seen} />
          {:else if ex.kind === 'sentence-intro'}
            <SentenceIntro id={ex.id} onnext={seen} />
          {:else if ex.kind === 'build'}
            <BuildSentence {ex} {pinyin} onresult={(c, note) => result(c, { note })} />
          {:else if ex.kind === 'translate'}
            <Translate {ex} {pinyin} onresult={(c) => result(c)} />
          {:else if ex.kind === 'gap'}
            <Gap {ex} {pinyin} onresult={(c) => result(c)} />
          {/if}
        </div>
      {/key}
    {/if}
  </div>

  {#if feedback && shown}
    {@const ex = shown.ex}
    {@const w = asWord(ex)}
    {@const s = asSentence(ex)}
    <div class="feedback" class:good={feedback.correct} class:bad={!feedback.correct} role="status">
      <div class="fb-inner">
        <div class="fb-head">
          <span class="fb-icon"><Icon name={feedback.correct ? 'check' : 'close'} size={20} stroke={3} /></span>
          <strong>{feedback.correct ? 'Richtig!' : 'Nicht ganz.'}</strong>
        </div>
        {#if w}
          <div class="fb-word">
            {#if !feedback.correct}<span class="small">Richtig ist:</span>{/if}
            <span class="zh" lang="zh-Hans">{w.s}</span>
            <span class="muted"><Pinyin n={w.n} /></span>
            <span>{w.m}</span>
          </div>
        {:else if ex.kind === 'pairs'}
          <p class="fb-text">{feedback.correct ? 'Alle Paare auf Anhieb gefunden.' : 'Alle Paare gefunden – die mit Fehler kommen bald wieder.'}</p>
        {:else if s}
          {#if feedback.note === 'alt'}
            <p class="fb-text small">Auch richtig. Meistens sagt man:</p>
          {:else if !feedback.correct}
            <p class="fb-text small">Richtig ist:</p>
          {/if}
          <div class="fb-sentence">
            <SentenceText {s} size="sm" pinyin />
            <p class="fb-text">{s.de}</p>
          </div>
        {/if}
        <button class="btn block" class:good={feedback.correct} class:primary={!feedback.correct} onclick={next}>
          Weiter <kbd class="key">↵</kbd>
        </button>
      </div>
    </div>
  {/if}
</div>

{#if confirmExit}
  <Popup title="Lektion abbrechen?" onclose={() => (confirmExit = false)}>
    <p>Dein Fortschritt in dieser Runde geht verloren. Bereits abgeschlossene Lektionen bleiben erhalten.</p>
    <div class="actions">
      <button class="btn" onclick={leave}>Abbrechen</button>
      <button class="btn primary" onclick={() => (confirmExit = false)}>Weiterlernen</button>
    </div>
  </Popup>
{/if}

<style>
  .lesson {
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
  .py-toggle {
    width: 44px;
    height: 44px;
    flex-shrink: 0;
    border-radius: 12px;
    border: 1px solid var(--line);
    background: transparent;
    font-family: var(--font-zh);
    font-size: 1.3rem;
    color: var(--muted);
    cursor: pointer;
  }
  .py-toggle[aria-pressed='true'] {
    background: var(--accent-soft);
    border-color: transparent;
    color: var(--accent);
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
  .scene-intro {
    display: flex;
    flex-direction: column;
    gap: 12px;
    padding-top: 8vh;
  }
  .scene-intro h1 {
    margin: 0;
    font-size: 1.6rem;
  }
  .goal {
    margin: 0;
  }
  .scene {
    margin: 0;
    padding: 14px 16px;
    border-left: 4px solid var(--accent);
    border-radius: 0 var(--radius) var(--radius) 0;
    background: var(--surface);
    font-size: 1.15rem;
    font-style: italic;
    line-height: 1.5;
  }
  .empty {
    padding-top: 20vh;
    display: flex;
    flex-direction: column;
    align-items: center;
    gap: 16px;
    text-align: center;
  }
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
  .fb-text {
    margin: 0;
  }
  .fb-sentence :global(.sentence) {
    justify-content: flex-start;
  }
  .actions {
    display: flex;
    gap: 10px;
    margin-top: 16px;
  }
  .actions > * {
    flex: 1;
  }
  @keyframes slide-up {
    from {
      transform: translateY(100%);
    }
  }
</style>

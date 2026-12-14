<script lang="ts">
  // „Bausteine üben“ (#/zeichen/bausteine-ueben), Vollbild wie eine Lektion, vom Knopf auf der Seite „Bausteine“: eine Runde
  // aus vier Aufgabenarten mit den erreichten Bausteinen (lib/zeichen/baustein-quiz.ts): Bedeutung wählen, das Zeichen
  // wählen, in dem der Baustein steckt, den Baustein wählen, der im Zeichen steckt oder ihm fehlt (Zeichen ergänzen). Bausteine sind gezeichnet
  // an ihrer Stelle im Kästchen (BausteinGlyph place: auch ⻊; so unterscheidet sich der große Rahmen 囗 von 口). Falsch Beantwortetes kommt am Ende der Runde noch einmal; der erste Versuch je Aufgabe geht
  // in die Schwächen ein (lib/zeichen/baustein-weak.svelte.ts), damit schwache Bausteine öfter drankommen. Nach der
  // Antwort nennt das Fenster den Baustein mit Bedeutung und bei Zeichen das Wort, in dem man es schreiben lernt; ist der
  // Baustein dort ohne Anteil an der Bedeutung (noMeaning), sagt es das. Steckt der Baustein in einem Zeichen mit Aufgabe
  // aus „Zeichen ergänzen“ (content/hskN/ergaenzen.json: welche Striche er ist), färben sich nach der Antwort seine
  // Striche im Zeichen ein, damit man sieht, wo er sitzt. Beim Ergänzen steht das Wort mit Pinyin und Bedeutung dabei
  // wie in der Lektion: Man löst über die Bedeutung, nicht nur über die Form.
  // Keine XP, die Übung zählt für die Tagesserie.
  import { onMount } from 'svelte'
  import FeedbackSheet from '../../components/FeedbackSheet.svelte'
  import Icon from '../../components/Icon.svelte'
  import OptionMark from '../../components/lesson/OptionMark.svelte'
  import Pinyin from '../../components/Pinyin.svelte'
  import BausteinGlyph from '../../components/zeichen/BausteinGlyph.svelte'
  import HalfGlyph from '../../components/zeichen/HalfGlyph.svelte'
  import { course } from '../../lib/course.svelte'
  import { answerCue } from '../../lib/cues'
  import { momoWants, queueMomo } from '../../lib/momo/momo.svelte'
  import { makeRng, seedFrom } from '../../lib/rng'
  import { back, go } from '../../lib/router.svelte'
  import { learnedNow } from '../../lib/streak.svelte'
  import { again, answerOf, bausteinRound, type BausteinTask } from '../../lib/zeichen/baustein-quiz'
  import { bausteinWeak, loadBausteinWeak, recordBausteinAnswers } from '../../lib/zeichen/baustein-weak.svelte'
  import { noMeaning, writeWordOf, type BausteinCard } from '../../lib/zeichen/bausteine'
  import { shortMeaning } from '../../lib/zeichen/meaning'
  import { reachedBausteine } from '../../lib/zeichen/state.svelte'

  /** Bausteine der Runde: beim Start festgehalten, damit sich nichts unter der laufenden Runde ändert */
  let cards: readonly BausteinCard[] = []
  const cardOf = (part: string) => cards.find((c) => c.part === part)
  let rng = makeRng(seedFrom(String(Date.now())))

  let tasks = $state<BausteinTask[]>([])
  /** Aufgaben der Runde ohne die Wiederholungen am Ende */
  let planned = $state(0)
  let idx = $state(0)
  let picked = $state<string | null>(null)
  let ready = $state(false)
  let finished = $state(false)
  let firstRight = $state(0)
  /** je geplanter Aufgabe der erste Versuch, für die Schwächen */
  let answers = $state<{ part: string; correct: boolean }[]>([])
  /** Bausteine, die in der Runde beim ersten Versuch falsch waren */
  const missed = $derived([...new Set(answers.filter((a) => !a.correct).map((a) => a.part))])
  let chosenAt = 0

  const task = $derived(tasks[idx] as BausteinTask | undefined)
  const answered = $derived(picked !== null)
  const correct = $derived(!!task && picked === answerOf(task))
  const progress = $derived(tasks.length ? (idx + (answered ? 1 : 0)) / tasks.length : 0)

  const wordOf = $derived(writeWordOf(course.data?.path ?? []))
  /** Striche des Bausteins `part` im Zeichen `ch` (aus „Zeichen ergänzen“), sonst undefined */
  const strokesOf = (ch: string, part: string) => course.data?.complete.get(ch)?.find((it) => it.part === part)?.hide
  /** Wort, in dem man das Zeichen schreiben lernt */
  const wordFor = (ch: string) => {
    const key = wordOf.get(ch)
    return key ? course.data?.words.get(key) : undefined
  }

  async function start() {
    finished = false
    ready = false
    await loadBausteinWeak().catch(() => {})
    cards = reachedBausteine()
    rng = makeRng(seedFrom(String(Date.now())))
    tasks = bausteinRound(cards, bausteinWeak.value, rng, undefined, course.data?.complete)
    planned = tasks.length
    idx = 0
    picked = null
    firstRight = 0
    answers = []
    ready = true
  }

  onMount(() => void start())

  let momoShown = false
  $effect(() => {
    if (!task || momoShown || !momoWants('bausteineueben')) return
    return queueMomo(['bausteineueben'], { onshow: () => (momoShown = true) })
  })

  function choose(option: string) {
    if (!task || answered) return
    picked = option
    chosenAt = performance.now()
    const ok = option === answerOf(task)
    answerCue(ok)
    if (idx < planned) {
      answers.push({ part: task.part, correct: ok })
      if (ok) firstRight++
      else tasks.push(again(task, rng))
    }
  }

  function next() {
    if (!answered) return
    if (idx + 1 >= tasks.length) return void finish()
    idx++
    picked = null
  }

  async function finish() {
    finished = true
    await Promise.all([recordBausteinAnswers($state.snapshot(answers)), learnedNow()]).catch(() => {})
  }

  function leave() {
    back('/zeichen/bausteine')
  }

  function onkeydown(e: KeyboardEvent) {
    if (e.key === 'Escape') return leave()
    if (finished) {
      if (e.key === 'Enter' && !e.repeat) {
        e.preventDefault()
        void start()
      }
      return
    }
    const n = Number(e.key)
    if (task && !answered && n >= 1 && n <= task.options.length) choose(task.options[n - 1])
    // kurz warten, damit dieselbe Taste nicht gleich die Rückmeldung überspringt
    else if (answered && e.key === 'Enter' && !e.repeat && performance.now() - chosenAt > 150) {
      e.preventDefault()
      next()
    }
  }

  const LABEL: Record<BausteinTask['kind'], string> = {
    meaning: 'Was bedeutet dieser Baustein?',
    char: 'In welchem Zeichen steckt dieser Baustein?',
    part: 'Welcher Baustein steckt in diesem Zeichen?',
    complete: 'Welcher Baustein fehlt?',
  }

  /** Zeichen, um das es nach der Antwort geht: das gefragte oder das richtige */
  const shownChar = $derived(task?.kind === 'part' || task?.kind === 'complete' ? task.char : task?.kind === 'char' ? task.answer : undefined)
  const title = $derived.by(() => {
    if (!task || correct) return 'Richtig!'
    if (task.kind === 'meaning') return `Richtig ist „${cardOf(task.part)?.de ?? ''}“.`
    if (task.kind === 'char') return `Richtig ist ${task.answer}.`
    return 'Richtig ist dieser Baustein:'
  })
</script>

<svelte:window {onkeydown} />

<svelte:head><title>Bausteine üben – Momozì 2</title></svelte:head>

<div class="drill ex-page">
  <div class="top">
    <button class="icon-btn" aria-label="Übung schließen" onclick={leave}><Icon name="close" /></button>
    {#if !finished}
      <div class="progress" role="progressbar" aria-label="Fortschritt" aria-valuemin={0} aria-valuemax={100} aria-valuenow={Math.round(100 * progress)}>
        <span style="width: {100 * progress}%"></span>
      </div>
    {/if}
  </div>

  <div class="body">
    {#if !ready}
      <p class="muted center loading">Übung wird vorbereitet …</p>
    {:else if finished}
      <div class="done">
        <span class="done-check" aria-hidden="true"><Icon name="check" size={30} stroke={3} /></span>
        <h1>Runde geschafft</h1>
        <p class="muted">{firstRight} von {planned} beim ersten Mal richtig</p>
        {#if missed.length}
          <p class="section-title">Kommen öfter dran</p>
          <div class="missed">
            {#each missed as p (p)}
              <button class="miss" onclick={() => go(`/zeichen/baustein?p=${encodeURIComponent(p)}`)}>
                <span class="miss-glyph"><BausteinGlyph part={p} label="Baustein {cardOf(p)?.de}" /></span>
                <span>{cardOf(p)?.de}</span>
              </button>
            {/each}
          </div>
        {/if}
      </div>
      <div class="dock bottom">
        <div class="dock-inner">
          <button class="btn" onclick={leave}>Fertig</button>
          <button class="btn primary" onclick={() => void start()}>Noch eine Runde <kbd class="key">↵</kbd></button>
        </div>
      </div>
    {:else if !task}
      <div class="empty">
        <p>Für diese Übung braucht es mindestens drei Bausteine. Sie kommen mit den Rollen ab HSK 2.</p>
        <button class="btn primary" onclick={leave}>Zurück</button>
      </div>
    {:else}
      {#key idx}
        <div class="card-in">
          <div class="ex thumb sheet-room">
            <div class="ex-side">
              <p class="ex-label">{LABEL[task.kind]}</p>
              <div class="prompt">
                {#if task.kind === 'part'}
                  {@const marks = strokesOf(task.char, task.part)}
                  {#if marks}
                    <span class="ask-half"><HalfGlyph char={task.char} hide={marks} whole filled={answered} /></span>
                  {:else}
                    <span class="zh ask-char" lang="zh-Hans">{task.char}</span>
                  {/if}
                {:else if task.kind === 'complete'}
                  {@const w = wordFor(task.char)}
                  <span class="ask-half"><HalfGlyph char={task.char} hide={task.hide} filled={answered} tone={correct ? 'good' : 'bad'} /></span>
                  <!-- das Wort dazu, das gesuchte Zeichen darin als Lücke, bis die Antwort steht -->
                  {#if w}
                    <p class="ask-word">
                      <span class="zh" lang="zh-Hans"
                        >{#each [...w.s] as c, i (i)}{#if c === task.char && !answered}<span class="hole" aria-label="Lücke"></span>{:else}{c}{/if}{/each}</span
                      >
                      <span class="muted"><Pinyin s={w.s} n={w.n} /></span>
                      <span>{shortMeaning(w.m, 1, 24)}</span>
                    </p>
                  {/if}
                {:else}
                  <span class="ask-glyph"><BausteinGlyph part={task.part} place label="Baustein" /></span>
                {/if}
              </div>
            </div>
            <div class="ex-stage">
              <div class="choices" class:three={task.options.length === 3}>
                {#each task.options as o, i (o)}
                  {@const good = o === answerOf(task)}
                  <button
                    class="option choice"
                    class:good={answered && good}
                    class:bad={picked === o && !good}
                    class:dim={answered && !good && picked !== o}
                    class:picked={picked === o}
                    disabled={answered}
                    onclick={() => choose(o)}
                  >
                    <kbd class="key">{i + 1}</kbd>
                    {#if task.kind === 'meaning'}
                      <span class="choice-de">{cardOf(o)?.de}</span>
                    {:else if task.kind === 'char'}
                      <span class="zh choice-hz" lang="zh-Hans">{o}</span>
                    {:else}
                      <span class="choice-glyph"><BausteinGlyph part={o} place label="Baustein {o}, {cardOf(o)?.de}" /></span>
                      {#if answered}<span class="muted small">{cardOf(o)?.de}</span>{/if}
                    {/if}
                    <OptionMark mark={!answered ? null : good ? 'good' : picked === o ? 'bad' : null} />
                  </button>
                {/each}
              </div>
            </div>
          </div>
        </div>
      {/key}
    {/if}
  </div>

  {#if answered && task && !finished}
    {@const card = cardOf(task.part)}
    {@const w = shownChar ? wordFor(shownChar) : undefined}
    <FeedbackSheet tone={correct ? 'good' : 'bad'} {title} onnext={next}>
      <div class="fb-line">
        <span class="fb-glyph"><BausteinGlyph part={task.part} label="Baustein" /></span>
        <span>{card?.de}{#if card?.info?.full}, Grundform <span class="zh" lang="zh-Hans">{card.info.full}</span>{/if}</span>
      </div>
      {#if shownChar}
        {@const marks = task.kind === 'char' ? strokesOf(shownChar, task.part) : undefined}
        <div class="fb-line">
          {#if marks}
            <span class="fb-half"><HalfGlyph char={shownChar} hide={marks} whole filled frame={false} /></span>
          {:else}
            <span class="zh fb-char" lang="zh-Hans">{shownChar}</span>
          {/if}
          {#if w}
            <span
              >{#if w.s !== shownChar}<span class="zh" lang="zh-Hans">{w.s}</span>{' '}{/if}<span class="muted"><Pinyin tip s={w.s} n={w.n} /></span>
              {shortMeaning(w.m, 1, 24)}</span
            >
          {/if}
        </div>
        {#if noMeaning(card, shownChar)}<p class="fb-note">In {shownChar} trägt der Baustein nichts zur Bedeutung bei.</p>{/if}
      {/if}
    </FeedbackSheet>
  {/if}
</div>

<style>
  /* fest auf dem Bildschirm wie eine App (wie TonePractice.svelte): nur der Inhalt (.body) scrollt */
  .drill {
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
  .body {
    flex: 1;
    min-height: 0;
    position: relative;
    overflow-y: auto;
    overscroll-behavior: contain;
    width: 100%;
    padding: 4px max(20px, calc((100% - 640px) / 2)) calc(190px + var(--safe-bottom));
  }
  .card-in {
    animation: card-in 0.2s ease-out;
  }
  .body:has(> .card-in > .ex) {
    display: flex;
    flex-direction: column;
    padding-bottom: calc(16px + var(--safe-bottom));
  }
  .card-in:has(> .ex) {
    flex: 1;
    display: flex;
    flex-direction: column;
    --sheet-room: 150px;
  }
  @media (max-width: 699px) {
    .ex.thumb > .ex-stage > .choices {
      margin-top: auto;
    }
  }
  @media (orientation: landscape) and (min-width: 700px) and (min-height: 340px) {
    .drill:has(.ex) .top {
      max-width: 1120px;
      padding-inline: 22px 32px;
    }
    .body:has(> .card-in > .ex) {
      padding-inline: max(32px, calc((100% - 1120px) / 2 + 32px));
    }
    .ex-stage .choice {
      min-height: clamp(110px, 20vh, 180px);
    }
    /* quer: Bausteine und Zeichen in einer Reihe, die Karten nur so groß wie nötig */
    .choices:has(.choice-glyph, .choice-hz) {
      grid-template-columns: repeat(4, minmax(0, 1fr));
    }
    .choices.three:has(.choice-glyph, .choice-hz) {
      grid-template-columns: repeat(3, minmax(0, 1fr));
    }
    .ex-stage .choice:has(.choice-glyph, .choice-hz) {
      min-height: 0;
      aspect-ratio: 1 / 1.1;
    }
    .choice-glyph {
      font-size: 5rem;
    }
    /* das halbe Zeichen, um das es geht, bleibt das größte auf dem Bildschirm (größer als die Bausteine darunter) */
    .ask-half {
      width: 9rem;
      height: 9rem;
    }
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
  .zh {
    font-family: var(--font-zh);
  }
  .ask-glyph {
    font-size: 5.5rem;
    line-height: 1;
    color: var(--ink);
  }
  /* Zeichen ergänzen: Zeichen im Kästchen, so groß wie ein Baustein im Kästchen */
  .ask-half {
    display: block;
    width: 6rem;
    height: 6rem;
  }
  .ask-char {
    font-size: 5.5rem;
    line-height: 1.1;
  }
  .prompt:has(.ask-word) {
    flex-direction: column;
  }
  .ask-word {
    margin: 10px 0 0;
    display: flex;
    flex-wrap: wrap;
    align-items: baseline;
    justify-content: center;
    gap: 4px 10px;
    font-size: 1.05rem;
  }
  .ask-word .zh {
    font-size: 1.5rem;
  }
  .hole {
    display: inline-block;
    width: 0.9em;
    height: 0.9em;
    vertical-align: -0.1em;
    border: 2px dashed var(--accent);
    border-radius: 4px;
    background: var(--accent-soft);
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
    min-height: 100px;
  }
  /* Bausteine groß und mittig (gut 70 px am Handy): 讠, 饣 und 钅 unterscheiden sich nur in Kleinigkeiten */
  .choice:has(.choice-glyph) {
    padding-block: 10px;
  }
  .choice-de {
    font-size: 1.2rem;
    font-weight: 600;
  }
  .choice-hz {
    font-size: 2.6rem;
    line-height: 1.1;
  }
  .choice-glyph {
    font-size: 4.5rem;
    line-height: 1;
    color: var(--ink);
  }
  .fb-line {
    display: flex;
    align-items: center;
    gap: 10px;
    margin-top: 6px;
  }
  .fb-glyph {
    font-size: 1.8rem;
    line-height: 1;
  }
  .fb-char {
    font-size: 1.8rem;
    line-height: 1;
    min-width: 1.8rem;
    text-align: center;
  }
  .fb-half {
    display: block;
    flex: none;
    width: 2.2rem;
    height: 2.2rem;
  }
  .fb-note {
    margin-top: 6px;
    color: var(--muted);
    font-size: 0.95rem;
  }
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
  .missed {
    display: flex;
    flex-wrap: wrap;
    justify-content: center;
    gap: 10px;
  }
  .miss {
    display: flex;
    flex-direction: column;
    align-items: center;
    gap: 4px;
    min-width: 84px;
    padding: 10px 8px;
    background: var(--surface);
    border: 1px solid var(--line);
    border-radius: var(--radius);
    color: inherit;
    cursor: pointer;
  }
  .miss-glyph {
    font-size: 2rem;
    line-height: 1;
  }
</style>

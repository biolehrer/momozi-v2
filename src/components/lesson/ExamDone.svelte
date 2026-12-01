<script lang="ts">
  // Auswertung des Abschlusstests (lib/exam.ts, views/Exam.svelte): Punkte, Einordnung (bereit für die offizielle
  // Prüfung oder noch etwas üben), XP, Punkte je Teil, bei „nicht bestanden“ die zwei Einheiten mit den meisten Fehlern
  // mit ihrem Training, dann jeder Fehler mit der richtigen Lösung und der eigenen Antwort (offene Aufgaben: „keine
  // Antwort“). Erst hier steht der Lesetext mit Übersetzung (aufklappbar). Eine kleine Zeile nennt, ob der Versuch mit
  // oder ohne Pinyin lief.
  import CountUp from '../CountUp.svelte'
  import Hanzi from '../Hanzi.svelte'
  import Icon from '../Icon.svelte'
  import Pinyin from '../Pinyin.svelte'
  import SentenceText from '../SentenceText.svelte'
  import { unitHue } from '../../lib/colors'
  import type { ReadingText } from '../../lib/content'
  import { course } from '../../lib/course.svelte'
  import { EXAM_SLOTS, type ExamAnswer, type ExamResult, type ExamTask } from '../../lib/exam'
  import { mockReady } from '../../lib/mock-exam'

  interface UnitRef {
    id: string
    number: number
    title: string
  }

  let {
    result,
    tasks,
    answers,
    level,
    xp,
    reading,
    weakest,
    pinyin,
    onclose,
    ontrain,
  }: {
    result: ExamResult
    tasks: readonly ExamTask[]
    /** je Aufgabe; null: offen geblieben */
    answers: readonly (ExamAnswer | null)[]
    level: number
    xp: number
    /** Lesetext dieses Versuchs */
    reading?: ReadingText
    /** nicht bestanden: Einheiten mit den meisten Fehlern */
    weakest: readonly UnitRef[]
    /** mit Pinyin geschrieben (vor dem Start gewählt) */
    pinyin: boolean
    onclose: () => void
    /** Training einer Einheit starten */
    ontrain: (unitId: string) => void
  } = $props()

  const data = course.data!

  /** Antworten auf Chinesisch (Zeichen), sonst Deutsch */
  const zhAnswer = (t: ExamTask) => t.part !== 'lesetext' && (t.ex.kind === 'word-choice' || t.ex.kind === 'gap' || t.ex.kind === 'build')

  function onkeydown(e: KeyboardEvent) {
    if (e.key === 'Enter' && !e.repeat) {
      e.preventDefault()
      onclose()
    }
  }
</script>

<svelte:window {onkeydown} />

<div class="exam-done">
  <div class="score rise" style="--d: 0.05s" class:passed={result.passed}>
    <strong>{result.correct}</strong><span>von {result.total}</span>
  </div>
  <h1 class="rise" style="--d: 0.15s">
    {result.passed ? 'Bestanden' : 'Noch nicht bestanden'}: {result.correct} von {result.total} Punkten ({result.percent} %)
  </h1>
  <p class="mode rise" style="--d: 0.18s">{pinyin ? 'Mit Pinyin' : 'Ohne Pinyin'}</p>
  <p class="verdict rise" style="--d: 0.2s">
    {#if result.passed}
      Du bist bereit für die offizielle HSK-{level}-Prüfung. Mach vorher noch {mockReady(data.mock.get(level))
        ? 'den Probetest unter „Üben“'
        : 'einen offiziellen Probetest'}, damit dich die Aufgabenformen dort nicht überraschen.
    {:else}
      Übe noch etwas mehr, bevor du dich zur offiziellen Prüfung anmeldest.
      {#if weakest.length}Am meisten bringen dir jetzt diese Einheiten:{/if}
    {/if}
  </p>

  {#if !result.passed && weakest.length}
    <div class="train rise" style="--d: 0.25s">
      {#each weakest as u (u.id)}
        <button class="unit-train tint {unitHue(u.number)}" onclick={() => ontrain(u.id)}>
          <span class="no" aria-hidden="true">{u.number}</span>
          <span class="name">Einheit {u.number} · {u.title}</span>
          <span class="go"><Icon name="dumbbell" size={18} />Training</span>
        </button>
      {/each}
    </div>
    <p class="muted small rise" style="--d: 0.3s">
      Deine Fehler übst du unter „Üben“ weiter. Den Test kannst du jederzeit wiederholen, mit neuen Aufgaben.
    </p>
  {/if}

  <p class="xp rise" style="--d: 0.3s">+<CountUp to={xp} /> XP</p>

  <ul class="parts rise" style="--d: 0.35s" aria-label="Punkte je Teil">
    {#each result.parts as p (p.id)}
      <li>
        <span class="name">
          <span class="title">{p.name}</span>
          <span class="bar" aria-hidden="true"><span style="width: {(100 * p.correct) / p.total}%"></span></span>
        </span>
        <span class="count">{p.correct}/{p.total}</span>
      </li>
    {/each}
  </ul>
  <p class="muted small need">Zum Bestehen nötig: {result.needed} von {result.total} Punkten</p>

  {#if result.wrong.length}
    <section class="misses" aria-labelledby="misses-head">
      <h2 id="misses-head">{result.wrong.length === 1 ? 'Dein Fehler' : `Deine ${result.wrong.length} Fehler`}</h2>
      <ol>
        {#each result.wrong as i (i)}
          {@const t = tasks[i]}
          {@const given = answers[i]?.given}
          <li class="miss">
            <span class="miss-kind">Aufgabe {i + 1} · {t.part === 'lesetext' ? 'Lesetext' : EXAM_SLOTS[t.slot].name}</span>
            {#if t.part === 'lesetext'}
              {@const q = reading?.id === t.text ? reading.questions[t.q] : undefined}
              {#if q && !q.type}
                <p class="q">{q.q}</p>
                <p class="right">Richtig: {q.options[q.answer]}</p>
              {/if}
            {:else if t.ex.kind === 'word-choice'}
              {@const w = data.words.get(t.ex.key)}
              {#if w}
                <p class="word">
                  <span class="zh" lang="zh-Hans"><Hanzi s={w.s} n={w.n} /></span>
                  <span class="muted"><Pinyin n={w.n} /></span>
                  <span>{w.m}</span>
                </p>
              {/if}
            {:else if t.ex.kind === 'translate' || t.ex.kind === 'gap' || t.ex.kind === 'build'}
              {@const s = data.sentences.get(t.ex.id)}
              {#if s}
                <div class="sentence-left">
                  {#if t.ex.kind === 'gap'}
                    <SentenceText {s} size="sm" pinyin gap={t.ex.gap} fill={s.words[t.ex.gap]} fillState="good" />
                  {:else}
                    <SentenceText {s} size="sm" pinyin />
                  {/if}
                </div>
                <p class="de">{s.de}</p>
              {/if}
            {/if}
            <p class="yours">
              <Icon name="close" size={16} stroke={2.75} />
              <span>
                {#if given === undefined}
                  Keine Antwort
                {:else}
                  {t.part !== 'lesetext' && t.ex.kind === 'build' ? 'Dein Satz' : 'Deine Antwort'}:
                  <span lang={zhAnswer(t) ? 'zh-Hans' : undefined} class:zh-given={zhAnswer(t)}>{given}</span>
                {/if}
              </span>
            </p>
          </li>
        {/each}
      </ol>
    </section>
  {/if}

  {#if reading}
    <details class="reading">
      <summary>Lesetext mit Übersetzung: {reading.title}</summary>
      <ol class="lines">
        {#each reading.lines as line (line.id)}
          <li>
            <div class="sentence-left"><SentenceText s={line} size="sm" pinyin /></div>
            <p class="de">{line.de}</p>
          </li>
        {/each}
      </ol>
    </details>
  {/if}
</div>

<div class="dock bottom">
  <div class="dock-inner">
    <button class="btn primary" onclick={onclose}>Zum Lernpfad <kbd class="key">↵</kbd></button>
  </div>
</div>

<style>
  .exam-done {
    display: flex;
    flex-direction: column;
    align-items: center;
    text-align: center;
    gap: 12px;
    padding-top: 3vh;
  }
  .score {
    width: 124px;
    height: 124px;
    border-radius: 50%;
    display: flex;
    flex-direction: column;
    align-items: center;
    justify-content: center;
    border: 8px solid var(--surface-2);
    font-variant-numeric: tabular-nums;
  }
  .score.passed {
    border-color: var(--good);
  }
  .score strong {
    font-size: 2.6rem;
    line-height: 1;
    font-weight: 800;
  }
  .score span {
    color: var(--muted);
    font-size: 0.9rem;
  }
  h1 {
    margin: 4px 0 0;
    font-size: 1.35rem;
    line-height: 1.3;
    text-wrap: balance;
  }
  .verdict {
    margin: 0;
    max-width: 34rem;
    line-height: 1.5;
  }
  /* mit oder ohne Pinyin geschrieben */
  .mode {
    margin: -4px 0 0;
    padding: 3px 12px;
    border-radius: 999px;
    background: var(--surface-2);
    color: var(--muted);
    font-size: 0.82rem;
    font-weight: 650;
  }
  .xp {
    margin: 4px 0 0;
    font-size: 1.3rem;
    font-weight: 800;
    color: var(--accent);
  }
  .train {
    width: min(420px, 100%);
    display: flex;
    flex-direction: column;
    gap: 8px;
  }
  .unit-train {
    display: flex;
    align-items: center;
    gap: 12px;
    width: 100%;
    padding: 10px 12px;
    border-radius: 14px;
    border: 1px solid var(--line);
    background: var(--surface);
    color: var(--ink);
    font: inherit;
    text-align: left;
    cursor: pointer;
  }
  .unit-train:focus-visible {
    outline: 2px solid var(--accent);
    outline-offset: 2px;
  }
  .no {
    width: 34px;
    height: 34px;
    flex-shrink: 0;
    border-radius: 50%;
    display: inline-flex;
    align-items: center;
    justify-content: center;
    background: var(--u);
    color: var(--unit-ink);
    font-weight: 800;
  }
  .unit-train .name {
    flex: 1;
    min-width: 0;
    font-weight: 650;
    line-height: 1.25;
  }
  .go {
    display: inline-flex;
    align-items: center;
    gap: 6px;
    flex-shrink: 0;
    font-weight: 700;
    color: var(--u);
  }
  .parts {
    list-style: none;
    margin: 8px 0 0;
    padding: 0;
    width: min(420px, 100%);
    display: flex;
    flex-direction: column;
    gap: 8px;
    text-align: left;
  }
  .parts li {
    display: flex;
    align-items: center;
    gap: 12px;
    padding: 10px 14px;
    border-radius: 14px;
    background: var(--surface);
    border: 1px solid var(--line);
  }
  .parts .name {
    flex: 1;
    min-width: 0;
    display: flex;
    flex-direction: column;
    gap: 6px;
  }
  .parts .title {
    font-weight: 650;
  }
  .bar {
    height: 6px;
    border-radius: 3px;
    background: var(--surface-2);
    overflow: hidden;
  }
  .bar span {
    display: block;
    height: 100%;
    background: var(--u, var(--accent));
  }
  .count {
    font-variant-numeric: tabular-nums;
    font-weight: 700;
  }
  .need {
    margin: 0;
  }
  .misses {
    width: 100%;
    margin-top: 12px;
    text-align: left;
  }
  .misses h2 {
    font-size: 1.1rem;
    margin: 0 0 10px;
  }
  .misses ol {
    list-style: none;
    margin: 0;
    padding: 0;
    display: flex;
    flex-direction: column;
    gap: 10px;
  }
  .miss {
    display: flex;
    flex-direction: column;
    gap: 6px;
    padding: 12px 14px;
    border-radius: 14px;
    background: var(--surface);
    border: 1px solid var(--line);
  }
  .miss-kind {
    font-size: 0.78rem;
    font-weight: 650;
    letter-spacing: 0.03em;
    text-transform: uppercase;
    color: var(--muted);
  }
  .miss p {
    margin: 0;
  }
  .q {
    font-weight: 650;
  }
  .right {
    color: var(--good);
    font-weight: 650;
  }
  .word {
    display: flex;
    flex-wrap: wrap;
    align-items: baseline;
    gap: 4px 10px;
  }
  .word .zh {
    font-size: 1.6rem;
  }
  .sentence-left :global(.sentence) {
    justify-content: flex-start;
  }
  .de {
    color: var(--ink);
  }
  .yours {
    display: flex;
    align-items: flex-start;
    gap: 6px;
    color: var(--bad);
    font-size: 0.95rem;
  }
  .yours :global(svg) {
    flex-shrink: 0;
    margin-top: 3px;
  }
  .zh-given {
    font-family: var(--font-zh);
    font-size: 1.1rem;
  }
  .reading {
    width: 100%;
    margin-top: 6px;
    text-align: left;
    border-radius: 14px;
    border: 1px solid var(--line);
    background: var(--surface);
  }
  .reading summary {
    padding: 14px;
    font-weight: 650;
    cursor: pointer;
  }
  .reading .lines {
    list-style: none;
    margin: 0;
    padding: 0 14px 14px;
    display: flex;
    flex-direction: column;
    gap: 12px;
  }
  .reading .lines p {
    margin: 2px 0 0;
  }
  .rise {
    animation: rise 0.4s var(--d, 0s) ease-out both;
  }
  @keyframes rise {
    from {
      opacity: 0;
      transform: translateY(10px);
    }
  }
  @media (prefers-reduced-motion: reduce) {
    .rise {
      animation: none;
    }
  }
</style>

<script lang="ts">
  // Lernpfad: Lektionen je HSK-Stufe in Einheiten, eine nach der anderen. Eine Lektion hat meist mehrere kurze Teile;
  // ein Ring um den Knoten zeigt, wie viele geschafft sind. XP je Teil füllen die Stufe, dazu die Tagesserie und eine
  // freie Wiederholung aus der Lernkartei. Bewusst keine weitere Spielmechanik.
  // Testmodus (Optionen): alle Lektionen sind frei, damit sich spätere Lektionen direkt ausprobieren lassen.
  import Header from '../components/Header.svelte'
  import Icon from '../components/Icon.svelte'
  import Pinyin from '../components/Pinyin.svelte'
  import PartRing from '../components/PartRing.svelte'
  import Popup from '../components/Popup.svelte'
  import RichText from '../components/RichText.svelte'
  import { audio, audioIndex } from '../lib/audio.svelte'
  import { newWordsOf, partCount, type PathLesson } from '../lib/content'
  import { course } from '../lib/course.svelte'
  import { currentLevel, lessonStates, levelSummaries, partsDone, type LessonState } from '../lib/progress'
  import { doneLessons, dueCount, progress } from '../lib/progress.svelte'
  import { go } from '../lib/router.svelte'
  import { app } from '../lib/state.svelte'
  import { streak } from '../lib/streak.svelte'

  const data = course.data!

  const done = $derived.by(() => {
    void progress.lessons
    return doneLessons()
  })
  const states = $derived(lessonStates(data.path, done, app.settings.unlockAll))
  const summaries = $derived(levelSummaries(data.path, progress.lessons, data.levels))
  /** geschaffte Teile einer Lektion */
  const partsOf = (l: PathLesson) => partsDone(progress.lessons.get(l.id), partCount(l))
  const level = $derived(currentLevel(data.path, done))
  const summary = $derived(summaries.find((s) => s.level === level))
  const nextIndex = $derived(states.indexOf('current'))
  const nextLesson = $derived(nextIndex >= 0 ? data.path[nextIndex] : undefined)
  const due = $derived.by(() => {
    void progress.items
    return dueCount()
  })
  const hasItems = $derived(progress.items.size > 0)
  /** Audiodatenbank erreichbar? Sonst läuft die vorläufige Aussprache aus Momozì */
  const newAudio = $derived(audio.ready && !!audioIndex())

  /** Stufen mit ihren Einheiten (in Pfad-Reihenfolge) */
  const levels = $derived(
    data.levels.map((lvl) => {
      const units: { id: string; title: string; number: number; lessons: PathLesson[] }[] = []
      for (const l of data.path.filter((x) => x.level === lvl)) {
        let u = units.find((x) => x.id === l.unitId)
        if (!u) units.push((u = { id: l.unitId, title: l.unitTitle, number: l.unitNumber, lessons: [] }))
        u.lessons.push(l)
      }
      return { level: lvl, units }
    }),
  )

  let open = $state<PathLesson | null>(null)
  const openState = $derived<LessonState>(open ? states[open.index] : 'locked')

  function start(l: PathLesson) {
    open = null
    go(`/lektion?id=${encodeURIComponent(l.id)}`)
  }

  const kindLabel = (l: PathLesson) =>
    l.kind === 'neu' ? `${newWordsOf(l).length} neue Wörter · ${l.sentences.length + l.practice.length} Sätze` : l.kind === 'test' ? 'Test' : 'Wiederholung'

  /** Beschriftung zum Starten: welcher Teil dran ist */
  function startLabel(l: PathLesson, st: LessonState): string {
    const total = partCount(l)
    const n = partsOf(l)
    if (st === 'done' || n >= total) return 'Noch einmal üben'
    if (total === 1) return 'Starten'
    return n ? `Weiter mit Teil ${n + 1} von ${total}` : `Teil 1 von ${total} starten`
  }
</script>

<Header title="Lernen" />

<div class="page no-dock layout">
  <aside class="side stack">
    <div class="card summary">
      <div class="row">
        <span class="flame" class:lit={streak.today}><Icon name="flame" /></span>
        <div class="spacer">
          <div><strong>{streak.days}</strong> {streak.days === 1 ? 'Tag' : 'Tage'} in Folge</div>
          <div class="muted small">{streak.today ? 'Heute schon gelernt' : 'Heute noch nicht gelernt'}</div>
        </div>
        <span class="badge" title="XP insgesamt">{progress.xp} XP</span>
      </div>

      {#if summary && summary.lessons}
        <div class="level">
          <div class="level-head">
            <strong>HSK {summary.level}</strong>
            <span class="muted small">{summary.xp} von {summary.maxXp} XP · {summary.done} von {summary.lessons} Lektionen</span>
          </div>
          <div class="bar" aria-hidden="true"><span style="width: {summary.maxXp ? (100 * summary.xp) / summary.maxXp : 0}%"></span></div>
        </div>
      {/if}

      {#if nextLesson}
        <button class="btn primary block next" onclick={() => start(nextLesson)}>
          <span class="next-text">
            <span class="small"
              >{done.size || partsOf(nextLesson) ? 'Weiter' : 'Los geht’s'} · Lektion {nextLesson.number}{#if partCount(nextLesson) > 1}&nbsp;· Teil {partsOf(nextLesson) +
                  1} von {partCount(nextLesson)}{/if}</span
            >
            <span class="ellipsis">{nextLesson.title}</span>
          </span>
          <Icon name="chevron" />
        </button>
      {:else if data.path.length}
        <p class="muted small">Alle bisherigen Lektionen geschafft. Weitere folgen.</p>
      {/if}
      {#if hasItems}
        <button class="btn block" onclick={() => go('/wiederholen')}>
          <Icon name="replay" size={20} />
          Wiederholen
          {#if due}<span class="badge accent">{due} fällig</span>{/if}
        </button>
      {/if}
    </div>
    {#if data.tones && !done.size}
      <button class="card tones-hint" onclick={() => go('/zeichen')}>
        <span class="hint-marks" aria-hidden="true"><span class="tone1">ā</span><span class="tone2">á</span><span class="tone3">ǎ</span><span class="tone4">à</span></span>
        <span class="hint-text">
          <strong>Neu im Chinesischen?</strong>
          <span class="muted small">Hör dir vorher die vier Töne an. Erklärung und Hörübung findest du unter „Zeichen“.</span>
        </span>
        <Icon name="chevron" />
      </button>
    {/if}
    <p class="muted small proto">
      Prototyp: Inhalte und Lernstand können sich noch ändern.
      {#if newAudio}
        Die Aussprache kommt aus der neuen Audiodatenbank (KI-Stimme).
      {:else}
        Die Aussprache ist vorläufig aus Momozì übernommen, Sätze werden bis zur neuen Audiodatenbank aus Wort-Aufnahmen
        zusammengesetzt.
      {/if}
    </p>
  </aside>

  <div class="main">
    {#each levels as lv (lv.level)}
      {#if lv.units.length}
        <h2 class="level-title">HSK {lv.level}</h2>
        {#each lv.units as u (u.id)}
          <section class="unit card">
            <h3><span class="muted">Einheit {u.number}</span> {u.title}</h3>
            <ol class="nodes">
              {#each u.lessons as l (l.id)}
                {@const st = states[l.index]}
                {@const total = partCount(l)}
                <li>
                  <button class="node {st}" onclick={() => (open = l)}>
                    <span class="dot" class:ringed={total > 1 && st !== 'locked'} aria-hidden="true">
                      {#if total > 1 && st !== 'locked'}<PartRing {total} done={partsOf(l)} />{/if}
                      {#if st === 'done'}<Icon name="check" size={20} stroke={3} />{:else if st === 'locked'}<Icon name="lock" size={18} />{:else}{l.number}{/if}
                    </span>
                    <span class="text">
                      <span class="title">{l.title}</span>
                      <span class="muted small">Lektion {l.number} · {kindLabel(l)}</span>
                    </span>
                    {#if total > 1 && st !== 'locked'}<span class="sr-only">{partsOf(l)} von {total} Teilen geschafft</span>{/if}
                    {#if st === 'current'}<span class="badge accent">Als Nächstes</span>{/if}
                  </button>
                </li>
              {/each}
            </ol>
          </section>
        {/each}
      {/if}
    {/each}

    {#if levels.some((l) => !l.units.length)}
      <div class="list later">
        {#each levels.filter((l) => !l.units.length) as lv (lv.level)}
          <div class="list-item">
            <span class="grow">HSK {lv.level}</span>
            <span class="muted small">Lektionen folgen</span>
          </div>
        {/each}
      </div>
    {/if}
  </div>
</div>

{#if open}
  {@const l = open}
  <Popup title={`Lektion ${l.number} · HSK ${l.level}`} onclose={() => (open = null)}>
    <h3 class="pop-title">{l.title}</h3>
    {#if l.scene}<p class="scene muted"><RichText text={l.scene} /></p>{/if}
    {#if l.goal}<p class="muted">{l.goal}</p>{/if}
    {#if newWordsOf(l).length}
      <p class="section-title">Neue Wörter</p>
      <div class="chips">
        {#each newWordsOf(l) as k (k)}
          {@const w = data.words.get(k)}
          {#if w}
            <span class="wchip"><span class="zh" lang="zh-Hans">{w.s}</span><span class="muted small"><Pinyin n={w.n} /></span></span>
          {/if}
        {/each}
      </div>
    {/if}
    {#if l.grammar.length}
      <p class="section-title">Grammatik</p>
      <ul class="grammar">
        {#each l.grammar as id (id)}<li>{data.grammar.get(id)?.title ?? id}</li>{/each}
      </ul>
    {/if}
    {#if partCount(l) > 1}
      {@const total = partCount(l)}
      {@const n = partsOf(l)}
      <div class="pop-parts">
        <span class="segments" aria-hidden="true">
          {#each Array.from({ length: total }, (_, i) => i) as i (i)}<span class:on={i < n}></span>{/each}
        </span>
        <span class="small">{total} Teile, je etwa 5 Minuten · {n} geschafft</span>
      </div>
    {/if}
    <p class="muted small">
      {#if l.kind === 'neu'}
        {l.sentences.length} neue Sätze · {l.practice.length} Übungssätze{#if l.review.length}&nbsp;· {l.review.length} zum Wiederholen{/if}
      {:else if l.kind === 'test'}
        Test mit Sätzen und Wörtern aus ganz HSK {l.level} ({l.review.length} Sätze zur Auswahl)
      {:else}
        Wiederholung mit Sätzen und Wörtern aus Einheit {l.unitNumber} ({l.review.length} Sätze zur Auswahl)
      {/if}
    </p>
    {#if openState === 'locked'}
      <p class="notice">Erst die Lektionen davor abschließen. Zum Ausprobieren lassen sich unter Optionen alle Lektionen freischalten.</p>
    {:else}
      <button class="btn primary block start" onclick={() => start(l)}>{startLabel(l, openState)}</button>
    {/if}
  </Popup>
{/if}

<style>
  .tones-hint {
    display: flex;
    align-items: center;
    gap: 14px;
    width: 100%;
    text-align: left;
    color: var(--ink);
    font: inherit;
    cursor: pointer;
  }
  .tones-hint :global(svg:last-child) {
    color: var(--muted);
    flex-shrink: 0;
  }
  .hint-marks {
    display: grid;
    grid-template-columns: repeat(2, 1fr);
    width: 44px;
    flex-shrink: 0;
    font-size: 1.15rem;
    font-weight: 700;
    line-height: 1.15;
    text-align: center;
  }
  .hint-text {
    flex: 1;
    display: flex;
    flex-direction: column;
    gap: 2px;
  }
  .layout {
    display: flex;
    flex-direction: column;
    gap: 16px;
  }
  .summary {
    display: flex;
    flex-direction: column;
    gap: 14px;
  }
  .flame {
    display: inline-flex;
    color: var(--muted);
  }
  .flame.lit {
    color: var(--hint);
  }
  .level {
    display: flex;
    flex-direction: column;
    gap: 6px;
  }
  .level-head {
    display: flex;
    justify-content: space-between;
    align-items: baseline;
    gap: 8px;
    flex-wrap: wrap;
  }
  .bar {
    height: 10px;
    border-radius: 5px;
    background: var(--surface-2);
    overflow: hidden;
  }
  .bar span {
    display: block;
    height: 100%;
    background: var(--accent);
    border-radius: 5px;
    transition: width 0.6s ease-out;
  }
  .next {
    justify-content: space-between;
    text-align: left;
    min-height: 64px;
  }
  .next-text {
    display: flex;
    flex-direction: column;
    min-width: 0;
    line-height: 1.25;
  }
  .next-text .small {
    opacity: 0.85;
    font-weight: 600;
  }
  .proto {
    margin: 0 4px;
  }
  .level-title {
    margin: 8px 4px 10px;
    font-size: 1.25rem;
  }
  .unit {
    padding: 14px 10px 10px;
    margin-bottom: 14px;
  }
  .unit h3 {
    font-size: 1.05rem;
    padding: 0 8px 6px;
  }
  .unit h3 .muted {
    font-weight: 600;
    margin-right: 4px;
  }
  .nodes {
    list-style: none;
    margin: 0;
    padding: 0;
    position: relative;
  }
  /* Verbindungslinie zwischen den Lektionen */
  .nodes li {
    position: relative;
  }
  .nodes li:not(:last-child)::after {
    content: '';
    position: absolute;
    left: 33px;
    top: 52px;
    bottom: -8px;
    width: 2px;
    background: var(--line);
  }
  .node {
    width: 100%;
    display: flex;
    align-items: center;
    gap: 14px;
    padding: 8px 10px;
    border: none;
    background: transparent;
    border-radius: 14px;
    text-align: left;
    cursor: pointer;
    color: inherit;
    touch-action: manipulation;
  }
  .node:active {
    background: var(--surface-2);
  }
  .dot {
    width: 48px;
    height: 48px;
    flex-shrink: 0;
    border-radius: 50%;
    display: inline-flex;
    align-items: center;
    justify-content: center;
    font-weight: 750;
    font-size: 1.05rem;
    border: 2px solid var(--line);
    background: var(--surface);
    position: relative;
    z-index: 1;
  }
  .node.done .dot {
    background: var(--accent);
    border-color: var(--accent);
    color: var(--accent-ink);
  }
  .node.current .dot {
    border-color: var(--accent);
    color: var(--accent);
    box-shadow: 0 0 0 4px var(--accent-soft);
  }
  /* Ring mit einem Abschnitt je Teil, mittig um den Knoten (48 px Knoten, 2 px Rand, 60 px Ring) */
  .dot :global(.ring) {
    position: absolute;
    left: -8px;
    top: -8px;
    pointer-events: none;
  }
  .node.current .dot.ringed {
    box-shadow: none;
  }
  .node.open .dot {
    border-color: var(--outline);
  }
  .node.locked .dot {
    color: var(--muted);
    background: var(--surface-2);
    border-color: var(--surface-2);
  }
  .node.locked .title {
    color: var(--muted);
  }
  .text {
    flex: 1;
    min-width: 0;
    display: flex;
    flex-direction: column;
  }
  .title {
    font-weight: 650;
  }
  .later .grow {
    flex: 1;
  }
  /* nur für Bildschirmleser: der Ring selbst ist ausgeblendet */
  .sr-only {
    position: absolute;
    width: 1px;
    height: 1px;
    overflow: hidden;
    clip-path: inset(50%);
    white-space: nowrap;
  }
  .pop-title {
    font-size: 1.3rem;
    margin-bottom: 4px;
  }
  /* Alltagsszene der Lektion: nur eine kleine Zeile unter dem Titel */
  .scene {
    margin: 0 0 4px;
    font-size: 0.875rem;
    line-height: 1.4;
  }
  .chips {
    display: flex;
    flex-wrap: wrap;
    gap: 8px;
  }
  .wchip {
    display: inline-flex;
    flex-direction: column;
    align-items: center;
    padding: 6px 10px;
    border-radius: 12px;
    background: var(--surface-2);
    line-height: 1.2;
  }
  .wchip .zh {
    font-size: 1.4rem;
  }
  .grammar {
    margin: 0;
    padding-left: 20px;
  }
  .pop-parts {
    display: flex;
    align-items: center;
    gap: 10px;
    flex-wrap: wrap;
    margin: 12px 0 4px;
  }
  .segments {
    display: inline-flex;
    gap: 4px;
  }
  .segments span {
    width: 18px;
    height: 6px;
    border-radius: 3px;
    background: var(--surface-2);
  }
  .segments span.on {
    background: var(--accent);
  }
  .start {
    margin-top: 16px;
  }
  @media (hover: hover) and (pointer: fine) {
    .node:hover {
      background: var(--surface-2);
    }
  }
  /* Tablet quer / PC: Übersicht links, Pfad rechts */
  @media (min-width: 1100px) {
    .layout {
      display: grid;
      grid-template-columns: 340px minmax(0, 1fr);
      align-items: start;
      gap: 28px;
    }
    .side {
      position: sticky;
      top: calc(var(--safe-top) + 72px);
    }
  }
</style>

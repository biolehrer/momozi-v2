<script lang="ts">
  // Lernpfad: Lektionen je HSK-Stufe in Einheiten, eine nach der anderen, dazwischen Training (gemischte Übung zu den
  // Lektionen davor), Geschichte (Erzähltext mit Fragen), Gespräch (Rollenspiel im Alltag, vorerst zum Lesen) und
  // Podcast (zum Hören; kommt später). Eine Lektion hat meist mehrere kurze Teile; ein Ring um den Knoten zeigt, wie
  // viele geschafft sind. Jeder Knoten zeigt ein Symbol: Lektionen das ihrer Einheit, die anderen Arten je ihr eigenes.
  // XP je Teil und je Knoten füllen die Stufe, dazu die Tagesserie und eine freie Wiederholung aus der Lernkartei.
  // Bewusst keine weitere Spielmechanik.
  // Oben in der Kopfzeile: die angezeigte HSK-Stufe (Antippen: Stufe wählen, mit dem Stand je Stufe), die Tagesserie
  // (Antippen: was zählt) und die XP (Antippen: XP-Balken der Stufe). Gezeigt wird eine Stufe, ohne Angabe die der
  // nächsten Lektion (#/?hsk=2).
  // Testmodus (Optionen): alle Lektionen sind frei, damit sich spätere Lektionen direkt ausprobieren lassen.
  import Header from '../components/Header.svelte'
  import Icon from '../components/Icon.svelte'
  import PartRing from '../components/PartRing.svelte'
  import Popup from '../components/Popup.svelte'
  import { audio, audioIndex } from '../lib/audio.svelte'
  import { isNodeStep, lessonRange, newWordsOf, partCount, stepPath, trainingLessons, unitStepsOf, type PathNodeEntry, type PathStep } from '../lib/content'
  import { course } from '../lib/course.svelte'
  import { isIconName, type IconName } from '../lib/icons'
  import { currentLevel, levelSummaries, partsDone, stepStates, type StepState } from '../lib/progress'
  import { doneLessons, dueCount, progress } from '../lib/progress.svelte'
  import { go, route } from '../lib/router.svelte'
  import { app } from '../lib/state.svelte'
  import { streak } from '../lib/streak.svelte'

  const data = course.data!

  const done = $derived.by(() => {
    void progress.lessons
    return doneLessons()
  })
  const states = $derived(stepStates(data.steps, done, app.settings.unlockAll))
  /** Zustand je Schritt (nach id) */
  const stateOf = $derived(new Map(data.steps.map((s, i) => [s.id, states[i]])))
  const summaries = $derived(levelSummaries(data.path, progress.lessons, data.levels, data.nodes))
  /** Teile eines Schritts: Lektionen haben meist mehrere, die anderen Knoten einen */
  const totalOf = (s: PathStep) => (isNodeStep(s) ? 1 : partCount(s))
  /** geschaffte Teile eines Schritts */
  const partsOf = (s: PathStep) => partsDone(progress.lessons.get(s.id), totalOf(s))
  const level = $derived(currentLevel(data.path, done))
  const nextStep = $derived<PathStep | undefined>(data.steps[states.indexOf('current')])
  const due = $derived.by(() => {
    void progress.items
    return dueCount()
  })
  const hasItems = $derived(progress.items.size > 0)
  /** Audiodatenbank erreichbar? Sonst läuft die vorläufige Aussprache aus Momozì */
  const newAudio = $derived(audio.ready && !!audioIndex())

  /** Stufen mit ihren Einheiten (in Pfad-Reihenfolge) */
  const units = unitStepsOf(data.steps)
  const levels = data.levels.map((lvl) => ({ level: lvl, units: units.filter((u) => u.level === lvl) }))
  /** angezeigte Stufe: aus der Adresse, sonst die Stufe der nächsten Lektion; nur Stufen mit Lektionen */
  const asked = Number(route.query.get('hsk'))
  const shown = $derived(levels.some((l) => l.level === asked && l.units.length) ? asked : level)
  const shownUnits = $derived(levels.find((l) => l.level === shown)?.units ?? [])
  /** Stufen ohne Lektionen: in der Auswahl nur als Hinweis */
  const later = levels.filter((l) => !l.units.length).map((l) => l.level)

  let picker = $state(false)
  /** Fenster zur Tagesserie bzw. zu den XP (Knöpfe oben) */
  let streakOpen = $state(false)
  let xpOpen = $state(false)
  /** Stand der angezeigten Stufe für den XP-Balken */
  const shownSummary = $derived(summaries.find((x) => x.level === shown))

  function pick(lvl: number) {
    picker = false
    if (lvl !== shown) go(lvl === level ? '/' : `/?hsk=${lvl}`, { replace: true })
  }

  let open = $state.raw<PathStep | null>(null)
  const openState = $derived<StepState>(open ? (stateOf.get(open.id) ?? 'locked') : 'locked')

  function start(s: PathStep) {
    open = null
    go(stepPath(s))
  }

  /** Symbol je Art; Lektionen zeigen das Symbol ihrer Einheit (ohne Symbol: ihre Nummer) */
  const KIND_ICONS: Readonly<Record<Exclude<PathStep['kind'], 'neu'>, IconName>> = {
    wiederholung: 'clipboardCheck',
    test: 'trophy',
    training: 'dumbbell',
    geschichte: 'book',
    gespraech: 'chat',
    podcast: 'headphones',
  }
  const iconOf = (s: PathStep): IconName | undefined => (s.kind !== 'neu' ? KIND_ICONS[s.kind] : isIconName(s.unitIcon) ? s.unitIcon : undefined)

  /** Lektionen, die ein Training übt: „Lektion 1 bis 3“ */
  const trainingLabel = (t: PathNodeEntry) => lessonRange(trainingLessons(data.steps, t)) || 'Gemischte Übung'

  /** Fragen eines Texts: „3 Fragen“ */
  const questionsOf = (s: PathNodeEntry) => {
    const n = data.texts.get(s.id)?.questions.length ?? 0
    return `${n} ${n === 1 ? 'Frage' : 'Fragen'}`
  }

  /** Zeile unter dem Titel eines Knotens */
  function subtitle(s: PathStep): string {
    switch (s.kind) {
      case 'neu':
        return `Lektion ${s.number} · ${newWordsOf(s).length} neue Wörter · ${s.sentences.length + s.practice.length} Sätze`
      case 'wiederholung':
        return `Lektion ${s.number} · alles aus Einheit ${s.unitNumber}`
      case 'test':
        return `Lektion ${s.number} · alles aus HSK ${s.level}`
      case 'training':
        return `${trainingLabel(s)} · gemischt`
      case 'geschichte':
        return `Geschichte zum Lesen · ${questionsOf(s)}`
      case 'gespraech':
        return `Gespräch zum Lesen · ${questionsOf(s)}`
      case 'podcast':
        return 'Podcast zum Hören · kommt später'
    }
  }

  /** Kopfzeile im Fenster eines Knotens */
  function popupTitle(s: PathStep): string {
    if (!isNodeStep(s)) return `Lektion ${s.number} · ${s.title}`
    return `${KIND_NAMES[s.kind]} · ${s.kind === 'training' ? trainingLabel(s) : s.title}`
  }

  const KIND_NAMES: Readonly<Record<PathNodeEntry['kind'], string>> = {
    training: 'Training',
    geschichte: 'Geschichte',
    gespraech: 'Gespräch',
    podcast: 'Podcast',
  }

  /** Beschriftung zum Starten: welcher Teil dran ist */
  function startLabel(s: PathStep, st: StepState): string {
    const total = totalOf(s)
    const n = partsOf(s)
    const again = st === 'done' || n >= total
    if (s.kind === 'geschichte' || s.kind === 'gespraech') return again ? 'Noch einmal lesen' : 'Lesen'
    if (again) return 'Noch einmal üben'
    if (total === 1) return 'Starten'
    return n ? `Weiter mit Teil ${n + 1} von ${total}` : `Teil 1 von ${total} starten`
  }

  /** Knopf „Weiter“: was als Nächstes dran ist (kleine Zeile) und worum es geht (große Zeile) */
  function nextLabel(s: PathStep): string {
    if (isNodeStep(s)) return KIND_NAMES[s.kind]
    const total = partCount(s)
    return `Lektion ${s.number}${total > 1 ? ` · Teil ${partsOf(s) + 1} von ${total}` : ''}`
  }
  const nextTitle = (s: PathStep) => (s.kind === 'training' ? trainingLabel(s) : s.title)
</script>

<Header title="Lernen">
  {#snippet actions()}
    <div class="status">
      <button class="pill" aria-haspopup="dialog" aria-label="HSK {shown}, Stufe wählen" onclick={() => (picker = true)}>
        HSK {shown}<span class="caret" aria-hidden="true"><Icon name="chevron" size={16} stroke={2.5} /></span>
      </button>
      <button
        class="pill flame"
        class:lit={streak.today}
        aria-haspopup="dialog"
        aria-label="{streak.days} {streak.days === 1 ? 'Tag' : 'Tage'} in Folge"
        onclick={() => (streakOpen = true)}
      >
        <Icon name="flame" size={18} />{streak.days}
      </button>
      <button class="pill xp" aria-haspopup="dialog" onclick={() => (xpOpen = true)}>{progress.xp} XP</button>
    </div>
  {/snippet}
</Header>

<div class="page no-dock layout">
  <aside class="side stack">
    <div class="summary">
      {#if nextStep}
        <button class="btn primary block next" onclick={() => start(nextStep)}>
          <span class="next-text">
            <span class="small">{done.size || partsOf(nextStep) ? 'Weiter' : 'Los geht’s'} · {nextLabel(nextStep)}</span>
            <span class="ellipsis">{nextTitle(nextStep)}</span>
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
    {#each shownUnits as u (u.id)}
      <section class="unit card">
        <h3><span class="muted">Einheit {u.number}</span> {u.title}</h3>
        <ol class="nodes">
          {#each u.steps as s (s.id)}
            {@const st = stateOf.get(s.id) ?? 'locked'}
            {@const total = totalOf(s)}
            {@const ring = total > 1 && st !== 'locked'}
            {@const icon = iconOf(s)}
            <li>
              <button class="node {st}" onclick={() => (open = s)}>
                <span class="dot" class:ringed={ring} aria-hidden="true">
                  {#if ring}<PartRing {total} done={partsOf(s)} />{/if}
                  <!-- Symbol bleibt auch geschafft (gefüllte Fläche) und gesperrt (blass) stehen; Nummern wie bisher -->
                  {#if icon}<Icon name={icon} size={22} />{:else if st === 'done'}<Icon name="check" size={20} stroke={3} />{:else if st === 'locked'}<Icon
                      name="lock"
                      size={18}
                    />{:else if !isNodeStep(s)}{s.number}{/if}
                </span>
                <span class="text">
                  <span class="title">{s.kind === 'training' ? 'Training' : s.title}</span>
                  <span class="muted small">{subtitle(s)}</span>
                </span>
                {#if st === 'done' || st === 'locked'}<span class="sr-only">{st === 'done' ? 'geschafft' : 'gesperrt'}</span>{/if}
                {#if ring}<span class="sr-only">{partsOf(s)} von {total} Teilen geschafft</span>{/if}
                {#if st === 'current'}<span class="badge accent">Als Nächstes</span>{/if}
              </button>
            </li>
          {/each}
        </ol>
      </section>
    {:else}
      <p class="muted">Für HSK {shown} folgen die Lektionen.</p>
    {/each}
  </div>
</div>

{#if picker}
  <Popup title="HSK-Stufe" sheet onclose={() => (picker = false)}>
    <div class="levels">
      {#each summaries.filter((x) => x.lessons) as x (x.level)}
        <button class="level-row" class:on={x.level === shown} aria-pressed={x.level === shown} onclick={() => pick(x.level)}>
          <span class="lv">HSK {x.level}</span>
          <span class="grow">
            <span class="small muted">{x.done} von {x.lessons} Lektionen · {x.xp} von {x.maxXp} XP</span>
            <span class="bar" aria-hidden="true"><span style="width: {x.maxXp ? (100 * x.xp) / x.maxXp : 0}%"></span></span>
          </span>
          {#if x.level === shown}<Icon name="check" size={20} stroke={2.5} />{/if}
        </button>
      {/each}
    </div>
    {#if later.length}
      <p class="muted small later">HSK {later[0]}{#if later.length > 1}&nbsp;bis {later[later.length - 1]}{/if}: Lektionen folgen.</p>
    {/if}
  </Popup>
{/if}

{#if streakOpen}
  <Popup title="Tagesserie" sheet onclose={() => (streakOpen = false)}>
    <div class="big flame" class:lit={streak.today}>
      <Icon name="flame" size={34} />
      <span><strong>{streak.days}</strong> {streak.days === 1 ? 'Tag' : 'Tage'} in Folge</span>
    </div>
    <p class="stat-text">
      {streak.today ? 'Heute schon gelernt.' : 'Heute noch nicht gelernt.'} Jeder Tag zählt, an dem du einen Teil einer Lektion,
      ein Training, eine Geschichte, ein Gespräch, eine Wiederholung oder die Hörübung zu den Tönen abschließt.
    </p>
  </Popup>
{/if}

{#if xpOpen}
  <Popup title="XP" sheet onclose={() => (xpOpen = false)}>
    <div class="big xp-big"><strong>{progress.xp}</strong> XP insgesamt</div>
    {#if shownSummary && shownSummary.lessons}
      {@const x = shownSummary}
      <div class="xp-level">
        <div class="xp-level-head">
          <strong>HSK {x.level}</strong>
          <span class="small muted">{x.xp} von {x.maxXp} XP</span>
        </div>
        <span
          class="bar"
          role="progressbar"
          aria-label="XP in HSK {x.level}"
          aria-valuemin={0}
          aria-valuemax={x.maxXp}
          aria-valuenow={x.xp}
        ><span style="width: {x.maxXp ? (100 * x.xp) / x.maxXp : 0}%"></span></span>
        <span class="small muted">{x.done} von {x.lessons} Lektionen geschafft</span>
      </div>
    {/if}
    <p class="stat-text">
      XP gibt es für jeden geschafften Teil einer Lektion, für Trainings, Geschichten, Gespräche und jede Wiederholung.{#if shownSummary?.lessons}{' '}Der
        Balken zeigt, wie weit du in HSK {shownSummary.level} bist.{/if}
    </p>
  </Popup>
{/if}

{#if open}
  {@const l = open}
  {@const total = totalOf(l)}
  {@const n = partsOf(l)}
  <Popup title={popupTitle(l)} sheet onclose={() => (open = null)}>
    {#if l.goal}<p class="goal">{l.goal}</p>{/if}
    {#if total > 1}
      <div class="pop-parts">
        <span class="segments" aria-hidden="true">
          {#each Array.from({ length: total }, (_, i) => i) as i (i)}<span class:on={i < n}></span>{/each}
        </span>
        <span class="small muted"
          >{n >= total ? `Alle ${total} Teile geschafft` : n ? `${n} von ${total} Teilen geschafft` : `${total} Teile`}</span
        >
      </div>
    {/if}
    {#if openState === 'soon'}
      <p class="notice">Kommt später: Für den Podcast fehlt noch die Aufnahme.</p>
    {:else if openState === 'locked'}
      <p class="notice">Erst alles davor abschließen. Zum Ausprobieren lassen sich unter Optionen alle Lektionen freischalten.</p>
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
    gap: 12px;
  }
  /* Kopfzeile: Stufe, Tagesserie, XP als kleine Knöpfe */
  .status {
    display: flex;
    align-items: center;
    gap: 6px;
  }
  .pill {
    display: inline-flex;
    align-items: center;
    gap: 4px;
    height: 36px;
    padding: 0 12px;
    border-radius: 999px;
    border: 1px solid var(--line);
    background: var(--surface);
    color: var(--ink);
    font: inherit;
    font-size: 0.9rem;
    font-weight: 700;
    white-space: nowrap;
    cursor: pointer;
  }
  .pill:active {
    background: var(--surface-2);
  }
  .pill:focus-visible,
  .level-row:focus-visible {
    outline: 2px solid var(--accent);
    outline-offset: 2px;
  }
  .caret {
    display: inline-flex;
    margin-right: -4px;
    color: var(--muted);
    transform: rotate(90deg);
  }
  .pill.xp {
    color: var(--accent);
  }
  .flame :global(svg) {
    color: var(--muted);
  }
  .flame.lit :global(svg) {
    color: var(--hint);
  }
  /* Auswahl der Stufe mit ihrem Stand */
  .levels {
    display: flex;
    flex-direction: column;
    gap: 8px;
  }
  .level-row {
    display: flex;
    align-items: center;
    gap: 14px;
    width: 100%;
    padding: 12px 14px;
    border-radius: 14px;
    border: 1px solid var(--line);
    background: var(--surface);
    color: inherit;
    font: inherit;
    text-align: left;
    cursor: pointer;
  }
  .level-row.on {
    border-color: var(--accent);
  }
  .level-row :global(svg) {
    color: var(--accent);
    flex-shrink: 0;
  }
  .lv {
    font-weight: 800;
    white-space: nowrap;
  }
  .level-row .grow {
    flex: 1;
    min-width: 0;
    display: flex;
    flex-direction: column;
    gap: 6px;
  }
  .bar {
    display: block;
    height: 8px;
    border-radius: 4px;
    background: var(--surface-2);
    overflow: hidden;
  }
  .bar span {
    display: block;
    height: 100%;
    background: var(--accent);
    border-radius: 4px;
  }
  .later {
    margin: 12px 2px 0;
  }
  /* Fenster zu Tagesserie und XP */
  .big {
    display: flex;
    align-items: center;
    gap: 10px;
    font-size: 1.1rem;
    margin-top: 4px;
  }
  .big strong {
    font-size: 1.5rem;
  }
  .xp-big strong {
    color: var(--accent);
  }
  .xp-level {
    display: flex;
    flex-direction: column;
    gap: 6px;
    margin-top: 14px;
  }
  .xp-level-head {
    display: flex;
    align-items: baseline;
    justify-content: space-between;
    gap: 8px;
  }
  .xp-level .bar {
    height: 10px;
    border-radius: 5px;
  }
  .stat-text {
    margin: 6px 0 0;
    color: var(--muted);
    font-size: 0.92rem;
    line-height: 1.45;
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
  .node.locked .title,
  .node.soon .title {
    color: var(--muted);
  }
  /* Podcast ohne Aufnahme: gestrichelter Rand, Symbol blass */
  .node.soon .dot {
    color: var(--muted);
    border-style: dashed;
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
  /* nur für Bildschirmleser: der Ring selbst ist ausgeblendet */
  .sr-only {
    position: absolute;
    width: 1px;
    height: 1px;
    overflow: hidden;
    clip-path: inset(50%);
    white-space: nowrap;
  }
  /* Lernziel: was man in der Lektion lernt (Wörter und Grammatik stehen im Lehrplan unter Optionen) */
  .goal {
    margin: 2px 0 0;
    line-height: 1.45;
  }
  .pop-parts {
    display: flex;
    align-items: center;
    gap: 10px;
    flex-wrap: wrap;
    margin: 14px 0 0;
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

<script lang="ts">
  // Geschichte (#/geschichte?id=…) und Gespräch (#/gespraech?id=…) lesen, als Vollbild ohne Tab-Leiste: ein kurzer
  // Text in Zeilen, Abschnitt für Abschnitt, mit Verständnisfragen dazwischen (lib/story.ts). Die Geschichte ist
  // Erzähltext; das Gespräch steht in Sprechblasen, die Rolle der Lernenden rechts. Vorerst nur zum Lesen, ohne
  // Aussprache (Aufnahmen je Sprecher kommen später): Pinyin über den Zeichen (拼 schaltet um wie in den Übungen),
  // Antippen einer Zeile zeigt die Übersetzung. Weiter geht es, wenn die Frage richtig beantwortet ist; ausgewertet
  // wird der erste Versuch. Am Ende XP wie für ein Training (progress.svelte.ts, finishNode). Podcasts kommen erst mit
  // ihrer Aufnahme.
  import { tick } from 'svelte'
  import Icon from '../components/Icon.svelte'
  import Popup from '../components/Popup.svelte'
  import SentenceText from '../components/SentenceText.svelte'
  import Done from '../components/lesson/Done.svelte'
  import { nextStepLabel, stepAfter, stepPath } from '../lib/content'
  import { course } from '../lib/course.svelte'
  import { levelSummaries } from '../lib/progress'
  import { finishNode, progress } from '../lib/progress.svelte'
  import { makeRng, seedFrom, shuffle } from '../lib/rng'
  import { back, go, route } from '../lib/router.svelte'
  import { app, saveSettings } from '../lib/state.svelte'
  import { streak } from '../lib/streak.svelte'
  import { chatSides, storyItems, visibleCount } from '../lib/story'

  const data = course.data!
  const id = route.query.get('id') ?? ''
  const node = data.nodes.find((n) => n.id === id && (n.kind === 'geschichte' || n.kind === 'gespraech'))
  /** Podcast ohne Aufnahme: gibt es noch nicht */
  const soon = data.nodes.some((n) => n.id === id && n.soon)
  /** Gespräch: Zeilen als Sprechblasen */
  const chat = node ? node.kind === 'gespraech' : route.path === '/gespraech'
  const kindName = chat ? 'Gespräch' : 'Geschichte'
  const text = node ? data.texts.get(node.id) : undefined
  /** Seite der Sprechblasen je Sprecher */
  const sides = text && chat ? chatSides(text) : new Map<string, 'left' | 'right'>()
  const items = text ? storyItems(text) : []
  const questionCount = items.filter((x) => x.kind === 'question').length
  /** Antworten je Teil in gemischter Reihenfolge (in den Daten steht die richtige oft vorn) */
  const rng = makeRng(seedFrom(`${id}:${Date.now()}`))
  const orders = items.map((x) => (x.kind === 'question' ? shuffle([...x.question.options.keys()], rng) : []))

  /** je Frage: falsch gewählte Antworten, gelöst */
  let answers = $state(Array.from({ length: questionCount }, () => ({ wrong: [] as number[], solved: false })))
  /** Fragen werden der Reihe nach gelöst */
  const solved = $derived(answers.filter((a) => a.solved).length)
  const visible = $derived(visibleCount(items, solved))
  const complete = $derived(!!text && solved >= questionCount)
  /** Zeilen mit sichtbarer Übersetzung */
  let translated = $state<Record<string, boolean>>({})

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
  let saving = $state(false)
  let error = $state('')

  const pinyin = $derived(app.settings.showPinyin)

  async function togglePinyin() {
    app.settings.showPinyin = !app.settings.showPinyin
    await saveSettings()
  }

  const speaker = (who: string) => text?.speakers[who]?.de ?? who

  /** Antwort `o` auf Frage `qi` (ab 0); richtig: der nächste Abschnitt erscheint und rückt ins Bild */
  async function choose(qi: number, o: number, answer: number) {
    const a = answers[qi]
    if (!a || a.solved || a.wrong.includes(o)) return
    if (o !== answer) {
      a.wrong.push(o)
      return
    }
    const before = visible
    a.solved = true
    await tick()
    const target = document.getElementById(visible > before ? `item-${before}` : 'story-end')
    const smooth = !window.matchMedia('(prefers-reduced-motion: reduce)').matches
    target?.scrollIntoView({ behavior: smooth ? 'smooth' : 'auto', block: visible > before ? 'start' : 'end' })
  }

  async function finish() {
    if (!node || saving || finished) return
    saving = true
    const before = streak.today
    const correct = answers.filter((a) => !a.wrong.length).length
    try {
      const res = await finishNode(node, { first: {}, correct, answered: questionCount })
      const next = stepAfter(data.steps, node.id)
      finished = {
        title: res.fresh ? `${kindName} gelesen!` : 'Noch einmal gelesen!',
        xp: res.xp,
        correct,
        answered: questionCount,
        streakStarted: !before,
        level: levelSummaries(data.path, progress.lessons, [node.level], data.nodes)[0],
        next: next ? { label: nextStepLabel(next), go: () => go(stepPath(next), { replace: true }) } : undefined,
      }
    } catch (e) {
      error = e instanceof Error ? e.message : String(e)
    } finally {
      saving = false
    }
  }

  function close() {
    if (finished || !solved) leave()
    else confirmExit = true
  }

  function leave() {
    back('/')
  }

  /** die Frage, die gerade offen ist (Stelle in items), sonst -1 */
  const openQuestion = $derived(visible > 0 && items[visible - 1]?.kind === 'question' && !complete ? visible - 1 : -1)

  function onkeydown(e: KeyboardEvent) {
    if (confirmExit || finished) return
    if (e.key === 'Escape') return close()
    // Tasten 1–4 wählen eine Antwort der offenen Frage
    const item = items[openQuestion]
    const n = Number(e.key)
    if (item?.kind === 'question' && n >= 1 && n <= orders[openQuestion].length) {
      choose(item.number - 1, orders[openQuestion][n - 1], item.question.answer)
    }
  }
</script>

<svelte:window {onkeydown} />

<svelte:head><title>{text ? `${text.title} – ` : ''}Momozì 2</title></svelte:head>

<div class="story">
  <div class="top">
    <button class="icon-btn" aria-label="{kindName} schließen" onclick={close}><Icon name="close" /></button>
    {#if finished}
      <div class="grow"></div>
    {:else}
      {@const share = items.length ? (complete ? 1 : visible / items.length) : 0}
      <div class="progress" role="progressbar" aria-label="Fortschritt" aria-valuemin={0} aria-valuemax={100} aria-valuenow={Math.round(100 * share)}>
        <span style="width: {100 * share}%"></span>
      </div>
      <button class="py-toggle" aria-pressed={pinyin} title="Pinyin anzeigen" aria-label="Pinyin anzeigen" onclick={togglePinyin}>拼</button>
    {/if}
  </div>

  <div class="body">
    {#if error}
      <div class="notice">Das Speichern hat nicht geklappt: {error}</div>
    {:else if finished}
      <Done {...finished} onclose={leave} />
    {:else if !node || !text}
      <div class="empty">
        <p>{soon ? 'Dieser Podcast kommt später: Die Aufnahme fehlt noch.' : `${chat ? 'Dieses Gespräch' : 'Diese Geschichte'} gibt es nicht (mehr).`}</p>
        <button class="btn primary" onclick={leave}>Zum Lernpfad</button>
      </div>
    {:else}
      <header class="head">
        <span class="kicker"><Icon name={chat ? 'chat' : 'book'} size={18} />{kindName}</span>
        <h1>{text.title}</h1>
        <p class="muted scene">{text.scene}</p>
        <p class="muted small">
          {#if chat && text.role && text.speakers[text.role]}Du bist {speaker(text.role)}, deine Zeilen stehen rechts.{' '}{/if}Tippe auf
          {chat ? 'eine Sprechblase' : 'eine Zeile'}, um die Übersetzung zu sehen.
        </p>
      </header>

      <ol class="items" class:chat>
        {#each items.slice(0, visible) as item, i (i)}
          {#if item.kind === 'line'}
            {@const line = item.line}
            {@const prev = items[i - 1]}
            <!-- Name nur, wenn jemand anderes spricht als in der Zeile davor -->
            {@const named = !!line.who && !(prev?.kind === 'line' && prev.line.who === line.who)}
            <li class="line" class:right={!!line.who && sides.get(line.who) === 'right'} class:named id="item-{i}">
              {#if named && line.who}<span class="who">{speaker(line.who)}</span>{/if}
              <div class="bubble">
                <button class="line-btn" aria-expanded={!!translated[line.id]} onclick={() => (translated[line.id] = !translated[line.id])}>
                  <SentenceText s={line} {pinyin} size="sm" tappable={false} />
                </button>
                {#if translated[line.id]}
                  <div class="de">
                    <p>{line.de}</p>
                    {#if line.lit}<p class="small muted">Wörtlich: {line.lit}</p>{/if}
                    {#if line.note}<p class="small muted">{line.note}</p>{/if}
                  </div>
                {/if}
              </div>
            </li>
          {:else}
            {@const q = item.question}
            {@const qi = item.number - 1}
            {@const a = answers[qi]}
            <li class="question card" id="item-{i}">
              <span class="q-label">Frage {item.number} von {questionCount}</span>
              <p class="q">{q.q}</p>
              <div class="options one">
                {#each orders[i] as o, k (o)}
                  <button
                    class="option"
                    class:good={a.solved && o === q.answer}
                    class:bad={a.wrong.includes(o)}
                    class:dim={a.solved && o !== q.answer && !a.wrong.includes(o)}
                    disabled={a.solved || a.wrong.includes(o)}
                    onclick={() => choose(qi, o, q.answer)}
                  >
                    {#if !a.solved}<kbd class="key">{k + 1}</kbd>{/if}
                    {q.options[o]}
                  </button>
                {/each}
              </div>
              {#if a.solved}
                <p class="q-result good" role="status"><Icon name="check" size={18} stroke={3} />Richtig!</p>
              {:else if a.wrong.length}
                <p class="q-result bad" role="status">Nicht ganz. Lies die Zeilen davor noch einmal.</p>
              {/if}
            </li>
          {/if}
        {/each}
      </ol>

      <div id="story-end">
        {#if complete}
          <button class="btn primary block" disabled={saving} onclick={finish}>Fertig</button>
        {/if}
      </div>
    {/if}
  </div>
</div>

{#if confirmExit}
  <Popup title="{kindName} verlassen?" onclose={() => (confirmExit = false)}>
    <p>Beim nächsten Mal fängst du wieder von vorn an.</p>
    <div class="actions">
      <button class="btn" onclick={leave}>Verlassen</button>
      <button class="btn primary" onclick={() => (confirmExit = false)}>Weiterlesen</button>
    </div>
  </Popup>
{/if}

<style>
  .story {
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
    padding: 8px 20px calc(48px + var(--safe-bottom));
  }
  .empty {
    padding-top: 20vh;
    display: flex;
    flex-direction: column;
    align-items: center;
    gap: 16px;
    text-align: center;
  }
  .head {
    display: flex;
    flex-direction: column;
    gap: 6px;
    margin-bottom: 18px;
  }
  .head p {
    margin: 0;
  }
  .kicker {
    display: inline-flex;
    align-items: center;
    gap: 6px;
    font-size: 0.85rem;
    font-weight: 650;
    color: var(--accent);
  }
  .head h1 {
    margin: 0;
    font-size: 1.5rem;
    line-height: 1.25;
    text-wrap: balance;
  }
  .scene {
    line-height: 1.45;
  }
  .items {
    list-style: none;
    margin: 0;
    padding: 0;
    display: flex;
    flex-direction: column;
    gap: 6px;
  }
  /* Neue Abschnitte rücken unter die Kopfzeile, nicht dahinter */
  .items > li,
  #story-end {
    scroll-margin-top: calc(var(--safe-top) + 72px);
    scroll-margin-bottom: 24px;
  }
  .line {
    display: flex;
    flex-direction: column;
    gap: 2px;
    animation: card-in 0.25s ease-out;
  }
  .who {
    font-size: 0.8rem;
    font-weight: 650;
    color: var(--muted);
    padding: 0 10px;
  }
  .line-btn {
    display: block;
    width: 100%;
    padding: 6px 8px;
    border: none;
    border-radius: 12px;
    background: transparent;
    color: inherit;
    font: inherit;
    text-align: left;
    cursor: pointer;
    touch-action: manipulation;
  }
  .line-btn :global(.sentence) {
    justify-content: flex-start;
  }
  .line-btn[aria-expanded='true'] {
    background: var(--surface-2);
  }
  .line-btn:focus-visible {
    outline: 2px solid var(--accent);
    outline-offset: 2px;
  }
  @media (hover: hover) and (pointer: fine) {
    .line-btn:hover {
      background: var(--surface-2);
    }
  }
  .de {
    padding: 2px 10px 8px;
    display: flex;
    flex-direction: column;
    gap: 2px;
  }
  .de p {
    margin: 0;
    line-height: 1.45;
  }
  /* Gespräch: Sprechblasen, das Gegenüber links, die eigene Rolle rechts */
  .chat .line {
    align-items: flex-start;
  }
  .chat .line.right {
    align-items: flex-end;
  }
  .chat .line.named:not(:first-child) {
    margin-top: 8px;
  }
  .chat .who {
    padding: 0 14px;
  }
  .chat .bubble {
    max-width: min(85%, 520px);
    border-radius: 18px 18px 18px 6px;
    background: var(--surface-2);
  }
  .chat .right .bubble {
    border-radius: 18px 18px 6px 18px;
    background: var(--accent-soft);
  }
  .chat .line-btn {
    padding: 8px 14px;
    border-radius: inherit;
  }
  .chat .line-btn[aria-expanded='true'] {
    background: transparent;
  }
  @media (hover: hover) and (pointer: fine) {
    .chat .line-btn:hover {
      background: transparent;
    }
  }
  .chat .de {
    padding: 0 14px 10px;
  }
  .question {
    display: flex;
    flex-direction: column;
    gap: 10px;
    margin: 10px 0;
    animation: card-in 0.25s ease-out;
  }
  .q-label {
    font-size: 0.78rem;
    font-weight: 650;
    letter-spacing: 0.03em;
    text-transform: uppercase;
    color: var(--muted);
  }
  .q {
    margin: 0;
    font-weight: 650;
    font-size: 1.05rem;
    line-height: 1.4;
  }
  .question .option {
    min-height: 52px;
    font-size: 1rem;
  }
  .q-result {
    margin: 0;
    display: flex;
    align-items: center;
    gap: 6px;
    font-weight: 650;
  }
  .q-result.good {
    color: var(--good);
  }
  .q-result.bad {
    color: var(--bad);
  }
  #story-end {
    margin-top: 16px;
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

<script lang="ts">
  // Geschichte (#/geschichte?id=…) und Gespräch (#/gespraech?id=…) lesen, als Vollbild ohne Tab-Leiste. Erst steht der
  // kurze Text für sich, unten „Weiter zu den Fragen“. Dann kommt jede Verständnisfrage als eigener Bildschirm; von dort
  // führt „Zurück zum Text“ zum Nachschlagen und wieder zur Frage, ohne dass Antworten verloren gehen (lib/story.ts).
  // Die Geschichte ist Erzähltext; das Gespräch steht in Sprechblasen, die Rolle der Lernenden rechts. Vorerst nur zum
  // Lesen, ohne Aussprache (Aufnahmen je Sprecher kommen später). Pinyin über den Zeichen nach der Pinyin-Stufe wie in
  // den Übungen (lib/pinyin-mode.ts, umstellbar über das Zahnrad). Beim Lesen keine Übersetzung ganzer Sätze: Antippen
  // eines Wortes deckt erst sein fehlendes Pinyin auf, dann seine Bedeutung unter der Zeile (wordTap). Bedeutungen gibt
  // es höchstens drei je Text (WORD_HELPS, Zähler über dem Text); jede zählt als Fehler und bringt ihr Wort als nicht
  // gewusst in die Lernkartei (readingResult). Weiter geht es, wenn die Frage richtig beantwortet ist; ausgewertet wird
  // der erste Versuch. Am Ende XP wie für ein Training (progress.svelte.ts, finishNode); danach lässt sich der Text mit
  // Übersetzung nachlesen (Antippen einer Zeile: erst fehlendes Pinyin, dann die Übersetzung, nextLineHelp). Podcasts
  // kommen erst mit ihrer Aufnahme.
  import { tick } from 'svelte'
  import Icon from '../components/Icon.svelte'
  import Popup from '../components/Popup.svelte'
  import QuickMenu from '../components/QuickMenu.svelte'
  import SentenceText from '../components/SentenceText.svelte'
  import Done from '../components/lesson/Done.svelte'
  import { nextStepLabel, stepAfter, stepPath } from '../lib/content'
  import { unitHue } from '../lib/colors'
  import { course } from '../lib/course.svelte'
  import { showsPinyin } from '../lib/pinyin-mode'
  import { currentPinyin } from '../lib/pinyin-mode.svelte'
  import { displayPinyin } from '../lib/pinyin'
  import { levelSummaries } from '../lib/progress'
  import { finishNode, progress } from '../lib/progress.svelte'
  import { makeRng, seedFrom, shuffle } from '../lib/rng'
  import { back, go, route } from '../lib/router.svelte'
  import { streak } from '../lib/streak.svelte'
  import { chatSides, namedLines, nextLineHelp, questionOrder, readingResult, readingShare, WORD_HELPS, wordTap, type LineHelp } from '../lib/story'
  import type { TextLine } from '../lib/content'

  const data = course.data!
  const id = route.query.get('id') ?? ''
  const node = data.nodes.find((n) => n.id === id && (n.kind === 'geschichte' || n.kind === 'gespraech'))
  /** in der Farbe ihrer Einheit */
  const tint = node ? `tint ${unitHue(node.unitNumber)}` : undefined
  /** Podcast ohne Aufnahme: gibt es noch nicht */
  const soon = data.nodes.some((n) => n.id === id && n.soon)
  /** Gespräch: Zeilen als Sprechblasen */
  const chat = node ? node.kind === 'gespraech' : route.path === '/gespraech'
  const kindName = chat ? 'Gespräch' : 'Geschichte'
  const text = node ? data.texts.get(node.id) : undefined
  /** Seite der Sprechblasen je Sprecher */
  const sides = text && chat ? chatSides(text) : new Map<string, 'left' | 'right'>()
  /** Zeilen mit Namen darüber: nur wenn auf der Seite jemand anderes spricht */
  const named = text ? namedLines(text.lines, sides) : new Set<string>()
  const questions = text ? questionOrder(text) : []
  /** Antworten je Frage in gemischter Reihenfolge (in den Daten steht die richtige oft vorn) */
  const rng = makeRng(seedFrom(`${id}:${Date.now()}`))
  const orders = questions.map((q) => shuffle([...q.options.keys()], rng))

  /** je Frage: falsch gewählte Antworten, gelöst */
  let answers = $state(questions.map(() => ({ wrong: [] as number[], solved: false })))
  /** Text oder Frage */
  let view = $state<'text' | 'question'>('text')
  /** die Frage, bei der man ist, auch während man im Text nachschlägt; -1: beim ersten Lesen */
  let current = $state(-1)
  const solved = $derived(answers.filter((a) => a.solved).length)
  /** beim Lesen: Wörter mit aufgedecktem Pinyin und Wörter mit aufgedeckter Bedeutung (die Worthilfen) */
  let peeked = $state<string[]>([])
  let helped = $state<string[]>([])
  /** Bedeutungen unter den Zeilen: je Zeile die Wörter, deren Bedeutung dort steht */
  let glosses = $state<Record<string, string[]>>({})
  /** Zeile, unter der steht, dass keine Worthilfe mehr übrig ist */
  let spentAt = $state('')
  const helpsLeft = $derived(WORD_HELPS - helped.length)
  /** nach den Fragen: den Text mit Übersetzung nachlesen */
  let reviewing = $state(false)
  /** Hilfe je Zeile beim Nachlesen: aufgedecktes Pinyin, dazu die Übersetzung */
  let help = $state<Record<string, LineHelp>>({})
  /** Zeitpunkt der richtigen Antwort: dieselbe Enter-Taste überspringt nicht gleich das „Richtig!“ */
  let solvedAt = 0
  /** Überschrift der Frage, bekommt beim Wechsel den Fokus (Tastatur, Bildschirmleser) */
  let questionHead = $state<HTMLElement | null>(null)

  let finished = $state<{
    title: string
    xp: number
    correct: number
    answered: number
    streakStarted: boolean
    level?: { level: number; xp: number; maxXp: number; done: number; lessons: number }
    next?: { label: string; go: () => void }
    note?: string
    extra?: { label: string; go: () => void }
  } | null>(null)
  let confirmExit = $state(false)
  /** Zahnrad-Fenster offen: Tasten gehören ihm */
  let menuOpen = $state(false)
  let saving = $state(false)
  let error = $state('')

  /** Pinyin über den Wörtern nach der Pinyin-Stufe */
  const pinyin = $derived(currentPinyin())
  /** steht über einem Wort der Zeile kein Pinyin? */
  const pinyinMissing = (line: TextLine) => line.words.some((k) => !showsPinyin(pinyin, k))
  const anyMissing = $derived(!!text?.lines.some(pinyinMissing))
  const helpOf = (line: TextLine): LineHelp => help[line.id] ?? 'keine'

  const speaker = (who: string) => text?.speakers[who]?.de ?? who

  /** Stellen der Zeile, deren Wort zu den Schlüsseln gehört */
  const placesOf = (line: TextLine, keys: readonly string[]) => line.words.flatMap((k, i) => (keys.includes(k) ? [i] : []))

  /** Antippen eines Wortes beim Lesen: erst fehlendes Pinyin, dann die Bedeutung unter dieser Zeile (eine Worthilfe) */
  function tapWord(line: TextLine, key: string) {
    const tap = wordTap(key, showsPinyin(pinyin, key) || peeked.includes(key), helped)
    spentAt = tap === 'aus' ? line.id : ''
    if (tap === 'pinyin') peeked.push(key)
    if (tap === 'bedeutung') helped.push(key)
    const here = glosses[line.id] ?? []
    // eine schon aufgedeckte Bedeutung lässt sich unter jeder Zeile zeigen und wieder wegtippen
    if (tap === 'bedeutung' || (tap === 'wieder' && !here.includes(key))) glosses[line.id] = [...here, key]
    else if (tap === 'wieder') glosses[line.id] = here.filter((k) => k !== key)
  }

  /** Frage `i` (ab 0) zeigen, von oben */
  async function showQuestion(i: number) {
    current = i
    view = 'question'
    await tick()
    window.scrollTo({ top: 0 })
    questionHead?.focus()
  }

  /** zum Text, zum ersten Lesen oder Nachschlagen */
  async function showText() {
    view = 'text'
    await tick()
    window.scrollTo({ top: 0 })
  }

  /** aus dem Text weiter: zur Frage, bei der man war, beim ersten Mal zur ersten */
  function toQuestions() {
    if (!questions.length) return finish()
    showQuestion(Math.max(current, 0))
  }

  /** Antwort `o` auf die Frage, bei der man ist */
  function choose(o: number) {
    const a = answers[current]
    if (!a || a.solved || a.wrong.includes(o)) return
    if (o !== questions[current].answer) {
      a.wrong.push(o)
      return
    }
    a.solved = true
    solvedAt = performance.now()
  }

  /** nach der richtigen Antwort: nächste Frage oder Abschluss */
  function next() {
    if (current + 1 < questions.length) showQuestion(current + 1)
    else finish()
  }

  async function finish() {
    if (!node || saving || finished) return
    saving = true
    const before = streak.today
    const result = readingResult(answers.filter((a) => !a.wrong.length).length, questions.length, helped)
    try {
      const res = await finishNode(node, result)
      const after = stepAfter(data.steps, node.id)
      finished = {
        title: res.fresh ? `${kindName} gelesen!` : 'Noch einmal gelesen!',
        xp: res.xp,
        correct: result.correct,
        answered: result.answered,
        streakStarted: !before,
        level: levelSummaries(data.path, progress.lessons, [node.level], data.nodes)[0],
        next: after ? { label: nextStepLabel(after), go: () => go(stepPath(after), { replace: true }) } : undefined,
        note: helped.length ? `${helped.length === 1 ? 'Eine Worthilfe zählt' : `${helped.length} Worthilfen zählen`} als Fehler.` : undefined,
        extra: { label: 'Text mit Übersetzung lesen', go: review },
      }
      window.scrollTo({ top: 0 })
    } catch (e) {
      error = e instanceof Error ? e.message : String(e)
    } finally {
      saving = false
    }
  }

  /** nach den Fragen: zum Text mit Übersetzung */
  async function review() {
    reviewing = true
    view = 'text'
    await tick()
    window.scrollTo({ top: 0 })
  }

  async function backToResult() {
    reviewing = false
    await tick()
    window.scrollTo({ top: 0 })
  }

  function close() {
    if (finished || !solved) leave()
    else confirmExit = true
  }

  function leave() {
    back('/')
  }

  const asking = $derived(view === 'question' && current >= 0 && current < questions.length)
  const share = $derived(readingShare(current >= 0, solved, questions.length))

  function onkeydown(e: KeyboardEvent) {
    if (confirmExit || menuOpen || !text) return
    if (reviewing) {
      // Enter auf einer Zeile toggelt deren Übersetzung; sonst geht es zurück zum Ergebnis
      if (e.key === 'Escape' || (e.key === 'Enter' && !e.repeat && !(e.target instanceof HTMLButtonElement))) {
        e.preventDefault()
        backToResult()
      }
      return
    }
    if (finished) return
    if (e.key === 'Escape') return close()
    if (e.key === 'Enter' && !e.repeat) {
      // im Text gehört Enter auf einem Wort dem Wort; sonst geht es weiter wie mit dem Knopf unten
      if (view === 'text' && !(e.target instanceof HTMLButtonElement)) {
        e.preventDefault()
        toQuestions()
      } else if (asking && answers[current].solved && performance.now() - solvedAt > 150) {
        e.preventDefault()
        next()
      }
      return
    }
    // Tasten 1–4 wählen eine Antwort
    const n = Number(e.key)
    if (asking && n >= 1 && n <= orders[current].length) choose(orders[current][n - 1])
  }
</script>

<svelte:window {onkeydown} />

<svelte:head><title>{text ? `${text.title} – ` : ''}Momozì 2</title></svelte:head>

<div class={tint} style:display="contents">
<div class="story">
  <div class="top">
    <button class="icon-btn" aria-label="{kindName} schließen" onclick={close}><Icon name="close" /></button>
    {#if finished}
      <div class="grow"></div>
      {#if reviewing}<QuickMenu bind:open={menuOpen} />{/if}
    {:else}
      <div class="progress" role="progressbar" aria-label="Fortschritt" aria-valuemin={0} aria-valuemax={100} aria-valuenow={Math.round(100 * share)}>
        <span style="width: {100 * share}%"></span>
      </div>
      <QuickMenu bind:open={menuOpen} />
    {/if}
  </div>

  <div class="body" class:docked={!!text && (!finished || reviewing) && !error}>
    {#if error}
      <div class="notice">Das Speichern hat nicht geklappt: {error}</div>
    {:else if finished && !reviewing}
      <Done {...finished} onclose={leave} />
    {:else if !node || !text}
      <div class="empty">
        <p>{soon ? 'Dieser Podcast kommt später: Die Aufnahme fehlt noch.' : `${chat ? 'Dieses Gespräch' : 'Diese Geschichte'} gibt es nicht (mehr).`}</p>
        <button class="btn primary" onclick={leave}>Zum Lernpfad</button>
      </div>
    {:else if asking}
      {@const q = questions[current]}
      {@const a = answers[current]}
      <section class="question" aria-labelledby="question-head">
        <span class="q-label">Frage {current + 1} von {questions.length}</span>
        <h2 class="q" id="question-head" tabindex="-1" bind:this={questionHead}>{q.q}</h2>
        <div class="options one">
          {#each orders[current] as o, k (o)}
            <button
              class="option"
              class:good={a.solved && o === q.answer}
              class:bad={a.wrong.includes(o)}
              class:dim={a.solved && o !== q.answer && !a.wrong.includes(o)}
              disabled={a.solved || a.wrong.includes(o)}
              onclick={() => choose(o)}
            >
              {#if !a.solved}<kbd class="key">{k + 1}</kbd>{/if}
              {q.options[o]}
            </button>
          {/each}
        </div>
        {#if a.solved}
          <p class="q-result good" role="status"><Icon name="check" size={18} stroke={3} />Richtig!</p>
        {:else if a.wrong.length}
          <p class="q-result bad" role="status">Nicht ganz. Schau im Text nach und versuch es noch einmal.</p>
        {/if}
      </section>
    {:else}
      <header class="head">
        <span class="kicker"><Icon name={chat ? 'chat' : 'book'} size={18} />{kindName}</span>
        <h1>{text.title}</h1>
        <p class="muted scene">{text.scene}</p>
        <p class="muted small">
          {#if chat && text.role && text.speakers[text.role]}Du bist {speaker(text.role)}, deine Zeilen stehen rechts.{' '}{/if}
          {#if reviewing}
            Tippe auf {chat ? 'eine Sprechblase' : 'eine Zeile'},
            {anyMissing ? 'um das fehlende Pinyin zu sehen, und noch einmal für die Übersetzung.' : 'um die Übersetzung zu sehen.'}
          {:else}
            Unbekanntes Wort? Tippe darauf, {anyMissing ? 'erst für das Pinyin, dann für die Bedeutung' : 'um die Bedeutung zu sehen'}. Jede
            Bedeutung zählt als Fehler. Ganze Sätze übersetzt siehst du nach den Fragen.
          {/if}
        </p>
        {#if !reviewing}
          <span class="helps" class:spent={!helpsLeft} role="status">
            {helpsLeft ? `Noch ${helpsLeft} ${helpsLeft === 1 ? 'Worthilfe' : 'Worthilfen'}` : 'Keine Worthilfe mehr'}
          </span>
        {/if}
      </header>

      <ol class="lines" class:chat>
        {#each text.lines as line, i (line.id)}
          {@const h = helpOf(line)}
          <!-- turn: jemand anderes spricht als in der Zeile davor (etwas mehr Abstand) -->
          <li class="line" class:right={!!line.who && sides.get(line.who) === 'right'} class:turn={i > 0 && text.lines[i - 1].who !== line.who}>
            {#if line.who && named.has(line.id)}<span class="who">{speaker(line.who)}</span>{/if}
            <div class="bubble">
              {#if reviewing}
                <button
                  class="line-btn"
                  aria-expanded={h === 'übersetzung'}
                  onclick={() => (help[line.id] = nextLineHelp(h, pinyinMissing(line)))}
                >
                  <SentenceText s={line} {pinyin} reveal={h !== 'keine'} size="sm" tappable={false} />
                </button>
                {#if h === 'übersetzung'}
                  <div class="de">
                    <p>{line.de}</p>
                    {#if line.lit}<p class="small muted">Wörtlich: {line.lit}</p>{/if}
                    {#if line.note}<p class="small muted">{line.note}</p>{/if}
                  </div>
                {/if}
              {:else}
                <!-- jedes Wort ein Knopf: erst fehlendes Pinyin, dann die Bedeutung (markiert, darunter erklärt) -->
                <div class="line-text">
                  <SentenceText
                    s={line}
                    {pinyin}
                    size="sm"
                    revealed={placesOf(line, [...peeked, ...helped])}
                    marks={placesOf(line, helped)}
                    ontap={(_, key) => tapWord(line, key)}
                  />
                </div>
                {#if glosses[line.id]?.length || spentAt === line.id}
                  <div class="glosses" aria-live="polite">
                    {#each glosses[line.id] ?? [] as k (k)}
                      {@const w = data.words.get(k)}
                      {#if w}
                        <p class="gloss"><span class="g-zh" lang="zh-Hans">{w.s}</span> <span class="g-py">{displayPinyin(w.n)}</span> {w.m}</p>
                      {/if}
                    {/each}
                    {#if spentAt === line.id}<p class="gloss spent">Keine Worthilfe mehr übrig. Nach den Fragen kannst du alles nachlesen.</p>{/if}
                  </div>
                {/if}
              {/if}
            </div>
          </li>
        {/each}
      </ol>
    {/if}
  </div>
</div>

<!-- Knopf unten im Daumenbereich, ohne Scrollen erreichbar -->
{#if text && node && (!finished || reviewing) && !error}
  <div class="dock bottom">
    <div class="dock-inner">
      {#if reviewing}
        <button class="btn primary" onclick={backToResult}>Zurück zum Ergebnis <kbd class="key">↵</kbd></button>
      {:else if !asking}
        <button class="btn primary" disabled={saving} onclick={toQuestions}>
          {!questions.length ? 'Fertig' : current < 0 ? 'Weiter zu den Fragen' : `Zurück zu Frage ${current + 1}`}
          <kbd class="key">↵</kbd>
        </button>
      {:else if answers[current].solved}
        <button class="btn good" disabled={saving} onclick={next}>
          {current + 1 < questions.length ? 'Weiter' : 'Fertig'} <kbd class="key">↵</kbd>
        </button>
      {:else}
        <button class="btn to-text" onclick={showText}><Icon name={chat ? 'chat' : 'book'} size={20} />Zurück zum Text</button>
      {/if}
    </div>
  </div>
{/if}

{#if confirmExit}
  <Popup title="{kindName} verlassen?" onclose={() => (confirmExit = false)}>
    <p>Beim nächsten Mal fängst du wieder von vorn an.</p>
    <div class="actions">
      <button class="btn" onclick={leave}>Verlassen</button>
      <button class="btn primary" onclick={() => (confirmExit = false)}>Weiterlesen</button>
    </div>
  </Popup>
{/if}
</div>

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
    padding: 8px 20px calc(48px + var(--safe-bottom));
  }
  /* Platz für den Knopf unten, damit er nichts verdeckt */
  .body.docked {
    padding-bottom: calc(112px + var(--safe-bottom));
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
  .lines {
    list-style: none;
    margin: 0;
    padding: 0;
    display: flex;
    flex-direction: column;
    gap: 6px;
  }
  .line {
    display: flex;
    flex-direction: column;
    gap: 2px;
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
  /* beim Lesen: der Satz mit Wörtern zum Antippen, darunter die aufgedeckten Bedeutungen */
  .line-text {
    padding: 6px 8px;
  }
  .line-text :global(.sentence) {
    justify-content: flex-start;
  }
  .glosses {
    padding: 0 10px 8px;
    display: flex;
    flex-direction: column;
    gap: 2px;
  }
  .gloss {
    margin: 0;
    font-size: 0.9rem;
    line-height: 1.45;
  }
  .g-zh {
    font-family: var(--font-zh);
    font-weight: 600;
  }
  .g-py {
    color: var(--muted);
  }
  .gloss.spent {
    color: var(--muted);
  }
  /* Zähler der Worthilfen über dem Text */
  .helps {
    align-self: flex-start;
    margin-top: 4px;
    padding: 4px 12px;
    border-radius: 999px;
    font-size: 0.85rem;
    font-weight: 650;
    color: var(--accent);
    background: var(--accent-soft);
  }
  .helps.spent {
    color: var(--muted);
    background: var(--surface-2);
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
  .chat .line.turn {
    margin-top: 6px;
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
  .chat .de,
  .chat .glosses {
    padding: 0 14px 10px;
  }
  .chat .line-text {
    padding: 8px 14px;
  }
  /* Frage: ein Bildschirm je Frage */
  .question {
    display: flex;
    flex-direction: column;
    gap: 12px;
    padding-top: 12px;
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
    margin: 0 0 6px;
    font-weight: 650;
    font-size: 1.25rem;
    line-height: 1.35;
    text-wrap: balance;
  }
  .q:focus {
    outline: none;
  }
  .question .option {
    min-height: 56px;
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
  .to-text {
    display: inline-flex;
    align-items: center;
    justify-content: center;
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

<script lang="ts">
  // Abschlusstest HSK 3, Schreiben 2 (lib/exam.ts, writeSentence): den deutschen Satz auf Chinesisch tippen, mit dem
  // vorgegebenen Wort darin. Getippt wird wie in „Zeichen tippen“ (lib/lesson/ime.ts): Pinyin ohne Töne, die Zeichen aus
  // der Leiste. Die Leiste kennt nur Zeichen aus den HSK-Listen, zeigt Wörter bis zur Stufe des Tests zuerst und hat
  // das nächste richtige Stück immer dabei, auch für die weiteren richtigen Fassungen des Satzes (pickTarget).
  // Wie eine Handytastatur: Sie erscheint, wenn man in die Antwortzeile tippt (beim ersten Besuch gleich), und liegt
  // dann über der Leiste mit den Aufgaben; „Fertig“ schließt sie. Jedes gewählte Zeichen ist sofort gespeichert
  // (`onchange`), nur angefangenes Pinyin nicht. Rückmeldung gibt es erst am Ende, wie bei allen Aufgaben im Test.
  // Am Rechner tippt man direkt: Buchstaben, ü, ', Löschtaste, Leertaste, 1–9 (Zeichen der Leiste), Enter (Fertig;
  // bei geschlossener Tastatur weiter zur nächsten Aufgabe), Escape (Tastatur zu). Anders als in der Übung nimmt die
  // Leertaste hier nur eindeutige Vorschläge (takeAllSure): Die Leiste ist gemischt, und im Test fiele ein Zufallsgriff
  // erst bei der Auswertung auf.
  // In HSK 4 tippt man so auch einen kurzen Text Satz für Satz (writeText): ohne vorgegebenes Wort (`word` -1), die
  // deutschen Sätze stehen darüber in der Liste des Tests (`prompt` aus), „Fertig“ führt zum nächsten Satz (`ondone`).
  import Hanzi from '../Hanzi.svelte'
  import ImeKeys from '../ImeKeys.svelte'
  import Pinyin from '../Pinyin.svelte'
  import type { ExamWriteSentence } from '../../lib/content'
  import { course } from '../../lib/course.svelte'
  import { sentenceForms } from '../../lib/exam'
  import { holdPage } from '../../lib/hold-page'
  import { backspace, IME_SYLLABLES, imeCandidates, imeTarget, pickTarget, segmentPinyin, takeAllSure, takeCandidate } from '../../lib/lesson/ime'
  import { typingIndex } from '../../lib/lesson/typing'

  let {
    item,
    level,
    text,
    pinyin,
    active,
    seed,
    prompt = true,
    onchange,
    ondone,
  }: {
    item: ExamWriteSentence
    /** Stufe des Tests: Wörter bis hierhin kommen in der Leiste zuerst */
    level: number
    /** bisher getippter Satz (gespeichert) */
    text: string
    /** Pinyin über dem vorgegebenen Wort (Versuch mit Pinyin) */
    pinyin: boolean
    /** nimmt Tasten an (kein Fenster offen) */
    active: boolean
    /** Startwert fürs Mischen der Leiste */
    seed: number
    /** den deutschen Satz und das vorgegebene Wort zeigen (beim Text stehen die Sätze schon darüber) */
    prompt?: boolean
    onchange: (text: string) => void
    /** nach „Fertig“ (Tastatur zu); beim Text: weiter zum nächsten Satz */
    ondone?: () => void
  } = $props()

  const data = course.data!
  const index = typingIndex(data.words, data.wordLevel)
  /** Wort zu einem Schlüssel; Formen (Verdopplungen) stehen nicht in der Wortliste, ihre Lesung steht im Schlüssel */
  const wordOf = (k: string) => {
    const [s, n = ''] = k.split('|')
    return data.words.get(k) ?? { s, n: n.replace(/_/g, ' ') }
  }
  const targets = $derived(sentenceForms(item).map((ws) => imeTarget(ws.map(wordOf))))
  const knownText = new Set([...data.wordLevel].flatMap(([k, l]) => (l <= level ? [k.split('|')[0], ...k.split('|')[0]] : [])))
  const [givenHz, givenPy = ''] = $derived(item.line.words[item.word]?.split('|') ?? [])

  // svelte-ignore state_referenced_locally
  let committed = $state(text)
  let buf = $state('')
  // svelte-ignore state_referenced_locally
  let open = $state(!text)
  let nudge = $state(false)
  let kbHeight = $state(0)
  let keys = $state<ImeKeys>()
  let field = $state<HTMLButtonElement>()

  // Beim Text (ohne eigene Vorgabe darüber) steht die Antwortzeile unter der Liste der Sätze: Sie rückt beim Tippen über
  // die Tastatur, wie am Handy
  $effect(() => {
    if (open && !prompt && field && kbHeight) field.scrollIntoView({ block: 'center' })
  })

  const barFor = (st: { committed: string; buf: string }) =>
    imeCandidates(st.buf, index, {
      target: pickTarget(targets, st.committed, st.buf),
      committed: st.committed,
      phrases: true,
      known: (t) => knownText.has(t),
      seed,
    })
  const cands = $derived(barFor({ committed, buf }))
  const hint = $derived.by(() => {
    if (!buf) return committed ? 'Weiter tippen oder fertig' : 'Pinyin ohne Töne tippen · ü = v'
    const rest = buf.slice(segmentPinyin(buf).at(-1)?.end ?? 0).replace(/'/g, '')
    if (!segmentPinyin(buf).length && [...IME_SYLLABLES].some((s) => s.startsWith(rest))) return '…'
    return `Keine Zeichen für „${buf}“`
  })

  function set(next: { committed: string; buf: string }) {
    buf = next.buf
    if (next.committed !== committed) {
      committed = next.committed
      onchange(committed)
    }
  }

  function press(k: string) {
    if (buf.length >= 60) return
    if (k === "'" && (!buf || buf.endsWith("'"))) return
    buf += k
  }
  const erase = () => set(backspace({ committed, buf }))
  // Leertaste nimmt nur eindeutige Vorschläge (takeAllSure); bleibt Pinyin übrig, zuckt die Leiste: dort wählen
  function space() {
    if (!buf) return
    const next = takeAllSure({ committed, buf }, barFor)
    set(next)
    if (next.buf) pointAtBar()
  }
  function pointAtBar() {
    nudge = false
    requestAnimationFrame(() => (nudge = true))
  }

  /** Fertig: erst ein Zeichen für das angefangene Pinyin wählen, dann schließt die Tastatur (`next`: dann weiter) */
  function done(next = true) {
    if (buf) {
      pointAtBar()
      return
    }
    keys?.stopRepeat()
    open = false
    if (next) ondone?.()
  }

  function clear() {
    buf = ''
    set({ committed: '', buf: '' })
    open = true
  }

  // vor den Tasten des Tests (Enter: weiter, Buchstaben: Wahl), daher in der Einfangphase
  function onkeydown(e: KeyboardEvent) {
    if (!active || e.ctrlKey || e.metaKey || e.altKey) return
    const k = e.key.length === 1 ? e.key.toLowerCase() : e.key
    if (/^[a-z]$/.test(k) || k === 'ü' || k === "'") {
      open = true
      press(k === 'ü' ? 'v' : k)
    } else if (!open) return
    else if (k === 'Backspace') erase()
    else if (k === ' ') space()
    else if (/^[1-9]$/.test(k) && cands[Number(k) - 1]) set(takeCandidate({ committed, buf }, cands[Number(k) - 1]))
    else if (k === 'Enter' || k === 'Escape') {
      if (e.repeat) return
      if (k === 'Escape') buf = ''
      done(k === 'Enter')
    } else return
    e.preventDefault()
    e.stopPropagation()
  }
</script>

<svelte:window onkeydowncapture={onkeydown} />

{#if prompt}
  <div class="prompt">
    <p class="de-big">{item.line.de}</p>
    {#if givenHz}
      <p class="given">
        Mit dem Wort
        <span class="word">{#if pinyin}<span class="word-py"><Pinyin s={givenHz} n={givenPy} /></span>{/if}<span class="word-hz" lang="zh-Hans"><Hanzi s={givenHz} n={givenPy} /></span></span>
      </p>
    {/if}
  </div>
{/if}

<button bind:this={field} class="typed" class:open aria-label="Dein Satz{committed ? `: ${committed}` : ''}. Tippen zum Schreiben" onclick={() => (open = true)}>
  {#if committed}<span class="t-hz" lang="zh-Hans">{committed}</span>{/if}
  {#if buf}<span class="t-py">{buf}</span>{/if}
  {#if open}<span class="caret" aria-hidden="true"></span>{/if}
  {#if !committed && !buf}<span class="placeholder">{open ? 'Pinyin tippen, dann Zeichen wählen' : 'Hier tippen, um zu schreiben'}</span>{/if}
</button>
{#if !open && committed}
  <div class="saved">
    <p>Dein Satz ist gespeichert. Ob er stimmt, siehst du am Ende.</p>
    <button class="btn small" onclick={clear}>Neu schreiben</button>
  </div>
{/if}

{#if open}
  <!-- hält den Platz unter der Tastatur frei -->
  <div class="ime-space" style:height="{kbHeight}px" aria-hidden="true"></div>
  <div class="ime" bind:clientHeight={kbHeight} {@attach holdPage}>
    <div class="ime-inner">
      <ImeKeys
        bind:this={keys}
        bind:nudge
        {cands}
        {hint}
        goLabel="Fertig"
        canGo={!buf}
        onpick={(c) => set(takeCandidate({ committed, buf }, c))}
        onkey={press}
        onerase={erase}
        canErase={() => !!buf || !!committed}
        onspace={space}
        spaceHint="eindeutigen Vorschlag nehmen"
        ongo={() => done()}
      />
    </div>
  </div>
{/if}

<style>
  .prompt {
    display: grid;
    gap: 10px;
  }
  .given {
    display: flex;
    align-items: center;
    gap: 10px;
    margin: 0;
    color: var(--muted);
  }
  .word {
    display: inline-flex;
    flex-direction: column;
    align-items: center;
    padding: 4px 12px;
    border-radius: var(--radius);
    border: 2px solid var(--line);
    background: var(--surface);
  }
  .word-hz {
    font-size: 1.5rem;
    color: var(--accent);
    font-weight: 700;
  }
  .word-py {
    font-size: 0.75rem;
    color: var(--muted);
  }
  .typed {
    min-height: 64px;
    width: 100%;
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    gap: 2px 4px;
    margin-top: 14px;
    padding: 6px 2px 8px;
    border: none;
    border-bottom: 2px solid var(--line);
    background: none;
    color: var(--ink);
    font: inherit;
    text-align: left;
    cursor: text;
  }
  .typed.open {
    border-color: var(--accent);
  }
  .t-hz {
    font-family: var(--font-zh);
    font-size: 2rem;
    line-height: 1.2;
  }
  .t-py {
    font-size: 1.3rem;
    color: var(--accent);
    text-decoration: underline;
    text-underline-offset: 4px;
    text-decoration-thickness: 1px;
  }
  .caret {
    width: 2px;
    height: 1.6rem;
    background: var(--accent);
    animation: caret 1s steps(1) infinite;
  }
  @keyframes caret {
    50% {
      opacity: 0;
    }
  }
  .placeholder {
    color: var(--muted);
    font-size: 0.95rem;
    margin-left: 4px;
  }
  .saved {
    display: grid;
    justify-items: start;
    gap: 8px;
    margin-top: 12px;
    color: var(--muted);
  }
  .saved p {
    margin: 0;
  }
  .ime-space {
    flex: none;
  }
  /* Leiste und Tastatur: unten fest über der Aufgabenleiste des Tests, wie eine Handytastatur über der Seite */
  .ime {
    position: fixed;
    left: 0;
    right: 0;
    bottom: 0;
    z-index: 6;
    background: var(--surface-2);
    border-top: var(--hair) solid var(--line);
    user-select: none;
    -webkit-user-select: none;
    -webkit-touch-callout: none;
  }
  .ime-inner {
    max-width: 560px;
    margin: 0 auto;
  }
  @media (prefers-reduced-motion: reduce) {
    .caret {
      animation: none;
    }
  }
</style>

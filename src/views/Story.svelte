<script lang="ts">
  // Geschichte (#/geschichte?id=…) und Gespräch (#/gespraech?id=…) lesen, als Vollbild ohne Tab-Leiste. Erst kommt eine
  // kurze Startkarte (Art, Titel, Szene, wie die Worthilfe geht), dann steht der kurze Text für sich, darüber nur der
  // Titel und der Zähler der Worthilfen, unten „Weiter zu den Aufgaben“. Dann kommt jede
  // Aufgabe als eigener Bildschirm, in der Reihenfolge der Daten: Verständnisfrage (bei einer Frage mit `at` zeigt „Wo
  // steht das?“ die Zeile im Text), Lücke in einer Zeile, Zeilen in die richtige Reihenfolge bringen, Wortpaare. Von
  // jeder Aufgabe führt „Zurück zum Text“ zum Nachschlagen und wieder zurück, ohne dass Antworten verloren gehen
  // (lib/story.ts).
  // Die Geschichte ist Erzähltext; das Gespräch steht in Sprechblasen, die Rolle der Lernenden rechts. Beim ersten
  // Lesen läuft das Gespräch wie ein Chat ab: Nachricht für Nachricht, „Weiter“ bringt die nächste, vor einer Nachricht
  // des Gegenübers zeigt eine Tipp-Anzeige kurz „…“, die eigenen gleiten von rechts herein; „Alles zeigen“ springt ans
  // Ende. Wer später zum Text zurückkehrt (Nachschlagen, Nachlesen), sieht alles auf einmal. Gespräche sind vertont,
  // jede Zeile mit der Stimme ihres Sprechers (Audiodatenbank, Abschnitt sentences unter der Zeilen-ID): Neben jeder
  // Sprechblase spielt ein Lautsprecher die Zeile, und beim ersten Lesen spielt jede neue Nachricht von selbst, wenn
  // „Aussprache automatisch abspielen“ an ist und im Zahnrad nicht „Gerade nicht hören“ (gilt nur für dieses Gespräch).
  // Ein „Alles abspielen“ gibt es bewusst nicht: Das erste Lesen spielt das Gespräch ohnehin Zeile für Zeile im eigenen
  // Tempo vor. Geschichten bleiben ohne Vorlesen. Pinyin über den Zeichen nach der Pinyin-Stufe wie in
  // den Übungen (lib/pinyin-mode.ts, umstellbar über das Zahnrad). Beim Lesen keine Übersetzung ganzer Sätze: Antippen
  // eines Wortes deckt erst sein fehlendes Pinyin auf, dann seine Bedeutung, gesammelt unter dem Text (wordTap).
  // Bedeutungen gibt es höchstens drei je Text (WORD_HELPS, Zähler über dem Text); jede zählt als Fehler und bringt ihr
  // Wort als nicht gewusst in die Lernkartei (readingResult), ebenso die Wörter verfehlter Lücken und falsch
  // zugeordneter Paare. Weiter geht es, wenn die Aufgabe gelöst ist; ausgewertet wird der erste Versuch. Die Rückmeldung
  // kommt wie in den Lektionen als Fenster von unten (FeedbackSheet), nach einer falschen Antwort mit „Zurück zum Text“.
  // Am Ende XP wie für ein Training (progress.svelte.ts, finishNode); danach lässt sich der Text mit Übersetzung
  // nachlesen (Antippen einer Zeile: erst fehlendes Pinyin, dann die Übersetzung, nextLineHelp). Podcasts kommen erst
  // mit ihrer Aufnahme.
  import { onDestroy, onMount, tick } from 'svelte'
  import { fly } from 'svelte/transition'
  import Icon from '../components/Icon.svelte'
  import Popup from '../components/Popup.svelte'
  import QuickMenu from '../components/QuickMenu.svelte'
  import Hanzi from '../components/Hanzi.svelte'
  import Pinyin from '../components/Pinyin.svelte'
  import SentenceText from '../components/SentenceText.svelte'
  import SpeakButton from '../components/SpeakButton.svelte'
  import Done from '../components/lesson/Done.svelte'
  import FeedbackSheet from '../components/FeedbackSheet.svelte'
  import OptionMark from '../components/lesson/OptionMark.svelte'
  import Pairs from '../components/lesson/Pairs.svelte'
  import Person from '../components/momo/Person.svelte'
  import { audio, playSentence, preloadSentence, sentenceAudioUrl, stopAudio } from '../lib/audio.svelte'
  import { nextStepLabel, stepAfter, stepPath } from '../lib/content'
  import { unitHue } from '../lib/colors'
  import { course } from '../lib/course.svelte'
  import { answerCue } from '../lib/cues'
  import { haptic } from '../lib/haptics'
  import { autoplayOn, hearing } from '../lib/hearing.svelte'
  import { momoWants, queueMomo } from '../lib/momo/momo.svelte'
  import { isPerson } from '../lib/momo/people'
  import { showsPinyin } from '../lib/pinyin-mode'
  import { currentPinyin } from '../lib/pinyin-mode.svelte'
  import { displayPinyin } from '../lib/pinyin'
  import { levelSummaries, unitJustDone, type UnitDone } from '../lib/progress'
  import { wordItem, type ItemId } from '../lib/memory'
  import { doneLessons, finishNode, progress } from '../lib/progress.svelte'
  import { makeRng, seedFrom, shuffle } from '../lib/rng'
  import { back, go, route } from '../lib/router.svelte'
  import { streak } from '../lib/streak.svelte'
  import {
    chatSides,
    gapChoices,
    namedLines,
    nextLineHelp,
    orderDeck,
    orderPick,
    readingResult,
    readingShare,
    WORD_HELPS,
    wordTap,
    type LineHelp,
  } from '../lib/story'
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
  /** Aufgaben in der Reihenfolge der Daten */
  const tasks = text?.questions ?? []
  /** nur Verständnisfragen: „Frage“, sonst „Aufgabe“ */
  const onlyQuestions = tasks.every((t) => !t.type)
  const taskName = onlyQuestions ? 'Frage' : 'Aufgabe'
  const tasksName = onlyQuestions ? 'Fragen' : 'Aufgaben'
  const lineById = new Map((text?.lines ?? []).map((l) => [l.id, l]))
  // gemischt je Aufgabe: Antworten der Fragen (in den Daten steht die richtige oft vorn), Antworten der Lücken, Zeilen
  // der Reihenfolge
  const rng = makeRng(seedFrom(`${id}:${Date.now()}`))
  const orders = tasks.map((t) => (t.type ? [] : shuffle([...t.options.keys()], rng)))
  const gaps = tasks.map((t) => (t.type === 'gap' && lineById.has(t.line) ? gapChoices(t, lineById.get(t.line)!, rng) : null))
  const decks = tasks.map((t) => (t.type === 'order' ? orderDeck(t.lines, rng) : []))

  /**
   * je Aufgabe: falsch gewählte Antworten (Frage: Stelle, Lücke: Wort), angetippte Zeilen der Reihenfolge, beim ersten
   * Versuch verfehlt (Reihenfolge, Paare), Wackeln nach falscher Reihenfolge, gelöst
   */
  let answers = $state(
    tasks.map(() => ({ wrong: [] as number[], wrongKeys: [] as string[], picked: [] as string[], missed: false, shake: false, solved: false })),
  )
  /** Lernkartei: Wörter verfehlter Lücken und falsch zugeordneter Paare */
  const missedItems: ItemId[] = []
  /**
   * Gespräch beim ersten Lesen: so viele Nachrichten sind schon da; typing: die Tipp-Anzeige vor der nächsten.
   * Danach (Aufgaben, Nachlesen) stehen immer alle da.
   */
  let revealed = $state(0)
  let typing = $state(false)
  let typingTimer: ReturnType<typeof setTimeout> | undefined
  // „Gerade nicht hören“ gilt nur für dieses Gespräch
  onMount(() => {
    hearing.paused = false
  })
  onDestroy(() => {
    clearTimeout(typingTimer)
    stopAudio()
    hearing.paused = false
  })
  /** Gespräch: Zeile mit eigener Aufnahme (Stimme ihres Sprechers); Geschichten bleiben ohne Vorlesen */
  const voiced = (line: TextLine) => chat && !!sentenceAudioUrl(line)
  /** „Gerade nicht hören“ an oder aus (Zahnrad); an hält auch, was gerade spielt */
  function setHearingPaused(paused: boolean) {
    hearing.paused = paused
    if (paused) stopAudio()
  }
  const still = () => typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches
  /** Startkarte, Text oder Aufgabe */
  let view = $state<'intro' | 'text' | 'question'>('intro')
  /** die Aufgabe, bei der man ist, auch während man im Text nachschlägt; -1: beim ersten Lesen */
  let current = $state(-1)
  /** Zeile, die „Wo steht das?“ im Text markiert */
  let pointed = $state('')
  const solved = $derived(answers.filter((a) => a.solved).length)
  /** beim Lesen: Wörter mit aufgedecktem Pinyin und Wörter mit aufgedeckter Bedeutung (die Worthilfen) */
  let peeked = $state<string[]>([])
  let helped = $state<string[]>([])
  /** zuletzt ein Wort ohne übrige Worthilfe angetippt: der Hinweis steht unter dem Text */
  let spent = $state(false)
  /** Bedeutung, die unter dem Text kurz aufleuchtet (eben aufgedeckt oder noch einmal angetippt) */
  let flash = $state('')
  let flashTimer: ReturnType<typeof setTimeout> | undefined
  const helpsLeft = $derived(WORD_HELPS - helped.length)
  let helpPulse = $state(false)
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
    unit?: UnitDone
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

  /**
   * Erste Geschichte: Wenn der Text kommt, erklärt Momo das Lesen ohne Übersetzung und die Worthilfen; ihr Zähler bleibt
   * scharf (lib/momo/hints.ts). Die Startkarte lässt die Zeile zur Worthilfe dieses eine Mal weg, damit sie nicht doppelt
   * kommt.
   */
  const momoReading = !!text && !chat && momoWants('lesen')
  $effect(() => {
    if (!momoReading || view !== 'text' || current >= 0 || reviewing || finished) return
    return queueMomo(['lesen'], { spot: () => document.querySelector('.head .helps') })
  })
  /** steht über einem Wort der Zeile kein Pinyin? */
  const pinyinMissing = (line: TextLine) => line.words.some((k) => !showsPinyin(pinyin, k))
  const anyMissing = $derived(!!text?.lines.some(pinyinMissing))
  const helpOf = (line: TextLine): LineHelp => help[line.id] ?? 'keine'

  const speaker = (who: string) => text?.speakers[who]?.de ?? who
  /** Zahnrad: im Gespräch mit „Gerade nicht hören“ (nur für dieses Gespräch) */
  const hearingMenu = $derived(
    chat ? { hearingPaused: hearing.paused, onhearing: setHearingPaused, hearingNote: 'Nur für dieses Gespräch.' } : {},
  )
  /** Gespräch: wen man spielt */
  const roleNote = chat && text?.role && text.speakers[text.role] ? `Du bist ${speaker(text.role)}, deine Zeilen stehen rechts.` : ''

  /** Stellen der Zeile, deren Wort zu den Schlüsseln gehört */
  const placesOf = (line: TextLine, keys: readonly string[]) => line.words.flatMap((k, i) => (keys.includes(k) ? [i] : []))

  /**
   * Antippen eines Wortes beim Lesen: erst fehlendes Pinyin, dann die Bedeutung (eine Worthilfe). Bedeutungen stehen
   * gesammelt unter dem Text; eine neue oder noch einmal angetippte leuchtet dort kurz auf.
   */
  async function tapWord(key: string) {
    const tap = wordTap(key, showsPinyin(pinyin, key) || peeked.includes(key), helped)
    spent = tap === 'aus'
    if (tap === 'pinyin') peeked.push(key)
    if (tap === 'bedeutung') {
      helped.push(key)
      // der Zähler der Worthilfen zuckt kurz, damit man sieht, dass eine verbraucht ist
      helpPulse = false
      await tick()
      helpPulse = true
    }
    if (tap !== 'bedeutung' && tap !== 'wieder') return
    flash = key
    clearTimeout(flashTimer)
    flashTimer = setTimeout(() => (flash = ''), 1400)
    await tick()
    const reduce = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches
    document.getElementById(`gloss-${helped.indexOf(key)}`)?.scrollIntoView({ block: 'nearest', behavior: reduce ? 'auto' : 'smooth' })
  }

  /** Aufgabe `i` (ab 0) zeigen, von oben */
  async function showQuestion(i: number) {
    current = i
    view = 'question'
    pointed = ''
    await tick()
    window.scrollTo({ top: 0 })
    questionHead?.focus()
  }

  /** zum Text, zum ersten Lesen oder Nachschlagen; ein Gespräch beginnt beim ersten Mal mit seiner ersten Nachricht */
  async function showText() {
    view = 'text'
    await tick()
    window.scrollTo({ top: 0 })
    if (playing && !revealed) {
      text?.lines.slice(0, 2).forEach((l) => voiced(l) && preloadSentence(l))
      revealNext()
    }
  }

  /**
   * Nächste Nachricht des Gesprächs: Vor einer des Gegenübers erst die Tipp-Anzeige, je nach Länge 0,5 bis 1 s; ein
   * Tipp währenddessen zeigt sie gleich. Eigene Nachrichten (und alle bei „Bewegung reduzieren“) kommen sofort.
   */
  function revealNext() {
    if (!text || revealed >= text.lines.length) return
    clearTimeout(typingTimer)
    const line = text.lines[revealed]
    const own = !!line.who && sides.get(line.who) === 'right'
    if (typing || own || still()) return showNext()
    typing = true
    typingTimer = setTimeout(showNext, Math.min(1000, 450 + 60 * line.words.length))
  }

  async function showNext() {
    typing = false
    if (!text || revealed >= text.lines.length) return
    const line = text.lines[revealed]
    revealed++
    // die neue Nachricht spielt von selbst (wenn sie darf), die übernächste lädt schon
    if (autoplayOn() && voiced(line)) void playSentence(line)
    const after = text.lines[revealed]
    if (after && voiced(after)) preloadSentence(after)
    await tick()
    document.getElementById(`line-${line.id}`)?.scrollIntoView({ block: 'nearest', behavior: still() ? 'auto' : 'smooth' })
  }

  /** „Alles zeigen“: das ganze Gespräch auf einmal */
  function revealAll() {
    clearTimeout(typingTimer)
    typing = false
    revealed = text?.lines.length ?? 0
  }

  /** „Wo steht das?“: zum Text, die Zeile mittig und markiert */
  async function showLine(lineId: string) {
    pointed = lineId
    view = 'text'
    await tick()
    document.getElementById(`line-${lineId}`)?.scrollIntoView({ block: 'center' })
  }

  /** aus dem Text weiter: zur Aufgabe, bei der man war, beim ersten Mal zur ersten */
  function toQuestions() {
    if (!tasks.length) return finish()
    showQuestion(Math.max(current, 0))
  }

  function solve() {
    answers[current].solved = true
    solvedAt = performance.now()
  }

  /** Antwort `o` auf die Verständnisfrage, bei der man ist */
  function choose(o: number) {
    const t = tasks[current]
    const a = answers[current]
    if (!t || t.type || a.solved || a.wrong.includes(o)) return
    answerCue(o === t.answer)
    if (o !== t.answer) a.wrong.push(o)
    else solve()
  }

  /** Wort `k` für die Lücke; beim ersten Fehlgriff kommt das richtige Wort als nicht gewusst in die Lernkartei */
  function chooseGap(k: string) {
    const g = gaps[current]
    const a = answers[current]
    if (!g || a.solved || a.wrongKeys.includes(k)) return
    answerCue(k === g.right)
    if (k === g.right) return solve()
    if (!a.wrongKeys.length) missedItems.push(wordItem(g.right))
    a.wrongKeys.push(k)
  }

  /** Zeile antippen (Reihenfolge): nächste Nummer; sind alle nummeriert, wird geprüft, falsch fängt es neu an */
  function pickLine(lineId: string) {
    const t = tasks[current]
    const a = answers[current]
    if (t?.type !== 'order' || a.solved || a.shake) return
    a.picked = orderPick(a.picked, lineId)
    if (a.picked.length < t.lines.length) return haptic('tap')
    const right = a.picked.every((x, i) => x === t.lines[i])
    haptic(right ? 'good' : 'bad')
    if (right) return solve()
    a.missed = true
    a.shake = true
    setTimeout(() => {
      a.shake = false
      a.picked = []
    }, 700)
  }

  /** Wortpaare: ein falsches Paar zählt sofort (auch wenn man danach im Text nachschlägt) */
  function pairsMistake(items: string[]) {
    answers[current].missed = true
    missedItems.push(...items)
  }

  /** nach der richtigen Antwort: nächste Aufgabe oder Abschluss */
  function next() {
    if (current + 1 < tasks.length) showQuestion(current + 1)
    else finish()
  }

  async function finish() {
    if (!node || saving || finished) return
    saving = true
    const before = streak.today
    const firstTry = answers.filter((a) => !a.wrong.length && !a.wrongKeys.length && !a.missed).length
    const result = readingResult(firstTry, tasks.length, helped, missedItems)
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
        unit: res.fresh ? (unitJustDone(data.steps, doneLessons(), node.id) ?? undefined) : undefined,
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

  const asking = $derived(view === 'question' && current >= 0 && current < tasks.length)
  /** Gespräch läuft noch Nachricht für Nachricht ab (erstes Lesen, noch nicht alles da) */
  const playing = $derived(chat && !!text && !reviewing && current < 0 && revealed < text.lines.length)
  /** Zeilen, die zu sehen sind */
  const visible = $derived(!text ? [] : chat && !reviewing && current < 0 ? text.lines.slice(0, revealed) : text.lines)
  /** die Nachricht, für die gerade die Tipp-Anzeige steht */
  const upcoming = $derived(typing ? text?.lines[revealed] : undefined)
  /** die Aufgabe, bei der man ist, gerade falsch beantwortet (bis zum nächsten Versuch; Reihenfolge: nach dem Wackeln) */
  const wrongNow = $derived.by(() => {
    if (!asking) return false
    const a = answers[current]
    if (a.solved) return false
    return !!(a.wrong.length || a.wrongKeys.length || (tasks[current].type === 'order' && a.missed && (a.shake || !a.picked.length)))
  })
  const share = $derived(readingShare(current >= 0, solved, tasks.length))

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
      if (view === 'intro' && !(e.target instanceof HTMLButtonElement)) {
        e.preventDefault()
        showText()
      } else if (view === 'text' && !(e.target instanceof HTMLButtonElement)) {
        e.preventDefault()
        if (playing) revealNext()
        else toQuestions()
      } else if (asking && answers[current].solved && performance.now() - solvedAt > 150) {
        e.preventDefault()
        next()
      }
      return
    }
    // Tasten 1–4 wählen eine Antwort oder die nächste Zeile der Reihenfolge
    const n = Number(e.key)
    if (!asking || !Number.isInteger(n) || n < 1) return
    const t = tasks[current]
    const g = gaps[current]
    if (!t.type && n <= orders[current].length) choose(orders[current][n - 1])
    else if (t.type === 'gap' && g && n <= g.options.length) chooseGap(g.options[n - 1])
    else if (t.type === 'order' && n <= decks[current].length) pickLine(decks[current][n - 1])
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
      {#if reviewing}<QuickMenu bind:open={menuOpen} {...hearingMenu} />{/if}
    {:else}
      <div class="progress" role="progressbar" aria-label="Fortschritt" aria-valuemin={0} aria-valuemax={100} aria-valuenow={Math.round(100 * share)}>
        <span style="width: {100 * share}%"></span>
      </div>
      <QuickMenu bind:open={menuOpen} {...hearingMenu} />
    {/if}
  </div>

  <div class="body" class:docked={!!text && (!finished || reviewing) && !error} class:sheet={wrongNow}>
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
      {@const t = tasks[current]}
      {@const a = answers[current]}
      {#key current}
        <section class="question" aria-labelledby="question-head">
          <span class="q-label">{taskName} {current + 1} von {tasks.length}</span>
          {#if !t.type}
            <h2 class="q" id="question-head" tabindex="-1" bind:this={questionHead}>{t.q}</h2>
            <div class="options one">
              {#each orders[current] as o, k (o)}
                <button
                  class="option"
                  class:good={a.solved && o === t.answer}
                  class:bad={a.wrong.includes(o)}
                  class:dim={a.solved && o !== t.answer && !a.wrong.includes(o)}
                  class:picked={a.solved && o === t.answer}
                  disabled={a.solved || a.wrong.includes(o)}
                  onclick={() => choose(o)}
                >
                  {#if !a.solved}<kbd class="key">{k + 1}</kbd>{/if}
                  <span>{t.options[o]}</span>
                  <OptionMark mark={a.solved && o === t.answer ? 'good' : a.wrong.includes(o) ? 'bad' : null} />
                </button>
              {/each}
            </div>
            {#if t.at && !a.solved}
              {@const at = t.at}
              <button class="btn where" onclick={() => showLine(at)}><Icon name="search" size={18} />Wo steht das?</button>
            {/if}
          {:else if t.type === 'gap'}
            {@const line = lineById.get(t.line)}
            {@const g = gaps[current]}
            <h2 class="q" id="question-head" tabindex="-1" bind:this={questionHead}>Welches Wort fehlt?</h2>
            {#if line && g}
              <div class="gap-line">
                <SentenceText s={line} {pinyin} size="lg" gap={t.gap} fill={a.solved ? g.right : null} fillState={a.solved ? 'good' : null} />
              </div>
              <div class="options zh">
                {#each g.options as k, i (k)}
                  {@const w = data.words.get(k)}
                  <button
                    class="option"
                    class:good={a.solved && k === g.right}
                    class:bad={a.wrongKeys.includes(k)}
                    class:dim={a.solved && k !== g.right && !a.wrongKeys.includes(k)}
                    class:picked={a.solved && k === g.right}
                    disabled={a.solved || a.wrongKeys.includes(k)}
                    onclick={() => chooseGap(k)}
                  >
                    {#if !a.solved}<kbd class="key">{i + 1}</kbd>{/if}
                    {#if w}
                      <!-- Pinyin wie beim gesuchten Wort, damit es nicht verrät, welche Antwort neu ist -->
                      {#if showsPinyin(pinyin, g.right) || a.solved}<span class="opt-py"><Pinyin n={w.n} /></span>{/if}
                      <span class="opt-hz" lang="zh-Hans"><Hanzi s={w.s} n={w.n} /></span>
                    {:else}{k}{/if}
                    <OptionMark mark={a.solved && k === g.right ? 'good' : a.wrongKeys.includes(k) ? 'bad' : null} />
                  </button>
                {/each}
              </div>
            {/if}
          {:else if t.type === 'order'}
            <h2 class="q" id="question-head" tabindex="-1" bind:this={questionHead}>
              In welcher Reihenfolge stehen die Sätze {chat ? 'im Gespräch' : 'in der Geschichte'}?
            </h2>
            <p class="muted small hint">Tippe sie der Reihe nach an. Nochmal antippen nimmt die Nummer zurück.</p>
            <ol class="deck">
              {#each decks[current] as lineId, k (lineId)}
                {@const line = lineById.get(lineId)}
                {@const n = a.picked.indexOf(lineId)}
                {#if line}
                  <li>
                    <button
                      class="option card"
                      class:picked={n >= 0}
                      class:good={a.solved}
                      class:shake={a.shake}
                      disabled={a.solved}
                      aria-label={n >= 0 ? `Satz ${k + 1}, an Stelle ${n + 1}` : `Satz ${k + 1}`}
                      onclick={() => pickLine(lineId)}
                    >
                      <span class="num" aria-hidden="true">{n >= 0 ? n + 1 : ''}</span>
                      <span class="card-text">
                        {#if line.who}<span class="who-small">{speaker(line.who)}</span>{/if}
                        <SentenceText s={line} {pinyin} size="sm" tappable={false} />
                      </span>
                    </button>
                  </li>
                {/if}
              {/each}
            </ol>
          {:else}
            <h2 class="q" id="question-head" tabindex="-1" bind:this={questionHead}>
              Finde die Paare aus {chat ? 'dem Gespräch' : 'der Geschichte'}.
            </h2>
            {#if a.solved}
              <p class="muted small">Alle Paare gefunden.</p>
            {:else}
              <div class="pairs-task">
                <Pairs ex={{ kind: 'pairs', keys: t.words }} {pinyin} onresult={() => solve()} onmistake={pairsMistake} />
              </div>
            {/if}
          {/if}
        </section>
      {/key}
    {:else if view === 'intro' && !reviewing}
      <!-- Startkarte: worum es geht und wie die Worthilfe funktioniert, damit über dem Text nur der Text steht -->
      <section class="intro" aria-labelledby="intro-head">
        <span class="kicker"><Icon name={chat ? 'chat' : 'book'} size={18} />{kindName}</span>
        <h1 id="intro-head">{text.title}</h1>
        <p class="meta">{text.lines.length} {text.lines.length === 1 ? 'Satz' : 'Sätze'} · {tasks.length} {tasks.length === 1 ? taskName : tasksName}</p>
        <p class="scene">{text.scene}</p>
        {#if roleNote}<p class="muted">{roleNote}</p>{/if}
        <ul class="facts">
          {#if !momoReading}
            <li>
              <Icon name="search" size={20} />
              <span>
                Unbekanntes Wort? Tippe darauf, {anyMissing ? 'erst für das Pinyin, dann für die Bedeutung' : 'um die Bedeutung zu sehen'}.
                Höchstens {WORD_HELPS} Bedeutungen, jede zählt als Fehler.
              </span>
            </li>
          {/if}
          <li><Icon name="eye" size={20} /><span>Ganze Sätze übersetzt siehst du nach den {tasksName}.</span></li>
        </ul>
      </section>
    {:else}
      <header class="head">
        <div class="title-row">
          <!-- nur der Titel; Szene und Rolle stehen auf der Startkarte davor -->
          <h1>{text.title}</h1>
          {#if !reviewing}
            <span class="helps" class:spent={!helpsLeft} class:pulse={helpPulse} role="status" onanimationend={() => (helpPulse = false)}>
              {helpsLeft ? `Noch ${helpsLeft} ${helpsLeft === 1 ? 'Worthilfe' : 'Worthilfen'}` : 'Keine Worthilfe mehr'}
            </span>
          {/if}
        </div>
        {#if reviewing}
          <p class="muted small">
            Tippe auf {chat ? 'eine Sprechblase' : 'eine Zeile'},
            {anyMissing ? 'um das fehlende Pinyin zu sehen, und noch einmal für die Übersetzung.' : 'um die Übersetzung zu sehen.'}
          </p>
        {/if}
      </header>

      <ol class="lines" class:chat aria-live={chat && current < 0 && !reviewing ? 'polite' : undefined}>
        {#each visible as line, i (line.id)}
          {@const h = helpOf(line)}
          <!-- turn: jemand anderes spricht als in der Zeile davor (etwas mehr Abstand) -->
          <li
            class="line"
            id="line-{line.id}"
            class:right={!!line.who && sides.get(line.who) === 'right'}
            class:turn={i > 0 && text.lines[i - 1].who !== line.who}
            class:pointed={pointed === line.id}
            in:fly={{ x: !!line.who && sides.get(line.who) === 'right' ? 28 : 0, y: !!line.who && sides.get(line.who) === 'right' ? 0 : 8, duration: 220 }}
          >
            {#if line.who && named.has(line.id)}{@render who(line.who)}{/if}
            <div class="msg">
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
                <!-- jedes Wort ein Knopf: erst fehlendes Pinyin, dann die Bedeutung (markiert, erklärt unter dem Text) -->
                <div class="line-text">
                  <SentenceText
                    s={line}
                    {pinyin}
                    size="sm"
                    revealed={placesOf(line, [...peeked, ...helped])}
                    marks={placesOf(line, helped)}
                    ontap={(_, key) => tapWord(key)}
                  />
                </div>
              {/if}
            </div>
            {#if voiced(line)}
              <SpeakButton
                size="sm"
                label="Zeile anhören"
                active={audio.playing === `s:${line.id}`}
                disabled={!audio.ready}
                onclick={() => playSentence(line)}
              />
            {/if}
            </div>
          </li>
        {/each}
        {#if upcoming}
          <!-- Tipp-Anzeige: das Gegenüber schreibt gleich -->
          {@const right = !!upcoming.who && sides.get(upcoming.who) === 'right'}
          <li class="line typing-line" class:right class:turn={revealed > 0 && text.lines[revealed - 1].who !== upcoming.who}>
            {#if upcoming.who && named.has(upcoming.id)}{@render who(upcoming.who)}{/if}
            <div class="bubble dots" role="img" aria-label="{upcoming.who ? speaker(upcoming.who) : ''} schreibt …">
              <span></span><span></span><span></span>
            </div>
          </li>
        {/if}
      </ol>
      {#if !reviewing && (helped.length || spent)}
        <!-- aufgedeckte Bedeutungen gesammelt unter dem Text, damit die Zeilen beieinander bleiben -->
        <section class="lookup" aria-label="Nachgeschlagen" aria-live="polite">
          <span class="lookup-head" aria-hidden="true">Nachgeschlagen</span>
          {#each helped as k, i (k)}
            {@const w = data.words.get(k)}
            {#if w}
              <p class="gloss" class:flash={flash === k} id="gloss-{i}">
                <span class="g-zh" lang="zh-Hans">{w.s}</span> <span class="g-py">{displayPinyin(w.n)}</span> <span class="g-de">{w.m}</span>
              </p>
            {/if}
          {/each}
          {#if spent}<p class="gloss spent">Keine Worthilfe mehr übrig. Nach den {tasksName} kannst du alles nachlesen.</p>{/if}
        </section>
      {/if}
    {/if}
  </div>
</div>

<!-- Rückmeldung zur Aufgabe als Fenster von unten wie in den Lektionen (components/FeedbackSheet.svelte): gelöst mit
     „Weiter“, nach einer falschen Antwort mit dem Weg zurück zum Text (man versucht es danach noch einmal) -->
{#if asking && answers[current].solved}
  <FeedbackSheet tone="good" title="Richtig!" label={current + 1 < tasks.length ? 'Weiter' : 'Fertig'} busy={saving} onnext={next} />
{:else if asking && wrongNow}
  <FeedbackSheet tone="bad" title="Nicht ganz.">
    <p class="fb-text">Schau im Text nach und versuch es noch einmal.</p>
    {#snippet actions()}
      <button class="btn block to-text" onclick={showText}><Icon name={chat ? 'chat' : 'book'} size={20} />Zurück zum Text</button>
    {/snippet}
  </FeedbackSheet>
<!-- sonst: Knopf unten im Daumenbereich, ohne Scrollen erreichbar -->
{:else if text && node && (!finished || reviewing) && !error}
  <div class="dock bottom">
    <div class="dock-inner">
      {#if reviewing}
        <button class="btn primary" onclick={backToResult}>Zurück zum Ergebnis <kbd class="key">↵</kbd></button>
      {:else if view === 'intro'}
        <button class="btn primary" onclick={showText}>Lesen <kbd class="key">↵</kbd></button>
      {:else if view === 'text' && playing}
        <button class="btn" onclick={revealAll}>Alles zeigen</button>
        <button class="btn primary" onclick={revealNext}>Weiter <kbd class="key">↵</kbd></button>
      {:else if !asking}
        <button class="btn primary" disabled={saving} onclick={toQuestions}>
          {!tasks.length ? 'Fertig' : current < 0 ? `Weiter zu den ${tasksName}` : `Zurück zu ${taskName} ${current + 1}`}
          <kbd class="key">↵</kbd>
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

<!-- Name über der ersten Sprechblase einer Person; die vier festen Figuren (lib/momo/people.ts) mit kleinem Kopf daneben,
     zur Mitte hin. Wie der Name nur einmal je Person, damit die Figuren nicht in den Vordergrund rücken. -->
{#snippet who(key: string)}
  <span class="who">{#if chat && isPerson(key)}<Person who={key} size={32} />{/if}{speaker(key)}</span>
{/snippet}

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
  /* Abschluss (components/lesson/Done.svelte): unten Platz für seine Knöpfe, aber nicht mehr, damit er ohne Scrollen passt */
  .body:has(> :global(.done-screen)) {
    padding-bottom: calc(84px + var(--safe-bottom));
  }
  /* Platz für den Knopf unten, damit er nichts verdeckt */
  .body.docked {
    padding-bottom: calc(112px + var(--safe-bottom));
  }
  /* Rückmeldung nach einer falschen Antwort: höher als der Knopf, die Antworten bleiben darüber erreichbar */
  .body.sheet {
    padding-bottom: calc(190px + var(--safe-bottom));
  }
  .fb-text {
    margin: 0;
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
  }
  /* über dem Text: Titel und Zähler der Worthilfen in einer Reihe */
  .title-row {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    justify-content: space-between;
    gap: 6px 12px;
  }
  .scene {
    margin: 0;
    font-size: 1.1rem;
    line-height: 1.45;
  }
  /* Startkarte vor dem Lesen */
  .intro {
    display: flex;
    flex-direction: column;
    gap: 10px;
    padding-top: 12vh;
  }
  .intro h1 {
    margin: 0;
    font-size: 1.75rem;
    line-height: 1.2;
    text-wrap: balance;
  }
  .intro p {
    margin: 0;
  }
  .meta {
    margin-top: -4px !important;
    font-size: 0.9rem;
    font-weight: 600;
    color: var(--muted);
  }
  .facts {
    list-style: none;
    margin: 14px 0 0;
    padding: 14px 0 0;
    border-top: 1px solid var(--line);
    display: flex;
    flex-direction: column;
    gap: 10px;
    color: var(--muted);
    line-height: 1.45;
  }
  .facts li {
    display: flex;
    gap: 10px;
    align-items: flex-start;
  }
  .facts :global(svg) {
    flex: none;
    margin-top: 1px;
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
  /* aufgedeckte Bedeutungen unter dem Text */
  .lookup {
    margin-top: 22px;
    padding-top: 12px;
    border-top: 1px solid var(--line);
    display: flex;
    flex-direction: column;
    gap: 2px;
  }
  .lookup-head {
    margin-bottom: 4px;
    font-size: 0.78rem;
    font-weight: 650;
    letter-spacing: 0.03em;
    text-transform: uppercase;
    color: var(--muted);
  }
  .gloss {
    margin: 0 -8px;
    padding: 4px 8px;
    border-radius: 8px;
    font-size: 0.95rem;
    line-height: 1.45;
    /* beim Hinscrollen über dem Knopf unten */
    scroll-margin-bottom: calc(120px + var(--safe-bottom));
  }
  .gloss.flash {
    animation: flash 1.4s ease-out;
  }
  @keyframes flash {
    from,
    30% {
      background: var(--accent-soft);
    }
  }
  @media (prefers-reduced-motion: reduce) {
    .gloss.flash {
      background: var(--accent-soft);
    }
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
  .helps.pulse {
    animation: help-pulse 0.4s ease-out;
  }
  @keyframes help-pulse {
    40% {
      transform: scale(1.12);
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
  .chat .line.turn {
    margin-top: 6px;
  }
  .chat .who {
    padding: 0 14px;
    display: inline-flex;
    align-items: center;
    gap: 7px;
  }
  /* mit Kopf: der Kopf steht über dem Rand der Sprechblase */
  .chat .who:has(:global(.person-head)) {
    padding: 0 4px;
    margin-top: 2px;
  }
  .chat .right .who {
    flex-direction: row-reverse;
  }
  /* Sprechblase mit Lautsprecher daneben, auf der Seite zur Mitte hin */
  .chat .msg {
    display: flex;
    align-items: flex-end;
    gap: 6px;
    width: 100%;
  }
  .chat .right .msg {
    flex-direction: row-reverse;
  }
  .chat .msg :global(.speak) {
    margin-bottom: 2px;
  }
  .chat .bubble {
    max-width: min(80%, 520px);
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
  .chat .line-text {
    padding: 8px 14px;
  }
  /* neue Nachricht nicht hinter dem Knopf unten */
  .chat .line {
    scroll-margin-bottom: calc(130px + var(--safe-bottom));
  }
  /* Tipp-Anzeige: drei Punkte, die nacheinander aufleuchten */
  .chat .dots {
    display: inline-flex;
    gap: 5px;
    padding: 14px 16px;
  }
  .dots span {
    width: 7px;
    height: 7px;
    border-radius: 50%;
    background: var(--muted);
    opacity: 0.35;
    animation: dot 1s infinite ease-in-out;
  }
  .dots span:nth-child(2) {
    animation-delay: 0.15s;
  }
  .dots span:nth-child(3) {
    animation-delay: 0.3s;
  }
  @keyframes dot {
    30% {
      opacity: 1;
      transform: translateY(-2px);
    }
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
  .where {
    align-self: flex-start;
    display: inline-flex;
    align-items: center;
    gap: 8px;
  }
  /* „Wo steht das?“: die Zeile im Text markiert */
  .line.pointed .bubble {
    border-radius: 12px;
    box-shadow: 0 0 0 3px var(--accent);
    background: var(--accent-soft);
  }
  .gap-line {
    padding: 8px 0 4px;
  }
  .hint {
    margin: -6px 0 4px;
  }
  /* Reihenfolge: Karten mit Nummer links */
  .deck {
    list-style: none;
    margin: 0;
    padding: 0;
    display: flex;
    flex-direction: column;
    gap: 10px;
  }
  .card {
    width: 100%;
    display: flex;
    align-items: center;
    gap: 12px;
    padding: 10px 12px;
  }
  .card-text {
    min-width: 0;
    flex: 1;
    display: flex;
    flex-direction: column;
    gap: 2px;
  }
  .card-text :global(.sentence) {
    justify-content: flex-start;
  }
  .who-small {
    font-size: 0.78rem;
    font-weight: 650;
    color: var(--muted);
  }
  .num {
    flex: none;
    width: 32px;
    height: 32px;
    border-radius: 50%;
    border: 2px dashed var(--line);
    display: inline-flex;
    align-items: center;
    justify-content: center;
    font-weight: 750;
  }
  .card.picked .num {
    border: none;
    background: var(--accent);
    color: var(--accent-ink);
  }
  .card.shake {
    border-color: var(--bad);
    background: var(--bad-soft);
    animation: shake 0.35s;
  }
  @keyframes shake {
    25% {
      transform: translateX(-5px);
    }
    75% {
      transform: translateX(5px);
    }
  }
  /* Wortpaare: die Überschrift steht schon über der Aufgabe */
  .pairs-task :global(.ex-label) {
    display: none;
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

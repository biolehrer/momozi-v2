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
  // nachlesen (Antippen einer Zeile: erst fehlendes Pinyin, dann die Übersetzung, nextLineHelp).
  // Podcast (#/podcast?id=…, erst wenn jede Zeile eine Aufnahme hat): Hörtext für zwei Stimmen mit Fragen. Statt des
  // Texts steht ein Abspieler: die Sprecher mit Kopf (wer spricht, leuchtet in der Farbe der Einheit), ein großer Knopf
  // zum Anhören und Anhalten (Leertaste), ein Balken mit einem Abschnitt je Satz. Die Zeilen laufen am Stück mit kurzer
  // Pause (playLines); nach dem Anhalten beginnt der Satz, der lief, von vorn. „Anhören“ auf der Startkarte spielt gleich
  // los. Den Text gibt es erst nach den Fragen (Nachlesen mit Übersetzung); eine falsche Antwort führt zu „Noch einmal
  // hören“ (von vorn). Mit „Gerade nicht hören“ (nur für diesen Podcast) liest man ihn stattdessen wie ein Gespräch.
  // Rollenspiel: Hat eine Zeile der eigenen Rolle Antworten zur Wahl (`choice`), hält das Gespräch dort an, und unten
  // stehen drei Antworten („Was sagst du?“, choiceDeck). Eine, die passt, gleitet als eigene Nachricht ins Gespräch und
  // spielt, wenn es für sie eine Aufnahme gibt; passte noch eine, steht sie klein darunter („Auch richtig“). Eine, die
  // nicht passt, erklärt das Fenster von unten (Übersetzung und warum), dann wählt man noch einmal. Jede Zeile mit Wahl
  // zählt wie eine Aufgabe (erster Versuch). „Alles zeigen“ gibt es dann nicht.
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
  import { audio, playLines, playSentence, preloadSentence, sentenceAudioUrl, stopAudio } from '../lib/audio.svelte'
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
    choiceDeck,
    fittingLines,
    gapChoices,
    otherFitting,
    namedLines,
    nextLineHelp,
    orderDeck,
    orderPick,
    readingResult,
    readingShare,
    shownLine,
    WORD_HELPS,
    wordTap,
    type ChoiceOption,
    type LineHelp,
  } from '../lib/story'
  import type { TextLine } from '../lib/content'

  const data = course.data!
  const id = route.query.get('id') ?? ''
  const node = data.nodes.find((n) => n.id === id && (n.kind === 'geschichte' || n.kind === 'gespraech' || n.kind === 'podcast'))
  /** in der Farbe ihrer Einheit */
  const tint = node ? `tint ${unitHue(node.unitNumber)}` : undefined
  /** Podcast ohne Aufnahme: gibt es noch nicht (so lange auch, bis der Index der Audiodatenbank geladen ist) */
  const soon = $derived(data.nodes.some((n) => n.id === id && n.soon))
  /** Podcast: erst nur hören, dann die Fragen; den Text gibt es erst danach (oder bei „Gerade nicht hören“) */
  const pod = node ? node.kind === 'podcast' : route.path === '/podcast'
  /** Gespräch und Podcast: Zeilen als Sprechblasen */
  const chat = node ? node.kind === 'gespraech' || pod : route.path === '/gespraech' || pod
  const kindName = pod ? 'Podcast' : chat ? 'Gespräch' : 'Geschichte'
  const kindIcon = pod ? 'headphones' : chat ? 'chat' : 'book'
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
  /** Rollenspiel: Zeilen der eigenen Rolle mit Antworten zur Wahl, ihre Antworten je Zeile gemischt */
  const choiceLines = chat ? (text?.lines ?? []).filter((l) => !!l.choice) : []
  const choiceDecks = new Map(choiceLines.map((l) => [l.id, choiceDeck(l, rng)]))
  /** je Zeile mit Wahl: Antworten, die nicht passten, und die gewählte, die passt (ihre ID) */
  let turns = $state<Record<string, { wrong: string[]; chosen?: string }>>(Object.fromEntries(choiceLines.map((l) => [l.id, { wrong: [] }])))
  /** eben gewählte Antwort, die nicht passt: ihr Fenster ist offen */
  let missed = $state<ChoiceOption | null>(null)
  /** eben gewählte Antwort, die passt: kurz markiert, dann kommt sie ins Gespräch */
  let landing = $state('')
  /** Höhe des Bereichs unten (mit den Antworten zur Wahl), damit das Gespräch darüber Platz hat */
  let dockHeight = $state(0)
  /** so steht die Zeile im Gespräch: nach der Wahl die gewählte Antwort */
  const shown = (line: TextLine) => shownLine(line, turns[line.id]?.chosen)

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
  /** Ton einer Zeile vorab laden, im Rollenspiel auch den der zweiten passenden Antwort */
  const preloadLine = (line: TextLine) => fittingLines(line).forEach((l) => voiced(l) && preloadSentence(l))
  /**
   * Podcast: Die Zeilen spielen am Stück (playLines), ohne Text. queue: IDs der Zeilen, die gerade gespielt werden;
   * resumeAt: ab dieser Zeile geht es nach einer Pause weiter; heard: einmal bis zum Ende gehört.
   */
  let queue = $state<string[]>([])
  let resumeAt = $state(0)
  let heard = $state(false)
  let pausedByHand = false
  const podPlaying = $derived(pod && audio.playing === `pod:${id}`)
  /** die Zeile, die gerade zu hören ist (Stelle im Text, -1: keine) */
  const nowAt = $derived.by(() => {
    if (!podPlaying || !text) return -1
    const lineId = queue[audio.activeWord]
    return lineId ? text.lines.findIndex((l) => l.id === lineId) : -1
  })
  /** zuletzt gehörte Zeile: Dort geht es nach einer Pause weiter, nach der letzten ist der Podcast ganz gehört */
  let lastAt = -1
  $effect(() => {
    if (nowAt >= 0) lastAt = nowAt
  })
  let wasPlaying = false
  $effect(() => {
    const now = podPlaying
    if (wasPlaying && !now && !pausedByHand && text) {
      if (lastAt >= text.lines.length - 1) heard = true
      resumeAt = lastAt >= text.lines.length - 1 ? 0 : Math.max(lastAt, 0)
    }
    wasPlaying = now
  })
  /** Podcast ab Zeile `from` abspielen (nur Zeilen mit eigener Aufnahme) */
  function listen(from = resumeAt) {
    if (!text) return
    const lines = text.lines.slice(from).filter((l) => !!sentenceAudioUrl(l))
    pausedByHand = false
    lastAt = -1
    queue = lines.map((l) => l.id)
    void playLines(id, lines)
  }
  /** Pause: Beim Weiterhören beginnt die Zeile, die gerade lief, von vorn */
  function pauseListening() {
    if (!podPlaying) return
    pausedByHand = true
    resumeAt = Math.max(nowAt, 0)
    stopAudio()
  }
  const toggleListening = () => (podPlaying ? pauseListening() : listen())
  /** „Noch einmal hören“ (aus einer Frage): zum Hören, von vorn */
  async function listenAgain() {
    resumeAt = 0
    await showText()
    listen(0)
  }

  /** „Gerade nicht hören“ an oder aus (Zahnrad); an hält auch, was gerade spielt */
  function setHearingPaused(paused: boolean) {
    hearing.paused = paused
    if (paused) {
      pausedByHand = true
      if (podPlaying) resumeAt = Math.max(nowAt, 0)
      stopAudio()
    }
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
    chat
      ? {
          hearingPaused: hearing.paused,
          onhearing: setHearingPaused,
          hearingNote: pod ? 'Nur für diesen Podcast: Du liest ihn dann als Text.' : 'Nur für dieses Gespräch.',
        }
      : {},
  )
  /** Gespräch: wen man spielt */
  const roleNote = !(chat && text?.role && text.speakers[text.role])
    ? ''
    : choiceLines.length
      ? `Du spielst ${speaker(text.role)}: Wenn du dran bist, wählst du aus drei Antworten, was du sagst.${choiceLines.some((l) => l.choice?.also?.length) ? ' Manchmal passen zwei.' : ''}`
      : `Du bist ${speaker(text.role)}, deine Zeilen stehen rechts.`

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
      text?.lines.slice(0, 2).forEach(preloadLine)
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
    // Rollenspiel: Hier wählt man erst, was man sagt (unten stehen die Antworten)
    if (line.choice && chat && !turns[line.id]?.chosen) return
    const own = !!line.who && sides.get(line.who) === 'right'
    if (typing || own || still()) return showNext()
    typing = true
    typingTimer = setTimeout(showNext, Math.min(1000, 450 + 60 * line.words.length))
  }

  async function showNext() {
    typing = false
    if (!text || revealed >= text.lines.length) return
    const line = text.lines[revealed]
    const said = shown(line)
    revealed++
    // die neue Nachricht spielt von selbst (wenn sie darf), die übernächste lädt schon
    if (autoplayOn() && voiced(said)) void playSentence(said)
    const after = text.lines[revealed]
    if (after) preloadLine(after)
    await tick()
    // steht unten gleich die Wahl der Antwort, rückt das Gespräch darüber (siehe $effect unten)
    if (choosing) return
    document.getElementById(`line-${line.id}`)?.scrollIntoView({ block: 'nearest', behavior: still() ? 'auto' : 'smooth' })
  }

  /**
   * Rollenspiel: Antwort `o` für die Zeile, bei der das Gespräch wartet. Passt sie, ist sie kurz markiert und gleitet dann
   * als eigene Nachricht ins Gespräch; passt sie nicht, erklärt das Fenster von unten, warum, und man wählt noch einmal.
   */
  function pick(o: ChoiceOption) {
    const line = choosing
    if (!line || landing || missed) return
    const turn = turns[line.id]
    if (turn.wrong.includes(o.key)) return
    answerCue(o.fits)
    if (!o.fits) {
      turn.wrong.push(o.key)
      missed = o
      return
    }
    landing = o.key
    setTimeout(
      () => {
        turn.chosen = o.key
        landing = ''
        void showNext()
      },
      still() ? 0 : 450,
    )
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
    pauseListening()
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
    // Rollenspiel: jede Zeile mit Wahl zählt wie eine Aufgabe, richtig beim ersten Versuch
    const turnsFirst = choiceLines.filter((l) => !turns[l.id].wrong.length).length
    const result = readingResult(firstTry + turnsFirst, tasks.length + choiceLines.length, helped, missedItems)
    try {
      const res = await finishNode(node, result)
      const after = stepAfter(data.steps, node.id)
      finished = {
        title: pod && !hearing.paused ? (res.fresh ? 'Podcast gehört!' : 'Noch einmal gehört!') : res.fresh ? `${kindName} gelesen!` : 'Noch einmal gelesen!',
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

  /** bei einer Aufgabe (nicht mehr nach dem Abschluss: sonst bliebe das Fenster „Richtig!“ über dem Ergebnis stehen) */
  const asking = $derived(!finished && view === 'question' && current >= 0 && current < tasks.length)
  /** Gespräch läuft noch Nachricht für Nachricht ab (erstes Lesen, noch nicht alles da) */
  const playing = $derived(chat && !pod && !!text && !reviewing && current < 0 && revealed < text.lines.length)
  /** Podcast zum Hören statt zum Lesen: ohne Text, bis die Fragen geschafft sind (nicht bei „Gerade nicht hören“) */
  const listening = $derived(pod && !reviewing && !hearing.paused)
  /** Zeilen, die zu sehen sind */
  const visible = $derived(!text ? [] : chat && !pod && !reviewing && current < 0 ? text.lines.slice(0, revealed) : text.lines)
  /** die Nachricht, für die gerade die Tipp-Anzeige steht */
  const upcoming = $derived(typing ? text?.lines[revealed] : undefined)
  /** Rollenspiel: die Zeile der eigenen Rolle, bei der das Gespräch auf die Wahl der Antwort wartet */
  const choosing = $derived.by(() => {
    if (!playing || view !== 'text' || typing || !text) return undefined
    const line = text.lines[revealed]
    return line?.choice && !turns[line.id]?.chosen ? line : undefined
  })
  // Stehen unten die Antworten zur Wahl, rückt das Gespräch ans Ende über sie: erst wenn ihr Platz bekannt ist (dockHeight
  // kommt nach dem Zeichnen), sonst verdeckten sie die Frage des Gegenübers
  $effect(() => {
    if (!choosing || !dockHeight) return
    const frame = requestAnimationFrame(() =>
      window.scrollTo({ top: document.documentElement.scrollHeight, behavior: still() ? 'auto' : 'smooth' }),
    )
    return () => cancelAnimationFrame(frame)
  })
  /** die Aufgabe, bei der man ist, gerade falsch beantwortet (bis zum nächsten Versuch; Reihenfolge: nach dem Wackeln) */
  const wrongNow = $derived.by(() => {
    if (!asking) return false
    const a = answers[current]
    if (a.solved) return false
    return !!(a.wrong.length || a.wrongKeys.length || (tasks[current].type === 'order' && a.missed && (a.shake || !a.picked.length)))
  })
  const share = $derived(
    readingShare(current >= 0, solved, tasks.length, choiceLines.filter((l) => turns[l.id].chosen).length, choiceLines.length),
  )

  function onkeydown(e: KeyboardEvent) {
    if (confirmExit || menuOpen || !text || soon) return
    if (reviewing) {
      // Enter auf einer Zeile toggelt deren Übersetzung; sonst geht es zurück zum Ergebnis
      if (e.key === 'Escape' || (e.key === 'Enter' && !e.repeat && !(e.target instanceof HTMLButtonElement))) {
        e.preventDefault()
        backToResult()
      }
      return
    }
    if (finished) return
    // Rollenspiel: das Fenster zu einer Antwort, die nicht passt, schließt mit Enter (oder Escape)
    if (missed) {
      if (e.key === 'Enter' || e.key === 'Escape') {
        e.preventDefault()
        missed = null
      }
      return
    }
    if (e.key === 'Escape') return close()
    // Podcast: Leertaste hält an und spielt weiter
    if (view === 'text' && listening && e.key === ' ' && !(e.target instanceof HTMLButtonElement)) {
      e.preventDefault()
      return toggleListening()
    }
    // Tasten 1–3 wählen eine Antwort; Enter wartet, bis eine gewählt ist
    if (choosing) {
      const deck = choiceDecks.get(choosing.id) ?? []
      const n = Number(e.key)
      if (Number.isInteger(n) && n >= 1 && n <= deck.length) pick(deck[n - 1])
      if (e.key === 'Enter') e.preventDefault()
      return
    }
    if (e.key === 'Enter' && !e.repeat) {
      // im Text gehört Enter auf einem Wort dem Wort; sonst geht es weiter wie mit dem Knopf unten
      if (view === 'intro' && !(e.target instanceof HTMLButtonElement)) {
        e.preventDefault()
        if (listening) listenAgain()
        else showText()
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

  <div
    class="body"
    class:docked={!!text && !soon && (!finished || reviewing) && !error}
    class:sheet={wrongNow}
    style:padding-bottom={choosing && dockHeight ? `${dockHeight + 16}px` : undefined}
  >
    {#if error}
      <div class="notice">Das Speichern hat nicht geklappt: {error}</div>
    {:else if finished && !reviewing}
      <Done {...finished} onclose={leave} />
    {:else if !node || !text || soon}
      <div class="empty">
        <p>
          {soon
            ? audio.ready
              ? 'Dieser Podcast kommt später: Die Aufnahme fehlt noch.'
              : 'Die Aufnahmen werden geladen …'
            : `${pod ? 'Diesen Podcast' : chat ? 'Dieses Gespräch' : 'Diese Geschichte'} gibt es nicht (mehr).`}
        </p>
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
              In welcher Reihenfolge stehen die Sätze {pod ? 'im Podcast' : chat ? 'im Gespräch' : 'in der Geschichte'}?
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
              Finde die Paare aus {pod ? 'dem Podcast' : chat ? 'dem Gespräch' : 'der Geschichte'}.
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
        <span class="kicker"><Icon name={kindIcon} size={18} />{kindName}</span>
        <h1 id="intro-head">{text.title}</h1>
        <p class="meta">{text.lines.length} {text.lines.length === 1 ? 'Satz' : 'Sätze'} · {tasks.length} {tasks.length === 1 ? taskName : tasksName}</p>
        <p class="scene">{text.scene}</p>
        {#if roleNote}<p class="muted">{roleNote}</p>{/if}
        <ul class="facts">
          {#if listening}
            <li><Icon name="headphones" size={20} /><span>Erst nur hören, ohne Text. Du kannst anhalten und so oft hören, wie du willst.</span></li>
          {:else if !momoReading}
            <li>
              <Icon name="search" size={20} />
              <span>
                Unbekanntes Wort? Tippe darauf, {anyMissing ? 'erst für das Pinyin, dann für die Bedeutung' : 'um die Bedeutung zu sehen'}.
                Höchstens {WORD_HELPS} Bedeutungen, jede zählt als Fehler.
              </span>
            </li>
          {/if}
          <li>
            <Icon name="eye" size={20} /><span>{listening ? 'Den Text mit Übersetzung' : 'Ganze Sätze übersetzt'} siehst du nach den {tasksName}.</span>
          </li>
        </ul>
      </section>
    {:else if listening}
      <!-- Podcast: nur hören. Wer spricht, leuchtet auf; der Balken zeigt die Sätze, der Knopf hält an und spielt weiter -->
      <section class="listen" aria-labelledby="listen-head">
        <h1 id="listen-head">{text.title}</h1>
        <p class="muted listen-hint">
          {current < 0 ? `Hör gut zu. Danach kommen ${tasks.length === 1 ? 'eine Frage' : `${tasks.length} ${tasksName}`}.` : `Hör noch einmal hin, dann zurück zu ${taskName} ${current + 1}.`}
        </p>
        <div class="voices">
          {#each Object.entries(text.speakers) as [key, sp] (key)}
            {@const talking = nowAt >= 0 && text.lines[nowAt].who === key}
            <div class="voice" class:talking>
              <span class="face">{#if isPerson(key)}<Person who={key} size={56} />{:else}<Icon name="chat" size={30} />{/if}</span>
              <span class="voice-name">{sp.de}</span>
            </div>
          {/each}
        </div>
        <button class="play-big" class:on={podPlaying} aria-label={podPlaying ? 'Anhalten' : resumeAt ? 'Weiter hören' : heard ? 'Noch einmal hören' : 'Anhören'} disabled={!audio.ready} onclick={toggleListening}>
          <Icon name={podPlaying ? 'pause' : 'play'} size={40} stroke={2.5} />
        </button>
        <div class="track" aria-hidden="true">
          {#each text.lines as l, i (l.id)}<span class:on={nowAt >= 0 ? i <= nowAt : i < resumeAt} class:now={i === nowAt}></span>{/each}
        </div>
        <p class="small muted" role="status">
          {nowAt >= 0
            ? `Satz ${nowAt + 1} von ${text.lines.length}`
            : resumeAt
              ? `Angehalten bei Satz ${resumeAt + 1} von ${text.lines.length}`
              : heard
                ? 'Ganz gehört. Du kannst noch einmal hören.'
                : `${text.lines.length} Sätze`}
        </p>
        {#if resumeAt && !podPlaying}<button class="btn small-btn" onclick={() => listen(0)}><Icon name="replay" size={18} />Von vorn</button>{/if}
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

      <ol class="lines" class:chat aria-live={chat && !pod && current < 0 && !reviewing ? 'polite' : undefined}>
        {#each visible as row, i (row.id)}
          <!-- line: wie die Zeile dasteht (im Rollenspiel die gewählte Antwort); ID, Seite und Name bleiben die der Zeile -->
          {@const line = shown(row)}
          {@const h = helpOf(row)}
          <!-- turn: jemand anderes spricht als in der Zeile davor (etwas mehr Abstand) -->
          <li
            class="line"
            id="line-{row.id}"
            class:right={!!line.who && sides.get(line.who) === 'right'}
            class:turn={i > 0 && text.lines[i - 1].who !== line.who}
            class:pointed={pointed === row.id}
            in:fly={{ x: !!line.who && sides.get(line.who) === 'right' ? 28 : 0, y: !!line.who && sides.get(line.who) === 'right' ? 0 : 8, duration: 220 }}
          >
            {#if line.who && named.has(row.id)}{@render who(line.who)}{/if}
            <div class="msg">
            <div class="bubble">
              {#if reviewing}
                <button
                  class="line-btn"
                  aria-expanded={h === 'übersetzung'}
                  onclick={() => (help[row.id] = nextLineHelp(h, pinyinMissing(line)))}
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
            {#if row.choice && turns[row.id]?.chosen}
              <!-- Rollenspiel: was außerdem gepasst hätte, klein unter der eigenen Nachricht -->
              {#each otherFitting(row, turns[row.id].chosen!) as alt (alt.id)}
                <div class="also">
                  <span class="also-label">Auch richtig:</span>
                  <SentenceText s={alt} {pinyin} size="sm" tappable={false} />
                  {#if reviewing && h === 'übersetzung'}<span class="also-de">{alt.de}</span>{/if}
                </div>
              {/each}
            {/if}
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
{#if missed}
  <!-- Rollenspiel: die gewählte Antwort passt nicht; das Fenster sagt, was sie heißt und warum, dann wählt man noch einmal -->
  <FeedbackSheet tone="bad" title="Passt hier nicht." label="Noch einmal wählen" onnext={() => (missed = null)}>
    <div class="missed">
      <SentenceText s={{ id: missed.key, ...missed }} {pinyin} size="sm" tappable={false} />
      <p class="fb-text">„{missed.de}“</p>
      <p class="fb-text">{missed.why}</p>
    </div>
  </FeedbackSheet>
{:else if asking && answers[current].solved}
  <FeedbackSheet tone="good" title="Richtig!" label={current + 1 < tasks.length ? 'Weiter' : 'Fertig'} busy={saving} onnext={next} />
{:else if asking && wrongNow}
  <FeedbackSheet tone="bad" title="Nicht ganz.">
    <p class="fb-text">{listening ? 'Hör noch einmal hin und versuch es dann noch einmal.' : 'Schau im Text nach und versuch es noch einmal.'}</p>
    {#snippet actions()}
      {#if listening}
        <button class="btn block to-text" onclick={listenAgain}><Icon name="headphones" size={20} />Noch einmal hören</button>
      {:else}
        <button class="btn block to-text" onclick={showText}><Icon name={kindIcon} size={20} />Zurück zum Text</button>
      {/if}
    {/snippet}
  </FeedbackSheet>
<!-- sonst: Knopf unten im Daumenbereich, ohne Scrollen erreichbar -->
{:else if text && node && !soon && (!finished || reviewing) && !error}
  <div class="dock bottom" class:choice-dock={!!choosing} bind:clientHeight={dockHeight}>
    <div class="dock-inner">
      {#if choosing}
        {@const deck = choiceDecks.get(choosing.id) ?? []}
        {@const turn = turns[choosing.id]}
        <!-- Rollenspiel: drei Antworten zur Wahl, Pinyin nach der Pinyin-Stufe -->
        <div class="choice" role="group" aria-labelledby="choice-head">
          <span class="choice-head" id="choice-head">Was sagst du?</span>
          <!-- beginnt man selbst, erinnert die Szene daran, was man will (sonst steht davor die Frage des Gegenübers) -->
          {#if choosing.id === text.lines[0].id}<p class="choice-scene">{text.scene}</p>{/if}
          {#each deck as o, k (o.key)}
            {@const bad = turn.wrong.includes(o.key)}
            <button
              class="option say"
              class:bad
              class:good={landing === o.key}
              class:picked={landing === o.key}
              class:dim={!!landing && landing !== o.key}
              disabled={bad || !!landing}
              onclick={() => pick(o)}
            >
              {#if !landing}<kbd class="key">{k + 1}</kbd>{/if}
              <SentenceText s={{ id: o.key, ...o }} {pinyin} size="sm" tappable={false} />
              <OptionMark mark={landing === o.key ? 'good' : bad ? 'bad' : null} />
            </button>
          {/each}
        </div>
      {:else if reviewing}
        <button class="btn primary" onclick={backToResult}>Zurück zum Ergebnis <kbd class="key">↵</kbd></button>
      {:else if view === 'intro'}
        <button class="btn primary" onclick={listening ? listenAgain : showText}>{listening ? 'Anhören' : 'Lesen'} <kbd class="key">↵</kbd></button>
      {:else if view === 'text' && playing}
        <!-- im Rollenspiel kein „Alles zeigen“: Es überspränge die eigenen Antworten -->
        {#if !choiceLines.length}<button class="btn" onclick={revealAll}>Alles zeigen</button>{/if}
        <button class="btn primary" onclick={revealNext}>Weiter <kbd class="key">↵</kbd></button>
      {:else if !asking}
        <button class="btn primary" disabled={saving} onclick={toQuestions}>
          {!tasks.length ? 'Fertig' : current < 0 ? `Weiter zu den ${tasksName}` : `Zurück zu ${taskName} ${current + 1}`}
          <kbd class="key">↵</kbd>
        </button>
      {:else if listening}
        <button class="btn to-text" onclick={listenAgain}><Icon name="headphones" size={20} />Noch einmal hören</button>
      {:else}
        <button class="btn to-text" onclick={showText}><Icon name={kindIcon} size={20} />Zurück zum Text</button>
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
  /* Rollenspiel: die Antworten zur Wahl unten, auf festem Grund, damit das Gespräch darüber nicht durchscheint */
  .choice-dock {
    background: var(--bg);
    border-top: 1px solid var(--line);
    padding-top: 10px;
  }
  .choice {
    display: flex;
    flex-direction: column;
    gap: 8px;
  }
  .choice-head {
    font-size: 0.78rem;
    font-weight: 650;
    letter-spacing: 0.03em;
    text-transform: uppercase;
    color: var(--muted);
  }
  .choice-scene {
    margin: -4px 0 2px;
    color: var(--muted);
    font-size: 0.95rem;
    line-height: 1.4;
  }
  .option.say {
    min-height: 56px;
    /* rechts nur Platz für Häkchen oder Kreuz, damit kurze Sätze in eine Zeile passen */
    padding: 8px 28px 8px 12px;
    animation: card-in 0.2s ease-out;
  }
  .option.say :global(.sentence) {
    justify-content: flex-start;
  }
  .option.say.dim {
    opacity: 0.45;
  }
  /* was außerdem gepasst hätte: klein unter der eigenen Nachricht */
  .also {
    max-width: min(80%, 520px);
    display: flex;
    flex-direction: column;
    align-items: flex-end;
    gap: 0;
    padding: 2px 14px 0;
    color: var(--muted);
    font-size: 0.9rem;
  }
  .also :global(.sentence) {
    justify-content: flex-end;
    opacity: 0.85;
  }
  .also-label {
    font-size: 0.75rem;
    font-weight: 650;
  }
  .also-de {
    font-size: 0.85rem;
    text-align: right;
  }
  .missed {
    display: flex;
    flex-direction: column;
    gap: 4px;
    margin-bottom: 4px;
  }
  .missed :global(.sentence) {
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
  /* Podcast: nur hören. Die Sprecher stehen nebeneinander, wer spricht, hebt sich in der Farbe der Einheit ab */
  .listen {
    display: flex;
    flex-direction: column;
    align-items: center;
    gap: 14px;
    padding-top: 6vh;
    text-align: center;
  }
  .listen h1 {
    margin: 0;
    font-size: 1.5rem;
    line-height: 1.2;
    text-wrap: balance;
  }
  .listen p {
    margin: 0;
  }
  .listen-hint {
    max-width: 30ch;
    line-height: 1.45;
  }
  .voices {
    display: flex;
    justify-content: center;
    gap: 28px;
    margin: 10px 0 4px;
  }
  .voice {
    display: flex;
    flex-direction: column;
    align-items: center;
    gap: 6px;
    color: var(--muted);
    font-weight: 600;
    font-size: 0.95rem;
  }
  .face {
    display: grid;
    place-items: center;
    width: 76px;
    height: 76px;
    border-radius: 50%;
    background: var(--surface-2);
    outline: 3px solid transparent;
    outline-offset: 2px;
    transition:
      transform 0.2s ease,
      outline-color 0.2s ease,
      background 0.2s ease;
  }
  .voice.talking {
    color: var(--ink);
  }
  .voice.talking .face {
    background: var(--accent-soft);
    outline-color: var(--accent);
    transform: scale(1.06);
  }
  .play-big {
    display: grid;
    place-items: center;
    width: 84px;
    height: 84px;
    margin-top: 8px;
    border: 0;
    border-radius: 50%;
    background: var(--accent);
    color: var(--accent-ink);
    cursor: pointer;
    box-shadow: 0 6px 18px rgb(0 0 0 / 0.14);
  }
  .play-big:disabled {
    opacity: 0.5;
    cursor: default;
  }
  .play-big:focus-visible {
    outline: 3px solid var(--accent);
    outline-offset: 3px;
  }
  /* das Dreieck sitzt optisch mittig etwas weiter rechts */
  .play-big:not(.on) :global(svg) {
    margin-left: 5px;
  }
  .track {
    display: flex;
    gap: 4px;
    width: min(100%, 320px);
    margin-top: 6px;
  }
  .track span {
    flex: 1;
    height: 6px;
    border-radius: 3px;
    background: var(--surface-2);
    transition: background 0.2s ease;
  }
  .track span.on {
    background: var(--accent);
  }
  .track span.now {
    background: var(--accent);
    opacity: 0.6;
  }
  .small-btn {
    display: inline-flex;
    align-items: center;
    gap: 6px;
    font-size: 0.95rem;
  }
  @media (prefers-reduced-motion: reduce) {
    .face,
    .track span {
      transition: none;
    }
    .voice.talking .face {
      transform: none;
    }
  }
</style>

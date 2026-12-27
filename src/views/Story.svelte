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
  // Tempo vor. Geschichten bleiben ohne Vorlesen ganzer Zeilen (geübt wird das Lesen); nur eine Worthilfe spielt ihr
  // Wort. Pinyin über den Zeichen nach der Pinyin-Stufe wie in den Übungen (lib/pinyin/pinyin-mode.ts, umstellbar über das
  // Zahnrad). Beim Lesen keine Übersetzung ganzer Sätze: Antippen eines Wortes deckt erst sein fehlendes Pinyin auf,
  // dann seine Bedeutung, gesammelt unter dem Text (wordTap).
  // Bedeutungen gibt es je Text nur wenige (wordHelps: drei, ab HSK 3 fünf; Zähler über dem Text); jede zählt als
  // Fehler und bringt ihr Wort als nicht gewusst in die Lernkartei (readingResult), ebenso die Wörter verfehlter Lücken und falsch
  // zugeordneter Paare. Weiter geht es, wenn die Aufgabe gelöst ist; ausgewertet wird der erste Versuch. Die Rückmeldung
  // kommt wie in den Lektionen als Fenster von unten (FeedbackSheet), nach einer falschen Antwort mit „Zurück zum Text“.
  // Am Ende XP wie für ein Training (progress.svelte.ts, finishNode); danach lässt sich der Text mit Übersetzung
  // nachlesen (Antippen einer Zeile: erst fehlendes Pinyin, dann die Übersetzung, nextLineHelp).
  // Podcast (#/podcast?id=…, erst wenn jede Zeile eine Aufnahme hat): Hörtext für zwei Stimmen mit Aufgaben. Statt des
  // Texts steht ein Abspieler: ein Studio mit den Sprechern (um den Kopf, wer spricht, atmet ein Lichthof in seiner Farbe
  // mit dem Pegel seiner Aufnahme, speechLevel und lib/audio/voice-level.ts), darunter eine Zeitleiste mit einem Abschnitt je
  // Satz in der Farbe des Sprechers (der laufende füllt sich, schon gehörte bleiben gefüllt; Antippen spielt ab diesem
  // Satz), Satz zurück, Anhören und Anhalten (Leertaste), Satz vor, die Wahl „Am Stück“ oder „Satz für Satz“ (hält
  // nach jedem Satz an) und daneben das Tempo (1×, 0,9×, 0,75×; die Tonhöhe bleibt, lib/audio/time-stretch.ts). Die Zeilen laufen am Stück mit Pausen wie im Gespräch (playLines); nach dem Anhalten beginnt der Satz, der
  // lief, von vorn. „Anhören“ auf der Startkarte spielt gleich los. Den Text gibt es erst nach den Aufgaben (Nachlesen mit
  // Übersetzung); eine falsche Antwort führt zu „Noch einmal hören“ (von vorn). Mit „Gerade nicht hören“ (nur für diesen
  // Podcast) liest man ihn stattdessen wie ein Gespräch.
  // Aufgaben nur im Gespräch und im Podcast: „Was hörst du?“ spielt eine Zeile (jedes Mal eine andere, hearChoices) und
  // fragt nach ihrer Übersetzung, „Wer sagt das?“ zeigt eine Zeile und die Sprecher mit Kopf zur Wahl. Im Podcast spielt
  // die Lücke ihre Zeile (Hördiktat). Ohne Aufnahme oder bei „Gerade nicht hören“ steht die Zeile in Zeichen da.
  // Die Seite steht fest wie eine Lektion (oben Schließen, Balken, Zahnrad), nur der Inhalt darunter scrollt.
  // Rollenspiel: Hat eine Zeile der eigenen Rolle Antworten zur Wahl (`choice`), hält das Gespräch dort an, und unten
  // stehen drei Antworten („Was sagst du?“, choiceDeck). Eine, die passt, gleitet als eigene Nachricht ins Gespräch und
  // spielt, wenn es für sie eine Aufnahme gibt; passte noch eine, steht sie klein darunter („Auch richtig“). Ist sie
  // ausgesprochen (ohne Ton nach einem Moment), geht das Gespräch von selbst weiter, ohne „Weiter“ (carryOn). Eine, die
  // nicht passt, erklärt das Fenster von unten (Übersetzung und warum), dann wählt man noch einmal. Jede Zeile mit Wahl
  // zählt wie eine Aufgabe (erster Versuch). „Alles zeigen“ gibt es dann nicht.
  import { unfold } from '../lib/disclose'
  import { onDestroy, onMount, tick } from 'svelte'
  import { SNAPPY, enter, leave as leaveMove } from '../lib/motion'
  import Icon from '../components/Icon.svelte'
  import ExitMenu from '../components/ExitMenu.svelte'
  import QuickMenu from '../components/QuickMenu.svelte'
  import RichText from '../components/RichText.svelte'
  import Hanzi from '../components/Hanzi.svelte'
  import Pinyin from '../components/Pinyin.svelte'
  import SentenceText from '../components/SentenceText.svelte'
  import SpeakButton from '../components/SpeakButton.svelte'
  import Done from '../components/lesson/Done.svelte'
  import FeedbackSheet from '../components/FeedbackSheet.svelte'
  import OptionMark from '../components/lesson/OptionMark.svelte'
  import Pairs from '../components/lesson/Pairs.svelte'
  import Person from '../components/momo/Person.svelte'
  import {
    audio,
    playKey,
    playLines,
    playSentence,
    prepareLines,
    preloadSentence,
    sentenceAudioUrl,
    speechLevel,
    stopAudio,
  } from '../lib/audio/audio.svelte'
  import { nextPodcastRate, rateLabel } from '../lib/audio/time-stretch'
  import { app, saveSettings } from '../lib/state.svelte'
  import { follow } from '../lib/audio/voice-level'
  import { unitHue } from '../lib/colors'
  import { course } from '../lib/course.svelte'
  import { answerCue } from '../lib/cues'
  import { haptic } from '../lib/haptics'
  import { autoplayOn, hearing } from '../lib/audio/hearing.svelte'
  import { momoWants, queueMomo } from '../lib/momo/momo.svelte'
  import { isPerson } from '../lib/momo/people'
  import { showsPinyin } from '../lib/pinyin/pinyin-mode'
  import { currentPinyin } from '../lib/pinyin/pinyin-mode.svelte'
  import { levelSummaries, unitJustDone, type UnitDone } from '../lib/progress'
  import { wordItem, type ItemId } from '../lib/memory'
  import { doneLessons, finishNode, progress } from '../lib/progress.svelte'
  import { makeRng, seedFrom, shuffle } from '../lib/rng'
  import { back, route } from '../lib/router.svelte'
  import { streak } from '../lib/streak.svelte'
  import {
    chatSides,
    choiceDeck,
    fittingLines,
    gapChoices,
    hearChoices,
    otherFitting,
    namedLines,
    nextLineHelp,
    orderDeck,
    orderPick,
    readingResult,
    readingShare,
    readsAsFlow,
    shownLine,
    spanOf,
    storyKind,
    textBlocks,
    wordTap,
    type ChoiceOption,
    type LineHelp,
  } from '../lib/story'
  import { wordHelps } from '../lib/text-shape'
  import type { TextLine, TextTask, TextZh } from '../lib/content'
  import { glide } from '../lib/glide'

  const data = course.data!
  const id = route.query.get('id') ?? ''
  const node = data.nodes.find((n) => n.id === id && (n.kind === 'geschichte' || n.kind === 'gespraech' || n.kind === 'podcast'))
  /** in der Farbe ihrer Einheit */
  const tint = node ? `tint ${unitHue(node.unitNumber, node.level)}` : undefined
  /** Podcast: erst nur hören, dann die Fragen; den Text gibt es erst danach (oder bei „Gerade nicht hören“) */
  const pod = node ? node.kind === 'podcast' : route.path === '/podcast'
  /**
   * Podcast, bei dem noch nicht jede Zeile eine Aufnahme hat: Man liest ihn als Text wie bei „Gerade nicht hören“.
   * Solange der Index der Audiodatenbank nicht geladen ist, wartet der Podcast (waiting), damit er nicht erst als Text
   * erscheint und dann zum Hören wird.
   */
  const unvoiced = $derived(data.nodes.some((n) => n.id === id && n.unvoiced))
  const waiting = $derived(pod && !audio.ready)
  /** Podcast zum Hören (mit Aufnahmen und nicht „Gerade nicht hören“) */
  const podByEar = $derived(pod && !unvoiced && !hearing.paused)
  /** Gespräch und Podcast: Zeilen als Sprechblasen */
  const chat = node ? node.kind === 'gespraech' || pod : route.path === '/gespraech' || pod
  const text = node ? data.texts.get(node.id) : undefined
  const kindName = pod ? 'Podcast' : chat ? 'Gespräch' : storyKind(text?.form).name
  const kindIcon = pod ? 'headphones' : chat ? 'chat' : storyKind(text?.form).icon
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
  /**
   * Geschichte mit Absätzen und Alltagstext: Fließtext in Blöcken (Absätze, Überschrift, Unterschrift), die Sätze eines
   * Absatzes stehen hintereinander wie in einem gedruckten Text; sonst steht jede Zeile für sich
   */
  const blocks = text && !chat && readsAsFlow(text) ? textBlocks(text.lines) : null
  // gemischt je Aufgabe: Antworten der Fragen (in den Daten steht die richtige oft vorn), Antworten der Lücken, Zeilen
  // der Reihenfolge
  const rng = makeRng(seedFrom(`${id}:${Date.now()}`))
  const orders = tasks.map((t) => (!t.type || t.type === 'zh' ? shuffle([...t.options.keys()], rng) : []))
  const gaps = tasks.map((t) => (t.type === 'gap' && lineById.has(t.line) ? gapChoices(t, lineById.get(t.line)!, rng) : null))
  const decks = tasks.map((t) => (t.type === 'order' ? orderDeck(t.lines, rng) : []))
  /** Was hörst du?: je Aufgabe die gespielte Zeile und die Zeilen, deren Übersetzungen zur Wahl stehen */
  const hears = tasks.map((t) => (t.type === 'hear' ? hearChoices(t.lines.filter((l) => lineById.has(l)), rng) : null))
  /** die Sprecher (Abspieler, „Wer sagt das?“), links zuerst wie im Gespräch */
  const voices = Object.entries(text?.speakers ?? {})
    .map(([key, sp]) => ({ key, name: sp.de, side: sides.get(key) ?? 'left' }))
    .sort((a, b) => (a.side === b.side ? 0 : a.side === 'left' ? -1 : 1))
  /** Seite eines Sprechers (Farbe in der Zeitleiste, Sprechblase im Studio) */
  const sideOf = (who?: string) => (who ? (sides.get(who) ?? 'left') : 'left')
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
  /** gerade nachgeschlagenes Wort, kurz über dem Knopf gezeigt (die Liste darunter steht außer Sicht) */
  let peek = $state('')
  let peekTimer: ReturnType<typeof setTimeout> | undefined
  /** so steht die Zeile im Gespräch: nach der Wahl die gewählte Antwort */
  const shown = (line: TextLine) => shownLine(line, turns[line.id]?.chosen)

  /**
   * je Aufgabe: falsch gewählte Antworten (Frage: Stelle, Lücke: Wort), angetippte Zeilen der Reihenfolge, beim ersten
   * Versuch verfehlt (Reihenfolge, Paare), Wackeln nach falscher Reihenfolge, gelöst
   */
  let answers = $state(
    // wrongKeys: Lücke Wörter, „Was hörst du?“ Zeilen, „Wer sagt das?“ Sprecher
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
  /** die Seite ist geschlossen: Was noch wartet (carryOn), bleibt stehen */
  let gone = false
  // „Gerade nicht hören“ gilt nur für dieses Gespräch
  onMount(() => {
    hearing.paused = false
  })
  onDestroy(() => {
    gone = true
    clearTimeout(typingTimer)
    clearTimeout(peekTimer)
    stopAudio()
    hearing.paused = false
  })
  /**
   * Tempo im Podcast (lib/audio/time-stretch.ts, Knopf neben „Am Stück“/„Satz für Satz“): gilt für den Abspieler und für
   * die Zeilen, die Aufgaben vorspielen, damit nichts plötzlich schneller klingt. Gespräche spielen normal: Dort steht der
   * Text da, und jede Zeile lässt sich einzeln wiederholen.
   */
  const rate = $derived(pod ? app.settings.podcastRate : 1)
  const say = (s: Parameters<typeof playSentence>[0]) => playSentence(s, rate)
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
  /** Satz für Satz: nach jedem Satz anhalten, der nächste kommt mit dem Knopf */
  let oneByOne = $state(false)
  /** Zeilen, die schon einmal zu hören waren (Zeitleiste) */
  let reached = $state<boolean[]>([])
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
    if (nowAt < 0) return
    lastAt = nowAt
    if (!reached[nowAt]) reached[nowAt] = true
  })
  /** wer gerade spricht (Schlüssel aus speakers) */
  const speakingNow = $derived(nowAt >= 0 ? text?.lines[nowAt].who : undefined)
  /**
   * Stimme um den Kopf: der Pegel der Aufnahme, die gerade läuft, geglättet. `voice` folgt der Stimme schnell (innerer
   * Lichthof), `swell` langsam (äußerer Hof). Bei „Bewegung reduzieren“ bleibt beides still, der Hof steht dann fest.
   */
  let voice = $state(0)
  let swell = $state(0)
  $effect(() => {
    if (!speakingNow || still()) {
      voice = swell = 0
      return
    }
    let raf = 0
    let last = performance.now()
    let v = 0
    let w = 0
    const tick = (t: number) => {
      const dt = Math.min(0.1, (t - last) / 1000)
      last = t
      v = follow(v, speechLevel(), dt)
      w = follow(w, v, dt, 0.18, 0.45)
      voice = Math.round(v * 200) / 200
      swell = Math.round(w * 200) / 200
      raf = requestAnimationFrame(tick)
    }
    raf = requestAnimationFrame(tick)
    return () => cancelAnimationFrame(raf)
  })
  /** wie lange der Satz dauert, der gerade läuft (s): So lange füllt sich sein Abschnitt in der Zeitleiste */
  const nowDur = $derived(podPlaying && audio.lines ? (audio.lines[audio.activeWord] ?? 0) : 0)
  let wasPlaying = false
  $effect(() => {
    const now = podPlaying
    // zu Ende gespielt (nicht angehalten): nach dem letzten Satz ganz gehört, sonst (Satz für Satz) weiter beim nächsten
    if (wasPlaying && !now && !pausedByHand && text && lastAt >= 0) {
      if (lastAt >= text.lines.length - 1) heard = true
      resumeAt = lastAt >= text.lines.length - 1 ? 0 : lastAt + 1
    }
    wasPlaying = now
  })
  /** Podcast ab Zeile `from` abspielen (nur Zeilen mit eigener Aufnahme), Satz für Satz nur diese eine */
  function listen(from = resumeAt) {
    if (!text) return
    const rest = text.lines.slice(from).filter((l) => !!sentenceAudioUrl(l))
    const lines = oneByOne ? rest.slice(0, 1) : rest
    resumeAt = from
    pausedByHand = false
    lastAt = -1
    queue = lines.map((l) => l.id)
    void playLines(id, lines, rate)
  }
  /** Pause: Beim Weiterhören beginnt die Zeile, die gerade lief, von vorn */
  function pauseListening() {
    if (!podPlaying) return
    pausedByHand = true
    resumeAt = Math.max(nowAt, 0)
    stopAudio()
  }
  const toggleListening = () => (podPlaying ? pauseListening() : listen())
  /** der Satz, bei dem der Abspieler steht: der laufende, sonst der, mit dem es weitergeht */
  const atLine = $derived(nowAt >= 0 ? nowAt : resumeAt)
  /** Satz zurück und Satz vor: spielt ab dort */
  const stepBack = () => listen(Math.max(atLine - 1, 0))
  const stepNext = () => text && atLine + 1 < text.lines.length && listen(atLine + 1)
  /** Am Stück oder Satz für Satz; läuft es gerade, gilt die Wahl ab dem nächsten Anhören */
  function setOneByOne(on: boolean) {
    oneByOne = on
  }
  /** Tempo reihum wechseln und merken; läuft es gerade, beginnt der Satz im neuen Tempo von vorn */
  function nextRate() {
    app.settings.podcastRate = nextPodcastRate(app.settings.podcastRate)
    void saveSettings()
    if (podPlaying) listen(Math.max(nowAt, 0))
  }
  /** langsamer gewählt: die Zeilen schon vor dem Anhören dehnen, damit es gleich losgeht */
  $effect(() => {
    if (pod && text && audio.ready && rate !== 1) void prepareLines(text.lines, rate)
  })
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
  const sleep = (ms: number) => new Promise<void>((done) => setTimeout(done, ms))
  const still = () => typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches
  /** Startkarte, Text oder Aufgabe */
  let view = $state<'intro' | 'text' | 'question'>('intro')
  /** die Aufgabe, bei der man ist, auch während man im Text nachschlägt; -1: beim ersten Lesen */
  let current = $state(-1)
  /** Zeilen, die „Wo steht das?“ im Text markiert: die Zeile der Antwort oder der ganze Abschnitt, nach dem gefragt war */
  let pointed = $state<string[]>([])
  const solved = $derived(answers.filter((a) => a.solved).length)
  /** beim Lesen: Wörter mit aufgedecktem Pinyin und Wörter mit aufgedeckter Bedeutung (die Worthilfen) */
  let peeked = $state<string[]>([])
  let helped = $state<string[]>([])
  /** zuletzt ein Wort ohne übrige Worthilfe angetippt: der Hinweis steht unter dem Text */
  let spent = $state(false)
  /** Bedeutung, die unter dem Text kurz aufleuchtet (eben aufgedeckt oder noch einmal angetippt) */
  let flash = $state('')
  let flashTimer: ReturnType<typeof setTimeout> | undefined
  /** Worthilfen je Text, nach der Stufe des Texts (lib/text-shape.ts) */
  const helps = wordHelps(node?.level)
  const helpsLeft = $derived(helps - helped.length)
  let helpPulse = $state(false)
  /** nach den Fragen: den Text mit Übersetzung nachlesen */
  let reviewing = $state(false)
  /** Hilfe je Zeile beim Nachlesen: aufgedecktes Pinyin, dazu die Übersetzung */
  let help = $state<Record<string, LineHelp>>({})
  /** Zeitpunkt der richtigen Antwort: dieselbe Enter-Taste überspringt nicht gleich das „Richtig!“ */
  let solvedAt = 0
  /** Überschrift der Frage, bekommt beim Wechsel den Fokus (Tastatur, Bildschirmleser) */
  let questionHead = $state<HTMLElement | null>(null)
  /** der Inhalt unter der festen Kopfzeile: nur er scrollt */
  let bodyEl = $state<HTMLElement | null>(null)
  const toTop = () => bodyEl?.scrollTo({ top: 0 })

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

  /** Pinyin über den Wörtern nach der Pinyin-Stufe (ab HSK 3 unter „Automatisch“ strenger) */
  const pinyin = $derived(currentPinyin(undefined, node?.level))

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
  /**
   * Fließtext: Steht im Text irgendwo Pinyin (ab HSK 3 nur über neuen Wörtern), hält jeder Satz die Pinyin-Zeile frei,
   * damit alle Zeilen gleich hoch sind und der Absatz nicht holpert
   */
  const flowRow = $derived(!!text && text.lines.some((l) => l.words.some((k) => showsPinyin(pinyin, k))))
  const pinyinMissing = (line: TextLine) => line.words.some((k) => !showsPinyin(pinyin, k))
  const anyMissing = $derived(!!text?.lines.some(pinyinMissing))
  const helpOf = (line: TextLine): LineHelp => help[line.id] ?? 'keine'

  const speaker = (who: string) => text?.speakers[who]?.de ?? who
  /** Zahnrad: im Gespräch mit „Gerade nicht hören“ (nur für dieses Gespräch; nicht im Podcast ohne Aufnahmen) */
  const hearingMenu = $derived(
    chat && !unvoiced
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
    const tap = wordTap(key, showsPinyin(pinyin, key) || peeked.includes(key), helped, helps)
    spent = tap === 'aus'
    if (tap === 'pinyin') peeked.push(key)
    // eine Worthilfe deckt mit der Bedeutung auch den Klang des Wortes auf (nur das Wort, nie die Zeile: geübt wird das
    // Lesen); noch einmal antippen spielt es wieder
    if ((tap === 'bedeutung' || tap === 'wieder') && !hearing.paused) playKey(key)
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
    // die Leseposition bleibt: steht die Liste nicht im Bild (bei langen Texten weit unten), zeigt sich die Bedeutung
    // kurz über dem Knopf, statt dass die Seite ans Textende springt
    const gloss = document.getElementById(`gloss-${helped.indexOf(key)}`)
    if (gloss && inSight(gloss)) return
    peek = key
    clearTimeout(peekTimer)
    peekTimer = setTimeout(() => (peek = ''), 2800)
  }

  /** ganz zu sehen, nicht hinter dem Knopf unten */
  function inSight(el: Element): boolean {
    const r = el.getBoundingClientRect()
    return r.top >= 0 && r.bottom <= window.innerHeight - dockHeight
  }

  /**
   * die Zeile, die zu Aufgabe `i` zu hören ist: bei „Was hörst du?“ die gespielte, im Podcast die Zeile der Lücke
   * (Hördiktat); keine bei „Gerade nicht hören“ oder ohne Aufnahme (dann steht die Zeile in Zeichen da)
   */
  function taskLine(i: number): TextLine | undefined {
    const t = tasks[i]
    if (!t || hearing.paused || unvoiced) return undefined
    const id = t.type === 'hear' ? hears[i]?.line : t.type === 'gap' && pod ? t.line : undefined
    const line = id ? lineById.get(id) : undefined
    return line && voiced(line) ? line : undefined
  }

  /** Frage auf Chinesisch mit eigener Aufnahme (auch in Geschichten): wird vorgelesen, außer bei „Gerade nicht hören“ */
  const zhVoiced = (t: TextTask | undefined): t is TextZh => t?.type === 'zh' && !hearing.paused && !!sentenceAudioUrl(t.q)

  /** Aufgabe `i` (ab 0) zeigen, von oben; ihre Zeile zum Hören spielt gleich (wenn sie darf) */
  async function showQuestion(i: number) {
    current = i
    view = 'question'
    pointed = []
    await tick()
    toTop()
    questionHead?.focus()
    const line = taskLine(i)
    const t = tasks[i]
    if (line && autoplayOn()) void say(line)
    else if (zhVoiced(t) && autoplayOn()) void say(t.q)
  }

  /** zum Text, zum ersten Lesen oder Nachschlagen; ein Gespräch beginnt beim ersten Mal mit seiner ersten Nachricht */
  async function showText() {
    view = 'text'
    await tick()
    toTop()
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
    // erst Platz schaffen, dann erscheint die Nachricht dort, wo jetzt die Tipp-Anzeige steht
    if (!choosing) void tick().then(() => document.querySelector('.typing-line')?.scrollIntoView({ block: 'nearest', behavior: 'smooth' }))
  }

  /** gibt zurück, wann die neue Nachricht zu spielen begonnen hat (falls sie spielt) */
  async function showNext(): Promise<{ sound?: Promise<void> }> {
    typing = false
    if (!text || revealed >= text.lines.length) return {}
    const line = text.lines[revealed]
    const said = shown(line)
    revealed++
    // die neue Nachricht spielt von selbst (wenn sie darf), die übernächste lädt schon
    const sound = autoplayOn() && voiced(said) ? say(said) : undefined
    const after = text.lines[revealed]
    if (after) preloadLine(after)
    await tick()
    // steht unten gleich die Wahl der Antwort, rückt das Gespräch darüber (siehe $effect unten)
    if (!choosing) document.getElementById(`line-${line.id}`)?.scrollIntoView({ block: 'nearest', behavior: still() ? 'auto' : 'smooth' })
    // in ein Objekt verpackt, damit `await showNext()` nicht auf den Ton wartet
    return { sound }
  }

  /**
   * Rollenspiel: Nach einer passenden Antwort geht das Gespräch von selbst weiter, ohne „Weiter“: wenn ihre Aufnahme zu
   * Ende ist, sonst nach einem Moment, in dem man die eigene Nachricht sieht. Hat man inzwischen selbst weitergetippt
   * oder das Gespräch verlassen, bleibt es dabei.
   */
  async function carryOn(said: TextLine, sound?: Promise<void>) {
    const at = revealed
    if (sound) {
      await sound
      const key = `s:${said.id}`
      while (audio.playing === key && !gone) await sleep(100)
    }
    await sleep(sound ? 350 : 900)
    if (gone || typing || revealed !== at || view !== 'text' || !playing) return
    revealNext()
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
      async () => {
        turn.chosen = o.key
        landing = ''
        const { sound } = await showNext()
        void carryOn(shown(line), sound)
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

  /**
   * „Wo steht das?“: zum Text, die Zeile mittig und markiert; bei einer Frage nach einem Abschnitt (`from`) alle seine
   * Zeilen, sein Anfang oben
   */
  async function showLine(lineId: string, from?: string) {
    pointed = from ? spanOf(text?.lines ?? [], from, lineId) : [lineId]
    if (!besideText) view = 'text'
    await tick()
    document.getElementById(`line-${pointed[0]}`)?.scrollIntoView({ block: from ? 'start' : 'center' })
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

  /** Antwort `o` auf die Verständnisfrage (deutsch oder chinesisch), bei der man ist */
  function choose(o: number) {
    const t = tasks[current]
    const a = answers[current]
    if (!t || (t.type && t.type !== 'zh') || a.solved || a.wrong.includes(o)) return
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

  /** Was hörst du? (Zeile `k`) und Wer sagt das? (Sprecher `k`): `right` ist die richtige Antwort */
  function chooseKey(k: string, right: string) {
    const a = answers[current]
    if (a.solved || a.wrongKeys.includes(k)) return
    answerCue(k === right)
    if (k === right) return solve()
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
      finished = {
        title: podByEar ? (res.fresh ? 'Podcast gehört!' : 'Noch einmal gehört!') : res.fresh ? `${kindName} gelesen!` : 'Noch einmal gelesen!',
        xp: res.xp,
        correct: result.correct,
        answered: result.answered,
        streakStarted: !before,
        level: levelSummaries(data.path, progress.lessons, [node.level], data.nodes)[0],
        unit: res.fresh ? (unitJustDone(data.steps, doneLessons(), node.id) ?? undefined) : undefined,
        note: helped.length ? `${helped.length === 1 ? 'Ein Wort' : `${helped.length} Wörter`} nachgeschlagen, ${helped.length === 1 ? 'es kommt' : 'sie kommen'} in die Wiederholung.` : undefined,
        extra: { label: 'Text mit Übersetzung lesen', go: review },
      }
      toTop()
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
    toTop()
  }

  async function backToResult() {
    reviewing = false
    await tick()
    toTop()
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
  const listening = $derived(podByEar && !reviewing)
  /**
   * Querformat (iPad quer, PC): Text links neben der Aufgabe, solange man ihn liest (nicht beim Podcast zum Hören).
   * Gleiche Bedingung wie die Lektion im Querformat (app.css), dazu genug Breite für zwei Lesespalten.
   */
  const WIDE_READING = '(orientation: landscape) and (min-width: 900px) and (min-height: 500px)'
  let wideScreen = $state(typeof matchMedia === 'function' && matchMedia(WIDE_READING).matches)
  $effect(() => {
    if (typeof matchMedia !== 'function') return
    const mq = matchMedia(WIDE_READING)
    const on = () => (wideScreen = mq.matches)
    mq.addEventListener('change', on)
    return () => mq.removeEventListener('change', on)
  })
  const besideText = $derived(wideScreen && asking && !listening && !!text)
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
      bodyEl?.scrollTo({ top: bodyEl.scrollHeight, behavior: still() ? 'auto' : 'smooth' }),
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
  // Nach einer falschen Antwort liegt das Fenster „Nicht ganz.“ unten über der Aufgabe. Stehen die übrigen Antworten
  // darunter (etwa die dritte Person bei „Wer sagt das?“), rückt die Aufgabe so weit hoch, dass man gleich noch einmal
  // wählen kann. Gemessen an der Endlage des Fensters, nicht an seinem Bild während des Kommens
  $effect(() => {
    if (!wrongNow || !bodyEl) return
    // nach jedem weiteren Fehlgriff noch einmal (die nächste Antwort kann tiefer stehen)
    const tried = answers[current]
    void [tried?.wrong.length, tried?.wrongKeys.length]
    const body = bodyEl
    const frame = requestAnimationFrame(() => {
      const sheet = document.querySelector<HTMLElement>('.feedback')
      const open = body.querySelectorAll<HTMLElement>('.option:not(:disabled)')
      const last = open[open.length - 1]
      if (!sheet || !last) return
      const top = window.innerHeight - (parseFloat(getComputedStyle(sheet).bottom) || 0) - sheet.offsetHeight
      const over = last.getBoundingClientRect().bottom + 12 - top
      if (over > 0) body.scrollBy({ top: over, behavior: still() ? 'auto' : 'smooth' })
    })
    return () => cancelAnimationFrame(frame)
  })
  const share = $derived(
    readingShare(current >= 0, solved, tasks.length, choiceLines.filter((l) => turns[l.id].chosen).length, choiceLines.length),
  )

  function onkeydown(e: KeyboardEvent) {
    if (confirmExit || menuOpen || !text || waiting) return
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
      // Enter gehört dem Knopf unten. Nur wer ein Wort mit der Tastatur angesteuert hat (Tab, :focus-visible), öffnet es
      // mit Enter; ein angetipptes Wort behält zwar den Fokus, Enter kostet dann aber keine Worthilfe
      const onWord = e.target instanceof HTMLButtonElement && e.target.matches(':focus-visible')
      if (view === 'intro' && !onWord) {
        e.preventDefault()
        if (listening) listenAgain()
        else showText()
      } else if (view === 'text' && !onWord) {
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
    const h = hears[current]
    if ((!t.type || t.type === 'zh') && n <= orders[current].length) choose(orders[current][n - 1])
    else if (t.type === 'gap' && g && n <= g.options.length) chooseGap(g.options[n - 1])
    else if (t.type === 'order' && n <= decks[current].length) pickLine(decks[current][n - 1])
    else if (t.type === 'hear' && h && n <= h.options.length) chooseKey(h.options[n - 1], h.line)
    else if (t.type === 'who' && n <= voices.length) chooseKey(voices[n - 1].key, lineById.get(t.line)?.who ?? '')
  }
</script>

<svelte:window {onkeydown} />

<svelte:head><title>{text ? `${text.title} – ` : ''}Momozì 2</title></svelte:head>

<div class={tint} style:display="contents">
<div class="story" class:ex-page={wideScreen} class:beside={besideText}>
  <div class="top">
    <ExitMenu
      bind:open={confirmExit}
      label="{kindName} schließen"
      title="{kindName} verlassen?"
      text="Beim nächsten Mal fängst du wieder von vorn an."
      stay="Weiterlesen"
      onclick={close}
      onleave={leave}
    />
    {#if finished}
      <div class="grow"></div>
      {#if reviewing}<QuickMenu bind:open={menuOpen} {...hearingMenu} level={node?.level} />{/if}
    {:else}
      <div class="progress" role="progressbar" aria-label="Fortschritt" aria-valuemin={0} aria-valuemax={100} aria-valuenow={Math.round(100 * share)}>
        <span class="fill-x" style="--p: {100 * share}"></span>
      </div>
      <QuickMenu bind:open={menuOpen} {...hearingMenu} level={node?.level} />
    {/if}
  </div>

  <div
    class="body"
    bind:this={bodyEl}
    class:docked={!!text && !waiting && (!finished || reviewing) && !error}
    class:sheet={wrongNow}
    style:padding-bottom={choosing && dockHeight ? `${dockHeight + 16}px` : undefined}
  >
    {#if error}
      <div class="notice">Das Speichern hat nicht geklappt: {error}</div>
    {:else if finished && !reviewing}
      <Done {...finished} onclose={leave} />
    {:else if node && text && waiting}
      <div class="empty"><p>Die Aufnahmen werden geladen …</p></div>
    {:else if !node || !text}
      <div class="empty">
        <p>{`${pod ? 'Diesen Podcast' : chat ? 'Dieses Gespräch' : 'Diese Geschichte'} gibt es nicht (mehr).`}</p>
        <button class="btn primary" onclick={leave}>Zum Lernpfad</button>
      </div>
    {:else if asking}
      {@const t = tasks[current]}
      {@const a = answers[current]}
      <!-- Querformat: der Text bleibt links stehen, die Aufgabe steht rechts (kein „Zurück zum Text“ nötig) -->
      {#if besideText}<aside class="side-text" aria-label="Text">{@render textBlock()}</aside>{/if}
      {#key current}
        <section class="question" aria-labelledby="question-head">
          <span class="q-label">{taskName} {current + 1} von {tasks.length}{t.type === 'zh' ? ' · Frage auf Chinesisch' : ''}</span>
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
              {@const from = t.from}
              <button class="btn where" onclick={() => showLine(at, from)}><Icon name="search" size={18} />Wo steht das?</button>
            {/if}
            {@render lineNote(t.at, a.solved)}
          {:else if t.type === 'zh'}
            <!-- Frage auf Chinesisch wie in der Prüfung; die Übersetzungen stehen erst nach der richtigen Antwort da -->
            <h2 class="q zh-q" id="question-head" tabindex="-1" bind:this={questionHead}>
              <span class="zh-ask" lang="zh-Hans">问</span>
              <SentenceText s={t.q} {pinyin} size="md" tappable={false} />
              {#if zhVoiced(t)}
                {@const q = t.q}
                <SpeakButton size="md" label="Frage anhören" active={audio.playing === `s:${q.id}`} disabled={!audio.ready} onclick={() => say(q)} />
              {/if}
            </h2>
            {#if a.solved}<p class="muted zh-de">{t.q.de}</p>{/if}
            <div class="options one zh-options">
              {#each orders[current] as o, k (o)}
                {@const s = t.options[o]}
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
                  <span class="zh-opt">
                    <SentenceText {s} {pinyin} size="md" tappable={false} />
                    {#if a.solved}<span class="muted small">{s.de}</span>{/if}
                  </span>
                  <OptionMark mark={a.solved && o === t.answer ? 'good' : a.wrong.includes(o) ? 'bad' : null} />
                </button>
              {/each}
            </div>
            {#if t.at && !a.solved}
              {@const at = t.at}
              {@const from = t.from}
              <button class="btn where" onclick={() => showLine(at, from)}><Icon name="search" size={18} />Wo steht das?</button>
            {/if}
            {@render lineNote(t.at, a.solved)}
          {:else if t.type === 'gap'}
            {@const line = lineById.get(t.line)}
            {@const g = gaps[current]}
            <!-- im Podcast ein Hördiktat: Die Zeile spielt, man wählt, welches Wort man gehört hat -->
            {@const byEar = podByEar && line && voiced(line)}
            <h2 class="q" id="question-head" tabindex="-1" bind:this={questionHead}>{byEar ? 'Hör zu: Welches Wort fehlt?' : 'Welches Wort fehlt?'}</h2>
            {#if line && g}
              <div class="gap-line" class:with-speak={byEar}>
                <SentenceText s={line} {pinyin} size="lg" gap={t.gap} fill={a.solved ? g.right : null} fillState={a.solved ? 'good' : null} />
                {#if byEar}
                  <SpeakButton size="md" label="Satz noch einmal anhören" active={audio.playing === `s:${line.id}`} disabled={!audio.ready} onclick={() => say(line)} />
                {/if}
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
                      {#if showsPinyin(pinyin, g.right) || a.solved}<span class="opt-py"><Pinyin s={w.s} n={w.n} /></span>{/if}
                      <span class="opt-hz" lang="zh-Hans"><Hanzi s={w.s} n={w.n} /></span>
                    {:else}{k}{/if}
                    <OptionMark mark={a.solved && k === g.right ? 'good' : a.wrongKeys.includes(k) ? 'bad' : null} />
                  </button>
                {/each}
              </div>
            {/if}
          {:else if t.type === 'order'}
            <h2 class="q" id="question-head" tabindex="-1" bind:this={questionHead}>
              {podByEar ? 'In welcher Reihenfolge hast du die Sätze gehört?' : `In welcher Reihenfolge stehen die Sätze ${pod ? 'im Podcast' : chat ? 'im Gespräch' : 'in der Geschichte'}?`}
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
          {:else if t.type === 'hear'}
            <!-- Was hörst du?: eine Zeile hören, ihre Übersetzung wählen; ohne Ton steht sie in Zeichen da -->
            {@const h = hears[current]}
            {@const line = h ? lineById.get(h.line) : undefined}
            {@const byEar = !!line && !hearing.paused && !unvoiced && voiced(line)}
            <h2 class="q" id="question-head" tabindex="-1" bind:this={questionHead}>{byEar ? 'Was hörst du?' : 'Was bedeutet der Satz?'}</h2>
            {#if h && line}
              <div class="hear-prompt">
                {#if byEar}
                  <SpeakButton size="lg" label="Noch einmal anhören" active={audio.playing === `s:${line.id}`} disabled={!audio.ready} onclick={() => say(line)} />
                {:else}
                  <SentenceText s={line} {pinyin} size="lg" />
                {/if}
              </div>
              <div class="options one">
                {#each h.options as id, k (id)}
                  <button
                    class="option"
                    class:good={a.solved && id === h.line}
                    class:bad={a.wrongKeys.includes(id)}
                    class:dim={a.solved && id !== h.line && !a.wrongKeys.includes(id)}
                    class:picked={a.solved && id === h.line}
                    disabled={a.solved || a.wrongKeys.includes(id)}
                    onclick={() => chooseKey(id, h.line)}
                  >
                    {#if !a.solved}<kbd class="key">{k + 1}</kbd>{/if}
                    <span>{lineById.get(id)?.de}</span>
                    <OptionMark mark={a.solved && id === h.line ? 'good' : a.wrongKeys.includes(id) ? 'bad' : null} />
                  </button>
                {/each}
              </div>
            {/if}
          {:else if t.type === 'who'}
            <!-- Wer sagt das?: die Zeile in Zeichen (die Stimme verriete den Sprecher), darunter die Sprecher mit Kopf -->
            {@const line = lineById.get(t.line)}
            <h2 class="q" id="question-head" tabindex="-1" bind:this={questionHead}>Wer sagt das?</h2>
            {#if line}
              <div class="who-line">
                <SentenceText s={line} {pinyin} size="lg" />
              </div>
              <div class="who-picks">
                {#each voices as v, k (v.key)}
                  {@const right = v.key === line.who}
                  <button
                    class="option who-pick"
                    class:good={a.solved && right}
                    class:bad={a.wrongKeys.includes(v.key)}
                    class:dim={a.solved && !right && !a.wrongKeys.includes(v.key)}
                    class:picked={a.solved && right}
                    disabled={a.solved || a.wrongKeys.includes(v.key)}
                    onclick={() => chooseKey(v.key, line.who ?? '')}
                  >
                    {#if !a.solved}<kbd class="key">{k + 1}</kbd>{/if}
                    <span class="pick-face">{#if isPerson(v.key)}<Person who={v.key} size={60} />{:else}<Icon name="chat" size={30} />{/if}</span>
                    <span class="pick-name">{v.name}{text.role === v.key ? ' (du)' : ''}</span>
                    <OptionMark mark={a.solved && right ? 'good' : a.wrongKeys.includes(v.key) ? 'bad' : null} />
                  </button>
                {/each}
              </div>
            {/if}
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
          {#if pod && unvoiced}
            <li><Icon name="headphones" size={20} /><span>Die Aufnahmen kommen noch. Bis dahin liest du den Podcast als Text.</span></li>
          {/if}
          {#if listening}
            <li><Icon name="headphones" size={20} /><span>Erst nur hören, ohne Text. Du kannst anhalten und so oft hören, wie du willst.</span></li>
          {:else if !momoReading}
            <li>
              <Icon name="search" size={20} />
              <span>
                Unbekanntes Wort? Tippe darauf, {anyMissing ? 'erst für das Pinyin, dann für die Bedeutung' : 'um die Bedeutung zu sehen'}.
                Höchstens {helps} Bedeutungen, sie kommen danach in die Wiederholung.
              </span>
            </li>
          {/if}
          <li>
            <Icon name="eye" size={20} /><span>{listening ? 'Den Text mit Übersetzung' : 'Ganze Sätze übersetzt'} siehst du nach den {tasksName}.</span>
          </li>
        </ul>
      </section>
    {:else if listening}
      <!-- Podcast: nur hören. Im Studio atmet um den Kopf, wer spricht, ein Lichthof in seiner Farbe mit dem Pegel seiner
           Stimme; die Zeitleiste hat einen Abschnitt je Satz in der Farbe des Sprechers -->
      <section class="listen" aria-labelledby="listen-head">
        <header class="listen-head">
          <span class="kicker"><Icon name="headphones" size={18} />Podcast</span>
          <h1 id="listen-head">{text.title}</h1>
        </header>
        <div class="studio" class:live={podPlaying}>
          <div class="voices">
            {#each voices as v (v.key)}
              {@const talking = speakingNow === v.key}
              <div class="voice {v.side}" class:talking class:quiet={podPlaying && !talking}>
                <span class="face" style:--lvl={talking ? voice : 0} style:--swell={talking ? swell : 0}>
                  {#if isPerson(v.key)}<Person who={v.key} size={58} />{:else}<Icon name="chat" size={30} />{/if}
                </span>
                <span class="voice-name">{v.name}</span>
              </div>
            {/each}
          </div>
          <p class="studio-note">
            {current >= 0
              ? `Hör noch einmal hin, dann zurück zu ${taskName} ${current + 1}.`
              : heard
                ? 'Ganz gehört. Tippe auf einen Abschnitt unten, um einen Satz noch einmal zu hören.'
                : `Hör gut zu. Danach kommen ${tasks.length === 1 ? `eine ${taskName}` : `${tasks.length} ${tasksName}`}.`}
          </p>
        </div>
        <div class="timeline" role="group" aria-label="Sätze">
          {#each text.lines as l, i (l.id)}
            <button
              class="seg {sideOf(l.who)}"
              class:done={reached[i] && i !== nowAt}
              class:now={i === nowAt}
              class:next={nowAt < 0 && i === resumeAt && (resumeAt > 0 || reached[0])}
              aria-label="Ab Satz {i + 1} hören ({speaker(l.who ?? '')})"
              disabled={!audio.ready}
              onclick={() => listen(i)}
            >
              <span class="bar">{#if i === nowAt && nowDur}<i class="fill" style:animation-duration="{nowDur}s"></i>{/if}</span>
            </button>
          {/each}
        </div>
        <p class="small muted where-now" role="status">
          {nowAt >= 0
            ? `Satz ${nowAt + 1} von ${text.lines.length}`
            : resumeAt
              ? `${oneByOne ? 'Weiter mit' : 'Angehalten bei'} Satz ${resumeAt + 1} von ${text.lines.length}`
              : `${text.lines.length} Sätze`}
          {#if resumeAt && !podPlaying}
            · <button class="link-btn" onclick={() => listen(0)}>Von vorn</button>
          {/if}
        </p>
        <div class="controls">
          <button class="icon-btn step" aria-label="Satz zurück" disabled={!audio.ready || (atLine === 0 && !podPlaying)} onclick={stepBack}>
            <Icon name="prev" size={26} />
          </button>
          <button class="play-big" class:on={podPlaying} aria-label={podPlaying ? 'Anhalten' : resumeAt ? 'Weiter hören' : heard ? 'Noch einmal hören' : 'Anhören'} disabled={!audio.ready} onclick={toggleListening}>
            <Icon name={podPlaying ? 'pause' : 'play'} size={36} stroke={2.5} />
          </button>
          <button class="icon-btn step" aria-label="Satz vor" disabled={!audio.ready || atLine + 1 >= text.lines.length} onclick={stepNext}>
            <Icon name="next" size={26} />
          </button>
        </div>
        <div class="mode-row">
          <div class="segmented modes" role="group" {@attach glide} aria-label="Wie du hörst">
            <button aria-pressed={!oneByOne} onclick={() => setOneByOne(false)}>Am Stück</button>
            <button aria-pressed={oneByOne} onclick={() => setOneByOne(true)}>Satz für Satz</button>
          </div>
          <button
            class="rate"
            class:slow={rate !== 1}
            aria-label="Tempo {rate === 1 ? 'normal' : rateLabel(rate)}, antippen zum Wechseln"
            onclick={nextRate}
          >
            {rateLabel(rate)}
          </button>
        </div>
      </section>
    {:else}
      {@render textBlock()}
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
    <p class="fb-text">
      {listening ? 'Hör noch einmal hin und versuch es dann noch einmal.' : besideText ? 'Schau links im Text nach und versuch es noch einmal.' : 'Schau im Text nach und versuch es noch einmal.'}
    </p>
    {#snippet actions()}
      {#if listening}
        <button class="btn block to-text" onclick={listenAgain}><Icon name="headphones" size={20} />Noch einmal hören</button>
      {:else if besideText}
        <!-- der Text steht links daneben: kein Knopf nötig, man wählt gleich noch einmal -->
      {:else}
        <button class="btn block to-text" onclick={showText}><Icon name={kindIcon} size={20} />Zurück zum Text</button>
      {/if}
    {/snippet}
  </FeedbackSheet>
<!-- sonst: Knopf unten im Daumenbereich, ohne Scrollen erreichbar -->
{:else if text && node && !waiting && (!finished || reviewing) && !error}
  <div class="dock bottom" class:choice-dock={!!choosing} bind:clientHeight={dockHeight}>
    {#if peek && view === 'text' && !choosing}
      {@const w = data.words.get(peek)}
      {#key peek}
        {#if w}
          <!-- für Vorlesehilfen steht die Bedeutung schon in der Liste „Nachgeschlagen“ (aria-live) -->
          <div class="peek" aria-hidden="true" in:enter={{ y: 10, scale: 0.96, spring: SNAPPY }} out:leaveMove={{ y: 6 }}>
            <span class="g-zh" lang="zh-Hans">{w.s}</span> <span class="g-py"><Pinyin s={w.s} n={w.n} /></span> <span class="g-de">{w.m}</span>
          </div>
        {/if}
      {/key}
    {/if}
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
              <!-- nach der Wahl nur unsichtbar, nicht weg: sonst bricht die Antwort neu um und springt -->
              <kbd class="key" class:gone={!!landing}>{k + 1}</kbd>
              <SentenceText s={{ id: o.key, ...o }} {pinyin} size="sm" tappable={false} />
              <OptionMark mark={landing === o.key ? 'good' : bad ? 'bad' : null} />
            </button>
          {/each}
        </div>
      {:else if reviewing}
        <button class="btn primary" onclick={backToResult}>Zurück zum Ergebnis <kbd class="key">↵</kbd></button>
      {:else if view === 'intro'}
        <button class="btn primary" onclick={listening ? listenAgain : showText}>{listening ? 'Anhören' : chat && !pod ? 'Gespräch starten' : 'Lesen'} <kbd class="key">↵</kbd></button>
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
      {:else if !besideText}
        <button class="btn to-text" onclick={showText}><Icon name={kindIcon} size={20} />Zurück zum Text</button>
      {/if}
    </div>
  </div>
{/if}

</div>

<!-- Name über der ersten Sprechblase einer Person; die vier festen Figuren (lib/momo/people.ts) mit kleinem Kopf daneben,
     zur Mitte hin. Wie der Name nur einmal je Person, damit die Figuren nicht in den Vordergrund rücken. -->
<!-- der Text: Titel, Zeilen (Worthilfen antippen), Nachgeschlagenes; im Querformat steht er neben der Aufgabe -->
<!-- nach der Antwort: die Anmerkung der Zeile, nach der gefragt war (etwa 三楼 = zweiter Stock), damit man nicht erst
     in der Grammatik nachlesen muss, warum die Antwort so lautet -->
{#snippet lineNote(at: string | undefined, solved: boolean)}
  {@const note = solved && at ? lineById.get(at)?.note : undefined}
  {#if note}<p class="line-note small"><RichText text={note} /></p>{/if}
{/snippet}

{#snippet textBlock()}
{#if text}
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
        Tippe auf {chat ? 'eine Sprechblase' : blocks ? 'einen Satz' : 'eine Zeile'},
        {anyMissing ? 'um das fehlende Pinyin zu sehen, und noch einmal für die Übersetzung.' : 'um die Übersetzung zu sehen.'}
      </p>
    {/if}
  </header>

  {#if blocks}
    {@render flowText(blocks)}
  {:else}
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
        class:pointed={pointed.includes(row.id)}
        in:enter={{ scale: chat ? 0.6 : 1, y: chat ? 4 : 8, opacity: 0, spring: SNAPPY }}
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
              <div class="de" transition:unfold>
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
            onclick={() => say(line)}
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
      <li
        class="line typing-line"
        class:right
        class:turn={revealed > 0 && text.lines[revealed - 1].who !== upcoming.who}
        in:enter={{ scale: 0.4, opacity: 0, spring: SNAPPY }}
      >
        {#if upcoming.who && named.has(upcoming.id)}{@render who(upcoming.who)}{/if}
        <div class="bubble dots" role="img" aria-label="{upcoming.who ? speaker(upcoming.who) : ''} schreibt …">
          <span></span><span></span><span></span>
        </div>
      </li>
    {/if}
  </ol>
  {/if}
  {#if !reviewing && (helped.length || spent)}
    <!-- aufgedeckte Bedeutungen gesammelt unter dem Text, damit die Zeilen beieinander bleiben -->
    <section class="lookup" aria-label="Nachgeschlagen" aria-live="polite">
      <span class="lookup-head" aria-hidden="true">Nachgeschlagen</span>
      {#each helped as k, i (k)}
        {@const w = data.words.get(k)}
        {#if w}
          <p class="gloss" class:flash={flash === k} id="gloss-{i}">
            <span class="g-zh" lang="zh-Hans">{w.s}</span> <span class="g-py"><Pinyin tip s={w.s} n={w.n} /></span> <span class="g-de">{w.m}</span>
          </p>
        {/if}
      {/each}
      {#if spent}<p class="gloss spent">Keine Worthilfe mehr übrig. Nach den {tasksName} kannst du alles nachlesen.</p>{/if}
    </section>
  {/if}
{/if}
{/snippet}

<!-- Fließtext: Absätze, in einem Alltagstext dazu Überschrift und Unterschrift. Jeder Satz bleibt antippbar wie in der
     Zeilenansicht (beim Lesen die Wörter, beim Nachlesen der ganze Satz); seine Übersetzung steht unter dem Absatz. -->
{#snippet flowText(list: ReturnType<typeof textBlocks<TextLine>>)}
  {@const form = text?.form}
  <div class="flow" class:sheet={form === 'aushang'} class:phone={form === 'nachricht'} class:paper={form === 'artikel'}>
    {#if form === 'nachricht' && text?.sender}
      <div class="phone-head">
        <span class="avatar" aria-hidden="true">{[...text.sender.name].slice(-1)[0]}</span>
        <span class="phone-name"><span lang="zh-Hans">{text.sender.name}</span><span class="small muted">{text.sender.de}</span></span>
      </div>
    {/if}
    {#each list as b, bi (b.lines[0].id)}
      {@const opened = reviewing ? b.lines.filter((l) => helpOf(l) === 'übersetzung') : []}
      <div class="block {b.look}" class:first={bi === 0}>
        <!-- Absatz: ein Fließtext; Überschrift und Unterschrift: jede Zeile für sich -->
        {#each b.look === 'para' ? [b.lines] : b.lines.map((l) => [l]) as row (row[0].id)}
        <p class="para-text">
          {#if b.look === 'para' && (!form || form === 'artikel')}<span class="indent" aria-hidden="true"></span>{/if}
          {#each row as line (line.id)}
            {@const h = helpOf(line)}
            <span class="anchor" id="line-{line.id}"></span>
            {#if reviewing}
              <SentenceText
                s={line}
                {pinyin}
                flow
                row={flowRow}
                hi={h === 'übersetzung' || pointed.includes(line.id)}
                reveal={h !== 'keine'}
                size="sm"
                ontap={() => (help[line.id] = nextLineHelp(h, pinyinMissing(line)))}
              />
            {:else}
              <SentenceText
                s={line}
                {pinyin}
                flow
                row={flowRow}
                hi={pointed.includes(line.id)}
                size="sm"
                revealed={placesOf(line, [...peeked, ...helped])}
                marks={placesOf(line, helped)}
                ontap={(_, key) => tapWord(key)}
              />
            {/if}
          {/each}
        </p>
        {/each}
        {#each opened as line (line.id)}
          <div class="de flow-de">
            <p>{line.de}</p>
            {#if line.lit}<p class="small muted">Wörtlich: {line.lit}</p>{/if}
            {#if line.note}<p class="small muted">{line.note}</p>{/if}
          </div>
        {/each}
      </div>
    {/each}
  </div>
{/snippet}

{#snippet who(key: string)}
  <span class="who">{#if chat && isPerson(key)}<Person who={key} size={32} />{/if}{speaker(key)}</span>
{/snippet}

<style>
  /* feste Seite wie eine Lektion: oben Schließen, Balken und Zahnrad, darunter scrollt nur der Inhalt */
  .story {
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
  }
  .body {
    flex: 1;
    min-height: 0;
    position: relative;
    overflow-y: auto;
    overscroll-behavior: contain;
    width: 100%;
    /* Spalte höchstens 680 px breit, seitlich mindestens 20 px frei (Zurück-Geste am Rand) */
    padding: 8px max(20px, calc((100% - 640px) / 2)) calc(48px + var(--safe-bottom));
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
    padding-bottom: calc(210px + var(--safe-bottom));
  }
  .fb-text {
    margin: 0;
  }
  /* Querformat (iPad quer, PC): breitere Fläche; bei den Aufgaben steht der Text links und bleibt beim Scrollen stehen,
     die Aufgabe rechts (besideText) */
  @media (orientation: landscape) and (min-width: 900px) and (min-height: 500px) {
    .top {
      max-width: 1120px;
    }
    .story.beside .body {
      display: grid;
      grid-template-columns: minmax(0, 1.15fr) minmax(320px, 1fr);
      column-gap: 48px;
      align-items: start;
      padding-inline: max(32px, calc((100% - 1120px) / 2 + 32px));
    }
    .side-text {
      position: sticky;
      top: 0;
      max-height: calc(100dvh - var(--safe-top) - 96px);
      overflow-y: auto;
      overscroll-behavior: contain;
      padding: 4px 16px 24px 4px;
      border-right: 1px solid var(--line);
    }
    .story.beside .question {
      padding-top: 20px;
    }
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
    border-top: var(--hair) solid var(--line);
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
  /* Fließtext: Absätze mit Einzug wie in einem gedruckten chinesischen Text, die Sätze laufen in der Zeile weiter */
  .flow {
    display: flex;
    flex-direction: column;
    gap: 18px;
  }
  .para-text {
    margin: 0;
    padding: 0 8px;
    display: flex;
    flex-wrap: wrap;
    align-items: flex-end;
    row-gap: 6px;
    line-height: 1.1;
  }
  .indent {
    width: calc(2 * 1.45rem * 1.25);
  }
  .anchor {
    width: 0;
    align-self: stretch;
    scroll-margin: 24px;
  }
  .flow-de {
    margin-top: 6px;
    padding: 6px 10px;
    border-left: 3px solid var(--accent-soft);
  }
  .block.title .para-text {
    justify-content: center;
  }
  .block.title :global(.hz) {
    font-weight: 700;
  }
  .block.sign .para-text {
    justify-content: flex-end;
  }
  /* Aushang: ein Zettel mit Klebestreifen */
  .flow.sheet {
    position: relative;
    margin: 14px 4px 0;
    padding: 26px 14px 18px;
    background: var(--surface);
    border-radius: 4px;
    box-shadow: var(--shadow-card);
  }
  .flow.sheet::before {
    content: '';
    position: absolute;
    top: -10px;
    left: 50%;
    width: 84px;
    height: 22px;
    transform: translateX(-50%) rotate(-2deg);
    background: color-mix(in srgb, var(--accent) 22%, transparent);
    border-radius: 2px;
  }
  .block.sign {
    display: flex;
    flex-direction: column;
    gap: 4px;
  }
  /* Zeitungsartikel: ein Blatt ohne Klebestreifen, die Schlagzeile groß über einer doppelten Linie, Absätze mit Einzug */
  .flow.paper {
    margin: 6px 2px 0;
    padding: 18px 14px 16px;
    background: var(--surface);
    border-radius: 2px;
    box-shadow: var(--shadow-card);
    gap: 14px;
  }
  .paper .block.title {
    padding-bottom: 10px;
    border-bottom: 3px double var(--line);
  }
  .paper .block.title :global(.sentence) {
    --hz: 1.75rem;
  }
  .paper .block.sign .para-text {
    justify-content: flex-start;
    color: var(--muted);
  }
  /* Nachricht: Kopf mit Absender, jeder Absatz eine Sprechblase von links */
  .flow.phone {
    gap: 8px;
    padding: 12px 10px 16px;
    border-radius: 22px;
    background: var(--surface-2);
  }
  .phone-head {
    display: flex;
    align-items: center;
    gap: 10px;
    padding: 0 4px 8px;
    border-bottom: var(--hair) solid var(--line);
    margin-bottom: 4px;
  }
  .avatar {
    width: 38px;
    height: 38px;
    border-radius: 50%;
    display: grid;
    place-items: center;
    background: var(--accent-soft);
    color: var(--accent);
    font-family: var(--font-zh);
    font-size: 1.2rem;
  }
  .phone-name {
    display: flex;
    flex-direction: column;
    font-weight: 650;
  }
  .phone .block {
    align-self: flex-start;
    max-width: 92%;
    padding: 8px 6px;
    background: var(--surface);
    border-radius: 4px 18px 18px 18px;
    box-shadow: var(--shadow-card);
  }
  /* aufgedeckte Bedeutungen unter dem Text */
  .lookup {
    margin-top: 22px;
    padding-top: 12px;
    border-top: var(--hair) solid var(--line);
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
  /* Bedeutung kurz über dem Knopf, wenn die Liste „Nachgeschlagen“ außer Sicht ist */
  .peek {
    position: absolute;
    left: 50%;
    bottom: calc(100% - 4px);
    translate: -50% 0;
    max-width: min(520px, calc(100% - 32px));
    width: max-content;
    padding: 8px 14px;
    border-radius: 14px;
    background: var(--surface);
    box-shadow: var(--shadow-float);
    font-size: 0.95rem;
    line-height: 1.4;
    pointer-events: none;
  }
  .key.gone {
    visibility: hidden;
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
    /* Blasen wachsen aus ihrer Ecke: links unten, eigene rechts unten */
    transform-origin: 0 100%;
  }
  .chat .line.right {
    transform-origin: 100% 100%;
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
  /* Frage auf Chinesisch: 问 als Schild vor dem Satz, Antworten linksbündig mit Übersetzung darunter */
  .zh-q {
    display: flex;
    align-items: center;
    gap: 10px;
    font-weight: inherit;
  }
  .zh-q :global(.sentence) {
    flex: 1;
    min-width: 0;
    justify-content: flex-start;
  }
  .zh-ask {
    flex: none;
    padding: 2px 8px;
    border-radius: 8px;
    background: var(--accent-soft);
    font-size: 1.1rem;
  }
  .zh-de {
    margin: 0 0 6px;
  }
  .line-note {
    margin: 12px 2px 0;
    color: var(--muted);
    line-height: 1.45;
  }
  /* 三楼 bricht nicht zwischen Zahl und Stockwerk um */
  .line-note :global(.zh-inline) {
    white-space: nowrap;
  }
  .zh-opt {
    min-width: 0;
    flex: 1;
    display: flex;
    flex-direction: column;
    align-items: flex-start;
    gap: 2px;
    text-align: left;
  }
  .zh-opt :global(.sentence) {
    justify-content: flex-start;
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
    border-top: var(--hair) solid var(--line);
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
  /* die Ziffer der Taste steht vor dem Satz statt über seinem Pinyin */
  .option.say kbd.key {
    position: static;
    flex-shrink: 0;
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
  /* Podcast: nur hören. Jeder Sprecher hat eine Farbe: wer links steht, die der Einheit, der andere ein warmes Grau */
  .left {
    --spk: var(--accent);
    --spk-soft: var(--accent-soft);
  }
  .right {
    --spk: var(--trail-on);
    --spk-soft: var(--surface-2);
  }
  .listen {
    display: flex;
    flex-direction: column;
    align-items: center;
    gap: 10px;
    padding-top: 1vh;
    text-align: center;
  }
  .listen p {
    margin: 0;
  }
  .listen-head {
    display: flex;
    flex-direction: column;
    align-items: center;
    gap: 2px;
  }
  .listen h1 {
    margin: 0;
    font-size: 1.4rem;
    line-height: 1.2;
    text-wrap: balance;
  }
  /* Studio: die Sprecher nebeneinander, darunter ein Satz dazu, was als Nächstes kommt */
  .studio {
    width: 100%;
    max-width: 400px;
    padding: 14px 12px 12px;
    border-radius: 24px;
    background: var(--surface);
    border: 1px solid var(--line);
    display: flex;
    flex-direction: column;
    gap: 6px;
  }
  /* Luft über den Köpfen für den Lichthof */
  .voices {
    display: grid;
    grid-template-columns: 1fr 1fr;
    padding-top: 6px;
  }
  .voice {
    display: flex;
    flex-direction: column;
    align-items: center;
    gap: 12px;
    color: var(--muted);
    font-weight: 650;
    font-size: 0.95rem;
    transition: opacity 0.25s ease;
    /* die Lichthöfe liegen hinter dem Kopf, aber vor dem Hintergrund des Studios */
    isolation: isolate;
  }
  .face {
    position: relative;
    display: grid;
    place-items: center;
    width: 72px;
    height: 72px;
    border-radius: 50%;
    background: var(--surface-2);
    outline: 3px solid transparent;
    outline-offset: 2px;
    transition:
      outline-color 0.2s ease,
      background 0.2s ease;
  }
  /*
   * Wer spricht, atmet mit seiner Stimme wie der nächste Knoten im Lernpfad: ein Lichthof in seiner Farbe hinter dem
   * Ring, innen dem Pegel der Aufnahme folgend (--lvl, 0 bis 1), außen ein blasserer, der langsam nachschwillt (--swell)
   */
  .face::before,
  .face::after {
    content: '';
    position: absolute;
    inset: 0;
    z-index: -1;
    border-radius: 50%;
    opacity: 0;
    transition: opacity 0.25s ease;
    pointer-events: none;
  }
  .face::before {
    background: color-mix(in srgb, var(--spk) 30%, transparent);
    transform: scale(calc(1.16 + var(--lvl, 0) * 0.22));
  }
  .face::after {
    background: color-mix(in srgb, var(--spk) 13%, transparent);
    transform: scale(calc(1.2 + var(--swell, 0) * 0.36));
  }
  .voice.talking {
    color: var(--ink);
  }
  /* ohne transform: Er machte den Kopf zu einer eigenen Ebene, und die Lichthöfe lägen auf seinem Hintergrund */
  .voice.talking .face {
    background: var(--spk-soft);
    outline-color: var(--spk);
  }
  .voice.talking .face::before,
  .voice.talking .face::after {
    opacity: 1;
  }
  /* wer gerade nicht spricht, tritt etwas zurück */
  .voice.quiet {
    opacity: 0.5;
  }
  .studio-note {
    min-height: 2.8em;
    display: grid;
    place-items: center;
    color: var(--muted);
    line-height: 1.4;
    font-size: 0.95rem;
    padding: 0 8px;
    text-wrap: balance;
  }
  /* Zeitleiste: ein Abschnitt je Satz in der Farbe des Sprechers; blass, bis er einmal zu hören war */
  .timeline {
    display: flex;
    gap: 3px;
    width: min(100%, 400px);
  }
  .seg {
    flex: 1;
    min-width: 0;
    height: 30px;
    padding: 0;
    border: 0;
    background: transparent;
    display: grid;
    align-items: center;
    cursor: pointer;
    touch-action: manipulation;
  }
  .bar {
    position: relative;
    display: block;
    height: 8px;
    border-radius: 4px;
    overflow: hidden;
  }
  .bar::before {
    content: '';
    position: absolute;
    inset: 0;
    background: var(--spk);
    opacity: 0.2;
    transition: opacity 0.2s ease;
  }
  .seg.done .bar::before {
    opacity: 1;
  }
  /* hier geht es nach dem Anhalten weiter */
  .seg.next .bar {
    box-shadow: 0 0 0 2px var(--bg), 0 0 0 4px var(--spk);
  }
  .fill {
    position: absolute;
    inset: 0 auto 0 0;
    width: 100%;
    background: var(--spk);
    transform-origin: left;
    animation: fill linear both;
  }
  @keyframes fill {
    from {
      transform: scaleX(0);
    }
  }
  .seg:focus-visible {
    outline: 2px solid var(--accent);
    outline-offset: 2px;
    border-radius: 6px;
  }
  .where-now {
    margin-top: -6px !important;
  }
  .link-btn {
    padding: 0;
    border: 0;
    background: none;
    color: var(--link);
    font: inherit;
    font-weight: 650;
    cursor: pointer;
    text-decoration: underline;
    text-underline-offset: 2px;
  }
  .controls {
    display: flex;
    align-items: center;
    justify-content: center;
    gap: 26px;
  }
  .step {
    width: 52px;
    height: 52px;
    border-radius: 50%;
  }
  .step:disabled {
    opacity: 0.3;
    cursor: default;
  }
  .play-big {
    display: grid;
    place-items: center;
    width: 72px;
    height: 72px;
    border: 0;
    border-radius: 50%;
    background: var(--accent);
    color: var(--accent-ink);
    cursor: pointer;
    box-shadow: var(--shadow-float);
    touch-action: manipulation;
    transition: transform var(--dur-release) var(--spring-snappy);
  }
  .play-big:global(.pressed) {
    transform: scale(0.95);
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
    margin-left: 4px;
  }
  .mode-row {
    display: flex;
    gap: 8px;
    width: min(100%, 384px);
  }
  .modes {
    flex: 1;
  }
  .modes button {
    min-height: 38px;
    font-size: 0.92rem;
  }
  /* Tempo: ein Knopf, der reihum wechselt (1×, 0,9×, 0,75×); langsamer gewählt, leuchtet er wie eine gewählte Möglichkeit */
  .rate {
    min-width: 64px;
    padding: 0 10px;
    border: 0;
    border-radius: 14px;
    background: var(--surface-2);
    color: inherit;
    font: inherit;
    font-size: 0.92rem;
    font-weight: 700;
    font-variant-numeric: tabular-nums;
    cursor: pointer;
    touch-action: manipulation;
  }
  .rate.slow {
    background: var(--accent-soft);
    color: var(--accent);
    box-shadow: inset 0 0 0 4px var(--surface-2);
  }
  .rate:focus-visible {
    outline: 2px solid var(--accent);
    outline-offset: 2px;
  }
  /* niedrige Bildschirme: Studio und Knöpfe kleiner, damit alles ohne Scrollen passt */
  @media (max-height: 640px) {
    .listen {
      gap: 8px;
      padding-top: 0;
    }
    .intro {
      padding-top: 3vh;
    }
    .listen .kicker {
      display: none;
    }
    .listen h1 {
      font-size: 1.2rem;
    }
    .studio {
      padding: 10px 10px 8px;
      gap: 4px;
    }
    .voices {
      padding-top: 4px;
    }
    .voice {
      gap: 10px;
    }
    .studio-note {
      font-size: 0.9rem;
    }
    .face {
      width: 58px;
      height: 58px;
    }
    .face :global(.person-head) {
      width: 48px !important;
      height: 48px !important;
    }
    .play-big {
      width: 60px;
      height: 60px;
    }
    .modes button {
      min-height: 32px;
    }
  }
  /* Was hörst du?: großer Lautsprecher über den Übersetzungen */
  .hear-prompt {
    display: flex;
    justify-content: center;
    padding: 4px 0 10px;
  }
  .hear-prompt :global(.sentence) {
    justify-content: center;
  }
  /* Hördiktat: Lautsprecher neben der Zeile mit Lücke */
  .gap-line.with-speak {
    display: flex;
    align-items: center;
    gap: 12px;
  }
  .gap-line.with-speak :global(.sentence) {
    flex: 1;
    min-width: 0;
  }
  /* Wer sagt das?: die Zeile, darunter die Sprecher mit Kopf nebeneinander */
  .who-line {
    padding: 8px 0 6px;
  }
  .who-picks {
    display: grid;
    grid-template-columns: 1fr 1fr;
    gap: 12px;
  }
  .option.who-pick {
    flex-direction: column;
    justify-content: center;
    gap: 6px;
    min-height: 132px;
    text-align: center;
  }
  .pick-face {
    display: grid;
    place-items: center;
    width: 72px;
    height: 72px;
    border-radius: 50%;
    background: var(--surface-2);
  }
  .pick-name {
    font-weight: 650;
  }
  @media (prefers-reduced-motion: reduce) {
    .face,
    .face::before,
    .face::after,
    .voice,
    .bar::before {
      transition: none;
    }
    .fill {
      animation: none;
    }
  }
</style>

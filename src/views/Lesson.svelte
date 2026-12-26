<script lang="ts">
  // Ein Teil einer Lektion (#/lektion?id=…), ein Training (#/lektion?id=h1-tr01: gemischte, etwas längere Runde zu den
  // Lektionen davor), das Training einer ganzen Einheit (#/lektion?einheit=…, empfohlen nach einem nicht bestandenen
  // Abschlusstest; zählt wie eine Wiederholung), die freie Wiederholung (#/wiederholen), eine Runde zu einer
  // Grammatikregel (#/grammatik/ueben?id=…, unter „Üben“ → Grammatik: ihre Sätze aus Bausteinen bauen, lib/grammar.ts;
  // zählt wie eine Wiederholung, ohne Sprechübungen) oder der Einstufungstest vor einem Sprung im Pfad
  // (#/einstufung?ziel=Einheit, lib/path/placement.ts: Fehler kommen nicht noch einmal, keine Sprechübungen, am Ende die
  // Wahl, wohin es geht) oder die Meisterprüfung einer Rolle (#/meistern?einheit=…, lib/path/mastery.ts: freiwillig nach dem
  // Test der Einheit, ohne Pinyin, Momo und Sprechübungen, jede Aufnahme höchstens zweimal, Fehler kommen nicht noch
  // einmal, mit dem vierten ist sie vorbei; vorher und nachher components/lesson/MasteryScreen.svelte) als Vollbild ohne
  // Tab-Leiste.
  // Dran ist der nächste offene Teil der Lektion (oder der aus teil=…, ab 1, wenn er schon offen ist); ist die Lektion
  // mit allen Teilen geschafft, eine gemischte Runde aus der ganzen Lektion.
  // Ablauf: lib/lesson/setup.ts stellt die Übungen zusammen, lib/lesson/session.ts führt durch die Runde
  // (Fehler kommen später noch einmal, der Balken hat ein festes Ziel), lib/progress.svelte.ts speichert am Ende.
  // Wer mittendrin abbricht, verliert nur diese Runde.
  // Sprechübungen (lib/lesson/speak.ts) streut die Seite nach der Planung ein, solange sie nicht pausiert sind. Vorher
  // werden bis zu drei Abfragen zu „Zeichen tippen“ (lib/lesson/typing.ts): gegen Ende von Einheit 1 und in Einheit 2
  // nur Wörter, die schon sitzen, ab Einheit 3 dazu höchstens ein kurzer Satz statt des Satzbaus. Danach kommen bis zu
  // zwei Schreibübungen dazu (lib/lesson/writing.ts, in einem Lektionsteil eine): Wörter der Runde, die man schon einmal
  // geschrieben hat, solange „Zeichen schreiben im Lernpfad“ an ist. Sie zeigen die Abfrage „Schreiben“ aus „Zeichen
  // üben“ (Nochmal oder Gewusst) ohne eigene Rückmeldung; das Ergebnis geht in den Lernstand von „Zeichen üben“. Ab HSK 3
  // kommen ebenso bis zu zwei Lücken dazu (lib/lesson/write-gap.ts, in einem Lektionsteil eine): In einem Satz der Runde
  // fehlt ein Zeichen, das man schon geschrieben hat, und man schreibt es hinein.
  // „Gerade nicht hören“ im Zahnrad (lib/audio/hearing.svelte.ts) gilt nur für diese Runde: Statt jeder Hörübung kommt ihre
  // stille Fassung (withSilent in lib/lesson/plan.ts), auch die, die gerade dasteht, solange sie unbeantwortet ist.
  import { marked, wordSyllables } from '../lib/pinyin/tone-shift'
  import { onDestroy, onMount } from 'svelte'
  import Hanzi from '../components/Hanzi.svelte'
  import Icon from '../components/Icon.svelte'
  import Pinyin from '../components/Pinyin.svelte'
  import { taskIn, taskOut } from '../lib/lesson/task-slide'
  import { EXIT_MS } from '../lib/motion'
  import QuickMenu from '../components/QuickMenu.svelte'
  import ExitMenu from '../components/ExitMenu.svelte'
  import RichText from '../components/RichText.svelte'
  import SentenceText from '../components/SentenceText.svelte'
  import BuildSentence from '../components/lesson/BuildSentence.svelte'
  import ContrastFits from '../components/lesson/ContrastFits.svelte'
  import Done from '../components/lesson/Done.svelte'
  import FeedbackSheet from '../components/FeedbackSheet.svelte'
  import Gap from '../components/lesson/Gap.svelte'
  import GrammarCard from '../components/lesson/GrammarCard.svelte'
  import Pairs from '../components/lesson/Pairs.svelte'
  import MasteryScreen from '../components/lesson/MasteryScreen.svelte'
  import PlacementDone from '../components/lesson/PlacementDone.svelte'
  import SpeakWord from '../components/lesson/SpeakWord.svelte'
  import SpeakButton from '../components/SpeakButton.svelte'
  import TypeWord from '../components/lesson/TypeWord.svelte'
  import Translate from '../components/lesson/Translate.svelte'
  import WordChoice from '../components/lesson/WordChoice.svelte'
  import UsageCompare from '../components/lesson/UsageCompare.svelte'
  import WordIntro from '../components/lesson/WordIntro.svelte'
  import InferWord from '../components/lesson/InferWord.svelte'
  import { inferOption } from '../lib/lesson/infer'
  import { audio, canPlaySentence, hasWordAudio, playKey, playSentence, preloadKeys, preloadSentence, stopAudio } from '../lib/audio/audio.svelte'
  import { unitHue } from '../lib/colors'
  import { course } from '../lib/course.svelte'
  import { insertKind, lessonRange, partCount, trainingLessons, type LessonKind } from '../lib/content'
  import { autoplayOn, hearing } from '../lib/audio/hearing.svelte'
  import { dueOf, isListening, shownExercise, type Exercise } from '../lib/lesson/exercises'
  import { answer, currentEntry, dropPending, isFinished, noteSpoken, progressOf, startSession, type Session, type SessionEntry } from '../lib/lesson/session'
  import { sentenceItem, SPEAK_FORM, wordItem } from '../lib/memory'
  import { learnedContent, learnedUpTo, ruleSources } from '../lib/grammar'
  import { planForGrammar, planForLesson, planForMastery, planForPlacement, planForReview, planForTraining, type LessonRound } from '../lib/lesson/setup'
  import { setListenLimit } from '../lib/audio/listen-limit.svelte'
  import { MASTERY_LISTENS, MASTERY_MAX_ERRORS, MASTERY_TYPING, masteryErrors, masteryFailed } from '../lib/path/mastery'
  import { addSpeaking, speakable } from '../lib/lesson/speak'
  import { typedPinyin } from '../lib/lesson/ime'
  import { addTyping, sentenceTypeable, TYPE_FORMS, typeable, typingStage } from '../lib/lesson/typing'
  import CompleteChar from '../components/lesson/CompleteChar.svelte'
  import BausteinGlyph from '../components/zeichen/BausteinGlyph.svelte'
  import { sameMeaning, shortMeaning } from '../lib/lesson/distractors'
  import { addCompleting, completeTask, COMPLETE_PER_PART, COMPLETE_PER_ROUND, COMPLETE_PER_TEST_PART } from '../lib/zeichen/complete'
  import { seenIn } from '../lib/zeichen/baustein-quiz'
  import { recordBausteinAnswers } from '../lib/zeichen/baustein-weak.svelte'
  import { reachedBausteine } from '../lib/zeichen/reached.svelte'
  import type { BausteinCard } from '../lib/zeichen/bausteine'
  import { addWriting, WRITE_PER_PART, WRITE_PER_ROUND, writeable, writeNeed, writeSchedules, type WriteCardState } from '../lib/lesson/writing'
  import { addGapWriting, GAP_WRITE_MIN_LEVEL, GAP_WRITE_PER_PART, GAP_WRITE_PER_ROUND, gapChar, writtenChars } from '../lib/lesson/write-gap'
  import WriteGap from '../components/lesson/WriteGap.svelte'
  import { lessonHints, type MomoHintId } from '../lib/momo/hints'
  import { momoWord, queueMomo } from '../lib/momo/momo.svelte'
  import { missedWords, showsPinyin, writePromptPinyin, type PinyinShow } from '../lib/pinyin/pinyin-mode'
  import { currentPinyin, isStrict, reviewLevel } from '../lib/pinyin/pinyin-mode.svelte'
  import { placementResult, skippedAnswers, skippedUnits, skippedWords, unitStart, type PlacementResult } from '../lib/path/placement'
  import { levelSummaries, nextLesson, partsDone, stepStates, unitJustDone, type UnitDone } from '../lib/progress'
  import { doneLessons, finishLesson, finishMastery, finishNode, finishPlacement, finishReview, jumpTo, partsDoneOf, progress } from '../lib/progress.svelte'
  import { makeRng, seedFrom, type Rng } from '../lib/rng'
  import { pauseSpeaking, speakingNow } from '../lib/speak.svelte'
  import { back, go, route } from '../lib/router.svelte'
  import { app } from '../lib/state.svelte'
  import { streak } from '../lib/streak.svelte'
  import { preloadStrokes } from '../lib/zeichen/strokes'
  import type { Grade4 } from '../lib/zeichen/scheduler'
  import { hasOwnAudio } from '../lib/zeichen/speech'
  import { wordKey, type Word } from '../lib/types'

  const data = course.data!
  const isReview = route.path === '/wiederholen'
  const isPlacement = route.path === '/einstufung'
  const isGrammar = route.path === '/grammatik/ueben'
  const isMastery = route.path === '/meistern'
  const lessonId = isPlacement || isGrammar || isMastery ? '' : (route.query.get('id') ?? '')
  const index = isReview || isPlacement || isGrammar || isMastery ? -1 : data.path.findIndex((l) => l.id === lessonId)
  const lesson = index >= 0 ? data.path[index] : undefined
  const training = isReview || lesson ? undefined : data.nodes.find((n) => n.id === lessonId && n.kind === 'training')
  /** Training einer ganzen Einheit: ihre neuen Lektionen */
  const unitLessons = isReview || isPlacement || isGrammar || isMastery || lesson || training ? [] : data.path.filter((l) => l.unitId === route.query.get('einheit') && l.kind === 'neu')
  const unitTraining = unitLessons.length
    ? { number: unitLessons[0].unitNumber, level: unitLessons[0].level, title: unitLessons[0].unitTitle }
    : undefined
  /** Lektion oder Training gibt es nicht (mehr), etwa nach einem alten Link */
  const missing = !lesson && !training && !unitTraining && !isReview && !isPlacement && !isGrammar && !isMastery
  /** Lektionen, die das Training übt */
  const trained = training ? trainingLessons(data.steps, training) : unitLessons
  /** Einstufungstest: Einheit, zu der man springen will, und was der Sprung von hier aus überspringt */
  const goalStep = isPlacement ? data.steps.find((s) => s.unitId === route.query.get('ziel')) : undefined
  const goal = goalStep ? { id: goalStep.unitId, number: goalStep.unitNumber, level: goalStep.level, title: goalStep.unitTitle } : undefined
  const skipped = goal ? placementUnits(goal.id) : []
  /** Meisterprüfung: die Einheit, deren Rolle gemeistert werden soll, und ihre Lektionen */
  const masteryStep = isMastery ? data.steps.find((s) => s.unitId === route.query.get('einheit')) : undefined
  const masteryUnit = masteryStep
    ? { id: masteryStep.unitId, number: masteryStep.unitNumber, level: masteryStep.level, title: masteryStep.unitTitle }
    : undefined
  /** Meisterprüfung: Regeln gelesen, es geht los */
  let masteryStarted = $state(false)
  /** Meisterprüfung zu Ende: bestanden oder nicht, Fehler, beantwortete Aufgaben, XP */
  let masteryEnd = $state.raw<{ passed: boolean; errors: number; answered: number; xp: number } | null>(null)
  /** Einstufungstest: aus welcher Einheit jedes abgefragte Wort und jeder Satz stammt */
  let unitOf = new Map<string, string>()
  /** Runde zu einer Grammatikregel: die Regel, wo sie im Pfad erklärt wird, die wievielte Runde in Folge */
  const ruleId = isGrammar ? (route.query.get('id') ?? '') : ''
  const rule = isGrammar ? data.grammar.get(ruleId) : undefined
  const ruleSrc = rule ? ruleSources(data.path).get(ruleId) : undefined
  const ruleRound = Math.max(1, Number(route.query.get('runde')) || 1)
  /** in der Farbe ihrer Einheit (freie Wiederholung: Grundfarbe) */
  const unit: { number: number; level: number } | undefined = lesson
    ? { number: lesson.unitNumber, level: lesson.level }
    : training
      ? { number: training.unitNumber, level: training.level }
      : (goal ?? unitTraining ?? (ruleSrc ? { number: ruleSrc.lesson.unitNumber, level: ruleSrc.lesson.level } : masteryUnit))
  const tint = unit ? `tint ${unitHue(unit.number, unit.level)}` : undefined
  const totalParts = lesson ? partCount(lesson) : 1
  const doneBefore = lesson ? partsDone(progress.lessons.get(lesson.id), totalParts) : 0
  const asked = Number(route.query.get('teil') ?? '') - 1
  const round: LessonRound =
    Number.isInteger(asked) && asked >= 0 && asked < totalParts && asked <= doneBefore ? asked : doneBefore >= totalParts ? 'mix' : doneBefore

  let session = $state.raw<Session | null>(null)
  /** die Übung, die gerade zu sehen ist (bleibt bei der Rückmeldung stehen, während die Runde schon weiterzählt) */
  let shown = $state.raw<SessionEntry | null>(null)
  /** was davon zu sehen ist: bei „Gerade nicht hören“ statt einer Hörübung ihre stille Fassung */
  let current = $state.raw<Exercise | null>(null)
  /** zählt, wenn der Schalter die Übung tauscht, die gerade dasteht (zeichnet sie neu) */
  let swap = $state(0)
  let step = $state(0)
  /** `typed`: beim Zeichen tippen, was getippt wurde (leer bei „Weiß ich nicht“) */
  let feedback = $state<{ correct: boolean; note?: string; explain?: boolean; marks?: number[]; typed?: string } | null>(null)
  /** Sätze, deren wörtliche Übersetzung und Hinweis schon in einer Rückmeldung standen (je Runde einmal) */
  const explained = new Set<string>()
  let feedbackAt = 0
  let finished = $state<{
    title: string
    xp: number
    correct: number
    answered: number
    streakStarted: boolean
    level?: { level: number; xp: number; maxXp: number; done: number; lessons: number }
    parts?: { done: number; total: number }
    unit?: UnitDone
    next?: { label: string; go: () => void }
    extra?: { label: string; go: () => void }
  } | null>(null)
  /** Ende des Einstufungstests: Ergebnis und Wahl, wohin es geht */
  let placed = $state.raw<{ result: PlacementResult; xp: number } | null>(null)
  let confirmExit = $state(false)
  /** Zahnrad-Fenster offen: Tasten gehören ihm */
  let menuOpen = $state(false)
  let saving = $state(false)
  let error = $state('')
  /** Karten „Schreiben“ aus „Zeichen üben“ (Wortschlüssel → Stand), für die Schreibübungen der Runde */
  const writeCards = new Map<string, WriteCardState>()
  /** Wörter, die in dieser Runde schon geschrieben wurden: nur die erste Antwort kann die Karte planen */
  const writtenKeys = new Set<string>()
  /**
   * Lernstand und Abfrage von „Zeichen üben“ erst laden, wenn sie gebraucht werden (Hanzi Writer und die Zeichen-Logik
   * sollen nicht ins Hauptpaket der App)
   */
  const loadSrs = () => import('../lib/zeichen/srs')
  const loadWriteQuiz = () => import('../components/zeichen/WriteQuiz.svelte')

  /** Stelle der nächsten offenen Lektion im Pfad (nach einem Sprung: ab der Einheit, zu der man gesprungen ist) */
  function reached(): number {
    return nextLesson(data.path, doneLessons(), Math.max(0, unitStart(data.path, progress.jump)))
  }

  /**
   * Runde zu einer Grammatikregel: was man im Lernpfad schon hatte; im Testmodus („Alle Lektionen freischalten“) dazu
   * alles bis zur Lektion der Regel, damit sich jede Regel üben lässt
   */
  function ruleLearned() {
    const learned = learnedContent(data.path, partsDoneOf)
    return app.settings.unlockAll && ruleSrc ? learnedUpTo(data.path, ruleSrc.lesson.index, learned) : learned
  }

  /** Was ein Sprung zur Einheit `target` vom nächsten Schritt im Pfad aus überspringt */
  function placementUnits(target: string) {
    const done = doneLessons()
    const states = stepStates(data.steps, done, false, unitStart(data.steps, progress.jump))
    return skippedUnits(data.steps, done, states.indexOf('current'), target)
  }

  async function waitForAudio(ms: number) {
    const until = Date.now() + ms
    while (!audio.ready && Date.now() < until) await new Promise((r) => setTimeout(r, 50))
  }

  onMount(async () => {
    hearing.paused = false
    // Hörübungen nur, wenn die Aussprache geladen ist und automatisch spielen darf (sonst: Bus und Bahn)
    await waitForAudio(4000)
    const check = {
      word: (k: string) => app.settings.autoplay && hasWordAudio(k),
      sentence: (s: Parameters<typeof canPlaySentence>[0]) => app.settings.autoplay && canPlaySentence(s),
    }
    const items = [...progress.items.values()]
    const seed = seedFrom(`${lessonId}:${Date.now()}`)
    const placement = isPlacement ? planForPlacement(data, skipped, check, seed) : undefined
    if (placement) unitOf = placement.unitOf
    const planned = lesson
      ? planForLesson(data, index, items, Date.now(), check, seed, round, round === 'mix' ? learnedContent(data.path, partsDoneOf) : undefined)
      : training || unitTraining
        ? planForTraining(data, trained, check, seed, items)
        : isReview
          ? planForReview(data, reached(), items, Date.now(), check, seed)
          : isGrammar
            ? planForGrammar(data, ruleId, ruleLearned(), check, seed)
            : masteryUnit
              ? planForMastery(data, masteryUnit.id, items, check, seed)
              : (placement?.plan ?? [])
    // Zeichen tippen je nach Stelle im Pfad (typingStage): in HSK 1 erst gegen Ende von Einheit 1, ab Einheit 3 auch ein
    // Satz; maßgeblich ist die Lektion, bei Trainings die letzte geübte, in der freien Wiederholung die nächste offene.
    // Nicht im Einstufungstest und nicht beim Üben einer Grammatikregel. Was zuletzt beim Tippen schwerfiel, zuerst
    const masteryAt = masteryUnit ? data.path.filter((l) => l.unitId === masteryUnit.id).map((l) => l.index) : []
    const at = lesson
      ? index
      : trained.length
        ? Math.max(...trained.map((l) => l.index))
        : isReview
          ? reached()
          : masteryAt.length
            ? Math.max(...masteryAt)
            : -1
    const stage = at >= 0 ? typingStage(data.path, at) : 'none'
    const typeNeed = (k: string) => {
      const weak = progress.items.get(wordItem(k))?.weak
      return Math.max(0, ...TYPE_FORMS.map((f) => weak?.[f] ?? 0))
    }
    const canTypeWord = (k: string) =>
      typeable(data.words.get(k), data.wordLevel.has(k), !!data.names?.has(k), progress.items.get(wordItem(k))?.box)
    const canTypeSentence = (id: string) => {
      const s = data.sentences.get(id)
      return !!s && sentenceTypeable(s.words, canTypeWord, progress.items.get(sentenceItem(s.of ?? s.id))?.box)
    }
    const withTyping =
      stage === 'none'
        ? planned
        : addTyping(planned, canTypeWord, makeRng(seed + 2), isMastery ? MASTERY_TYPING : undefined, typeNeed, stage === 'sentences' ? canTypeSentence : undefined)
    // Zeichen schreiben: Wörter der Runde, die man schon einmal geschrieben hat; nicht im Einstufungstest, nicht beim
    // Üben einer Grammatikregel und nicht, wenn „Zeichen schreiben im Lernpfad“ aus ist. Fälliges zuerst
    if (app.settings.zeichenInPath && !isPlacement && !isGrammar) {
      try {
        const { allCards, retrievability } = await loadSrs()
        const now = new Date()
        for (const c of await allCards()) {
          if (c.type === 'write') writeCards.set(c.wordKey, { due: new Date(c.fsrs.due).getTime(), retrievability: retrievability(c, now) })
        }
      } catch {
        // Lernstand von „Zeichen üben“ nicht lesbar: dann eben ohne Schreiben
      }
    }
    const withWriting = writeCards.size
      ? addWriting(
          withTyping,
          (k) => writeable(writeCards.get(k), !!data.names?.has(k)) && data.words.has(k),
          makeRng(seed + 3),
          lesson ? WRITE_PER_PART : WRITE_PER_ROUND,
          (k) => writeNeed(writeCards.get(k), Date.now()),
        )
      : withTyping
    // Lektion, nach deren HSK-Stufe sich richtet, welche Zeichenübungen dazukommen
    const here = at >= 0 ? data.path[Math.min(at, data.path.length - 1)] : undefined
    // Zeichen in die Lücke schreiben: ab HSK 3, nur Zeichen aus Wörtern, die man schon geschrieben hat (dieselben Karten
    // wie beim Schreiben), Fälliges und Zeichen der eigenen Stufe zuerst; nicht im Einstufungstest, nicht beim Üben einer
    // Grammatikregel, nicht in der Meisterprüfung
    const handChars = writtenChars(
      [...writeCards]
        .filter(([k, c]) => writeable(c, !!data.names?.has(k)) && data.words.has(k))
        .map(([k, c]) => [k, writeNeed(c, Date.now()), data.wordLevel.get(k) === here?.level] as [string, number, boolean]),
    )
    const withGapWriting =
      here && here.level >= GAP_WRITE_MIN_LEVEL && handChars.size && !isPlacement && !isGrammar && !isMastery
        ? addGapWriting(
            withWriting,
            (id) => data.sentences.get(id),
            (c) => handChars.has(c),
            (k) => data.words.has(k) && !data.names?.has(k),
            makeRng(seed + 6),
            lesson ? GAP_WRITE_PER_PART : GAP_WRITE_PER_ROUND,
            (c) => handChars.get(c) ?? 0,
          )
        : withWriting
    // Zeichen ergänzen: ab HSK 2, mit den Bausteinen, bis zu denen man gekommen ist; nicht im Einstufungstest, nicht beim
    // Üben einer Grammatikregel und nicht in der Meisterprüfung (die fragt nur, was die Rolle selbst lehrt)
    const withCompleting =
      here && here.level > 1 && !isPlacement && !isGrammar && !isMastery
        ? addCompleting(withGapWriting, completeTaskFor(reachedBausteine(), makeRng(seed + 4)), makeRng(seed + 5), lesson?.kind === 'wiederholung' ? COMPLETE_PER_TEST_PART : lesson ? COMPLETE_PER_PART : COMPLETE_PER_ROUND)
        : withGapWriting
    // Sprechübungen nur mit Vorlage zum Anhören (auch ohne automatisches Abspielen), nicht im Einstufungstest und nicht
    // beim gezielten Üben einer Grammatikregel; Wörter, die zuletzt beim Nachsprechen schwerfielen, zuerst
    const speakNeed = (k: string) => progress.items.get(wordItem(k))?.weak?.[SPEAK_FORM] ?? 0
    const plan =
      speakingNow() && !isPlacement && !isGrammar && !isMastery
        ? addSpeaking(withCompleting, (k) => speakable(k) && hasWordAudio(k), makeRng(seed + 1), undefined, speakNeed)
        : withCompleting
    // Einstufungstest und Meisterprüfung: Fehler kommen nicht noch einmal, gewertet wird nur der erste Versuch
    session = isPlacement || isMastery ? startSession(plan, 0) : startSession(plan)
    show(currentEntry(session))
    preloadAhead()
  })

  onDestroy(() => {
    stopAudio()
    hearing.paused = false
    setListenLimit(null)
  })

  /** Aufnahme, die eine Hörübung abspielt (wie audio.playing), sonst null */
  function listenTarget(ex: Exercise | null): string | null {
    if (!ex) return null
    if ((ex.kind === 'word-choice' && ex.mode === 'audio-zh') || (ex.kind === 'type' && ex.prompt === 'audio')) return ex.key
    if ((ex.kind === 'translate' || ex.kind === 'build') && ex.prompt === 'audio') return `s:${ex.id}`
    return null
  }

  /** die nächste Übung zeigen; in der Meisterprüfung lässt sich ihre Aufnahme nur MASTERY_LISTENS-mal hören */
  function show(entry: SessionEntry | undefined) {
    shown = entry ?? null
    current = entry ? shownExercise(entry.ex, hearing.paused) : null
    setListenLimit(isMastery ? listenTarget(current) : null, MASTERY_LISTENS)
  }

  /** „Gerade nicht hören“ an oder aus; die Übung, die gerade dasteht, wechselt mit, solange sie unbeantwortet ist */
  function setHearingPaused(paused: boolean) {
    hearing.paused = paused
    if (paused) stopAudio()
    if (!shown || feedback) return
    const ex = shownExercise(shown.ex, paused)
    if (ex === current) return
    current = ex
    swap++
  }

  /** Aussprache der nächsten Übungen vorab laden */
  function preloadAhead() {
    if (!session) return
    for (const { ex } of session.queue.slice(0, 3)) {
      if ('key' in ex) preloadKeys([ex.key])
      // Strichfolge auf der Karte „Neues Wort“: Strichdaten und Hanzi Writer, damit das Zeichen sich gleich schreibt
      if (ex.kind === 'word-intro' || ex.kind === 'write') {
        const w = data.words.get(ex.key)
        if (w) preloadStrokes(w.s)
        void import('hanzi-writer').catch(() => {})
        if (ex.kind === 'write') void loadWriteQuiz().catch(() => {})
      }
      if (ex.kind === 'write-gap') {
        const s = data.sentences.get(ex.id)
        if (s) preloadStrokes(gapChar(s, ex.gap, ex.char))
        void import('hanzi-writer').catch(() => {})
      }
      if (ex.kind === 'pairs') preloadKeys(ex.keys)
      if (ex.kind === 'build' || ex.kind === 'reshape') preloadKeys(ex.tiles)
      // Gegenüberstellungen: alle Sätze zur Wahl, beim Umformen den Ausgangssatz
      for (const id of ex.kind === 'fits' ? ex.options : ex.kind === 'reshape' ? [ex.from] : []) {
        const s = data.sentences.get(id)
        if (s) preloadSentence(s)
      }
      if ('id' in ex && ex.kind !== 'grammar') {
        const s = data.sentences.get(ex.id)
        if (s) preloadSentence(s)
      }
    }
  }

  function next() {
    feedback = null
    if (!session) return
    if (isFinished(session) || (isMastery && masteryFailed(session))) {
      void finish()
      return
    }
    show(currentEntry(session))
    step++
    preloadAhead()
  }

  function seen() {
    if (!session) return
    session = answer(session, true)
    next()
  }

  /** Sprechübung erledigt: `ok`, wenn das Wort zuletzt gelang (sonst „Trotzdem weiter“); still für die Lernkartei */
  function spoken(ok: boolean) {
    if (session && shown?.ex.kind === 'speak') session = noteSpoken(session, shown.ex.key, ok)
    seen()
  }

  /**
   * Schreibübung bewertet (Nochmal oder Gewusst, falsch geschrieben nur „Weiter“ = Nochmal): zählt als Antwort, kommt
   * nach „Nochmal“ später noch einmal und geht in den Lernstand von „Zeichen üben“ (writeSchedules). Keine eigene
   * Rückmeldung: Die Abfrage hat das Wort schon gezeigt.
   */
  function written(grade: Grade4, flawless: boolean) {
    if (!session || !current || current.kind !== 'write') return
    const ex = current
    const w = data.words.get(ex.key)
    const firstTry = !writtenKeys.has(ex.key)
    writtenKeys.add(ex.key)
    const plans = writeSchedules(writeCards.get(ex.key), grade, firstTry, Date.now())
    if (w) void loadSrs().then(({ rateCard }) => rateCard(w, 'write', grade, !plans, flawless)).catch(() => {})
    session = answer(session, grade > 1, [], undefined, ex)
    next()
  }

  /**
   * Sprechübungen für den Rest der Runde streichen; steht gerade eine da, geht es gleich weiter (auch „Ohne Mikrofon
   * weiter“: Die Übung zählt dann nicht, auch nicht als Schwäche)
   */
  function dropSpeaking() {
    if (!session) return
    const speaking = shown?.ex.kind === 'speak'
    session = dropPending(session, (e) => e.kind === 'speak')
    if (speaking) next()
  }

  /** „Ich kann gerade nicht sprechen“: Pause (gilt auch für die nächsten Runden) und weiter */
  function pauseSpeak() {
    pauseSpeaking()
    dropSpeaking()
  }

  function result(correct: boolean, detail: { wrongItems?: string[]; note?: string; marks?: number[]; typed?: string } = {}) {
    if (!session || !shown || !current) return
    const ex = current
    // zur Rückmeldung darf die Lösung wieder klingen
    setListenLimit(null)
    // Zeichen ergänzen: der erste Versuch zählt für die Schwächen bei „Bausteine üben“ (schwache Bausteine kommen dort öfter)
    if (ex.kind === 'complete' && shown.tries === 0) void recordBausteinAnswers([{ part: ex.part, correct }]).catch(() => {})
    session = answer(session, correct, detail.wrongItems ?? [], undefined, ex)
    // Lernsätze werden nicht vorgestellt: wörtliche Übersetzung und Hinweis stehen beim ersten Mal in der Rückmeldung
    const s = 'id' in ex && ex.kind !== 'grammar' ? data.sentences.get(ex.id) : undefined
    const explain = !!s && !!(s.lit || s.note) && !explained.has(s.id)
    if (explain && s) explained.add(s.id)
    feedback = { correct, note: detail.note, explain, marks: detail.marks, typed: detail.typed }
    feedbackAt = performance.now()
    // Lösung anhören: der ganze Satz nach dem Bauen und nach der Lücke, das Wort, wenn es gesucht war
    if (!autoplayOn()) return
    if (ex.kind === 'build' || ex.kind === 'gap' || ex.kind === 'type-sentence' || ex.kind === 'reshape' || ex.kind === 'fits' || ex.kind === 'write-gap') {
      const s = data.sentences.get(ex.id)
      if (s) playSentence(s)
    } else if ((ex.kind === 'word-choice' && ex.mode === 'de-zh') || (ex.kind === 'type' && (ex.prompt === 'de' || !correct))) playKey(ex.key)
  }

  const DONE_TITLE: Record<LessonKind, string> = { neu: 'Lektion geschafft!', wiederholung: 'Test geschafft!', test: 'Abschlusstest geschafft!' }

  async function finish() {
    if (!session || saving) return
    saving = true
    const before = streak.today
    const r = { first: session.first, forms: session.forms, correct: session.correct, answered: session.answered }
    try {
      if (lesson) {
        const res = await finishLesson(lesson, round, r)
        const id = encodeURIComponent(lesson.id)
        finished = {
          title: !res.fresh
            ? round === 'mix' && lesson.kind === 'neu' && totalParts > 1
              ? 'Lektion wiederholt!'
              : 'Noch einmal geübt!'
            : res.complete
              ? DONE_TITLE[lesson.kind]
              : `Teil ${res.done} von ${res.total} geschafft!`,
          xp: res.xp,
          correct: r.correct,
          answered: r.answered,
          streakStarted: !before,
          level: levelSummaries(data.path, progress.lessons, [lesson.level], data.nodes)[0],
          parts: res.total > 1 ? { done: res.done, total: res.total } : undefined,
          unit: res.fresh && res.complete ? (unitJustDone(data.steps, doneLessons(), lesson.id) ?? undefined) : undefined,
          // weiter geht es direkt nur zum nächsten Teil derselben Lektion; ist sie geschafft (die nächste Station wird
          // frei), führt der Weg zurück in den Lernpfad, wo sich der Knoten schließt und Momo weiterhüpft
          next: !res.complete
            ? { label: `Teil ${res.done + 1} starten`, go: () => go(`/lektion?id=${id}&teil=${res.done + 1}`, { replace: true }) }
            : undefined,
        }
      } else if (training) {
        const res = await finishNode(training, r)
        finished = {
          title: res.fresh ? 'Training geschafft!' : 'Noch einmal geübt!',
          xp: res.xp,
          correct: r.correct,
          answered: r.answered,
          streakStarted: !before,
          level: levelSummaries(data.path, progress.lessons, [training.level], data.nodes)[0],
          unit: res.fresh ? (unitJustDone(data.steps, doneLessons(), training.id) ?? undefined) : undefined,
        }
      } else if (masteryUnit) {
        const passed = isFinished(session) && !masteryFailed(session)
        const res = await finishMastery(masteryUnit.id, r, passed)
        masteryEnd = { passed, errors: masteryErrors(session), answered: session.answered, xp: res.xp }
      } else if (isPlacement) {
        const res = await finishPlacement(r)
        placed = { result: placementResult(r.first, unitOf, skipped), xp: res.xp }
      } else if (isGrammar) {
        const res = await finishReview(r)
        finished = {
          title: rule && insertKind(rule.title).label !== 'Grammatik' ? 'Gut geübt!' : 'Regel geübt!',
          xp: res.xp,
          correct: r.correct,
          answered: r.answered,
          streakStarted: !before,
          // jede Runde eine andere Auswahl und Reihenfolge; die Adresse ändert sich, damit die Seite neu beginnt
          extra: {
            label: 'Noch eine Runde',
            go: () => go(`/grammatik/ueben?id=${encodeURIComponent(ruleId)}&runde=${ruleRound + 1}`, { replace: true }),
          },
        }
      } else if (unitTraining) {
        const res = await finishReview(r)
        finished = { title: 'Training geschafft!', xp: res.xp, correct: r.correct, answered: r.answered, streakStarted: !before }
      } else {
        const res = await finishReview(r)
        finished = { title: 'Wiederholung geschafft!', xp: res.xp, correct: r.correct, answered: r.answered, streakStarted: !before }
      }
    } catch (e) {
      error = e instanceof Error ? e.message : String(e)
    } finally {
      saving = false
    }
  }

  function close() {
    if (finished || placed || masteryEnd || !session || session.done === 0) leave()
    else confirmExit = true
  }

  /** Einstufungstest: zur Einheit `unitId` springen (Antworten zum Übersprungenen in die Lernkartei) oder bleiben */
  async function choose(unitId: string | null) {
    if (!session || saving) return
    saving = true
    try {
      if (unitId) await jumpTo(unitId, skippedAnswers(session.first, unitOf, skipped, unitId), skippedWords(skipped, unitId))
      leave()
    } catch (e) {
      error = e instanceof Error ? e.message : String(e)
    } finally {
      saving = false
    }
  }

  /** Einstufungstest nicht bestanden: Einheit, ab der man lernen sollte, und ob man dort schon ist */
  const suggested = $derived(placed?.result.suggest ? skipped.find((u) => u.id === placed?.result.suggest) : undefined)
  const suggestedHere = $derived(
    !!suggested && unitStart(data.steps, suggested.id) <= stepStates(data.steps, doneLessons(), false, unitStart(data.steps, progress.jump)).indexOf('current'),
  )

  function leave() {
    stopAudio()
    back('/')
  }

  /** „Verlassen“ in der Rückfrage: erst geht die Rückfrage, dann die Lektion */
  function leaveAsked() {
    stopAudio()
    setTimeout(leave, EXIT_MS)
  }

  function onkeydown(e: KeyboardEvent) {
    if (confirmExit || menuOpen || (isMastery && (!masteryStarted || masteryEnd))) return
    if (e.key === 'Escape') close()
    // kurz warten, damit dieselbe Enter-Taste nicht gleich die Rückmeldung überspringt
    // bei „Auch richtig“ etwas länger, damit ein schnelles zweites Enter den Hinweis nicht überspringt
    else if (feedback && e.key === 'Enter' && !e.repeat && performance.now() - feedbackAt > (feedback.note ? 700 : 150)) {
      e.preventDefault()
      next()
    }
  }

  /**
   * HSK-Stufe des Inhalts für die Pinyin-Stufe: Ab HSK 3 greift „Automatisch“ strenger. Die freie Wiederholung mischt
   * alles und folgt der Stufe, die man begonnen hat.
   */
  const contentLevel =
    lesson?.level ?? training?.level ?? unitLessons[0]?.level ?? goal?.level ?? ruleSrc?.lesson.level ?? (isReview ? reviewLevel() : undefined)
  /**
   * Pinyin in den Übungen nach der Pinyin-Stufe (lib/pinyin/pinyin-mode.ts); ein Wort, das in dieser Runde falsch war, zeigt es
   * gleich wieder. Grammatikkarten erklären Neues und zeigen es bis HSK 2 außer bei „Aus“ überall; ab HSK 3 folgen sie
   * unter „Automatisch“ derselben Regel wie die Übungen.
   */
  const pinyin = $derived(isMastery ? false : currentPinyin(missedWords(session?.first ?? {}), contentLevel))
  /**
   * Hier gibt es nichts zu üben: Lektion, Einheit, Regel oder Rolle gibt es nicht (mehr), oder die Runde ist leer. Dann
   * ohne Fortschrittsbalken (eine leere Runde zählt als ganz geschafft) und ohne Zahnrad.
   */
  const unavailable = $derived(
    missing || (isMastery && !masteryUnit) || (isPlacement && !goal) || (isGrammar && !ruleSrc) || (!!session && !shown && !finished && !placed && !masteryEnd),
  )
  const explainPinyin = $derived<PinyinShow>(app.settings.pinyin === 'automatisch' && isStrict(contentLevel) ? pinyin : app.settings.pinyin !== 'aus')
  const title = missing
    ? 'Lektion nicht gefunden'
    : lesson
      ? `${lesson.kind === 'neu' ? `Lektion ${lesson.number}: ` : ''}${lesson.title}${totalParts > 1 ? (round === 'mix' ? ' · Wiederholung' : ` · Teil ${round + 1} von ${totalParts}`) : ''}`
      : training
        ? `Training: ${lessonRange(trained) || 'gemischt'}`
        : unitTraining
          ? `Training: Einheit ${unitTraining.number} · ${unitTraining.title}`
          : isPlacement
            ? 'Einstufungstest'
            : masteryUnit
              ? `Meisterprüfung: Einheit ${masteryUnit.number} · ${masteryUnit.title}`
              : isGrammar
                ? `${rule ? insertKind(rule.title).label : 'Grammatik'} üben${rule ? `: ${insertKind(rule.title).title}` : ''}`
                : 'Wiederholen'

  /**
   * Momo erklärt Neues, wenn es zum ersten Mal drankommt (lib/momo/hints.ts): die erste Grammatikkarte, Lena, die erste
   * Sprechübung, das erste fehlende Pinyin. Jeder Hinweis kommt bei seinem ersten Anlass, wenn die Übung erscheint, in
   * einer Runde also auch mehrere nacheinander, jeder höchstens einmal (`momoInRound`); nicht im Einstufungstest. Bei Lena
   * bleibt ihre Karte scharf.
   */
  const momoInRound = new Set<MomoHintId>()
  $effect(() => {
    const ex = current
    if (!ex || feedback || finished || placed || isPlacement || isMastery) return
    const ids = lessonHints(
      ex,
      {
        culture: (id) => insertKind(data.grammar.get(id)?.title ?? '').label === 'Kultur',
        contrast: (id) => !!data.grammar.get(id)?.contrast,
        lenaWord: momoWord('lena'),
        pinyinMissing: (keys) => app.settings.pinyin === 'automatisch' && keys.some((k) => !showsPinyin(pinyin, k)),
        strict: isStrict(contentLevel),
        sentenceWords: (id) => data.sentences.get(id)?.words,
        ios: /iP(hone|ad|od)/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1),
        toneShift: (k) => {
          const w = data.words.get(k)
          return !!w?.n && wordSyllables(w.s, w.n).some(marked)
        },
      },
      momoInRound,
    )
    return queueMomo(ids, {
      spot: (id) => (id === 'lena' ? document.querySelector('.card-in .prompt') : null),
      onshow: (id) => momoInRound.add(id),
    })
  })

  const asWord = (ex: Exercise) => (ex.kind === 'word-choice' || ex.kind === 'type' ? data.words.get(ex.key) : undefined)
  /** Wörter der HSK-Listen nach ihren Zeichen (niedrigste Stufe zuerst), für „Zeichen ergänzen“ */
  let bySimplified: Map<string, string> | undefined
  function wordWith(s: string): string | undefined {
    if (!bySimplified) {
      bySimplified = new Map()
      for (const k of data.wordLevel.keys()) {
        const x = data.words.get(k)
        if (x && !bySimplified.has(x.s)) bySimplified.set(x.s, k)
      }
    }
    return bySimplified.get(s)
  }

  /**
   * Aufgaben „Zeichen ergänzen“ zu einem Wort (lib/zeichen/complete.ts): mit den erreichten Bausteinen; ein falscher
   * Baustein darf kein Wort gleicher Bedeutung ergeben (他们 → 她们)
   */
  function completeTaskFor(reached: readonly BausteinCard[], rng: Rng) {
    const cards = reached.map((c) => ({ part: c.part, de: c.de, seen: seenIn(c) }))
    return (key: string) => {
      const w = data.words.get(key)
      if (!w || data.names?.has(key)) return undefined
      const clash = (at: number, ch: string) => {
        const other = wordWith([...w.s].map((c, i) => (i === at ? ch : c)).join(''))
        const o = other ? data.words.get(other) : undefined
        return !!o && sameMeaning(o, w)
      }
      return completeTask(key, w.s, data.complete, cards, rng, wordWith, clash)
    }
  }

  /** Zeichen tippen, Rückmeldung: das getippte Wort aus den HSK-Listen (niedrigste Stufe zuerst), sonst nichts */
  function typedWord(text: string): Word | undefined {
    for (const k of data.wordLevel.keys()) {
      const x = data.words.get(k)
      if (x?.s === text) return x
    }
    return undefined
  }
  const asSentence = (ex: Exercise) =>
    ex.kind === 'build' ||
    ex.kind === 'translate' ||
    ex.kind === 'gap' ||
    ex.kind === 'type-sentence' ||
    ex.kind === 'reshape' ||
    ex.kind === 'fits' ||
    ex.kind === 'write-gap'
      ? data.sentences.get(ex.id)
      : undefined
</script>

<svelte:window {onkeydown} />

<svelte:head><title>{title} – Momozì 2</title></svelte:head>

<div class={tint} style:display="contents">
<div class="lesson ex-page">
  <div class="top">
    <ExitMenu
      bind:open={confirmExit}
      label={training || unitTraining
        ? 'Training schließen'
        : isReview
          ? 'Wiederholung schließen'
          : isPlacement
            ? 'Einstufungstest schließen'
            : isMastery
              ? 'Meisterprüfung schließen'
            : isGrammar
              ? 'Übung schließen'
              : 'Lektion schließen'}
      title={training || unitTraining
        ? 'Training verlassen?'
        : isReview
          ? 'Wiederholung verlassen?'
          : isPlacement
            ? 'Test abbrechen?'
            : isGrammar
              ? 'Übung verlassen?'
              : 'Lektion verlassen?'}
      text={isPlacement
        ? 'Der Test wird nicht gewertet, und du bleibst im Lernpfad, wo du bist.'
        : lesson && totalParts > 1
          ? 'Dein Fortschritt in dieser Runde geht verloren. Bereits geschaffte Teile bleiben erhalten.'
          : 'Dein Fortschritt in dieser Runde geht verloren. Was du vorher geschafft hast, bleibt erhalten.'}
      stay={isPlacement ? 'Test fortsetzen' : 'Weiterlernen'}
      onclick={close}
      onleave={leaveAsked}
    />
    {#if finished || placed || masteryEnd || (isMastery && !masteryStarted) || unavailable}
      <div class="grow"></div>
    {:else}
      <div
        class="progress"
        role="progressbar"
        aria-label="Fortschritt"
        aria-valuemin={0}
        aria-valuemax={100}
        aria-valuenow={Math.round(100 * (session ? progressOf(session) : 0))}
      >
        <span class="fill-x" style="--p: {100 * (session ? progressOf(session) : 0)}"></span>
      </div>
      {#if isMastery && session}
        <!-- erlaubte Fehler: ein Punkt je Fehler, der vierte beendet die Prüfung -->
        {@const errs = masteryErrors(session)}
        <span class="errors" role="img" aria-label="{errs} von {MASTERY_MAX_ERRORS} erlaubten Fehlern">
          {#each { length: MASTERY_MAX_ERRORS } as _, i (i)}<i class:on={i < errs}></i>{/each}
        </span>
      {/if}
      <QuickMenu
        bind:open={menuOpen}
        hearingPaused={hearing.paused}
        onhearing={isMastery ? undefined : setHearingPaused}
        fixedPinyin={isMastery ? false : undefined}
        level={contentLevel}
      />
    {/if}
  </div>

  <div class="body">
    {#if error}
      <div class="notice">Das Speichern hat nicht geklappt: {error}</div>
    {:else if finished}
      <Done {...finished} onclose={leave} />
    {:else if isMastery && !masteryUnit}
      <div class="empty">
        <p>Diese Rolle gibt es nicht (mehr).</p>
        <button class="btn primary" onclick={leave}>Zum Lernpfad</button>
      </div>
    {:else if masteryUnit && (masteryEnd || !masteryStarted)}
      <MasteryScreen
        phase={masteryEnd ? (masteryEnd.passed ? 'passed' : 'failed') : 'start'}
        unit={masteryUnit}
        tasks={session?.total ?? 0}
        answered={masteryEnd?.answered}
        errors={masteryEnd?.errors}
        xp={masteryEnd?.xp}
        busy={saving || !session}
        onstart={() => (masteryStarted = true)}
        onagain={() => go(`/meistern?einheit=${encodeURIComponent(masteryUnit.id)}&runde=${Date.now()}`, { replace: true })}
        onclose={leave}
      />
    {:else if placed && goal}
      <PlacementDone
        result={placed.result}
        target={goal}
        suggest={suggested}
        here={suggestedHere}
        xp={placed.xp}
        busy={saving}
        onchoose={(u) => void choose(u)}
      />
    {:else if isPlacement && !goal}
      <div class="empty">
        <p>Diese Einheit gibt es nicht (mehr).</p>
        <button class="btn primary" onclick={leave}>Zum Lernpfad</button>
      </div>
    {:else if isGrammar && !ruleSrc}
      <div class="empty">
        <p>Diese Regel gibt es nicht (mehr).</p>
        <button class="btn primary" onclick={leave}>Zurück</button>
      </div>
    {:else if missing}
      <div class="empty">
        <p>Diese Lektion gibt es nicht (mehr).</p>
        <button class="btn primary" onclick={leave}>Zum Lernpfad</button>
      </div>
    {:else if !session}
      <p class="muted center loading">
        {training || unitTraining ? 'Training' : isPlacement ? 'Einstufungstest' : isGrammar ? 'Übung' : isMastery ? 'Meisterprüfung' : 'Lektion'} wird vorbereitet …
      </p>
    {:else if !shown || !current}
      <div class="empty">
        <p>
          {isReview
            ? 'Gerade gibt es nichts zu wiederholen. Mach zuerst eine Lektion.'
            : isPlacement
              ? 'Hier gibt es nichts abzufragen: Bis dahin ist keine Lektion mehr offen.'
              : isMastery
                ? 'Für diese Rolle gibt es noch keine Aufgaben.'
              : training || unitTraining
              ? 'Für dieses Training gibt es noch keine Übungen.'
              : isGrammar
                ? 'Zu dieser Regel gibt es noch keine Sätze zum Üben. Sie kommen mit ihrer Lektion im Lernpfad.'
                : 'Diese Lektion hat noch keine Übungen.'}
        </p>
        <button class="btn primary" onclick={leave}>{isGrammar ? 'Zurück' : 'Zum Lernpfad'}</button>
      </div>
    {:else}
      {#key `${step}:${swap}`}
        {@const ex = current}
        {@const due = dueOf(ex)}
        <!-- Hörübung mit stiller Fassung: „Gerade nicht hören“ gleich hier, nicht nur im Zahnrad (wie „Gerade nicht“ beim
             Sprechen). Nach der Antwort blendet der Knopf aus, behält aber seinen Platz: Sonst rutschte die ganze Aufgabe
             beim Prüfen um seine Höhe nach oben. -->
        {@const hearOff = isListening(ex) && !!shown && shownExercise(shown.ex, true) !== shown.ex}
        <div class="card-in" in:taskIn out:taskOut>
          {#if due || hearOff}
            <div class="task-tags">
              <!-- Fälliges aus der Lernkartei (planLesson): als Wiederholung gekennzeichnet, mit dem Grund -->
              {#if due}
                <p class="due-tag">
                  <Icon name="replay" size={15} stroke={2.25} /><span
                    ><strong>Wiederholung</strong> · {due === 'shaky' ? 'hat zuletzt gewackelt' : 'von früher'}</span
                  >
                </p>
              {/if}
              {#if hearOff}
                <button
                  class="hear-off"
                  class:gone={!!feedback}
                  disabled={!!feedback}
                  aria-hidden={feedback ? 'true' : undefined}
                  onclick={() => setHearingPaused(true)}
                  aria-label="Gerade nicht hören: Hörübungen in dieser Runde lesen"
                >
                  <Icon name="speakerOff" size={15} stroke={2.25} /><span>Gerade nicht hören</span>
                </button>
              {/if}
            </div>
          {/if}
          {#if ex.kind === 'word-intro'}
            <WordIntro key={ex.key} lessonLevel={lesson?.level} pinyin={explainPinyin} onnext={seen} />
          {:else if ex.kind === 'infer'}
            <InferWord {ex} {pinyin} onresult={(c, chosen) => result(c, { typed: chosen })} />
          {:else if ex.kind === 'word-choice'}
            <WordChoice {ex} {pinyin} onresult={(c) => result(c)} />
          {:else if ex.kind === 'pairs'}
            <Pairs {ex} {pinyin} onresult={(c, wrongItems) => result(c, { wrongItems })} />
          {:else if ex.kind === 'usage'}
            <UsageCompare group={ex.group} wordKey={ex.key} level={lesson?.level} pinyin={explainPinyin} onnext={seen} />
          {:else if ex.kind === 'grammar'}
            <GrammarCard id={ex.id} example={ex.example} pinyin={explainPinyin} onnext={seen} />
          {:else if ex.kind === 'build'}
            <BuildSentence {ex} {pinyin} onresult={(c, also) => result(c, also)} />
          {:else if ex.kind === 'fits'}
            <ContrastFits {ex} {pinyin} onresult={(c, chosen) => result(c, { typed: chosen })} />
          {:else if ex.kind === 'reshape'}
            <!-- Umformen: Bausteine wie beim Satzbau, oben Ausgangssatz und Auftrag statt der Übersetzung -->
            {@const task = data.grammar.get(ex.card)?.contrast?.reshape?.[ex.index]}
            {@const from = data.sentences.get(ex.from)}
            {@const to = data.sentences.get(ex.id)}
            <BuildSentence ex={{ kind: 'build', id: ex.id, prompt: 'de', tiles: ex.tiles }} {pinyin} label="Umformen" onresult={(c, also) => result(c, also)}>
              {#snippet head()}
                {#if from}
                  <div class="reshape-from">
                    <SentenceText s={from} size="md" {pinyin} />
                    <SpeakButton size="sm" onclick={() => playSentence(from)} active={audio.playing === `s:${from.id}`} disabled={!audio.ready || !canPlaySentence(from)} />
                  </div>
                {/if}
                <p class="reshape-task"><span class="reshape-arrow" aria-hidden="true">↓</span> {task?.task ?? ''}</p>
                {#if to}<p class="reshape-de">{to.de}</p>{/if}
              {/snippet}
            </BuildSentence>
          {:else if ex.kind === 'translate'}
            <Translate {ex} {pinyin} onresult={(c) => result(c)} />
          {:else if ex.kind === 'gap'}
            <Gap {ex} {pinyin} onresult={(c) => result(c)} />
          {:else if ex.kind === 'speak'}
            <SpeakWord key={ex.key} {pinyin} onnext={spoken} onpause={pauseSpeak} onskip={dropSpeaking} />
          {:else if ex.kind === 'type'}
            <TypeWord {ex} onresult={(c, d) => result(c, { typed: d.typed, note: d.alt ? 'tippen' : undefined })} />
          {:else if ex.kind === 'type-sentence'}
            <TypeWord {ex} onresult={(c, d) => result(c, { typed: d.typed, note: d.note, marks: d.marks })} />
          {:else if ex.kind === 'complete'}
            <CompleteChar {ex} onresult={(c, chosen) => result(c, { typed: chosen })} />
          {:else if ex.kind === 'write-gap'}
            <WriteGap {ex} {pinyin} onresult={(c) => result(c)} onskip={seen} />
          {:else if ex.kind === 'write'}
            {@const w = data.words.get(ex.key)}
            {#if w}
              {#await loadWriteQuiz() then { default: WriteQuiz }}
                <WriteQuiz word={w} showPinyin={writePromptPinyin(pinyin, ex.key, hasOwnAudio(ex.key))} simple onrate={written} />
              {:catch}
                <div class="empty">
                  <p>Die Schreibübung ließ sich nicht laden.</p>
                  <button class="btn primary" onclick={() => written(1, false)}>Weiter</button>
                </div>
              {/await}
            {/if}
          {/if}
        </div>
      {/key}
    {/if}
  </div>

  {#if feedback && current}
    {@const ex = current}
    {@const w = asWord(ex)}
    {@const s = asSentence(ex)}
    {@const solvedPairs = ex.kind === 'pairs' && !feedback.correct}
    <!-- Paare werden immer bis zum Ende gelöst: mit Fehlern unterwegs ist das kein „Nicht ganz.“ in Rot, sondern ein
         ruhiges „Geschafft“ (die Wörter mit Fehler kommen über die Lernkartei bald wieder) -->
    <FeedbackSheet
      tone={feedback.correct ? 'good' : solvedPairs || ex.kind === 'infer' ? 'calm' : 'bad'}
      icon={ex.kind === 'infer' ? 'bulb' : undefined}
      title={feedback.correct
        ? ex.kind === 'infer'
          ? 'Gut erschlossen!'
          : feedback.note
            ? 'Auch richtig!'
            : 'Richtig!'
        : solvedPairs
          ? 'Geschafft!'
          : ex.kind === 'infer'
            ? 'Gemeint ist:'
            : feedback.typed === ''
            ? 'Kein Problem.'
            : 'Nicht ganz.'}
      onnext={next}
    >
      {#if w && ex.kind === 'type'}
        <!-- Zeichen tippen: bei „Auch richtig“ das getippte Wort mit derselben Bedeutung, sonst bei Fehlern, was man tippt
             und was man getippt hat (mit Aussprache zum Vergleich) -->
        {@const other = feedback.typed ? typedWord(feedback.typed) : undefined}
        {#if feedback.note === 'tippen'}
          <p class="fb-why">
            <span class="fb-bulb" aria-hidden="true"><Icon name="bulb" size={20} /></span>
            <span><span class="fb-zh" lang="zh-Hans">{feedback.typed}</span> passt auch. Gesucht war:</span>
          </p>
        {/if}
        <div class="fb-word fb-typing">
          {#if !feedback.correct}<span class="small">Richtig ist:</span>{/if}
          <span class="zh" lang="zh-Hans"><Hanzi s={w.s} n={w.n} /></span>
          <span class="muted"><Pinyin tip s={w.s} n={w.n} /></span>
          <span>{w.m}</span>
          {#if hasWordAudio(ex.key)}<SpeakButton size="sm" label="Anhören" onclick={() => playKey(ex.key)} active={audio.playing === ex.key} />{/if}
        </div>
        {#if !feedback.correct}
          <p class="fb-text small">Getippt wird: <strong>{typedPinyin(w.n)}</strong></p>
          {#if feedback.typed}
            {@const otherKey = other ? wordKey(other) : ''}
            <div class="fb-word fb-typing">
              <span class="small">Du hast:</span>
              <span class="zh" lang="zh-Hans">{#if other}<Hanzi s={other.s} n={other.n} />{:else}{feedback.typed}{/if}</span>
              {#if other}
                <span class="muted"><Pinyin tip s={other.s} n={other.n} /></span>
                <span>{other.m}</span>
                {#if hasWordAudio(otherKey)}<SpeakButton size="sm" label="Anhören" onclick={() => playKey(otherKey)} active={audio.playing === otherKey} />{/if}
              {/if}
            </div>
          {/if}
        {/if}
      {:else if ex.kind === 'infer'}
        <!-- Wörter erschließen: das Wort mit seiner Bedeutung und seinen Teilen; bei einem Fehler ruhig, ohne Rot und Kreuz
             („Gemeint ist:“), welches bekannte Wort die gewählte Bedeutung hat, und dass Raten nicht zählt (das Wort kommt ja
             erst noch) -->
        {@const iw = data.words.get(ex.key)}
        {@const ip = data.parts.get(ex.key)}
        {@const picked = feedback.typed && feedback.typed !== ex.key && progress.items.has(wordItem(feedback.typed)) ? data.words.get(feedback.typed) : undefined}
        {#if iw}
          <div class="fb-word">
            <span class="zh" lang="zh-Hans"><Hanzi s={iw.s} n={iw.n} /></span>
            <span class="muted"><Pinyin tip s={iw.s} n={iw.n} /></span>
            <span>{inferOption(ex.key, ex, iw, data.infer.get(ex.key))}</span>
          </div>
        {/if}
        {#if ip}
          <p class="fb-text small">
            {#each ip as [zh, de], i (i)}{#if i > 0}{' '}<span class="muted">+</span>{' '}{/if}<span class="fb-zh" lang="zh-Hans">{zh}</span>{' '}<span
                class:fb-fn={de.startsWith('(')}>{de}</span
              >{/each}
          </p>
        {/if}
        {#if picked}
          <p class="fb-text small">„{shortMeaning(picked.m)}“ heißt <span class="fb-zh" lang="zh-Hans">{picked.s}</span>.</p>
        {/if}
        {#if !feedback.correct}<p class="fb-text small muted">Raten zählt nicht als Fehler.</p>{/if}
      {:else if ex.kind === 'complete'}
        <!-- Zeichen ergänzen: der gesuchte Baustein mit Bedeutung; bei einem Fehler, was der gewählte ergeben hätte -->
        {@const cw = data.words.get(ex.key)}
        {@const want = ex.options.find((o) => o.part === ex.part)}
        {@const got = ex.options.find((o) => o.part === feedback?.typed)}
        {@const formed = got?.forms ? data.words.get(got.forms) : undefined}
        {#if !feedback.correct && got && formed}
          <p class="fb-why">
            <span class="fb-bulb" aria-hidden="true"><Icon name="bulb" size={20} /></span>
            <span>Mit <span class="fb-part"><BausteinGlyph part={got.part} /></span> wäre es
              <span class="fb-zh" lang="zh-Hans">{formed.s}</span> <Pinyin s={formed.s} n={formed.n} />, „{shortMeaning(formed.m)}“.</span>
          </p>
        {/if}
        <div class="fb-word fb-complete">
          <span class="fb-part big"><BausteinGlyph part={ex.part} /></span>
          <span>{feedback.correct ? '' : 'Gesucht war '}„{want?.de}“</span>
          {#if cw}
            <span class="fb-in">in <span class="fb-zh" lang="zh-Hans">{cw.s}</span> <Pinyin s={cw.s} n={cw.n} /></span>
          {/if}
        </div>
        {#if ex.noMeaning}
          <!-- wie bei „Bausteine üben“: keine falsche Eselsbrücke (田 in 思 ist nur die Form) -->
          <p class="fb-text small">Hier nur die Form, ohne diese Bedeutung.</p>
        {/if}
      {:else if w}
        <div class="fb-word">
          {#if !feedback.correct}<span class="small">Richtig ist:</span>{/if}
          <span class="zh" lang="zh-Hans"><Hanzi s={w.s} n={w.n} /></span>
          <span class="muted"><Pinyin tip s={w.s} n={w.n} /></span>
          <span>{w.m}</span>
        </div>
      {:else if ex.kind === 'pairs'}
        <p class="fb-text">{feedback.correct ? 'Alle Paare auf Anhieb gefunden.' : 'Alle Paare gefunden. Die Wörter mit Fehler kommen bald wieder.'}</p>
      {:else if s && ex.kind === 'fits'}
        <!-- Welcher Satz passt?: warum der passende passt; bei einem Fehler, was der gewählte Satz sagt (er ist ja nicht
             falsch, er passt nur nicht zur Lage) -->
        {@const why = data.grammar.get(ex.card)?.contrast?.choose[ex.index]?.why}
        {@const picked = feedback.typed && feedback.typed !== ex.id ? data.sentences.get(feedback.typed) : undefined}
        {#if why}
          <p class="fb-why">
            <span class="fb-bulb" aria-hidden="true"><Icon name="bulb" size={20} /></span>
            <span><RichText text={why} /></span>
          </p>
        {/if}
        <div class="fb-sentence">
          <SentenceText {s} size="sm" pinyin />
          <p class="fb-text">{s.de}</p>
        </div>
        {#if picked}
          <p class="fb-text small">Dein Satz ist auch richtiges Chinesisch, heißt aber: „{picked.de}“</p>
        {/if}
      {:else if s && feedback.note}
        <!-- „Auch richtig“ (BuildSentence): Grund in normaler Größe und der Satz des Kurses auf eigener Karte; was anders
             steht, ist markiert wie im Antwortfeld, damit man nicht nur das Grün sieht. `klang`: nach dem Gehörten
             他/她/它 vertauscht, die Karte zeigt, welches tā gemeint war -->
        {@const front = feedback.marks?.[0] === 0}
        <p class="fb-why">
          <span class="fb-bulb" aria-hidden="true"><Icon name="bulb" size={20} /></span>
          <span
            >{feedback.note === 'anrede'
              ? 'Die Anrede kann vorn oder hinten stehen.'
              : feedback.note === 'zeit'
                ? 'Die Zeitangabe darf vor oder nach dem Subjekt stehen.'
                : feedback.note === 'klang'
                  ? 'Gut gehört: 他 „er“, 她 „sie“ und 它 „es“ klingen alle gleich, tā.'
                  : 'Deine Wortstellung geht auch.'}</span
          >
        </p>
        <div class="fb-sentence fb-model">
          <p class="fb-model-label">
            {feedback.note === 'anrede'
              ? `Im Kurs steht sie ${front ? 'vorn' : 'hinten'}:`
              : feedback.note === 'zeit'
                ? 'Im Kurs steht es so:'
                : feedback.note === 'klang'
                  ? 'Gemeint war hier:'
                  : 'Meistens sagt man es so:'}
          </p>
          <SentenceText {s} size="sm" pinyin marks={feedback.marks} />
          <p class="fb-text">{s.de}</p>
          {#if feedback.explain && s.lit}<p class="fb-text small fb-extra">Wörtlich: {s.lit}</p>{/if}
          {#if feedback.explain && s.note}<p class="fb-text small fb-extra">{s.note}</p>{/if}
        </div>
      {:else if s}
        {#if !feedback.correct}
          {#if ex.kind === 'type-sentence' && feedback.typed}
            <!-- Satz tippen: was man getippt hat, zum Vergleich -->
            <p class="fb-text small">Du hast: <span class="fb-zh" lang="zh-Hans">{feedback.typed}</span></p>
          {/if}
          <p class="fb-text small">Richtig ist:</p>
        {/if}
        <div class="fb-sentence">
          <!-- Zeichen in die Lücke: das Wort mit dem gesuchten Zeichen markiert -->
          <SentenceText {s} size="sm" pinyin marks={ex.kind === 'write-gap' ? [ex.gap] : []} />
          <p class="fb-text">{s.de}</p>
          {#if feedback.explain && s.lit}<p class="fb-text small fb-extra">Wörtlich: {s.lit}</p>{/if}
          {#if feedback.explain && s.note}<p class="fb-text small fb-extra">{s.note}</p>{/if}
        </div>
      {/if}
    </FeedbackSheet>
  {/if}
</div>

</div>

<style>
  /* fest auf dem Bildschirm wie eine App: Die Seite selbst lässt sich nicht verschieben, Kopfzeile und Knöpfe unten
     stehen still. Nur der Inhalt (.body) scrollt, und nur, wenn er wirklich länger ist als der Platz (lange
     Grammatikkarte, große Schrift). Von oben bis unten als Spalte: Übungen mit Antworten in Daumennähe (.ex.thumb in
     app.css) füllen den Platz. */
  .lesson {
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
  /* Meisterprüfung: erlaubte Fehler als drei kleine Punkte, ein Fehler färbt einen */
  .errors {
    display: inline-flex;
    gap: 5px;
    flex: none;
  }
  .errors i {
    width: 10px;
    height: 10px;
    border-radius: 50%;
    border: 2px solid var(--line);
  }
  .errors i.on {
    border-color: var(--bad);
    background: var(--bad);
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
  /* Inhalt in einer Spalte von höchstens 680 px (mit Rand); die Fläche selbst reicht über die ganze Breite, damit sich
     auch neben der Spalte scrollen lässt. Unten Platz für die Knöpfe (.dock), ohne Knöpfe nur für den Geräterand. */
  /* position: relative hält auch absolut gesetzte Teile (etwa .sr-only) in der Fläche, sonst verlängern sie die Seite */
  .body {
    flex: 1;
    min-height: 0;
    position: relative;
    overflow-y: auto;
    /* beim Aufgabenwechsel gleiten Aufgaben seitlich hinaus und herein, ohne dass die Fläche quer scrollt */
    overflow-x: hidden;
    overscroll-behavior: contain;
    width: 100%;
    padding: 4px max(20px, calc((100% - 640px) / 2)) calc(130px + var(--safe-bottom));
  }
  /* niedrige Bildschirme (kleines iPhone im Browser): weniger Luft über den Knöpfen */
  @media (max-height: 600px) {
    .body {
      padding-bottom: calc(100px + var(--safe-bottom));
    }
  }
  .body:not(:has(:global(.dock))) {
    padding-bottom: calc(16px + var(--safe-bottom));
  }
  /* Abschluss (components/lesson/Done.svelte): unten nur Platz für die Knöpfe, damit er ohne Scrollen passt */
  .body:has(> :global(.done-screen)) {
    padding-bottom: calc(84px + var(--safe-bottom));
  }
  .body:has(> .card-in) {
    display: flex;
    flex-direction: column;
  }
  /* Zeichen tippen (components/lesson/TypeWord.svelte): Die Tastatur steht unten fest, ihr Platzhalter hält genau so viel
     frei, wie sie braucht (mit dem Geräterand) */
  .body:has(:global(.ime-space)) {
    padding-bottom: 0;
  }
  .card-in {
    flex: 1;
    display: flex;
    flex-direction: column;
  }
  /* kleines Schild über einer Übung mit Fälligem, in der Farbe der Einheit */
  .task-tags {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    gap: 8px;
    margin: 0 0 8px;
  }
  .due-tag {
    display: inline-flex;
    align-items: center;
    gap: 6px;
    margin: 0;
    padding: 3px 10px 3px 8px;
    border-radius: 999px;
    background: var(--accent-soft);
    color: var(--accent);
    font-size: 0.82rem;
    line-height: 1.3;
  }
  /* zurückhaltend grau wie „Gerade nicht“ beim Sprechen, rechts neben dem Schild „Wiederholung“ */
  .hear-off {
    margin-left: auto;
    display: inline-flex;
    align-items: center;
    gap: 6px;
    padding: 3px 10px 3px 8px;
    border: 1px solid var(--line);
    border-radius: 999px;
    background: transparent;
    color: var(--muted);
    font: inherit;
    font-size: 0.82rem;
    line-height: 1.3;
    cursor: pointer;
    transition:
      opacity 150ms ease,
      visibility 0s;
  }
  .hear-off.gone {
    opacity: 0;
    visibility: hidden;
    transition:
      opacity 150ms ease,
      visibility 0s 150ms;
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
  .fb-word {
    display: flex;
    flex-wrap: wrap;
    align-items: baseline;
    gap: 4px 10px;
  }
  .fb-word .zh {
    font-size: 1.7rem;
  }
  /* Zeichen tippen: Lautsprecher in der Zeile, mittig zu den Zeichen */
  .fb-typing {
    align-items: center;
  }
  .fb-zh {
    font-family: var(--font-zh);
    font-size: 1.25em;
  }
  .fb-text {
    margin: 0;
  }
  /* Wörter erschließen: die Teile des Worts mit ihrer Bedeutung */
  .fb-fn {
    font-style: italic;
    color: var(--muted);
  }
  /* Zeichen ergänzen: Baustein gezeichnet, in der Höhe der Schrift */
  .fb-part {
    display: inline-flex;
    font-size: 1.3em;
    vertical-align: -0.15em;
  }
  .fb-part.big {
    font-size: 2rem;
  }
  .fb-complete {
    align-items: center;
    font-weight: 600;
  }
  .fb-in {
    color: var(--muted);
    font-weight: 500;
  }
  .fb-sentence :global(.sentence) {
    justify-content: flex-start;
  }
  .fb-extra {
    margin-top: 4px;
    opacity: 0.85;
  }
  /* „Auch richtig“: Grund groß genug zum Lesen, Satz des Kurses auf eigener Karte */
  /* Umformen: Ausgangssatz, Pfeil mit Auftrag, darunter klein, was der neue Satz sagt */
  .reshape-from {
    display: flex;
    align-items: center;
    gap: 8px;
  }
  .reshape-task {
    font-size: 1.15rem;
    font-weight: 650;
  }
  .reshape-arrow {
    color: var(--accent);
    font-weight: 800;
    margin-right: 4px;
  }
  .reshape-de {
    color: var(--muted);
    font-size: 0.95rem;
  }
  .fb-why {
    margin: 0;
    display: flex;
    align-items: flex-start;
    gap: 8px;
    font-weight: 650;
    line-height: 1.35;
  }
  .fb-bulb {
    display: inline-flex;
    flex-shrink: 0;
    color: var(--hint);
  }
  .fb-model {
    padding: 10px 14px 12px;
    border-radius: 14px;
    background: var(--surface);
    border: 1px solid var(--line);
    display: flex;
    flex-direction: column;
    gap: 4px;
  }
  .fb-model-label {
    margin: 0;
    font-size: 0.85rem;
    color: var(--muted);
  }
  /* Querformat (Raster in app.css, „Lektion im Querformat“): Kopf und Inhalt bis 1120 px breit */
  @media (orientation: landscape) and (min-width: 700px) and (min-height: 340px) {
    .top {
      max-width: 1120px;
      padding-inline: 22px 32px;
    }
    .body {
      padding-inline: max(32px, calc((100% - 1120px) / 2 + 32px));
    }
  }
  /* iPad quer, PC: Knöpfe und Rückmeldung stehen links in der Spalte, die Bühne rechts darf bis unten reichen */
  @media (orientation: landscape) and (min-width: 700px) and (min-height: 340px) {
    .body:has(> .card-in :global(.ex-side)) {
      padding-bottom: calc(20px + var(--safe-bottom));
    }
  }
</style>

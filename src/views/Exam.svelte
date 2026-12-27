<script lang="ts">
  // Abschlusstest einer HSK-Stufe (#/pruefung?id=…, Lektion der Art „test“, lib/exam.ts) im Format der offiziellen
  // HSK-Prüfung, als Vollbild ohne Tab-Leiste. Keine Lektion, sondern eine Prüfung über die Stufe, mit eigenen Aufgaben
  // (content/hskN/exam.json). Ablauf: Startseite mit Umfang, Zeit und Grenze zum Bestehen (vor dem ersten Versuch
  // erklärt Momo, was der Test ist), kleine Frage nach Pinyin („Ohne Pinyin“ hat den Fokus), dann die Teile in
  // Prüfungsreihenfolge (Aufbau je Stufe: lib/exam.ts, EXAM_LAYOUTS), jeder Teil und jeder Block mit einem Fenster
  // davor (worum es geht und das Beispiel, wie es im Prüfungsheft steht).
  // Hören läuft von selbst: Jede Aufgabe kommt zweimal (Zeilen in der Stimme ihrer Rolle), danach läuft die Antwortzeit
  // als Balken ab und es geht weiter; zurück geht es nicht. Danach läuft oben eine Uhr für Lesen und Schreiben
  // zusammen; man springt über die Leiste unten frei zwischen den Aufgaben. Im Schreiben wählt man zu einem halben
  // Zeichen den fehlenden Baustein, schreibt ein Zeichen auf die Schreibfläche (ohne Hinweise) oder tippt ab HSK 3 einen
  // Satz mit der Pinyin-Tastatur (components/exam/TypeSentence.svelte), in HSK 4 auch einen kurzen Text Satz für Satz.
  // In HSK 4 Hören 2 stehen bei einem Text mit zwei Fragen die Antworten der zweiten schon da, während er läuft; in Lesen 3
  // steht der Text mit nummerierten Lücken, die gewählten Satzteile darin. Ist die Zeit um,
  // wird abgegeben. Rückmeldung erst am Ende: bestanden oder nicht, Punkte, die Abschnitte, die Teile und jede Aufgabe
  // mit Text, Übersetzung und Lösung (Höraufgaben zum Nachhören).
  // Jede Antwort ist sofort gespeichert (progress.svelte.ts saveExam). Unterbricht man (Schließen, App im Hintergrund),
  // beginnt eine Höraufgabe beim Weitermachen von vorn; die Uhr im Lesen hält an. Ohne Aussprache lässt sich der Test
  // nicht starten.
  import { disclose } from '../lib/disclose'
  import { onDestroy, onMount, tick } from 'svelte'
  import Hanzi from '../components/Hanzi.svelte'
  import Icon from '../components/Icon.svelte'
  import Pinyin from '../components/Pinyin.svelte'
  import Popup from '../components/Popup.svelte'
  import QuickMenu from '../components/QuickMenu.svelte'
  import SentenceText from '../components/SentenceText.svelte'
  import CountUp from '../components/CountUp.svelte'
  import { audio, canPlaySentence, playSentence, preloadSentence, setLoudPlayback, stopAudio } from '../lib/audio/audio.svelte'
  import { unitHue } from '../lib/colors'
  import type { HeardLine, ExamFile, ExamFillSet, ExamClozeSet, ExamOrderSet, TextLine } from '../lib/content'
  import { course } from '../lib/course.svelte'
  import { haptic } from '../lib/haptics'
  import { still } from '../lib/motion'
  import { displayPinyin } from '../lib/pinyin/pinyin'
  import { wordSyllables } from '../lib/pinyin/tone-shift'
  import WritingPad from '../components/zeichen/WritingPad.svelte'
  import BausteinGlyph from '../components/zeichen/BausteinGlyph.svelte'
  import TypeSentence from '../components/exam/TypeSentence.svelte'
  import {
    LETTERS,
    partNumber,
    partNumbers,
    EXAM_ANSWER_TIME,
    EXAM_HEAR_PAUSE,
    EXAM_HEAR_PLAYS,
    EXAM_QUESTION_PAUSE,
    EXAM_STROKE_TRIES,
    WRITE_RIGHT,
    WRITE_WRONG,
    OFFICIAL_PINYIN_MAX_LEVEL,
    SECTION_NAMES,
    blockSize,
    blockStart,
    canVisit,
    charToWrite,
    fillPieces,
    hasExample,
    isWriteForm,
    joinTyped,
    groupAt,
    sayOf,
    sharesChoices,
    talkOf,
    textWrongMax,
    textResult,
    textSentence,
    typedLines,
    choicesOf,
    clock,
    exampleSolution,
    examReady,
    examNeeded,
    examLayout,
    examResult,
    examTasks,
    isRight,
    newExamState,
    partSize,
    partOf as partOfLayout,
    pickSets,
    readTime,
    resumeExam,
    sectionRange,
    sectionsOf,
    setById,
    solutionOf,
    startsPart,
    textOf,
    timedRange,
    typedRight,
    writtenRight,
    examOfLesson,
    isMidTest,
    testName,
    type ExamChoice,
    type ExamForm,
    type ExamLayout,
    type ExamResult,
    type ExamSets,
    type ExamState,
    type ExamTask,
  } from '../lib/exam'
  import { queueMomo } from '../lib/momo/momo.svelte'
  import { finishExam, loadExam, saveExam } from '../lib/progress.svelte'
  import { makeRng, seedFrom } from '../lib/rng'
  import { back, route } from '../lib/router.svelte'

  const data = course.data!
  const lesson = data.path.find((l) => l.id === route.query.get('id') && l.kind === 'test')
  const level = lesson?.level ?? 0
  const EMPTY: ExamFile = {
    level,
    hearWord: [],
    hearReply: [],
    hearMatch: [],
    hearQuestion: [],
    readMatch: [],
    readReply: [],
    readGap: [],
    readText: [],
  }
  /** Sätze dieses Tests: der Zwischentest nach Teil 1 (ab HSK 5) hat eigene, nur mit den Wörtern von Teil 1 */
  const file: ExamFile = lesson ? examOfLesson(data.exam.get(level) ?? EMPTY, lesson) : EMPTY
  const name = lesson ? testName(lesson) : 'Abschlusstest'
  /** Aufbau des Tests dieser Stufe; ohne einen gibt es den Test nicht */
  const layout: ExamLayout = examLayout(level) ?? { level, parts: [], minutes: 0 }
  const exists = !!lesson && examReady(file, examLayout(level))
  const tint = lesson ? `tint ${unitHue(lesson.unitNumber, lesson.level)}` : undefined
  const tasks = examTasks(layout)
  const hoeren = sectionRange(layout, 'hoeren')
  /** Aufgaben mit Uhr: Lesen und (ab HSK 2) Schreiben */
  const timed = timedRange(layout)
  const sections = sectionsOf(layout)
  const writing = sections.includes('schreiben')
  const readMinutes = Math.round(readTime(layout) / 60_000)
  const inHoeren = (i: number) => i < hoeren.end
  const NUMBERS = ['null', 'ein', 'zwei', 'drei', 'vier', 'fünf', 'sechs', 'sieben', 'acht', 'neun', 'zehn']
  const partOf = (form: ExamForm) => partOfLayout(layout, form)
  const HEAR_FORMS = ['hearWord', 'hearReply', 'hearMatch', 'hearQuestion', 'hearTalk'] as const
  type HearForm = (typeof HEAR_FORMS)[number]
  const isHearForm = (f: ExamForm): f is HearForm => (HEAR_FORMS as readonly string[]).includes(f)

  /**
   * Zeilen, die eine Höraufgabe vorspielt: die Wendung (Teil 1), die Frage (Teil 2), die zwei Zeilen des Gesprächs
   * (Teil 3), in Teil 4 erst die Aussage und dann die Frage; in HSK 2 Teil 3 das Gespräch und dann die Frage. Eine
   * weitere Frage zu einem Text oder Gespräch (HSK 4 Hören 2, HSK 5 Hören 1 und 2) spielt nur die Frage, in der
   * Auswertung (`review`) auch den Text davor
   */
  function heardLines(form: ExamForm, set: string, item: number | 'example', review = false): HeardLine[] {
    if (form === 'hearWord') {
      const s = setById(file, 'hearWord', set)
      const it = item === 'example' ? s?.example : s?.items[item]
      return it ? [it.ask] : []
    }
    if (form === 'hearMatch') {
      const s = setById(file, 'hearMatch', set)
      const it = item === 'example' ? s?.example : s?.items[item]
      return it ? it.lines : []
    }
    if (form === 'hearReply') {
      const s = setById(file, 'hearReply', set)
      const it = item === 'example' ? s?.example : s?.items[item]
      return it ? [it.ask] : []
    }
    if (form === 'hearQuestion') {
      const s = setById(file, 'hearQuestion', set)
      const it = item === 'example' ? s?.example : s?.items[item]
      const say = it?.say ?? (review && s && item !== 'example' ? sayOf(s.items, item) : undefined)
      // HSK 6 Hören 1: ohne Frage, man wählt die passende Aussage
      return it ? [say, it.ask].filter((l): l is HeardLine => !!l) : []
    }
    if (form === 'hearTalk') {
      const s = setById(file, 'hearTalk', set)
      const it = item === 'example' ? s?.example : s?.items[item]
      const talk = it?.lines ?? (review && s && item !== 'example' ? talkOf(s.items, item) : [])
      return it ? [...talk, it.ask] : []
    }
    return []
  }
  /** Zeile mit ihrer Rolle abspielen: Sie behält die Stimme, auch wenn eine andere gewählt ist (lib/audio/audio-voice.ts) */
  const voiced = (l: HeardLine) => ({ ...l, who: l.voice })
  /** alle Zeilen eines Hör-Satzes lassen sich abspielen (eigene Aufnahme oder aus Wort-Aufnahmen) */
  function playable(form: HearForm, id: string): boolean {
    const s = setById(file, form, id)
    if (!s) return false
    const items = ['example' as const, ...s.items.keys()]
    return items.every((it) => heardLines(form, id, it).every((l) => canPlaySentence(voiced(l))))
  }
  /** was sich gerade starten lässt: nur Hör-Sätze, die sich vollständig abspielen lassen */
  const usable = $derived.by((): ExamFile => {
    void audio.stamp
    if (!audio.ready) return EMPTY
    return {
      ...file,
      hearWord: file.hearWord.filter((s) => playable('hearWord', s.id)),
      hearReply: file.hearReply.filter((s) => playable('hearReply', s.id)),
      hearMatch: file.hearMatch.filter((s) => playable('hearMatch', s.id)),
      hearQuestion: file.hearQuestion.filter((s) => playable('hearQuestion', s.id)),
      hearTalk: (file.hearTalk ?? []).filter((s) => playable('hearTalk', s.id)),
    }
  })
  const audioOk = $derived(examReady(usable, layout))

  let phase = $state<'loading' | 'start' | 'run' | 'result'>('loading')
  let saved = $state.raw<ExamState | null>(null)
  /** Aufgabensätze der letzten zwei Versuche (der letzte zuerst): Ein neuer nimmt nach Möglichkeit andere */
  let recent: (Partial<ExamSets> | undefined)[] = []
  let attempt = $state.raw<ExamState | null>(null)
  /** verbleibende Lesezeit (ms); gespeichert wird sie mit dem Versuch */
  let left = $state(readTime(layout))
  /** Aufgabe, die zu sehen ist (oder vor der das Fenster steht) */
  let at = $state(0)
  /** Fenster statt einer Aufgabe: vor einem Teil, Pause im Hören, vor der Abgabe */
  let panel = $state.raw<{ kind: 'intro'; task: ExamTask } | { kind: 'pause' } | { kind: 'submit' } | null>(null)
  /** laufende Höraufgabe: wievielter Durchgang, was gerade geschieht, Ende der Antwortzeit */
  let hear = $state.raw<{ pass: number; stage: 'play' | 'pause' | 'answer'; ends: number } | null>(null)
  let now = $state(Date.now())
  let done = $state.raw<{ result: ExamResult; xp: number; timeUp: boolean } | null>(null)
  let visible = $state(true)
  let saving = $state(false)
  let confirmExit = $state(false)
  let menuOpen = $state(false)
  let askPinyin = $state(false)
  /** Beispiel eines Lese-Teils noch einmal ansehen */
  let showExample = $state(false)
  let withoutButton = $state<HTMLButtonElement | null>(null)
  let panelButton = $state<HTMLButtonElement | null>(null)
  let error = $state('')

  const task = $derived<ExamTask | undefined>(tasks[at])
  // Hörteil: Ton auch bei Stummschalter (iOS „playback“, lib/audio/audio.svelte.ts), sonst verliert man still Punkte
  $effect(() => {
    if (phase !== 'run' || !inHoeren(at)) return
    setLoudPlayback(true)
    return () => setLoudPlayback(false)
  })
  const part = $derived(task ? partOf(task.form) : undefined)
  const pinyin = $derived(attempt?.pinyin ?? true)
  const choices = $derived(attempt && task ? choicesOf(file, attempt.sets, task) : [])
  const answerAt = $derived(attempt?.answers[at] ?? null)
  /** das Hören ist vorbei: Die Uhr läuft (solange die App offen ist und kein Fenster zum Unterbrechen fragt) */
  const reading = $derived(!!attempt && (attempt.reached > timed.start || (attempt.reached === timed.start && !!attempt.begun)))
  const clockRuns = $derived(phase === 'run' && reading && visible && !confirmExit && !saving)
  const filledOf = (form: ExamForm) => tasks.filter((t, i) => t.form === form && attempt?.answers[i] != null).length
  /** Schreiben 2: Die Fläche ist frei (noch nicht geschrieben oder „Noch einmal“) */
  let writeAgain = $state(false)
  /** Text schreiben (HSK 4): der Satz, der gerade getippt wird */
  let sentence = $state(0)

  async function waitForAudio(ms: number) {
    const until = Date.now() + ms
    while (!audio.ready && Date.now() < until) await new Promise((r) => setTimeout(r, 50))
  }

  onMount(async () => {
    visible = document.visibilityState === 'visible'
    if (!exists) {
      phase = 'start'
      return
    }
    await waitForAudio(4000)
    try {
      const stored = await loadExam(lesson!.id)
      recent = [stored.last, stored.before]
      saved = resumeExam(stored.state, lesson!.id, file, layout)
    } catch (e) {
      error = e instanceof Error ? e.message : String(e)
    }
    phase = 'start'
  })

  onDestroy(() => {
    hearRun++
    reviewRun++
    stopAudio()
  })

  $effect(() => {
    if (askPinyin) void tick().then(() => withoutButton?.focus())
  })

  // Vor dem ersten Versuch erklärt Momo auf der Startseite, was der Test ist und was nicht (lib/momo/hints.ts); der
  // Zwischentest hat einen eigenen Hinweis, weil er nur Band 1 prüft und „Abschlusstest“ dort nicht stimmt
  $effect(() => {
    if (phase !== 'start' || !exists || saved) return
    return queueMomo([lesson && isMidTest(lesson) ? 'zwischentest' : 'pruefung'], { facts: { stufe: String(level) } })
  })

  // Uhr nach dem Hören: zählt herunter, speichert alle paar Sekunden, gibt bei 0 ab
  $effect(() => {
    if (!clockRuns) return
    let prev = performance.now()
    let sinceSave = 0
    const step = () => {
      const t = performance.now()
      const d = t - prev
      prev = t
      left = Math.max(0, left - d)
      sinceSave += d
      if (left <= 0) {
        clearInterval(id)
        submit(true)
      } else if (sinceSave >= 5000 && attempt) {
        sinceSave = 0
        void persist(attempt)
      }
    }
    const id = setInterval(step, 250)
    return () => {
      clearInterval(id)
      left = Math.max(0, left - (performance.now() - prev))
    }
  })

  /** Versuch speichern; die übrige Zeit kommt aus `left` */
  async function persist(state: ExamState) {
    attempt = state
    try {
      await saveExam({ ...state, readLeft: Math.round(left) })
      error = ''
    } catch (e) {
      error = e instanceof Error ? e.message : String(e)
    }
  }

  function begin(withPinyin: boolean) {
    askPinyin = false
    if (!lesson || !audioOk) return
    const sets = pickSets(usable, layout, recent, makeRng(seedFrom(`${lesson.id}:${Date.now()}`)))
    if (!sets) return
    const state = newExamState(layout, lesson.id, sets, withPinyin, Date.now())
    left = state.readLeft
    // ersetzt einen angefangenen Versuch („Neu anfangen“)
    void persist(state)
    enter(state)
  }

  /** Versuch öffnen: am Anfang eines Teils sein Fenster, mitten im Hören eine Pause (die Aufgabe beginnt von vorn) */
  function enter(state: ExamState) {
    attempt = state
    left = state.readLeft
    saved = null
    phase = 'run'
    const i = state.reached
    if (!state.begun) openIntro(i)
    else if (inHoeren(i)) openPanel({ kind: 'pause' }, i)
    else showTask(i)
  }

  function openPanel(p: NonNullable<typeof panel>, i: number) {
    stopHear()
    at = i
    panel = p
    window.scrollTo(0, 0)
    void tick().then(() => panelButton?.focus())
  }

  function openIntro(i: number) {
    openPanel({ kind: 'intro', task: tasks[i] }, i)
  }

  /** Aufgabe `i` zeigen; im Hören beginnt sie zu laufen */
  function showTask(i: number) {
    stopHear()
    panel = null
    showExample = false
    writeAgain = false
    at = i
    sentence = firstOpenSentence(i)
    window.scrollTo(0, 0)
    if (inHoeren(i)) void runHear(i)
  }

  /** Hauptknopf im Fenster */
  function confirmPanel() {
    if (!attempt || !panel) return
    if (panel.kind === 'submit') return submit(false)
    if (panel.kind === 'pause') return showTask(at)
    void persist({ ...attempt, begun: true })
    showTask(at)
  }

  // ---------- Hören: läuft von selbst ----------

  /** erhöht, um eine laufende Höraufgabe abzubrechen */
  let hearRun = 0
  const wait = (ms: number) => new Promise<void>((r) => setTimeout(r, ms))

  /** eine Zeile abspielen und warten, bis sie zu Ende ist (oder abgebrochen); ließ sie sich nicht starten, kurz warten */
  async function playLine(l: HeardLine, alive: () => boolean) {
    await playSentence(voiced(l))
    const id = `s:${l.id}`
    if (audio.playing !== id) return wait(800)
    while (alive() && audio.playing === id) await wait(60)
  }

  async function runHear(i: number) {
    if (!attempt) return
    const my = ++hearRun
    const alive = () => my === hearRun
    const t = tasks[i]
    const lines = heardLines(t.form, attempt.sets[t.slot], t.item)
    for (const l of lines) preloadSentence(voiced(l))
    // die nächste Aufgabe schon laden
    const n = tasks[i + 1]
    if (n && inHoeren(i + 1)) for (const l of heardLines(n.form, attempt.sets[n.slot], n.item)) preloadSentence(voiced(l))
    hear = { pass: 1, stage: 'pause', ends: 0 }
    await wait(700)
    for (let pass = 1; pass <= EXAM_HEAR_PLAYS; pass++) {
      if (!alive()) return
      hear = { pass, stage: 'play', ends: 0 }
      for (let k = 0; k < lines.length; k++) {
        if (k > 0) await wait(EXAM_QUESTION_PAUSE)
        if (!alive()) return
        await playLine(lines[k], alive)
      }
      if (!alive()) return
      if (pass < EXAM_HEAR_PLAYS) {
        hear = { pass, stage: 'pause', ends: 0 }
        await wait(EXAM_HEAR_PAUSE)
      }
    }
    if (!alive()) return
    const ends = Date.now() + EXAM_ANSWER_TIME
    hear = { pass: EXAM_HEAR_PLAYS, stage: 'answer', ends }
    while (alive() && Date.now() < ends) {
      now = Date.now()
      await wait(200)
    }
    if (alive()) afterHear(i)
  }

  function stopHear() {
    if (hear) stopAudio()
    hearRun++
    hear = null
  }

  /** Höraufgabe vorbei: die nächste, am Anfang eines Teils (auch des Lesens) erst sein Fenster */
  function afterHear(i: number) {
    if (!attempt) return
    stopHear()
    const n = i + 1
    const fresh = startsPart(layout, n)
    void persist({ ...attempt, reached: n, begun: !fresh })
    if (fresh) openIntro(n)
    else showTask(n)
  }

  // ---------- Antworten, Lesen und Schreiben ----------

  function choose(c: number) {
    if (!attempt || panel || !task || c < 0 || c >= choices.length) return
    if (inHoeren(at) && !hear) return
    haptic('tap')
    const answers = [...attempt.answers]
    answers[at] = c
    void persist({ ...attempt, answers })
  }

  /** Schreiben 2: Zeichen fertig geschrieben oder aufgegeben */
  function written(right: boolean) {
    if (!attempt || panel || task?.form !== 'writeChar') return
    haptic('tap')
    const answers = [...attempt.answers]
    answers[at] = right ? WRITE_RIGHT : WRITE_WRONG
    writeAgain = false
    void persist({ ...attempt, answers })
  }

  /** Satz oder Text schreiben: das Getippte speichern und werten (nichts getippt: offen) */
  function saveTyped(text: string, right: boolean) {
    if (!attempt) return
    const answers = [...attempt.answers]
    answers[at] = text ? (right ? WRITE_RIGHT : WRITE_WRONG) : null
    const typed = { ...attempt.typed }
    if (text) typed[at] = text
    else delete typed[at]
    void persist({ ...attempt, answers, typed })
  }

  /** Satz schreiben: getippten Satz speichern und werten */
  function typedSentence(text: string) {
    if (!attempt || panel || task?.form !== 'writeSentence') return
    const it = setById(file, 'writeSentence', attempt.sets[task.slot])?.items[task.item]
    if (it) saveTyped(text, typedRight(it, text))
  }

  /** Text schreiben: Satz `k` getippt; gewertet wird der ganze Text (höchstens EXAM_TEXT_WRONG_MAX Satz falsch) */
  /** Personennamen (Zeichen): dürfen als Subjekt mit einer Zeitangabe die Plätze tauschen (textResult) */
  const nameHanzi = $derived(new Set([...(course.data?.names ?? [])].map((k) => k.split('|')[0])))
  const isName = (h: string) => nameHanzi.has(h)

  function typedText(k: number, text: string) {
    if (!attempt || panel || task?.form !== 'writeText') return
    const it = setById(file, 'writeText', attempt.sets[task.slot])?.items[task.item]
    if (!it) return
    const lines = typedLines(attempt.typed?.[at], it.lines.length)
    lines[k] = text
    const all = joinTyped(lines)
    saveTyped(all, textResult(it, all, isName).ok)
  }

  /** Text schreiben: der erste noch leere Satz von Aufgabe `i` (alle getippt: der erste) */
  function firstOpenSentence(i: number): number {
    const t = tasks[i]
    if (!attempt || t?.form !== 'writeText') return 0
    const it = setById(file, 'writeText', attempt.sets[t.slot])?.items[t.item]
    const k = it ? typedLines(attempt.typed?.[i], it.lines.length).findIndex((x) => !x) : -1
    return Math.max(0, k)
  }

  /** Text schreiben: Satz fertig, weiter zum nächsten (beim letzten bleibt er stehen) */
  function nextSentence(): boolean {
    if (!attempt || task?.form !== 'writeText') return false
    const n = setById(file, 'writeText', attempt.sets[task.slot])?.items[task.item]?.lines.length ?? 0
    if (sentence + 1 >= n) return false
    sentence++
    return true
  }

  /** Fragen zu Text oder Gespräch einer Höraufgabe (HSK 4 Hören 2, HSK 5 Hören 1 und 2); ohne Gruppen undefined */
  function hearGroup(i: number): { items: readonly { options: TextLine[] }[]; index: number; size: number; start: number } | undefined {
    const t = tasks[i]
    if (!attempt || (t?.form !== 'hearQuestion' && t?.form !== 'hearTalk')) return undefined
    const items = setById(file, t.form, attempt.sets[t.slot])?.items
    if (!items?.[t.item]) return undefined
    const g = groupAt(items, t.item)
    return { items, ...g, start: t.item - g.index }
  }

  /**
   * Folgen auf die Aufgabe `i` weitere Fragen zum selben Text oder Gespräch: deren Antworten (auf dem Prüfungsbogen
   * stehen sie schon da, während der Text läuft)
   */
  function laterQuestions(i: number): ExamChoice[][] {
    const g = hearGroup(i)
    if (!g || g.index || g.size < 2) return []
    return g.items.slice(g.start + 1, g.start + g.size).map((it) => it.options)
  }

  /** weitere Frage zu einem Text oder Gespräch: die wievielte (2, 3), sonst 0 */
  function followUp(i: number): number {
    const g = hearGroup(i)
    return g && g.index ? g.index + 1 : 0
  }
  const ORDINAL = ['', 'erste', 'zweite', 'dritte', 'vierte']
  const cap = (w: string) => w.charAt(0).toUpperCase() + w.slice(1)

  /** nach dem Hören zu Aufgabe `i`; kommt man dabei zum ersten Mal in einen Teil oder Block, erst sein Fenster */
  function visit(i: number) {
    if (!attempt || saving || i === at || !canVisit(layout, attempt.reached, i)) return
    const partStart = tasks.findIndex((t) => t.form === tasks[i].form)
    const blockStart = tasks.findIndex((t) => t.slot === tasks[i].slot)
    const firstTime = i > attempt.reached && (partStart > attempt.reached || (blockStart > attempt.reached && startsPart(layout, blockStart)))
    if (firstTime) {
      void persist({ ...attempt, reached: i, begun: false })
      openIntro(i)
    } else {
      if (i > attempt.reached) void persist({ ...attempt, reached: i })
      showTask(i)
    }
  }

  function nextInReading() {
    if (at + 1 < timed.end) visit(at + 1)
    else openPanel({ kind: 'submit' }, at)
  }

  function submit(timeUp: boolean) {
    if (!attempt || !lesson || saving) return
    stopHear()
    const state: ExamState = { ...attempt, readLeft: Math.round(left) }
    saving = true
    void (async () => {
      try {
        const result = examResult(file, layout, state)
        const res = await finishExam(lesson, state, result.passed, result.correct, result.total)
        panel = null
        done = { result, xp: res.xp, timeUp }
        phase = 'result'
        window.scrollTo(0, 0)
        error = ''
      } catch (e) {
        error = e instanceof Error ? e.message : String(e)
      } finally {
        saving = false
      }
    })()
  }

  // ---------- Unterbrechen ----------

  /** im Hören lief eine Aufgabe, als das Fenster zum Unterbrechen kam: Sie beginnt danach von vorn */
  let hearWasRunning = false

  function close() {
    if (phase !== 'run') return leave()
    hearWasRunning = !panel && inHoeren(at)
    stopHear()
    confirmExit = true
  }

  function stay() {
    confirmExit = false
    if (hearWasRunning) showTask(at)
  }

  function leave() {
    if (phase === 'run' && attempt) void persist(attempt)
    stopHear()
    stopAudio()
    back('/')
  }

  function onvisibility() {
    visible = document.visibilityState === 'visible'
    if (visible || phase !== 'run' || !attempt) return
    // im Hintergrund: Höraufgabe anhalten (sie beginnt danach von vorn), Stand mit der übrigen Zeit speichern
    if (!panel && inHoeren(at) && !confirmExit) openPanel({ kind: 'pause' }, at)
    void persist(attempt)
  }

  // ---------- Beispiel und Nachhören ----------

  /** erhöht, um das Abspielen eines Beispiels oder einer Aufgabe in der Auswertung abzubrechen */
  let reviewRun = 0
  let reviewing = $state<string | null>(null)

  async function playLines(key: string, lines: HeardLine[]) {
    const my = ++reviewRun
    if (reviewing === key) {
      reviewing = null
      stopAudio()
      return
    }
    reviewing = key
    const alive = () => my === reviewRun
    for (let k = 0; k < lines.length && alive(); k++) {
      if (k > 0) await wait(EXAM_QUESTION_PAUSE)
      if (alive()) await playLine(lines[k], alive)
    }
    if (alive()) reviewing = null
  }

  function onkeydown(e: KeyboardEvent) {
    if (confirmExit || menuOpen || askPinyin || showExample) return
    if (e.key === 'Escape') return close()
    if (e.key === 'Enter' && !e.repeat) {
      if (phase === 'start' && exists) {
        e.preventDefault()
        if (saved) enter(saved)
        else if (audioOk) askPinyin = true
      } else if (phase === 'run' && panel) {
        e.preventDefault()
        confirmPanel()
      } else if (phase === 'run' && task && !inHoeren(at)) {
        e.preventDefault()
        if (!nextSentence()) nextInReading()
      } else if (phase === 'run' && hear?.stage === 'answer' && answerAt != null) {
        e.preventDefault()
        afterHear(at)
      }
      return
    }
    if (phase !== 'run' || panel || !task) return
    if (!inHoeren(at) && e.key === 'ArrowRight') return nextInReading()
    if (!inHoeren(at) && e.key === 'ArrowLeft' && at > timed.start) return visit(at - 1)
    const n = Number(e.key)
    if (n >= 1 && n <= choices.length) return choose(n - 1)
    const l = LETTERS.indexOf(e.key.toUpperCase())
    if (e.key.length === 1 && l >= 0 && l < choices.length) choose(l)
  }

  /** Wahlmöglichkeiten beim Beispiel eines Hörblocks (wie im Prüfungsheft, die Lösung gekennzeichnet) */
  function exampleChoices(form: HearForm, slot: string): ExamChoice[] {
    const id = attempt!.sets[slot]
    if (form === 'hearMatch') return setById(file, 'hearMatch', id)?.options ?? []
    return setById(file, form, id)?.example.options ?? []
  }

  /** Teile, die in der Prüfung Fotos zeigen (Hören 1 und 3, Lesen 1): hier kurze Wörter, nebeneinander wie die Bilder */
  const WORD_FORMS: readonly ExamForm[] = ['hearWord', 'hearMatch', 'readMatch']
  const wordGrid = (f: ExamForm) => WORD_FORMS.includes(f)

  /** Teile mit gemeinsamen Wahlen je Block (A–F, Satzteile in HSK 4 Lesen 3): Dort passt jede nur einmal */
  const shared = (f: ExamForm) => sharesChoices(partOf(f))

  /** Aufgaben eines Blocks, die einen Buchstaben gewählt haben (nur in Teilen, in denen jeder nur einmal passt) */
  function takenBy(c: number): number[] {
    if (!attempt || !task || !shared(task.form)) return []
    return tasks.flatMap((t, i) => (t.slot === task.slot && i !== at && attempt!.answers[i] === c ? [i + 1] : []))
  }

  const word = (k: string) => data.words.get(k)
  const sectionOf = (form: ExamForm) => SECTION_NAMES[partOf(form).section]
  /** Zeichen und Deutsch einer Wahl für die Auswertung */
  function choiceText(c: ExamChoice): { zh: string; de: string } {
    if (typeof c === 'string') return { zh: word(c)?.s ?? '', de: word(c)?.m ?? '' }
    if ('part' in c) return { zh: c.part, de: '' }
    return { zh: c.zh, de: c.de }
  }
  /** Zeichen und Pinyin eines Worts, Zeichen für Zeichen (Schreiben 1) */
  function wordChars(key: string): { ch: string; syl: string }[] {
    const [hz, py = ''] = key.split('|')
    const syl = wordSyllables(hz, py)
    return [...hz].map((ch, j) => ({ ch, syl: syl[j]?.syl ?? '' }))
  }
  /** Blöcke mit Uhr, je eine Gruppe in der Leiste unten (meist fünf Aufgaben) */
  const timedSlots = [...new Set(tasks.slice(timed.start).map((t) => t.slot))]
  /** am Handy alle Blöcke der Aufgabenleiste zeigen statt nur den aktuellen */
  let allChips = $state(false)
  const hearCount = hoeren.end - hoeren.start
  const timedCount = timed.end - timed.start
  /** Aufgaben eines Abschnitts */
  const countOf = (id: string) => tasks.filter((t) => partOf(t.form).section === id).length
  /** verschiedene Größen der Teile, aufsteigend (Startseite: „zu je fünf oder zehn Aufgaben“) */
  const partSizes = [...new Set(layout.parts.map(partSize))].sort((a, b) => a - b)
  const num = (n: number) => NUMBERS[n] ?? String(n)
  /** Größe der Teile in Worten: „fünf“, „fünf oder zehn“, bei mehr verschiedenen „1 bis 18“ */
  const partSizesText =
    partSizes.length > 2 ? `${partSizes[0]} bis ${partSizes.at(-1)}` : partSizes.length > 1 ? `je ${num(partSizes[0])} oder ${num(partSizes[1])}` : `je ${num(partSizes[0])}`
  const hasForm = (f: ExamForm) => layout.parts.some((p) => p.form === f)
  /** Schreiben auf der Startseite: was man tippt und wann ein Text zählt (aus den Satzzahlen des Aufbaus, textWrongMax) */
  const textBlocks = layout.parts.find((p) => p.form === 'writeText')?.texts ?? []
  const writeIntro = hasForm('writeText')
    ? `${hasForm('writeSentence') ? 'Sätze und ' : ''}${textBlocks.length > 1 ? `${num(textBlocks.length)} Texte` : 'einen kurzen Text'}`
    : 'Sätze'
  const wrongMaxes = [...new Set(textBlocks.map((b) => textWrongMax(b.sentences[1])))]
  const textRule =
    wrongMaxes.length > 1
      ? `Ein Text zählt als richtig, wenn höchstens einer von je fünf Sätzen nicht stimmt.`
      : `${textBlocks.length > 1 ? 'Ein' : 'Der'} Text zählt als richtig, wenn höchstens ${(wrongMaxes[0] ?? 1) === 1 ? 'ein Satz' : `${wrongMaxes[0]} Sätze`} nicht stimmt.`
</script>

<svelte:window {onkeydown} />
<svelte:document onvisibilitychange={onvisibility} />

<svelte:head><title>{lesson ? lesson.title : name} – Momozì 2</title></svelte:head>

{#snippet choiceView(c: ExamChoice)}
  {#if typeof c !== 'string' && 'part' in c}
    <span class="opt-part" lang="zh-Hans"><BausteinGlyph part={c.part} label={c.part} /></span>
  {:else if typeof c === 'string'}
    {@const w = word(c)}
    {#if w}
      {#if pinyin}<span class="opt-py"><Pinyin s={w.s} n={w.n} /></span>{/if}
      <span class="opt-hz" lang="zh-Hans"><Hanzi s={w.s} n={w.n} /></span>
    {/if}
  {:else}
    <span class="opt-line"><SentenceText s={c} {pinyin} size="sm" tappable={false} /></span>
  {/if}
{/snippet}

<!-- kurzes Wort statt eines Bilds (Hören 1 und 3, Lesen 1): Pinyin darüber, die Zeichen so groß, wie die Kachel es
     erlaubt (`--n`: Zahl der Zeichen), damit auch vier Zeichen in einer Zeile stehen; `--p`: Länge des Pinyins, damit
     es meist in eine Zeile passt -->
{#snippet gridWord(c: TextLine)}
  {@const parts = c.words.map((k) => ({ s: k.split('|')[0], n: k.split('|')[1] ?? '' }))}
  {#if pinyin}
    <span class="opt-py" style:--p={parts.map((p) => (p.n ? displayPinyin(p.n) : '')).join(' ').length}>{#each parts as p, j (j)}{j ? ' ' : ''}<Pinyin s={p.s} n={p.n} />{/each}</span>
  {/if}
  <span class="opt-hz" lang="zh-Hans" style:--n={[...c.zh].length}>{#each parts as p, j (j)}<Hanzi s={p.s} n={p.n} />{/each}</span>
{/snippet}

<!-- Schreiben 1: das Wort mit Pinyin, das gesuchte Zeichen in seinem Kästchen nur halb: der gezeigte Baustein und ein
     gestricheltes Feld für den fehlenden, wo er sitzt (`place`), beide auf die halbe Breite oder Höhe gestaucht wie im
     Zeichen; `fill`: Baustein im Feld (gewählt oder Lösung) -->
{#snippet halfWord(it: { word: string; char: number; shown: string; place?: string }, fill: string | null, good = false)}
  <span class="half-word" lang="zh-Hans">
    {#each wordChars(it.word) as c, j (j)}
      <span class="hw-ch">
        <span class="hw-py">{displayPinyin(c.syl)}</span>
        {#if j === it.char}
          <span class="hw-half place-{it.place ?? 'right'}" aria-label="Zeichen mit fehlendem Baustein">
            <span class="hw-shown"><span class="hw-glyph">{it.shown}</span></span>
            <span class="hw-slot" class:filled={!!fill} class:good>{#if fill}<span class="hw-fill"><BausteinGlyph part={fill} label={fill} fit /></span>{/if}</span>
          </span>
        {:else}
          <span class="hw-hz">{c.ch}</span>
        {/if}
      </span>
    {/each}
  </span>
{/snippet}

<!-- Wahlmöglichkeiten mit Buchstaben; `mark`: richtige Wahl kennzeichnen (Beispiel), `onpick`: antippbar -->
{#snippet choiceList(
  list: ExamChoice[],
  opts: { selected?: number | null; mark?: number; onpick?: (c: number) => void; used?: number; compact?: boolean; grid?: boolean },
)}
  {@const words = list.length > 0 && (typeof list[0] === 'string' || 'part' in list[0])}
  <div class="options hsk" class:words class:grid={opts.grid} class:one={!words && !opts.grid} class:compact={opts.compact}>
    {#each list as c, k (k)}
      {@const taken = opts.onpick ? takenBy(k) : []}
      <button
        class="option"
        class:selected={opts.selected === k}
        class:good={opts.mark === k}
        class:example-used={opts.used === k}
        disabled={!opts.onpick}
        aria-pressed={opts.onpick ? opts.selected === k : undefined}
        onclick={() => opts.onpick?.(k)}
      >
        <span class="letter" aria-hidden="true">{LETTERS[k]}</span>
        <span class="sr-only">{LETTERS[k]}:</span>
        {#if opts.grid && typeof c !== 'string' && !('part' in c)}
          {@render gridWord(c)}
        {:else}
          {@render choiceView(c)}
        {/if}
        {#if opts.used === k}
          <span class="taken">Beispiel</span>
        {:else if taken.length}
          <span class="taken">bei {taken.join(', ')}</span>
        {/if}
      </button>
    {/each}
  </div>
{/snippet}

<!-- Lesen 3 in HSK 4: der Text mit nummerierten Lücken (Nummer der Aufgabe), darin die gewählten Satzteile mit ihrem
     Buchstaben; `current`: die Lücke der Aufgabe, die gerade zu sehen ist; `solved`: mit den Lösungen (Auswertung) -->
{#snippet fillText(s: ExamFillSet, slot: string, current: number, solved: boolean)}
  {@const first = tasks.findIndex((t) => t.slot === slot)}
  <p class="fill-text">
    {#each fillPieces(s) as piece, k (k)}
      {#if 'line' in piece}
        <SentenceText s={piece.line} pinyin={solved || pinyin} flow row={solved || pinyin} size="sm" tappable={false} />
      {:else}
        {@const i = first + piece.gap}
        {@const a = solved ? s.items[piece.gap].answer : attempt!.answers[i]}
        {#if a != null && s.options[a]}
          <span class="fill-tag" class:current={i === current} aria-label="Lücke {i + 1}: {LETTERS[a]}">{LETTERS[a]}</span>
          <SentenceText s={s.options[a]} pinyin={solved || pinyin} flow row={solved || pinyin} size="sm" tappable={false} hi={i === current} />
        {:else}
          <button class="fill-gap" class:current={i === current} disabled={solved || i === current} aria-label="Lücke {i + 1}" onclick={() => visit(i)}
            >{i + 1}</button
          >
        {/if}
      {/if}
    {/each}
  </p>
{/snippet}

<!-- Lesen 1 in HSK 5: wie fillText, aber jede Lücke hat ihre eigenen Wahlen (Wörter oder Satzteile) -->
{#snippet clozeText(s: ExamClozeSet, slot: string, current: number, solved: boolean)}
  {@const first = tasks.findIndex((t) => t.slot === slot)}
  <p class="fill-text">
    {#each fillPieces(s) as piece, k (k)}
      {#if 'line' in piece}
        <SentenceText s={piece.line} pinyin={solved || pinyin} flow row={solved || pinyin} size="sm" tappable={false} />
      {:else}
        {@const i = first + piece.gap}
        {@const it = s.items[piece.gap]}
        {@const a = solved ? it.answer : attempt!.answers[i]}
        {#if a != null && it.options[a]}
          <span class="fill-tag" class:current={i === current} aria-label="Lücke {i + 1}: {LETTERS[a]}">{LETTERS[a]}</span>
          <SentenceText s={it.options[a]} pinyin={solved || pinyin} flow row={solved || pinyin} size="sm" tappable={false} hi={i === current} />
        {:else}
          <button class="fill-gap" class:current={i === current} disabled={solved || i === current} aria-label="Lücke {i + 1}" onclick={() => visit(i)}
            >{i + 1}</button
          >
        {/if}
      {/if}
    {/each}
  </p>
{/snippet}

<!-- Lesen 2 in HSK 5: oben die fünf Stellen mit dem gewählten Absatz (antippen springt zur Stelle), darunter die
     Absätze A–E, jeder mit der Stelle, an die er gelegt ist; `solved`: mit den Lösungen (Auswertung) -->
{#snippet orderView(s: ExamOrderSet, slot: string, current: number, solved: boolean)}
  {@const first = tasks.findIndex((t) => t.slot === slot)}
  {@const placed = s.items.map((it, k) => (solved ? it.answer : attempt!.answers[first + k]))}
  <ol class="order-row" aria-label="Reihenfolge der Absätze">
    {#each s.items as _, k (k)}
      {@const a = placed[k]}
      <li>
        <button class="order-slot" class:current={first + k === current} class:filled={a != null} disabled={solved || first + k === current} onclick={() => visit(first + k)}>
          <span class="order-no">{k + 1}</span><span class="order-letter">{a != null ? LETTERS[a] : '?'}</span>
        </button>
      </li>
    {/each}
  </ol>
  <div class="order-paras">
    {#each s.paras as para, j (j)}
      {@const at = placed.indexOf(j)}
      <div class="order-para" class:placed={at >= 0}>
        <span class="letter" aria-hidden="true">{LETTERS[j]}</span>
        <div class="order-text">
          {#each para as l (l.id)}
            <SentenceText s={l} pinyin={solved || pinyin} flow row={solved || pinyin} size="sm" tappable={false} />
          {/each}
          {#if at >= 0}<span class="taken">an Stelle {at + 1}</span>{/if}
        </div>
      </div>
    {/each}
  </div>
{/snippet}

<!-- Beispiel eines Blocks, wie es im Prüfungsheft steht: mit der Lösung -->
{#snippet example(t: ExamTask)}
  {@const sets = attempt!.sets}
  {@const form = t.form}
  {@const id = sets[t.slot]}
  {@const sol = exampleSolution(file, sets, form, t.slot)}
  <div class="example">
    <p class="ex-head">Beispiel</p>
    {#if isHearForm(form)}
      {@const lines = heardLines(form, id, 'example')}
      {@const key = `ex:${t.slot}`}
      <button class="btn small listen" onclick={() => void playLines(key, lines)}>
        <Icon name={reviewing === key ? 'stop' : 'speaker'} size={18} />{reviewing === key ? 'Anhalten' : 'Beispiel anhören'}
      </button>
      {@render choiceList(exampleChoices(form, t.slot), { mark: sol, grid: wordGrid(form) })}
    {:else if form === 'readMatch' || form === 'readReply'}
      {@const s = setById(file, form, id)}
      {#if s}
        <div class="sentence-left"><SentenceText s={s.example.line} {pinyin} size="sm" tappable={false} /></div>
        <p class="ex-answer">
          <span class="letter good" aria-hidden="true">{LETTERS[sol]}</span>
          <span class="opt-line"><SentenceText s={s.options[sol]} {pinyin} size="sm" tappable={false} /></span>
        </p>
      {/if}
    {:else if form === 'readGap'}
      {@const s = setById(file, 'readGap', id)}
      {#if s}
        {#if s.example.before}
          <div class="sentence-left said"><span class="who" aria-hidden="true">A</span><SentenceText s={s.example.before} {pinyin} size="sm" tappable={false} /></div>
        {/if}
        <div class="sentence-left" class:said={!!s.example.before}>
          {#if s.example.before}<span class="who" aria-hidden="true">B</span>{/if}
          <SentenceText s={s.example.line} {pinyin} size="sm" tappable={false} gap={s.example.gap} fill={s.options[sol]} fillState="good" />
        </div>
        <p class="ex-answer"><span class="letter good" aria-hidden="true">{LETTERS[sol]}</span>{@render choiceView(s.options[sol])}</p>
      {/if}
    {:else if form === 'writePart'}
      {@const s = setById(file, 'writePart', id)}
      {#if s}
        {@render halfWord(s.example, s.options[sol] ?? null, true)}
        {@render choiceList(choicesOf(file, sets, t), { mark: sol })}
      {/if}
    {:else if form === 'writeChar'}
      {@const s = setById(file, 'writeChar', id)}
      {#if s}
        <div class="sentence-left">
          <SentenceText s={s.example.line} {pinyin} size="sm" tappable={false} hole={{ word: s.example.gap, char: s.example.char ?? 0 }} />
        </div>
        <p class="ex-answer"><span class="written good" lang="zh-Hans">{charToWrite(s.example)}</span>geschrieben auf der Schreibfläche</p>
      {/if}
    {:else if form === 'writeSentence'}
      {@const s = setById(file, 'writeSentence', id)}
      {#if s}
        {@const [gw, gp = ''] = s.example.line.words[s.example.word].split('|')}
        <p class="ex-de">{s.example.line.de}</p>
        <p class="ex-answer">Mit dem Wort <span class="written" lang="zh-Hans"><Hanzi s={gw} n={gp} /></span></p>
        <div class="sentence-left"><SentenceText s={s.example.line} {pinyin} size="sm" tappable={false} /></div>
      {/if}
    {:else}
      {@const s = setById(file, 'readText', id)}
      {#if s}
        {#each s.example.text ?? [] as l (l.id)}
          <div class="sentence-left"><SentenceText s={l} {pinyin} size="sm" tappable={false} /></div>
        {/each}
        <div class="sentence-left star"><span aria-hidden="true">★</span><SentenceText s={s.example.ask} {pinyin} size="sm" tappable={false} /></div>
        {@render choiceList(s.example.options, { mark: sol })}
      {/if}
    {/if}
  </div>
{/snippet}

<!-- Aufgabe in der Auswertung: Text mit Übersetzung, Lösung, eigene Antwort -->
{#snippet review(i: number)}
  {@const t = tasks[i]}
  {@const sets = attempt!.sets}
  {@const list = choicesOf(file, sets, t)}
  {@const sol = solutionOf(file, sets, t)}
  {@const given = attempt!.answers[i]}
  {@const p = partOf(t.form)}
  {@const id = sets[t.slot]}
  <li class="miss" class:ok={isRight(file, sets, t, given)}>
    <span class="miss-kind">Aufgabe {i + 1} · {SECTION_NAMES[p.section]} {partNumber(p, t.block)}</span>
    {#if isHearForm(t.form)}
      {@const lines = heardLines(t.form, id, t.item, true)}
      {@const key = `r:${i}`}
      <div class="heard">
        <button class="icon-btn play" aria-label={reviewing === key ? 'Anhalten' : 'Anhören'} onclick={() => void playLines(key, lines)}>
          <Icon name={reviewing === key ? 'stop' : 'speaker'} size={20} />
        </button>
        <div class="heard-lines">
          {#each lines as l (l.id)}
            <div class="sentence-left"><SentenceText s={l} size="sm" pinyin /></div>
            <p class="de">{l.de}</p>
          {/each}
        </div>
      </div>
    {:else if t.form === 'readMatch' || t.form === 'readReply'}
      {@const s = setById(file, t.form, id)?.items[t.item]}
      {#if s}
        <div class="sentence-left"><SentenceText s={s.line} size="sm" pinyin /></div>
        <p class="de">{s.line.de}</p>
      {/if}
    {:else if t.form === 'writePart'}
      {@const s = setById(file, 'writePart', id)?.items[t.item]}
      {#if s}
        {@const w = word(s.word)}
        {@render halfWord(s, list[sol] && typeof list[sol] !== 'string' && 'part' in list[sol] ? list[sol].part : null, true)}
        <p class="de"><span lang="zh-Hans" class="zh-given">{w?.s}</span> {w?.m}</p>
      {/if}
    {:else if t.form === 'writeChar'}
      {@const s = setById(file, 'writeChar', id)?.items[t.item]}
      {#if s}
        <div class="sentence-left"><SentenceText s={s.line} size="sm" pinyin /></div>
        <p class="de">{s.line.de}</p>
      {/if}
    {:else if t.form === 'readGap'}
      {@const s = setById(file, 'readGap', id)?.items[t.item]}
      {#if s}
        {#if s.before}
          <div class="sentence-left"><SentenceText s={s.before} size="sm" pinyin /></div>
          <p class="de">{s.before.de}</p>
        {/if}
        <div class="sentence-left"><SentenceText s={s.line} size="sm" pinyin gap={s.gap} fill={s.line.words[s.gap]} fillState="good" /></div>
        <p class="de">{s.line.de}</p>
      {/if}
    {:else if t.form === 'readFill'}
      {@const s = setById(file, 'readFill', id)}
      {#if s}
        {@render fillText(s, t.slot, i, true)}
      {/if}
    {:else if t.form === 'readCloze'}
      {@const s = setById(file, 'readCloze', id)}
      {#if s}
        {@render clozeText(s, t.slot, i, true)}
      {/if}
    {:else if t.form === 'readOrder'}
      {@const s = setById(file, 'readOrder', id)}
      {@const para = s?.paras[s.items[t.item]?.answer ?? -1]}
      {#if para}
        <p class="de">An Stelle {t.item + 1} steht:</p>
        {#each para as l (l.id)}
          <div class="sentence-left"><SentenceText s={l} size="sm" pinyin /></div>
          <p class="de">{l.de}</p>
        {/each}
      {/if}
    {:else if t.form === 'writeText'}
      {@const s = setById(file, 'writeText', id)?.items[t.item]}
      {#if s}
        {@const res = textResult(s, attempt!.typed?.[i], isName)}
        {@const mine = typedLines(attempt!.typed?.[i], s.lines.length)}
        <p class="de">Thema: {s.topic} · {res.right.filter(Boolean).length} von {s.lines.length} Sätzen richtig</p>
        {#each s.lines as l, k (k)}
          <div class="text-line">
            <p class="de">{k + 1}. {l.line.de}</p>
            <div class="sentence-left"><SentenceText s={l.line} size="sm" pinyin /></div>
            {#each (l.alt ?? []).map((ws) => ws.map((x) => x.split('|')[0]).join('')) as other (other)}
              <p class="also">Auch richtig: <span lang="zh-Hans" class="zh-given">{other}</span></p>
            {/each}
            {#if !res.right[k]}
              <p class="yours">
                <Icon name="close" size={16} stroke={2.75} />
                {#if mine[k]}<span class="yours-text">Dein Satz: <span lang="zh-Hans" class="zh-given">{mine[k]}</span></span>{:else}Nicht geschrieben{/if}
              </p>
            {/if}
          </div>
        {/each}
      {/if}
    {:else if t.form === 'writeSentence'}
      {@const s = setById(file, 'writeSentence', id)?.items[t.item]}
      {#if s}
        <p class="de">{s.line.de}</p>
        <div class="sentence-left"><SentenceText s={s.line} size="sm" pinyin /></div>
        {#each (s.alt ?? []).map((ws) => ws.map((k) => k.split('|')[0]).join('')) as other (other)}
          <p class="also">Auch richtig: <span lang="zh-Hans" class="zh-given">{other}</span></p>
        {/each}
        {#if !isRight(file, sets, t, given)}
          <p class="yours">
            <Icon name="close" size={16} stroke={2.75} />
            {#if given == null}
              Keinen Satz geschrieben
            {:else}
              <span class="yours-text">Dein Satz: <span lang="zh-Hans" class="zh-given">{attempt!.typed?.[i] ?? ''}</span></span>
            {/if}
          </p>
        {/if}
      {/if}
    {:else}
      {@const its = setById(file, 'readText', id)?.items}
      {@const s = its?.[t.item]}
      {#if its && s}
        {#each textOf(its, t.item) as l (l.id)}
          <div class="sentence-left"><SentenceText s={l} size="sm" pinyin /></div>
          <p class="de">{l.de}</p>
        {/each}
        <div class="sentence-left star"><span aria-hidden="true">★</span><SentenceText s={s.ask} size="sm" pinyin /></div>
        <p class="de">{s.ask.de}</p>
      {/if}
    {/if}
    {#if t.form === 'writeChar'}
      {@const s = setById(file, 'writeChar', id)?.items[t.item]}
      {#if s}
        <p class="right"><span class="written good" lang="zh-Hans">{charToWrite(s)}</span><span class="ans-de">das gesuchte Zeichen</span></p>
      {/if}
      {#if given !== sol}
        <p class="yours">
          <Icon name="close" size={16} stroke={2.75} />
          {given == null ? 'Nicht geschrieben' : 'Nicht ohne Hilfe geschrieben'}
        </p>
      {/if}
    {:else if !isWriteForm(t.form) && sol >= 0}
      {@const right = list[sol]}
      {@const rt = choiceText(right)}
      <p class="right">
        <span class="letter good" aria-hidden="true">{LETTERS[sol]}</span>
        <span>{#if rt.zh}<span lang="zh-Hans" class="zh-given">{rt.zh}</span>{' '}{/if}<span class="ans-de">{rt.de}</span></span>
      </p>
    {/if}
    {#if given !== sol && !isWriteForm(t.form)}
      <p class="yours">
        <Icon name="close" size={16} stroke={2.75} />
        {#if given == null}
          Keine Antwort
        {:else}
          {@const g = list[given]}
          {@const gt = choiceText(g)}
          <span class="yours-text">
            Deine Antwort: {LETTERS[given]}
            {#if gt.zh}<span lang="zh-Hans" class="zh-given">{gt.zh}</span>{/if}
            <span class="ans-de">{gt.de}</span>
          </span>
        {/if}
      </p>
    {/if}
  </li>
{/snippet}

<div class={tint} style:display="contents">
<div class="exam">
  <div class="top">
    <button class="icon-btn" aria-label={phase === 'run' ? 'Test unterbrechen' : 'Schließen'} onclick={close}><Icon name="close" /></button>
    {#if phase === 'run' && attempt}
      <!-- ein Stück je Teil, gefüllt mit den beantworteten Aufgaben -->
      <div
        class="progress"
        role="progressbar"
        aria-label="Fortschritt"
        aria-valuemin={0}
        aria-valuemax={tasks.length}
        aria-valuenow={attempt.answers.filter((a) => a != null).length}
      >
        {#each layout.parts as p (p.form)}
          <span class="seg" style:flex-grow={partSize(p)}><span class="fill-x" style:--p={(100 * filledOf(p.form)) / partSize(p)}></span></span>
        {/each}
      </div>
      {#if reading}
        <span class="clock" class:urgent={left < 60_000} role="timer" aria-label="Zeit übrig: {clock(left)}">
          <Icon name="clock" size={18} />{clock(left)}
        </span>
      {:else}
        <span class="clock quiet"><Icon name="headphones" size={18} />Hören</span>
      {/if}
      <QuickMenu bind:open={menuOpen} fixedPinyin={attempt.pinyin} />
    {:else}
      <div class="grow"></div>
    {/if}
  </div>

  <!-- Platz unter dem Inhalt für die Leiste unten: zwei Gruppen je Zeile (vier am breiten Bildschirm, dann reicht der Grundwert) -->
  <div class="body" style:--chip-rows={Math.ceil(timedSlots.length / 2)}>
    {#if error}
      <p class="notice" role="alert">Das hat nicht geklappt: {error}</p>
    {/if}
    {#if !exists}
      <div class="empty">
        <p>{lesson ? `Für HSK ${level} gibt es noch keine Aufgaben für den ${name}.` : 'Diesen Test gibt es nicht (mehr).'}</p>
        <button class="btn primary" onclick={leave}>Zum Lernpfad</button>
      </div>
    {:else if phase === 'loading'}
      <p class="muted center loading">Test wird vorbereitet …</p>
    {:else if phase === 'start'}
      <section class="start-page">
        <span class="badge-icon" aria-hidden="true"><Icon name="trophy" size={36} /></span>
        <h1>{name} HSK {level}{lesson && isMidTest(lesson) ? ' · Band 1' : ''}</h1>
        <!-- das Wichtigste in drei Sätzen; wie die Teile im Einzelnen laufen, steht aufgeklappt darunter -->
        <ul class="facts core">
          <li>
            <strong>{tasks.length} Aufgaben</strong> wie in der offiziellen HSK-Prüfung{level > OFFICIAL_PINYIN_MAX_LEVEL ? ', dort ganz ohne Pinyin' : ''}, erst
            Hören, dann {writing ? 'Lesen und Schreiben' : 'Lesen'}. Plane etwa <strong>{layout.minutes} Minuten</strong> ein.
          </li>
          <li>
            Das Hören läuft von selbst weiter, am besten mit Kopfhörern und am Stück. Auf iPhone und iPad klingt es auch bei
            Stummschalter, nur andere Musik hält dann an.
          </li>
          <li>Bestanden hast du ab <strong>{examNeeded(tasks.length)} von {tasks.length} Punkten</strong>. Ob deine Antworten richtig sind, siehst du am Ende.</li>
        </ul>
        <details class="more" {@attach disclose}>
          <summary>Wie läuft der Test ab?</summary>
          <ul class="facts">
            <li>
              Das ist keine normale Lektion, sondern eine Prüfung über alles aus {lesson && isMidTest(lesson) ? `Band 1 von HSK ${level}` : `HSK ${level}`}: Aufgabenformen, Reihenfolge und Zeit
              wie im Original, mit {num(layout.parts.length)} Teilen zu {partSizesText} Aufgaben.{hasForm('hearWord') || hasForm('hearMatch') || hasForm('readMatch')
                ? ' Wo die Prüfung Fotos zeigt, wählst du hier Wörter in Zeichen.'
                : ''}
            </li>
            <li>
              <strong>Hören, {hearCount} Aufgaben:</strong> Jede hörst du {EXAM_HEAR_PLAYS === 2 ? 'zweimal' : `${EXAM_HEAR_PLAYS}-mal`}, danach
              bleiben dir {EXAM_ANSWER_TIME / 1000} Sekunden. Es geht von selbst weiter, zurück geht es nicht.
            </li>
            <li>
              <strong>{writing ? 'Lesen und Schreiben' : 'Lesen'}, {timedCount} Aufgaben in {readMinutes} Minuten:</strong> Eine Uhr läuft für
              alle zusammen. Du kannst zwischen den Aufgaben springen und Antworten ändern.
            </li>
            {#if writing && hasForm('writeChar')}
              <li>
                Im Schreiben {hasForm('writePart') ? 'ergänzt du halbe Zeichen und schreibst' : 'schreibst du'} Zeichen aus dem
                Kopf, ohne Hinweise{hasForm('writeSentence') ? ', und tippst Sätze mit der Pinyin-Tastatur' : ''}. Gelingt ein Strich nach
                {NUMBERS[EXAM_STROKE_TRIES - 1]} Versuchen nicht, wird er vorgegeben, und das Zeichen zählt als falsch.
              </li>
            {:else if writing}
              <li>
                Im Schreiben tippst du {writeIntro} mit der Pinyin-Tastatur. Es zählen die Zeichen, nicht die Satzzeichen.{hasForm('writeText')
                  ? ` ${textRule}`
                  : ''}
              </li>
            {/if}
            <li>Unterbrichst du, beginnt eine Höraufgabe von vorn und die Uhr hält an.</li>
            <li>
              Die Grenze zum Bestehen liegt bewusst höher als in der echten Prüfung, wo bisher 60 Prozent der Punkte reichten. Wer
              hier besteht, hat dort Luft.
            </li>
          </ul>
        </details>
        {#if !audioOk}
          <p class="notice">Für das Hören fehlt gerade die Aussprache. Sie lädt, sobald du online bist; dann kannst du starten.</p>
        {:else if saved}
          <p class="notice">
            Du hast schon angefangen ({saved.pinyin ? 'mit' : 'ohne'} Pinyin): {saved.answers.filter((a) => a != null).length} von
            {tasks.length} Aufgaben beantwortet. Du kannst dort weitermachen oder neu anfangen, mit anderen Aufgaben.
          </p>
        {/if}
      </section>
    {:else if phase === 'result' && done && attempt}
      {@const r = done.result}
      <div class="done">
        <div class="score rise" style="--d: 0.05s" class:passed={r.passed}>
          <strong>{r.correct}</strong><span>von {r.total}</span>
        </div>
        <h1 class="rise" style="--d: 0.15s">
          {r.passed ? 'Bestanden' : 'Noch nicht bestanden'}: {r.correct} von {r.total} Punkten ({r.percent} %)
        </h1>
        <p class="mode rise" style="--d: 0.18s">{attempt.pinyin ? 'Mit Pinyin' : 'Ohne Pinyin'}</p>
        {#if done.timeUp}
          <p class="time-up rise" style="--d: 0.2s">Die Zeit war um, darum wurde abgegeben.</p>
        {/if}
        <p class="verdict rise" style="--d: 0.2s">
          {#if r.passed}
            Du bist bereit für die offizielle HSK-{level}-Prüfung.
          {:else}
            Übe noch etwas mehr, bevor du dich zur offiziellen Prüfung anmeldest. Den Test kannst du jederzeit wiederholen, mit
            anderen Aufgaben.
          {/if}
        </p>
        <p class="xp rise" style="--d: 0.3s">+<CountUp to={done.xp} /> XP</p>

        <ul class="parts rise" style="--d: 0.35s" aria-label="Punkte je Teil">
          {#each r.sections as s (s.id)}
            <li class="section">
              <span class="name">
                <span class="title">{SECTION_NAMES[s.id]}</span>
                <span class="bar" aria-hidden="true"><span style="width: {(100 * s.correct) / s.total}%"></span></span>
              </span>
              <span class="count">{s.correct}/{s.total}</span>
            </li>
            {#each r.parts.filter((p) => partOf(p.form).section === s.id) as p (p.form)}
              {@const info = partOf(p.form)}
              <li class="sub">
                <span class="name">
                  <span class="title">Teil {partNumbers(info)} · {info.name}</span>
                  <span class="bar" aria-hidden="true"><span style="width: {(100 * p.correct) / p.total}%"></span></span>
                </span>
                <span class="count">{p.correct}/{p.total}</span>
              </li>
            {/each}
          {/each}
        </ul>
        <p class="muted small need">Zum Bestehen nötig: {r.needed} von {r.total} Punkten</p>

        {#if r.wrong.length}
          <section class="misses" aria-labelledby="misses-head">
            <h2 id="misses-head">{r.wrong.length === 1 ? 'Dein Fehler' : `Deine ${r.wrong.length} Fehler`}</h2>
            <ol>
              {#each r.wrong as i (i)}
                {@render review(i)}
              {/each}
            </ol>
          </section>
        {/if}
        {#if r.correct > 0}
          <details class="all" {@attach disclose}>
            <summary>{r.wrong.length ? 'Die richtig gelösten Aufgaben' : 'Alle Aufgaben'} mit Übersetzung</summary>
            <ol>
              {#each tasks as _, i (i)}
                {#if !r.wrong.includes(i)}
                  {@render review(i)}
                {/if}
              {/each}
            </ol>
          </details>
        {/if}
      </div>
    {:else if phase === 'run' && attempt && panel}
      <section class="part-window card-in" aria-labelledby="window-head">
        {#if panel.kind === 'submit'}
          {@const open = tasks.filter((_, i) => i >= timed.start && attempt!.answers[i] == null).length}
          <h1 id="window-head">Test abgeben?</h1>
          <p class="warn">Danach kannst du nichts mehr ändern und siehst deine Auswertung.</p>
          <p>Du hast noch {clock(left)} Minuten Zeit.</p>
          {#if open}
            <p class="open">
              {open === 1 ? 'Eine Aufgabe ist noch offen, sie zählt' : `${open} Aufgaben sind noch offen, sie zählen`} als falsch.
            </p>
          {/if}
        {:else if panel.kind === 'pause'}
          <h1 id="window-head">Pause</h1>
          <p>Weiter geht es mit Aufgabe {at + 1}. Du hörst sie noch einmal von vorn.</p>
        {:else}
          {@const pt = panel.task}
          {@const p = partOf(pt.form)}
          {@const sec = sections.indexOf(p.section)}
          {#if tasks.findIndex((t) => partOf(t.form).section === p.section) === at}
            <div class="section-info">
              <p class="kicker">Abschnitt {sec + 1} von {sections.length}</p>
              <h2>{SECTION_NAMES[p.section]}</h2>
              {#if p.section === 'hoeren'}
                <p>
                  Jede Aufgabe hörst du zweimal, danach bleiben dir ein paar Sekunden für die Antwort. Dann geht es von selbst weiter,
                  zurück geht es nicht.
                </p>
              {:else if sec === sections.indexOf('hoeren') + 1}
                <p>
                  {timedCount} Aufgaben in {readMinutes} Minuten{writing ? ', Lesen und Schreiben zusammen' : ''}. Die Uhr beginnt mit dem ersten
                  Teil und läuft für alle zusammen. Unten kannst du zwischen den Aufgaben springen.
                </p>
              {:else}
                <p>
                  {countOf(p.section)} Aufgaben. Die Uhr läuft weiter; unten kannst du auch zurück zu den Aufgaben im Lesen. Geschrieben wird
                  ohne Hinweise.
                </p>
              {/if}
            </div>
          {/if}
          <p class="kicker">
            {sectionOf(pt.form)} · Teil {partNumber(p, pt.block)}{p.blocks > 1 && shared(p.form)
              ? `, Aufgaben ${blockStart(p, pt.block) + 1} bis ${blockStart(p, pt.block) + blockSize(p, pt.block)}`
              : ''}
          </p>
          <h1 id="window-head">{p.name}</h1>
          <p>{p.info}</p>
          {#if pt.block && p.blockInfo?.[pt.block]}
            <p>{p.blockInfo[pt.block]}</p>
          {:else if pt.block}
            <p>Jetzt kommen neue Wahlmöglichkeiten von A bis F, mit einem eigenen Beispiel.</p>
          {/if}
          {#if hasExample(pt.form)}
            {@render example(pt)}
          {/if}
        {/if}
      </section>
    {:else if phase === 'run' && attempt && task && part}
      <p class="where">
        <span class="part">{SECTION_NAMES[part.section]} · Teil {partNumber(part, task.block)}</span>
        {#if !inHoeren(at) && hasExample(task.form)}
          <button class="link" onclick={() => (showExample = true)}>Beispiel</button>
        {/if}
        <span class="muted">Aufgabe {at + 1} von {tasks.length}</span>
      </p>
      {#key at}
        <div class="card-in task ex thumb">
          {#if inHoeren(at)}
            <!-- nichts zu lesen außer den Antworten, wie im Prüfungsheft -->
            <div class="listening" aria-live="polite">
              <span class="ear" class:on={hear?.stage === 'play'} aria-hidden="true"><Icon name="headphones" size={30} /></span>
              <span class="listening-text">
                {#if !hear}
                  …
                {:else if hear.stage === 'answer'}
                  Zeit zum Antworten
                {:else}
                  {hear.pass === 1 ? 'Erstes' : 'Zweites'} Hören
                {/if}
              </span>
              {#if hear?.stage === 'answer'}
                {#key hear.ends}
                  <!-- bei „Bewegung reduzieren“ (keine CSS-Animation) schrumpft der Balken in Sekundenschritten mit der Anzeige daneben -->
                  <span class="answer-bar" aria-hidden="true"
                    ><span
                      style:animation-duration="{EXAM_ANSWER_TIME}ms"
                      style:transform={still() ? `scaleX(${Math.max(0, Math.min(1, (hear.ends - now) / EXAM_ANSWER_TIME))})` : undefined}
                    ></span></span
                  >
                {/key}
                <span class="muted small">noch {Math.max(0, Math.ceil((hear.ends - now) / 1000))} s</span>
              {/if}
            </div>
            {#if followUp(at)}
              <p class="next-q">{cap(ORDINAL[followUp(at)] ?? `${followUp(at)}.`)} Frage zum selben {task.form === 'hearTalk' ? 'Gespräch' : 'Text'}</p>
            {/if}
            {@render choiceList(choices, {
              selected: answerAt,
              onpick: choose,
              used: shared(task.form) ? exampleSolution(file, attempt.sets, task.form, task.slot) : undefined,
              grid: wordGrid(task.form),
            })}
            {@const later = laterQuestions(at)}
            {#each later as opts, k (k)}
              <div class="later">
                <p class="next-q">Danach kommt eine {ORDINAL[k + 2] ?? `${k + 2}.`} Frage zum selben {task.form === 'hearTalk' ? 'Gespräch' : 'Text'}:</p>
                {@render choiceList(opts, { compact: true })}
              </div>
            {/each}
          {:else if task.form === 'readMatch'}
            {@const s = setById(file, 'readMatch', attempt.sets[task.slot])}
            {#if s}
              <div class="prompt"><SentenceText s={s.items[task.item].line} {pinyin} tappable={false} /></div>
              {@render choiceList(choices, { selected: answerAt, onpick: choose, used: s.example.answer, grid: true })}
            {/if}
          {:else if task.form === 'readReply'}
            {@const s = setById(file, 'readReply', attempt.sets[task.slot])}
            {#if s}
              <div class="prompt"><SentenceText s={s.items[task.item].line} {pinyin} tappable={false} /></div>
              {@render choiceList(choices, { selected: answerAt, onpick: choose, used: s.example.answer, compact: true })}
            {/if}
          {:else if task.form === 'readGap'}
            {@const s = setById(file, 'readGap', attempt.sets[task.slot])}
            {#if s}
              {@const it = s.items[task.item]}
              {#if it.before}
                <div class="prompt said"><span class="who" aria-hidden="true">A</span><SentenceText s={it.before} {pinyin} tappable={false} /></div>
              {/if}
              <div class="prompt" class:said={!!it.before}>
                {#if it.before}<span class="who" aria-hidden="true">B</span>{/if}
                <SentenceText
                  s={it.line}
                  {pinyin}
                  tappable={false}
                  gap={it.gap}
                  fill={answerAt != null ? (s.options[answerAt] ?? null) : null}
                />
              </div>
              {@render choiceList(choices, { selected: answerAt, onpick: choose, used: exampleSolution(file, attempt.sets, 'readGap', task.slot) })}
            {/if}
          {:else if task.form === 'writePart'}
            {@const s = setById(file, 'writePart', attempt.sets[task.slot])}
            {#if s}
              {@const picked = answerAt != null ? s.options[answerAt] : null}
              <div class="prompt">{@render halfWord(s.items[task.item], picked ?? null)}</div>
              {@render choiceList(choices, { selected: answerAt, onpick: choose, used: s.example.answer })}
            {/if}
          {:else if task.form === 'writeChar'}
            {@const it = setById(file, 'writeChar', attempt.sets[task.slot])?.items[task.item]}
            {#if it}
              <div class="prompt">
                <SentenceText s={it.line} {pinyin} tappable={false} hole={{ word: it.gap, char: it.char ?? 0 }} />
              </div>
              {#if answerAt != null && !writeAgain}
                <div class="write-done">
                  <p>Deine Antwort ist gespeichert. Ob sie stimmt, siehst du am Ende.</p>
                  <button class="btn small" onclick={() => (writeAgain = true)}>Noch einmal schreiben</button>
                </div>
              {:else}
                <div class="write-pad">
                  <WritingPad
                    char={charToWrite(it)}
                    mode="test"
                    givenAfter={EXAM_STROKE_TRIES}
                    maxSize={300}
                    reserve={420}
                    oncomplete={(r) => written(writtenRight(r))}
                  />
                  <button class="btn small" onclick={() => written(false)}>Weiß ich nicht</button>
                </div>
              {/if}
            {/if}
          {:else if task.form === 'readFill'}
            {@const s = setById(file, 'readFill', attempt.sets[task.slot])}
            {#if s}
              <div class="text-block">{@render fillText(s, task.slot, at, false)}</div>
              {@render choiceList(choices, { selected: answerAt, onpick: choose, compact: true })}
            {/if}
          {:else if task.form === 'readCloze'}
            {@const s = setById(file, 'readCloze', attempt.sets[task.slot])}
            {#if s}
              <div class="text-block">{@render clozeText(s, task.slot, at, false)}</div>
              {@render choiceList(choices, { selected: answerAt, onpick: choose, compact: true })}
            {/if}
          {:else if task.form === 'readOrder'}
            {@const s = setById(file, 'readOrder', attempt.sets[task.slot])}
            {#if s}
              {@render orderView(s, task.slot, at, false)}
              <p class="next-q">Welcher Absatz steht an Stelle {task.item + 1}?</p>
              <!-- nur die Buchstaben: Die Absätze stehen schon ganz darüber -->
              <div class="order-pick">
                {#each s.paras as _, j (j)}
                  {@const taken = takenBy(j)}
                  <button class="option" class:selected={answerAt === j} aria-pressed={answerAt === j} onclick={() => choose(j)}>
                    <span class="letter">{LETTERS[j]}</span>
                    {#if taken.length}<span class="taken">bei {taken.join(', ')}</span>{/if}
                  </button>
                {/each}
              </div>
            {/if}
          {:else if task.form === 'writeText'}
            {@const it = setById(file, 'writeText', attempt.sets[task.slot])?.items[task.item]}
            {#if it}
              {@const mine = typedLines(attempt.typed?.[at], it.lines.length)}
              <p class="topic">Thema: {it.topic}</p>
              <ol class="text-steps" aria-label="Die Sätze des Texts">
                {#each it.lines as l, k (k)}
                  <li>
                    <button class="step" class:current={k === sentence} aria-current={k === sentence ? 'step' : undefined} onclick={() => (sentence = k)}>
                      <span class="step-no" class:typed={!!mine[k]}>{k + 1}</span>
                      <span class="step-text">
                        <span class="step-de">{l.line.de}</span>
                        {#if mine[k]}<span class="step-zh" lang="zh-Hans">{mine[k]}</span>{/if}
                      </span>
                    </button>
                  </li>
                {/each}
              </ol>
              {#key `${at}:${sentence}`}
                <TypeSentence
                  item={textSentence(it.lines[sentence])}
                  {level}
                  text={mine[sentence]}
                  {pinyin}
                  prompt={false}
                  active={!panel && !showExample && !confirmExit && !menuOpen && !saving}
                  seed={seedFrom(`${attempt.started}|${at}|${sentence}`)}
                  onchange={(t) => typedText(sentence, t)}
                  ondone={nextSentence}
                />
              {/key}
            {/if}
          {:else if task.form === 'writeSentence'}
            {@const it = setById(file, 'writeSentence', attempt.sets[task.slot])?.items[task.item]}
            {#if it}
              <TypeSentence
                item={it}
                {level}
                text={attempt.typed?.[at] ?? ''}
                {pinyin}
                active={!panel && !showExample && !confirmExit && !menuOpen && !saving}
                seed={seedFrom(`${attempt.started}|${at}`)}
                onchange={typedSentence}
              />
            {/if}
          {:else}
            {@const its = setById(file, 'readText', attempt.sets[task.slot])?.items}
            {@const it = its?.[task.item]}
            {#if its && it}
              <div class="text-block">
                {#each textOf(its, task.item) as l (l.id)}
                  <div class="sentence-left"><SentenceText s={l} {pinyin} size="sm" tappable={false} /></div>
                {/each}
                <div class="sentence-left star"><span aria-hidden="true">★</span><SentenceText s={it.ask} {pinyin} size="sm" tappable={false} /></div>
              </div>
              {@render choiceList(choices, { selected: answerAt, onpick: choose, compact: true })}
            {/if}
          {/if}
        </div>
      {/key}
    {/if}
  </div>

  {#if exists && phase === 'start'}
    <div class="dock bottom">
      <div class="dock-inner">
        {#if saved && audioOk}
          <button class="btn" onclick={() => (askPinyin = true)}>Neu anfangen</button>
          <button class="btn primary" onclick={() => saved && enter(saved)}>Weitermachen <kbd class="key">↵</kbd></button>
        {:else}
          <button class="btn primary" disabled={!audioOk} onclick={() => (askPinyin = true)}>Test starten <kbd class="key">↵</kbd></button>
        {/if}
      </div>
    </div>
  {:else if phase === 'run' && attempt && panel}
    <div class="dock bottom">
      <div class="dock-inner">
        {#if panel.kind === 'submit'}
          <button class="btn" disabled={saving} onclick={() => showTask(at)}>Zurück</button>
        {/if}
        <button class="btn primary" disabled={saving} bind:this={panelButton} onclick={confirmPanel}>
          {panel.kind === 'submit' ? 'Abgeben' : panel.kind === 'pause' ? 'Weiter' : 'Los geht’s'} <kbd class="key">↵</kbd>
        </button>
      </div>
    </div>
  {:else if phase === 'run' && attempt && task}
    <div class="dock bottom">
      {#if !inHoeren(at)}
        <!-- nach dem Hören: alle Aufgaben mit Uhr, in Gruppen zu fünf (je Block); man springt frei -->
        <!-- am Handy nur der Block der aktuellen Aufgabe, damit die Leiste die Antworten nicht verdeckt; „Alle“ klappt auf -->
        <nav class="task-bar" class:open={allChips} aria-label="Aufgaben mit Uhr">
          {#each timedSlots as slot (slot)}
            <span class="chip-group" class:here={tasks[at]?.slot === slot}>
              {#each tasks as t, i (i)}
                {#if t.slot === slot}
                  <button
                    class="task-chip"
                    class:current={i === at}
                    class:answered={attempt.answers[i] != null}
                    disabled={saving}
                    aria-current={i === at ? 'step' : undefined}
                    aria-label="Aufgabe {i + 1}{attempt.answers[i] != null ? ', beantwortet' : ''}"
                    onclick={() => visit(i)}>{i + 1}</button
                  >
                {/if}
              {/each}
            </span>
          {/each}
          <button class="chips-toggle" aria-expanded={allChips} onclick={() => (allChips = !allChips)}
            >{allChips ? 'Weniger' : 'Alle'}<span class="caret" class:up={allChips} aria-hidden="true"><Icon name="chevron" size={14} /></span></button
          >
        </nav>
      {/if}
      <div class="dock-inner">
        {#if inHoeren(at)}
          <button class="btn primary" disabled={hear?.stage !== 'answer' || answerAt == null} onclick={() => afterHear(at)}>
            Weiter <kbd class="key">↵</kbd>
          </button>
        {:else}
          <button class="btn" disabled={at <= timed.start || saving} onclick={() => visit(at - 1)}>Zurück</button>
          <button class="btn primary" disabled={saving} onclick={nextInReading}>
            {at + 1 < timed.end ? 'Weiter' : 'Abgeben'} <kbd class="key">↵</kbd>
          </button>
        {/if}
      </div>
    </div>
  {:else if phase === 'result'}
    <div class="dock bottom">
      <div class="dock-inner">
        <button class="btn primary" onclick={leave}>Zum Lernpfad <kbd class="key">↵</kbd></button>
      </div>
    </div>
  {/if}
</div>

{#if askPinyin}
  <Popup title="Mit oder ohne Pinyin?" onclose={() => (askPinyin = false)}>
    <p class="ask">
      {#if level <= OFFICIAL_PINYIN_MAX_LEVEL}In der offiziellen Prüfung für HSK 1 und 2 steht Pinyin über den Zeichen.{:else if hasForm('writeChar')}In der
        offiziellen Prüfung für HSK {level} steht kein Pinyin, nur über der Lücke beim Zeichen schreiben.{:else}In der offiziellen Prüfung für HSK {level} steht
        kein Pinyin.{/if}
      Traust du dich ohne?
    </p>
    <div class="choices">
      <button class="btn primary choice" bind:this={withoutButton} onclick={() => begin(false)}>
        <span class="choice-title">Ohne Pinyin</span>
        <span class="choice-note">Nur Zeichen, die größere Herausforderung</span>
      </button>
      <button class="btn choice" onclick={() => begin(true)}>
        <span class="choice-title">Mit Pinyin</span>
        <span class="choice-note">Pinyin steht über allen Zeichen</span>
      </button>
    </div>
  </Popup>
{/if}

{#if showExample && attempt && task}
  <Popup title="{sectionOf(task.form)} · Teil {partNumber(partOf(task.form), task.block)}" onclose={() => (showExample = false)}>
    <p class="ask">{partOf(task.form).info}</p>
    {@render example(task)}
  </Popup>
{/if}

{#if confirmExit}
  <Popup title="Test unterbrechen?" onclose={stay}>
    <p>
      Deine Antworten sind gespeichert. Beim nächsten Öffnen machst du an derselben Stelle weiter{reading
        ? ', die Uhr hält so lange an'
        : '; die laufende Höraufgabe beginnt dann von vorn'}.
    </p>
    <div class="actions">
      <button class="btn" onclick={leave}>Unterbrechen</button>
      <button class="btn primary" onclick={stay}>Weitermachen</button>
    </div>
  </Popup>
{/if}
</div>

<style>
  .exam {
    min-height: 100dvh;
    display: flex;
    flex-direction: column;
  }
  .top {
    width: 100%;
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
    display: flex;
    gap: 4px;
    height: 12px;
  }
  .progress .seg {
    flex: 1 1 0;
    min-width: 0;
    border-radius: 6px;
    background: var(--surface-2);
    overflow: hidden;
  }
  .progress .seg span {
    display: block;
    height: 100%;
    background: var(--accent);
    border-radius: 6px;
  }
  /* Uhr im Lesen, im Hören nur ein ruhiges Schild */
  .clock {
    flex-shrink: 0;
    display: inline-flex;
    align-items: center;
    gap: 5px;
    padding: 4px 10px;
    border-radius: 999px;
    background: var(--surface-2);
    font-weight: 750;
    font-size: 0.95rem;
    font-variant-numeric: tabular-nums;
  }
  .clock.quiet {
    font-weight: 650;
    font-size: 0.85rem;
    color: var(--muted);
  }
  .clock.urgent {
    background: var(--bad-soft);
    color: var(--bad);
  }
  .body {
    flex: 1;
    width: 100%;
    max-width: 680px;
    margin: 0 auto;
    padding: 4px 20px calc(max(190px, 110px + var(--chip-rows, 0) * 34px) + var(--safe-bottom));
  }
  .body:has(> .task) {
    display: flex;
    flex-direction: column;
  }
  .task {
    flex: 1;
  }
  .card-in {
    animation: card-in 0.2s ease-out;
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
  .start-page {
    display: flex;
    flex-direction: column;
    gap: 14px;
    padding-top: 3vh;
  }
  .badge-icon {
    width: 72px;
    height: 72px;
    border-radius: 50%;
    display: inline-flex;
    align-items: center;
    justify-content: center;
    background: var(--accent);
    color: var(--accent-ink);
  }
  .start-page h1 {
    margin: 4px 0 0;
    font-size: 1.6rem;
    line-height: 1.2;
  }
  .lead {
    margin: 0;
    font-size: 1.05rem;
    line-height: 1.45;
    font-weight: 600;
  }
  .more {
    margin-top: 4px;
  }
  .more summary {
    cursor: pointer;
    font-weight: 650;
    color: var(--muted);
    padding: 6px 0;
  }
  .more .facts {
    margin-top: 6px;
    color: var(--muted);
  }
  .facts {
    margin: 0;
    padding-left: 1.2em;
    display: flex;
    flex-direction: column;
    gap: 8px;
    line-height: 1.45;
  }
  .where {
    display: flex;
    flex-wrap: wrap;
    align-items: baseline;
    gap: 4px 12px;
    margin: 6px 0 4px;
    font-size: 0.85rem;
  }
  .where .muted {
    margin-left: auto;
  }
  .part {
    font-size: 0.78rem;
    font-weight: 750;
    letter-spacing: 0.06em;
    text-transform: uppercase;
    color: var(--accent);
  }
  .link {
    border: 0;
    padding: 0;
    background: none;
    color: var(--ink);
    font: inherit;
    font-weight: 650;
    text-decoration: underline;
    text-underline-offset: 3px;
    cursor: pointer;
  }
  /* Hören: was gerade geschieht */
  .listening {
    display: flex;
    flex-direction: column;
    align-items: center;
    gap: 8px;
    padding: 4vh 0 2vh;
    text-align: center;
  }
  .ear {
    width: 76px;
    height: 76px;
    border-radius: 50%;
    display: inline-flex;
    align-items: center;
    justify-content: center;
    background: var(--surface-2);
    color: var(--muted);
    transition:
      background 0.2s,
      color 0.2s;
  }
  .ear.on {
    background: var(--accent-soft);
    color: var(--accent);
    animation: ear 1.4s ease-in-out infinite;
  }
  @keyframes ear {
    50% {
      transform: scale(1.06);
    }
  }
  .listening-text {
    font-weight: 700;
    font-size: 1.05rem;
  }
  /* kleine Handys: das Hör-Schild schrumpft, damit die Antworten ohne Scrollen sichtbar bleiben */
  @media (max-height: 620px) {
    .listening {
      gap: 4px;
      padding: 1vh 0;
    }
    .ear {
      width: 52px;
      height: 52px;
    }
  }
  .answer-bar {
    width: min(240px, 70%);
    height: 6px;
    border-radius: 3px;
    background: var(--surface-2);
    overflow: hidden;
  }
  .answer-bar span {
    display: block;
    height: 100%;
    background: var(--accent);
    transform-origin: left;
    animation: answer-time linear forwards;
  }
  @keyframes answer-time {
    from {
      transform: scaleX(1);
    }
    to {
      transform: scaleX(0);
    }
  }
  .prompt {
    display: flex;
    justify-content: center;
    padding: 3vh 0 1vh;
  }
  .text-block {
    display: flex;
    flex-direction: column;
    gap: 10px;
    padding: 2vh 0 1vh;
  }
  /* ohne Pinyin-Zeile (Test ohne Pinyin): Zeichen dicht wie auf dem Prüfungsbogen; die breiteren Zellen sind nur für die
     Silben darüber da. In Lesen 1 und 2 hält `row` die Zeile darum nur frei, wenn Pinyin dasteht */
  .exam :global(.sentence:not(.pinyin) .ch) {
    min-width: var(--hz);
  }
  .sentence-left :global(.sentence) {
    justify-content: flex-start;
  }
  /* HSK 4 Hören 2: Hinweis auf die zweite Frage zum selben Text, ihre Antworten blass darunter wie auf dem Bogen */
  .next-q {
    margin: 4px 0 8px;
    font-size: 0.85rem;
    font-weight: 650;
    color: var(--muted);
  }
  .later {
    margin-top: 18px;
    opacity: 0.7;
  }
  /* HSK 4 Lesen 3: der Text als Fließtext mit nummerierten Lücken; gefüllt steht der gewählte Satzteil darin */
  .fill-text {
    margin: 0;
    display: flex;
    flex-wrap: wrap;
    align-items: flex-end;
    row-gap: 6px;
    line-height: 1.1;
  }
  .fill-gap,
  .fill-tag {
    flex: none;
    align-self: flex-end;
    display: inline-flex;
    align-items: center;
    justify-content: center;
    margin: 0 4px 3px;
    border-radius: 8px;
    font: inherit;
    font-weight: 800;
    font-size: 0.85rem;
  }
  .fill-gap {
    min-width: 54px;
    height: 30px;
    border: 2px dashed var(--line);
    background: var(--surface);
    color: var(--muted);
    cursor: pointer;
  }
  .fill-gap:disabled {
    cursor: default;
  }
  .fill-gap.current {
    border-style: solid;
    border-color: var(--accent);
    color: var(--accent);
  }
  .fill-tag {
    width: 24px;
    height: 24px;
    background: var(--surface-2);
  }
  .fill-tag.current {
    background: var(--accent);
    color: var(--accent-ink);
  }
  /* HSK 5 Lesen 2: fünf Stellen in einer Reihe, darunter die Absätze A–E; gelegte Absätze treten zurück */
  .order-row {
    list-style: none;
    margin: 1vh 0 12px;
    padding: 0;
    display: flex;
    gap: 6px;
  }
  .order-row li {
    flex: 1;
  }
  .order-slot {
    width: 100%;
    display: flex;
    flex-direction: column;
    align-items: center;
    gap: 2px;
    padding: 6px 0;
    border: 2px dashed var(--line);
    border-radius: 10px;
    background: var(--surface);
    color: var(--muted);
    font: inherit;
    cursor: pointer;
  }
  .order-slot:disabled {
    cursor: default;
  }
  .order-slot.filled {
    border-style: solid;
    color: var(--ink);
  }
  .order-slot.current {
    border-style: solid;
    border-color: var(--accent);
    color: var(--accent);
  }
  .order-no {
    font-size: 0.72rem;
    font-weight: 650;
  }
  .order-letter {
    font-weight: 800;
  }
  .order-paras {
    display: grid;
    gap: 10px;
    margin-bottom: 10px;
  }
  .order-para {
    display: flex;
    gap: 10px;
    align-items: flex-start;
  }
  .order-para.placed {
    opacity: 0.6;
  }
  .order-text {
    display: flex;
    flex-wrap: wrap;
    align-items: flex-end;
    row-gap: 6px;
    line-height: 1.1;
  }
  .order-text .taken {
    margin-left: 6px;
  }
  .order-pick {
    display: grid;
    grid-template-columns: repeat(5, 1fr);
    gap: 6px;
  }
  .order-pick .option {
    flex-direction: column;
    justify-content: center;
    gap: 2px;
    padding: 8px 0;
  }
  .order-pick .taken {
    margin: 0;
  }
  /* HSK 4 Schreiben 2: Thema und die deutschen Sätze; der Satz, der gerade getippt wird, ist hervorgehoben */
  .topic {
    margin: 1vh 0 8px;
    font-weight: 750;
  }
  .text-steps {
    list-style: none;
    margin: 0 0 6px;
    padding: 0;
    display: grid;
    gap: 4px;
  }
  .step {
    width: 100%;
    display: flex;
    align-items: flex-start;
    gap: 10px;
    padding: 8px 10px;
    border: 2px solid transparent;
    border-radius: var(--radius);
    background: none;
    color: var(--ink);
    font: inherit;
    text-align: left;
    cursor: pointer;
  }
  .step.current {
    border-color: var(--accent);
    background: var(--surface);
  }
  .step-no {
    flex: none;
    width: 24px;
    height: 24px;
    border-radius: 999px;
    display: inline-flex;
    align-items: center;
    justify-content: center;
    background: var(--surface-2);
    font-weight: 800;
    font-size: 0.8rem;
  }
  .step-no.typed {
    background: var(--accent);
    color: var(--accent-ink);
  }
  .step-text {
    display: grid;
    gap: 2px;
  }
  .step-zh {
    font-family: var(--font-zh);
    font-size: 1.1rem;
    color: var(--muted);
  }
  .text-line {
    display: grid;
    gap: 4px;
    margin-top: 8px;
  }
  /* Stern vor der Frage: neben ihrer ersten Zeile wie auf dem Bogen, auch wenn sie umbricht; über den Zeichen steht
     dann noch die Pinyin-Zeile */
  .star {
    display: flex;
    align-items: flex-start;
    gap: 6px;
  }
  .star > span {
    color: var(--accent);
    font-size: 1.1rem;
    line-height: 1.6;
  }
  .star:has(:global(.sentence.pinyin)) > span {
    padding-top: calc(0.8rem * 1.1);
  }
  /* Wahlmöglichkeiten mit Buchstaben wie im Prüfungsheft */
  .options.hsk .option {
    min-height: 52px;
    padding: 8px 14px;
    gap: 12px;
  }
  .options.hsk.words {
    grid-template-columns: repeat(3, minmax(0, 1fr));
  }
  .options.hsk.words .option {
    flex-direction: column;
    justify-content: center;
    gap: 2px;
    min-height: 92px;
    padding: 30px 8px 8px;
  }
  /* sechs Sätze (Lesen 2) und die Antworten zum Text (Lesen 4): kleiner, damit alles auf den Bildschirm passt */
  .options.hsk.compact {
    gap: 8px;
  }
  .options.hsk.compact .option {
    min-height: 46px;
    padding: 5px 12px;
    border-bottom-width: 3px;
  }
  .options.hsk.compact .opt-line :global(.sentence) {
    --hz: 1.2rem;
    row-gap: 2px;
  }
  .options.hsk.words .letter {
    position: absolute;
    top: 6px;
    left: 8px;
  }
  .options.hsk.words .opt-hz {
    font-family: var(--font-zh);
    font-size: 1.9rem;
    line-height: 1.15;
  }
  .options.hsk.words .opt-py {
    font-size: 0.85rem;
    color: var(--muted);
    font-weight: 500;
  }
  /* Wörter statt Bilder (Hören 1 und 3, Lesen 1): drei je Reihe wie die Bilder im Prüfungsheft, Buchstabe oben links */
  .options.hsk.grid {
    grid-template-columns: repeat(3, minmax(0, 1fr));
    gap: 8px;
  }
  .options.hsk.grid .option {
    container-type: inline-size;
    flex-direction: column;
    justify-content: center;
    min-height: 88px;
    padding: 30px 6px 10px;
    gap: 0;
  }
  .options.hsk.grid .letter {
    position: absolute;
    top: 6px;
    left: 8px;
  }
  .options.hsk.grid .taken {
    position: absolute;
    top: 10px;
    right: 8px;
    font-size: 0.66rem;
  }
  .options.hsk.grid .opt-hz {
    font-family: var(--font-zh);
    font-size: min(1.9rem, calc(86cqi / var(--n, 1)));
    line-height: 1.15;
    white-space: nowrap;
  }
  .options.hsk.grid .opt-py {
    font-size: clamp(0.68rem, calc(160cqi / var(--p, 1)), 0.85rem);
    line-height: 1.25;
    color: var(--muted);
    font-weight: 500;
    text-align: center;
  }
  .option:disabled {
    opacity: 1;
  }
  .option.example-used {
    opacity: 0.55;
  }
  .opt-line {
    min-width: 0;
  }
  .opt-line :global(.sentence) {
    justify-content: flex-start;
  }
  .letter {
    flex-shrink: 0;
    width: 26px;
    height: 26px;
    border-radius: 8px;
    display: inline-flex;
    align-items: center;
    justify-content: center;
    background: var(--surface-2);
    font-weight: 800;
    font-size: 0.85rem;
  }
  .option.selected .letter {
    background: var(--accent);
    color: var(--accent-ink);
  }
  .letter.good,
  .option.good .letter {
    background: var(--good);
    color: var(--surface);
  }
  .taken {
    margin-left: auto;
    flex-shrink: 0;
    font-size: 0.72rem;
    font-weight: 650;
    color: var(--muted);
  }
  .options.hsk.words .taken {
    position: absolute;
    top: 10px;
    right: 8px;
    font-size: 0.66rem;
  }
  .sr-only {
    position: absolute;
    width: 1px;
    height: 1px;
    overflow: hidden;
    clip-path: inset(50%);
    white-space: nowrap;
  }
  /* Fenster vor einem Teil, Pause, Abgabe */
  .part-window {
    margin: 4vh auto 0;
    max-width: 480px;
    padding: 22px 22px 20px;
    border-radius: 22px;
    border: 1px solid var(--line);
    background: var(--surface);
    box-shadow: var(--shadow-float);
  }
  .part-window h1 {
    margin: 0;
    font-size: 1.45rem;
    line-height: 1.2;
    text-wrap: balance;
  }
  .part-window h2 {
    margin: 0;
    font-size: 1.2rem;
  }
  .part-window p {
    margin: 8px 0 0;
    line-height: 1.45;
  }
  .part-window .warn {
    font-weight: 600;
  }
  .part-window .open {
    color: var(--bad);
    font-size: 0.92rem;
  }
  .section-info {
    margin-bottom: 16px;
    padding-bottom: 14px;
    border-bottom: var(--hair) solid var(--line);
  }
  .kicker {
    font-size: 0.78rem;
    font-weight: 750;
    letter-spacing: 0.06em;
    text-transform: uppercase;
    color: var(--accent);
  }
  .part-window .kicker {
    margin: 0 0 4px;
  }
  .example {
    margin-top: 14px;
    padding: 12px 14px;
    border-radius: 16px;
    background: var(--surface-2);
    display: flex;
    flex-direction: column;
    gap: 10px;
  }
  .example .options.hsk .option {
    background: var(--surface);
  }
  .example .option:not(.good) {
    opacity: 0.7;
  }
  .ex-head {
    margin: 0 !important;
    font-size: 0.78rem;
    font-weight: 750;
    letter-spacing: 0.06em;
    text-transform: uppercase;
    color: var(--muted);
  }
  .ex-answer {
    display: flex;
    align-items: center;
    gap: 10px;
    margin: 0 !important;
  }
  .ex-answer .opt-hz {
    font-family: var(--font-zh);
    font-size: 1.5rem;
  }
  .ex-answer .opt-py {
    font-size: 0.85rem;
    color: var(--muted);
  }
  .listen {
    align-self: flex-start;
    display: inline-flex;
    align-items: center;
    gap: 8px;
  }
  /* Leiste unten nach dem Hören: alle Aufgaben mit Uhr, in Gruppen zu fünf */
  /* 20 Lese-Aufgaben passen am Handy nicht in eine Zeile: dort zwei Teile je Zeile, nie quer durch einen Teil;
     die Knöpfe werden auf schmalen Geräten etwas schmaler, statt eine dritte Zeile zu öffnen */
  /* mit der Leiste ist die Aktionsleiste höher: ihr Grund bleibt bis kurz über die Leiste deckend, damit beim Scrollen
     keine Kachel durch die Aufgabenknöpfe scheint */
  .dock:has(.task-bar) {
    background: linear-gradient(to top, var(--bg) calc(100% - 14px), transparent);
  }
  .task-bar {
    max-width: 360px;
    margin: 0 auto 10px;
    display: grid;
    grid-template-columns: repeat(2, minmax(0, 1fr));
    gap: 6px 10px;
  }
  @media (min-width: 760px) {
    .task-bar {
      max-width: 720px;
      grid-template-columns: repeat(4, minmax(0, 1fr));
    }
  }
  .chips-toggle {
    display: none;
    align-items: center;
    gap: 2px;
    height: 28px;
    padding: 0 8px;
    border: 0;
    border-radius: 8px;
    background: transparent;
    color: var(--muted);
    font: inherit;
    font-size: 0.78rem;
    font-weight: 650;
    cursor: pointer;
  }
  .caret {
    display: inline-flex;
    rotate: 90deg;
    transition: rotate var(--dur-snappy, 0.3s) var(--spring-snappy, ease);
  }
  .caret.up {
    rotate: -90deg;
  }
  @media (max-width: 759px) {
    .chips-toggle {
      display: inline-flex;
      grid-column: 1 / -1;
      justify-self: center;
    }
    .task-bar:not(.open) {
      grid-template-columns: minmax(0, 1fr) auto;
    }
    .task-bar:not(.open) .chip-group:not(.here) {
      display: none;
    }
    .task-bar:not(.open) .chips-toggle {
      grid-column: auto;
    }
  }
  .chip-group {
    display: flex;
    justify-content: center;
    gap: 3px;
    min-width: 0;
  }
  .task-chip {
    flex: 1 1 0;
    min-width: 0;
    max-width: 32px;
    height: 28px;
    padding: 0;
    border-radius: 8px;
    border: 1px solid var(--line);
    background: transparent;
    color: var(--muted);
    font: inherit;
    font-size: 0.72rem;
    font-weight: 650;
    font-variant-numeric: tabular-nums;
    cursor: pointer;
    touch-action: manipulation;
  }
  .task-chip.answered {
    border-color: transparent;
    background: var(--surface-2);
  }
  .task-chip.current {
    border: 2px solid var(--ink);
    color: var(--ink);
  }
  .task-chip:focus-visible {
    outline: 2px solid var(--accent);
    outline-offset: 1px;
  }
  .ask {
    margin: 0 0 14px;
    line-height: 1.45;
  }
  .choices {
    display: flex;
    flex-direction: column;
    gap: 10px;
  }
  .choice {
    min-height: 64px;
    padding: 10px 18px;
    display: flex;
    flex-direction: column;
    align-items: flex-start;
    justify-content: center;
    gap: 2px;
    text-align: left;
  }
  .choice-title {
    font-size: 1.05rem;
  }
  .choice-note {
    font-size: 0.85rem;
    font-weight: 500;
    opacity: 0.85;
  }
  .actions {
    display: flex;
    gap: 10px;
    margin-top: 16px;
  }
  .actions > * {
    flex: 1;
  }
  /* Auswertung */
  .done {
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
  .done h1 {
    margin: 4px 0 0;
    font-size: 1.35rem;
    line-height: 1.3;
    text-wrap: balance;
  }
  .done > p {
    margin: 0;
    max-width: 34rem;
    line-height: 1.5;
  }
  .mode {
    margin: -4px 0 0 !important;
    padding: 3px 12px;
    border-radius: 999px;
    background: var(--surface-2);
    color: var(--muted);
    font-size: 0.82rem;
    font-weight: 650;
  }
  .time-up {
    color: var(--bad);
    font-weight: 650;
  }
  .need {
    margin: 0;
  }
  .xp {
    font-size: 1.3rem;
    font-weight: 800;
    color: var(--accent);
  }
  .parts {
    list-style: none;
    margin: 8px 0 0;
    padding: 0;
    width: min(440px, 100%);
    display: flex;
    flex-direction: column;
    gap: 6px;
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
  .parts li.section {
    margin-top: 6px;
  }
  .parts li.sub {
    margin-left: 18px;
    padding-block: 8px;
    font-size: 0.92rem;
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
    background: var(--accent);
  }
  .count {
    font-variant-numeric: tabular-nums;
    font-weight: 700;
  }
  .misses,
  .all {
    width: 100%;
    margin-top: 12px;
    text-align: left;
  }
  .misses h2 {
    font-size: 1.1rem;
    margin: 0 0 10px;
  }
  .all summary {
    cursor: pointer;
    font-weight: 650;
    padding: 8px 0;
  }
  .misses ol,
  .all ol {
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
  .miss .de,
  .miss .also {
    color: var(--muted);
    font-size: 0.92rem;
  }
  .ex-de {
    margin: 0;
  }
  .heard {
    display: flex;
    gap: 8px;
    align-items: flex-start;
  }
  .heard .play {
    flex-shrink: 0;
    width: 40px;
    height: 40px;
    border-radius: 50%;
    background: var(--surface-2);
  }
  .heard-lines {
    flex: 1;
    min-width: 0;
    display: flex;
    flex-direction: column;
    gap: 4px;
  }
  .right {
    display: flex;
    align-items: flex-start;
    gap: 8px;
    color: var(--good);
    font-weight: 650;
  }
  .right .letter {
    margin-top: 3px;
    width: 22px;
    height: 22px;
    font-size: 0.78rem;
  }
  .yours {
    display: flex;
    align-items: center;
    gap: 6px;
    color: var(--bad);
    font-size: 0.92rem;
  }
  .ans-de {
    color: var(--ink);
    font-weight: 500;
  }
  .yours .ans-de {
    color: var(--muted);
  }
  .zh-given {
    font-family: var(--font-zh);
    font-size: 1.1em;
  }
  /* Schreiben 1: Wort mit Pinyin, ein Zeichen nur halb (gezeigter Baustein und Kästchen für den fehlenden) */
  .half-word {
    display: inline-flex;
    gap: 4px;
    align-items: flex-end;
  }
  .hw-ch {
    display: inline-flex;
    flex-direction: column;
    align-items: center;
  }
  .hw-py {
    font-size: 0.85rem;
    color: var(--muted);
  }
  .hw-hz,
  .hw-half {
    font-family: var(--font-zh);
    font-size: 2.6rem;
    line-height: 1.15;
  }
  .hw-half {
    display: inline-grid;
    width: 1em;
    height: 1em;
    margin: 0.075em 0;
    gap: 2px;
  }
  .hw-half.place-left,
  .hw-half.place-right {
    grid-template-columns: 1fr 1fr;
  }
  .hw-half.place-top,
  .hw-half.place-bottom {
    grid-template-rows: 1fr 1fr;
  }
  .place-left .hw-slot,
  .place-top .hw-slot {
    order: -1;
  }
  .hw-shown,
  .hw-slot {
    display: flex;
    align-items: center;
    justify-content: center;
    min-width: 0;
    min-height: 0;
  }
  .hw-glyph {
    display: inline-block;
    line-height: 1;
  }
  .place-left .hw-glyph,
  .place-right .hw-glyph {
    transform: scaleX(0.55);
  }
  .place-top .hw-glyph,
  .place-bottom .hw-glyph {
    transform: scaleY(0.55);
  }
  /* gewählter Baustein: gezeichnet (auch ⻊, das in manchen Schriften fehlt) und so gestreckt, dass er das halbe Feld füllt */
  .hw-fill {
    display: flex;
    width: 80%;
    height: 80%;
  }
  .hw-fill > :global(.text) {
    margin: auto;
    font-size: 0.6em;
  }
  .hw-slot {
    border: 2px dashed var(--accent);
    border-radius: 6px;
  }
  .hw-slot.filled {
    border-style: solid;
    border-color: var(--line);
  }
  .hw-slot.good {
    border-color: var(--good);
    background: var(--good-soft);
  }
  .opt-part {
    font-family: var(--font-zh);
    font-size: 1.7rem;
  }
  /* Schreiben 2 */
  .write-pad,
  /* Lücke in einem kurzen Wechsel (HSK 3 Lesen 2): A und B vor den Zeilen */
  .said {
    gap: 8px;
    align-items: flex-end;
  }
  .who {
    flex: none;
    font-weight: 700;
    color: var(--muted);
    padding-bottom: 4px;
  }
  .write-done {
    display: flex;
    flex-direction: column;
    align-items: center;
    gap: 12px;
  }
  .write-done p {
    text-align: center;
  }
  .written {
    font-family: var(--font-zh);
    font-size: 1.6rem;
    padding: 0 6px;
    border-radius: 8px;
  }
  .written.good {
    background: var(--good-soft);
  }
</style>

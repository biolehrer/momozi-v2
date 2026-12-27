<script lang="ts">
  // Übungsrunde unter „Zeichen üben“ (#/zeichen/ueben, Vollbild), aus Momozì: neue Wörter kennenlernen und fällige
  // Karten abfragen (Schreiben, Pinyin, Töne, Bedeutung), bewertet mit Nochmal, Schwer, Gut oder Leicht (FSRS ohne
  // Lernschritte in Minuten, lib/zeichen/scheduler.ts; was heute dran ist: lib/zeichen/plan.ts). ?deck=… übt ein
  // einzelnes Deck, ?fortsetzen=1 setzt die offene Runde von heute fort. Eine Runde hat höchstens eine Portion von 20
  // Karten (PORTION in lib/zeichen/order.ts); danach plant „Nächste Runde“ neu aus dem, was noch fällig ist. Jede
  // Bewertung ist sofort gespeichert und die offene Runde nach jedem Schritt auch: Wer aufhört oder die Seite neu lädt,
  // macht bei derselben Karte weiter, auch ohne ?fortsetzen, solange es dasselbe Deck ist. „Nochmal“ hängt die Karte mit Abstand wieder
  // an, „Rückgängig“ nimmt den letzten Schritt ganz zurück. Unter den Bewertungstasten steht, wann die Karte danach
  // wiederkommt (lib/zeichen/comeback.ts). Zählt für die Tagesserie, gibt aber keine XP: die gehören zum Lernpfad.
  // Dieselbe Seite spielt auch einen Zeichen-Knoten im Lernpfad (#/zeichen/pfad?id=…, lib/content.ts zeichenNodes): ein
  // paar Wörter aus den Lektionen davor, nur Schreiben (planPathRound in lib/zeichen/plan.ts), in der Farbe der Einheit.
  // Dort bleibt es bei „Nochmal“ und „Gewusst“ (der Lernpfad soll einfach bleiben); „Gewusst“ zählt als Gut oder Schwer,
  // je nachdem, wie fehlerfrei geschrieben wurde, und falsch geschrieben gibt es nur „Weiter“ (zählt als Nochmal). War
  // das erste Schreiben eines neuen Wortes fehlerfrei, fällt sein zweites weg (dropSecond). Die Bewertungen landen wie
  // sonst im Lernstand von „Zeichen üben“; am Ende zählt der Knoten im Pfad als geschafft (XP, Abschluss wie nach einem
  // Training). Diese Runde wird nicht gespeichert: Wer abbricht, macht den Knoten noch einmal, und eine offene Runde
  // unter „Zeichen üben“ bleibt stehen.
  // Oben rechts dasselbe Zahnrad wie in Lektionen (components/QuickMenu.svelte): Pinyin-Stufe, „Töne farbig“, Stimme und
  // „Gerade nicht hören“. Die Pinyin-Stufe wirkt hier nur auf die Abfrage „Schreiben“, wo das Pinyin neben der Bedeutung
  // als Hilfe steht (bei „Automatisch“ fehlt es bei sicheren Wörtern der Lernkartei und kehrt nach „Nochmal“ für den
  // Rest der Runde zurück); sonst ist es die gesuchte Antwort oder die Lösung, und neue Wörter zeigen es immer. Wörter
  // ohne eigene Aufnahme behalten es, weil es dann der einzige Hinweis auf den Klang ist. „Gerade nicht hören“ gilt nur
  // für diese Runde: Nichts spielt von selbst, die Lautsprecher-Tasten spielen weiter.
  import { onDestroy, onMount, untrack, type ComponentProps } from 'svelte'
  import { SvelteSet } from 'svelte/reactivity'
  import CountUp from '../../components/CountUp.svelte'
  import Icon from '../../components/Icon.svelte'
  import QuickMenu from '../../components/QuickMenu.svelte'
  import Done from '../../components/lesson/Done.svelte'
  import LearnCard from '../../components/zeichen/LearnCard.svelte'
  import RevealQuiz from '../../components/zeichen/RevealQuiz.svelte'
  import ToneQuiz from '../../components/zeichen/ToneQuiz.svelte'
  import WriteQuiz from '../../components/zeichen/WriteQuiz.svelte'
  import { stopAudio } from '../../lib/audio/audio.svelte'
  import { unitHue } from '../../lib/colors'
  import { lessonRange } from '../../lib/content'
  import { course } from '../../lib/course.svelte'
  import { levelSummaries, unitJustDone } from '../../lib/progress'
  import { hearing } from '../../lib/audio/hearing.svelte'
  import { writePromptPinyin } from '../../lib/pinyin/pinyin-mode'
  import { currentPinyin } from '../../lib/pinyin/pinyin-mode.svelte'
  import { doneLessons, finishNode, progress } from '../../lib/progress.svelte'
  import { back, go, route } from '../../lib/router.svelte'
  import { refreshStreak, streak } from '../../lib/streak.svelte'
  import { consume, isPrimary, shortcut } from '../../lib/zeichen/keys'
  import { queueMomo } from '../../lib/momo/momo.svelte'
  import type { MomoHintId } from '../../lib/momo/hints'
  import { isFlagged, setMark } from '../../lib/zeichen/marks.svelte'
  import { comebacks as comebacksOf, type Comeback } from '../../lib/zeichen/comeback'
  import { dropSecond, dropSkipped, requeue, requeueNear, schedules } from '../../lib/zeichen/order'
  import { dayString } from '../../lib/zeichen/plan'
  import type { Grade4 } from '../../lib/zeichen/scheduler'
  import { hasOwnAudio, preloadWords } from '../../lib/zeichen/speech'
  import {
    buildPathSession,
    buildSession,
    clearSession,
    markIntroduced,
    overview,
    rateCard,
    resumableSession,
    saveSession,
    undoIntroduced,
    undoRating,
    wordProgress,
    type RatingUndo,
  } from '../../lib/zeichen/srs'
  import { sameRound } from '../../lib/zeichen/settings'
  import { deckName, FLAGGED, isReviewedWord, zeichen } from '../../lib/zeichen/state.svelte'
  import { preloadStrokes } from '../../lib/zeichen/strokes'
  import type { Session, SessionItem } from '../../lib/zeichen/types'
  import { wordKey, type Word } from '../../lib/types'
  import { taskIn, taskOut } from '../../lib/lesson/task-slide'

  /** Zeichen-Knoten im Lernpfad (#/zeichen/pfad?id=…), sonst eine Runde unter „Zeichen üben“ */
  const pathMode = route.path === '/zeichen/pfad'
  const data = course.data
  const node = pathMode ? data?.nodes.find((n) => n.kind === 'zeichen' && n.id === route.query.get('id')) : undefined
  const nodeWords = (node?.write ?? []).flatMap((k) => data?.words.get(k) ?? [])
  /** Lektionen, aus denen die Wörter des Knotens stammen: „Lektion 1 bis 3“ */
  const nodeRange = node && data ? lessonRange(data.path.filter((l) => node.covers?.includes(l.id))) : ''
  const tint = node ? `tint ${unitHue(node.unitNumber, node.level)}` : ''

  let session = $state<Session | null>(null)
  let busy = false

  /** Zahnrad-Fenster offen: Tasten gehören ihm */
  let menuOpen = $state(false)

  /** Wörter mit „Nochmal“ in dieser Runde: Bei „Automatisch“ steht ihr Pinyin danach wieder in der Aufgabe */
  const missed = new SvelteSet<string>()

  /** Pinyin in der Abfrage „Schreiben“ nach der Pinyin-Stufe; ohne eigene Aufnahme immer */
  function writePinyin(w: Word): boolean {
    const k = wordKey(w)
    return writePromptPinyin(currentPinyin(missed), k, hasOwnAudio(k))
  }

  /** „Gerade nicht hören“ an oder aus: gilt nur für diese Runde, eine laufende Aussprache hört gleich auf */
  function setHearingPaused(paused: boolean) {
    hearing.paused = paused
    if (paused) stopAudio()
  }

  /** Rückgängig: je Schritt der Stand der Runde davor und was in der Datenbank zurückzunehmen ist */
  type Step = { before: Session; missedKey?: string } & (
    | { kind: 'rate'; undo: RatingUndo }
    | { kind: 'learn'; created: string[] }
    | { kind: 'skip' }
  )
  const steps: Step[] = []
  let canUndo = $state(false)

  /** heute schon geübt, bevor die Runde begann? Sonst flammt die Serie am Ende auf */
  let todayBefore = $state(streak.today)

  /** Abschluss: ehrlich unterscheiden, ob für heute alles erledigt ist oder noch etwas ansteht */
  type Finale = { title: string; sub: string; more?: boolean }
  let finale = $state<Finale | null>(null)
  let finishing = false

  /** Abschluss eines Zeichen-Knotens: wie nach einem Training (components/lesson/Done.svelte) */
  let pathDone = $state<Omit<ComponentProps<typeof Done>, 'onclose'> | null>(null)
  let error = $state('')

  /** wohin „Beenden“ und „Fertig“ führen, wenn die Runde direkt geöffnet wurde */
  const leaveTo = $derived(pathMode ? '/' : session?.deckId ? `/zeichen/deck?id=${encodeURIComponent(session.deckId)}` : '/zeichen')

  onMount(async () => {
    hearing.paused = false
    if (pathMode) {
      if (nodeWords.length) session = await buildPathSession(nodeWords)
      return
    }
    const deckId = route.query.get('deck') ?? undefined
    const open = await resumableSession()
    let s = open && (route.query.get('fortsetzen') || sameRound(open, deckId, zeichen.settings.source)) ? open : undefined
    s ??= await buildSession(deckId)
    session = s
    if (s.items.length) await persist()
  })

  onDestroy(() => {
    stopAudio()
    hearing.paused = false
  })

  const item = $derived(session && session.index < session.items.length ? session.items[session.index] : null)

  // Strichdaten für die aktuelle und die nächsten Karten mit Zeichenfläche schon laden (Kennenlernen, Schreiben), die
  // Aussprache der aktuellen und der nächsten drei Karten schon dekodieren: spielt dann ohne Verzögerung ab
  $effect(() => {
    if (!session) return
    const upcoming = session.items.slice(session.index, session.index + 8)
    upcoming
      .filter((it) => it.kind === 'learn' || it.type === 'write')
      .slice(0, 3)
      .forEach((it) => preloadStrokes(it.word.s))
    preloadWords(upcoming.slice(0, 4).map((it) => it.word))
  })
  // Zeile unter den Bewertungstasten: wann die Karte nach jeder Bewertung wiederkommt (lib/zeichen/comeback.ts).
  // Gerechnet wird zu dem Zeitpunkt, an dem die Karte erscheint, und zu genau diesem Zeitpunkt wird sie auch bewertet
  // (rate): Die Streuung von FSRS hängt am Zeitpunkt, mit einem anderen käme manchmal ein Tag mehr oder weniger heraus,
  // als die Taste zeigt. Im Lernpfad keine Zeile, der soll einfach bleiben.
  let itemAt = Date.now()
  let comebacks = $state<Record<Grade4, Comeback> | undefined>()
  $effect(() => {
    const it = item
    comebacks = undefined
    itemAt = Date.now()
    if (pathMode || !it || it.kind !== 'quiz') return
    const at = itemAt
    const practice = !schedules(it)
    const withWrite = zeichen.settings.types.write
    let live = true
    void wordProgress(it.word).then((cards) => {
      if (!live) return
      comebacks = comebacksOf({ card: cards.get(it.type), type: it.type, at, practice, write: withWrite ? cards.get('write') : undefined })
    })
    return () => {
      live = false
    }
  })

  const total = $derived(session?.items.length ?? 0)
  // Fester Fortschritt: jede Aufgabe zählt einmal und ist erst ohne „Nochmal“ (bzw. nach dem Kennenlernen) erledigt.
  // Jedes „Nochmal“ hängt eine Kopie an, ohne sie bleibt die Zahl der Aufgaben gleich.
  const goal = $derived(session ? session.items.length - session.stats.again : 0)
  const done = $derived(session ? session.stats.good + session.stats.learned : 0)
  const percent = $derived(goal ? Math.floor((done / goal) * 100) : 0)

  // Ende erreicht: Abschluss vorbereiten (nach „Rückgängig“ zurück zur Karte: wieder weg)
  $effect(() => {
    if (!session) return
    if (item) {
      finale = null
      return
    }
    if (total > 0 && !finishing && untrack(() => !finale)) {
      finishing = true
      void prepareFinale().finally(() => (finishing = false))
    }
  })

  async function prepareFinale() {
    const s = session
    if (!s) return
    if (node) return finishPath(s)
    const deckId = s.deckId
    const ov = deckId === FLAGGED ? null : await overview(deckId)
    const name = deckId ? deckName(deckId) : ''
    const left = ov ? ov.due + ov.newToday : 0
    if (deckId === FLAGGED) finale = { title: 'Runde geschafft!', sub: 'Alle markierten Wörter geübt.' }
    else if (left === 0)
      finale = deckId
        ? { title: `„${name}“ erledigt!`, sub: 'Für heute ist hier nichts mehr fällig.' }
        : { title: 'Alles für heute erledigt!', sub: '明天见, bis morgen!' }
    else {
      const rest = [ov!.due ? `${ov!.due} fällig` : '', ov!.newToday ? `${ov!.newToday} neu` : ''].filter(Boolean).join(' · ')
      finale = { title: 'Runde geschafft!', sub: `${deckId ? `In „${name}“ heute noch` : 'Für heute noch'}: ${rest}`, more: true }
    }
  }

  /** Nächste Portion: neu geplant aus dem, was jetzt noch dran ist; Rückgängig gilt nur innerhalb einer Runde */
  async function nextRound() {
    if (busy || !session) return
    busy = true
    try {
      const s = await buildSession(session.deckId)
      steps.length = 0
      canUndo = false
      todayBefore = streak.today
      finale = null
      session = s
      if (s.items.length) await persist()
    } finally {
      busy = false
    }
  }

  /**
   * Zeichen-Knoten geschafft: im Pfad abhaken (XP, Tagesserie). Beim ersten Versuch richtig zählen nur die geplanten
   * Abfragen, nicht ihre Kopien nach „Nochmal“. Danach lässt sich nichts mehr zurücknehmen.
   */
  async function finishPath(s: Session) {
    if (!node || !data || pathDone) return
    const answered = s.items.filter((it) => it.kind === 'quiz' && !it.repeat).length
    const correct = Math.max(0, answered - (s.stats.missed ?? 0))
    try {
      const res = await finishNode(node, { first: {}, correct, answered })
      steps.length = 0
      canUndo = false
      pathDone = {
        title: res.fresh ? 'Zeichen geschafft!' : 'Noch einmal geübt!',
        xp: res.xp,
        correct,
        answered,
        streakStarted: !todayBefore,
        level: levelSummaries(data.path, progress.lessons, [node.level], data.nodes)[0],
        unit: res.fresh ? (unitJustDone(data.steps, doneLessons(), node.id) ?? undefined) : undefined,
        note: 'Alle Zeichen deiner Lektionen übst du unter „Üben“ in „Zeichen üben“.',
        extra: { label: 'Zu „Zeichen üben“', go: () => go('/zeichen', { replace: true }) },
      }
    } catch (e) {
      error = e instanceof Error ? e.message : String(e)
    }
  }

  // Momo, sobald eine Karte steht (lib/momo/hints.ts). Nichts bleibt scharf, der ganze Hintergrund ist unscharf. Tippt
  // man vorher schon, kommt er bei der nächsten passenden Karte; jeder Hinweis höchstens einmal je Runde.
  //  - schreiben: erste Karte mit Zeichenfläche (Kennenlernen oder Schreiben), hier wie im Zeichen-Knoten
  //  - zeichen: im ersten Zeichen-Knoten gleich danach im selben Auftritt (chain): Zeichen kommen im Pfad nur ab und
  //    zu, weiterüben unter „Zeichen üben“. Kam schreiben schon unter „Zeichen üben“, steht zeichen allein da.
  //  - bewerten: erste Abfrage unter „Zeichen üben“, was die vier Tasten bewirken; im Zeichen-Knoten nicht, dort gibt
  //    es nur zwei Tasten
  //  - baustein: erstes Kennenlernen eines Zeichens mit Baustein (ab HSK 2), sobald das Zeichen dran ist; die Zeile mit
  //    dem Baustein bleibt scharf. Mit den Hinweisen davor im selben Auftritt
  const momoInRound = new Set<MomoHintId>()
  /** Zeichen, das die Karte „Neues Wort“ gerade zeigt (LearnCard) */
  let learnChar = $state<string | null>(null)
  $effect(() => {
    if (!item) return
    const pad = item.kind === 'learn' || item.type === 'write'
    const baustein = item.kind === 'learn' && !!learnChar && !!course.data?.bausteine.get(learnChar)?.length
    const ids = (
      [
        ...(pad ? (['schreiben'] as const) : []),
        ...(pathMode ? (['zeichen'] as const) : []),
        ...(!pathMode && item.kind === 'quiz' ? (['bewerten'] as const) : []),
        ...(baustein ? (['baustein'] as const) : []),
      ] satisfies MomoHintId[]
    ).filter((id) => !momoInRound.has(id))
    if (!ids.length) return
    return queueMomo(ids, {
      chain: pathMode || baustein,
      onshow: (id) => momoInRound.add(id),
      spot: (id) => (id === 'baustein' ? document.querySelector('.learn .baustein') : null),
    })
  })

  async function persist() {
    // die Runde eines Zeichen-Knotens wird nicht gespeichert
    if (session && !pathMode) await saveSession($state.snapshot(session) as Session)
  }

  async function advance() {
    if (!session) return
    session.index++
    session.charIndex = 0
    if (session.index >= session.items.length) {
      if (!pathMode) await clearSession()
    } else await persist()
  }

  async function rate(grade: Grade4, flawless = true) {
    if (busy || !session || !item || item.kind !== 'quiz') return
    busy = true
    try {
      const before = $state.snapshot(session) as Session
      // nur die erste Antwort plant die Karte, Wiederholung und zweites Schreiben sind Übung (schedules in order.ts);
      // bewertet zum Zeitpunkt, für den die Zeile unter den Tasten gerechnet ist (über Mitternacht offen: jetzt)
      const at = dayString(new Date(itemAt)) === dayString() ? new Date(itemAt) : new Date()
      const undo = await rateCard(item.word, item.type, grade, !schedules(item), flawless, at)
      const key = wordKey(item.word)
      const missedKey = grade === 1 && !missed.has(key) ? key : undefined
      if (missedKey) missed.add(missedKey)
      steps.push({ before, kind: 'rate', undo, missedKey })
      canUndo = true
      if (grade === 1) {
        session.stats.again++
        if (!item.repeat) session.stats.missed = (session.stats.missed ?? 0) + 1
        // später in dieser Runde noch einmal, mit Abstand zu den anderen Karten desselben Worts; im Lernpfad bleibt die
        // Reihenfolge der Gruppen dabei, wie sie ist (lib/zeichen/order.ts)
        const items = $state.snapshot(session.items) as SessionItem[]
        session.items = pathMode ? requeueNear(items, session.index) : requeue(items, session.index)
      } else {
        session.stats.good++
        // Zeichen-Knoten: erstes Schreiben eines neuen Wortes fehlerfrei, das zweite fällt weg
        if (pathMode && grade >= 3 && !item.repeat && !item.second) {
          session.items = dropSecond($state.snapshot(session.items) as SessionItem[], session.index)
        }
      }
      await advance()
    } finally {
      busy = false
    }
  }

  /** Kennenlern-Karte fertig; nur übersprungen, ohne ein Zeichen nachzuzeichnen: Das Wort bleibt neu (dropSkipped) */
  async function learned(skipped = false) {
    if (busy || !session || !item) return
    busy = true
    try {
      const before = $state.snapshot(session) as Session
      if (skipped) {
        session.items = dropSkipped($state.snapshot(session.items) as SessionItem[], session.index)
        steps.push({ before, kind: 'skip' })
        canUndo = true
        await advance()
        return
      }
      const created = await markIntroduced(item.word)
      steps.push({ before, kind: 'learn', created })
      canUndo = true
      session.stats.learned++
      await advance()
    } finally {
      busy = false
    }
  }

  /** Wort der aktuellen Karte markieren (⚑) bzw. die Markierung aufheben: landet im Deck „Markiert“ */
  function toggleFlag() {
    if (item) void setMark(item.word, { flag: !isFlagged(item.word) })
  }

  /** Letzten Schritt zurücknehmen: Karte und Runde genau wie vorher, die Karte kommt noch einmal */
  async function undo() {
    if (busy || !steps.length) return
    busy = true
    try {
      const step = steps.pop()!
      if (step.kind === 'rate') await undoRating(step.undo)
      else if (step.kind === 'learn') await undoIntroduced(step.created)
      if (step.missedKey) missed.delete(step.missedKey)
      session = step.before
      await persist()
      canUndo = steps.length > 0
      await refreshStreak()
    } finally {
      busy = false
    }
  }

  function leave() {
    back(leaveTo)
  }

  // Kürzel für die ganze Übung; die einzelnen Abfragen haben ihre eigenen (lib/zeichen/keys.ts)
  function onKey(e: KeyboardEvent) {
    if (menuOpen) return
    const k = shortcut(e)
    if (!k) return
    if (k === 'Escape') {
      consume(e)
      leave()
    } else if (k === 'p') {
      // nur wenn die Aussprache gerade sichtbar ist (bei Pinyin-Abfragen erst nach dem Aufdecken)
      const btn = document.querySelector<HTMLButtonElement>('.practice .body .speak')
      if (btn) {
        consume(e)
        btn.click()
      }
    } else if (k === 'm' && item) {
      consume(e)
      toggleFlag()
    } else if (k === 'z' || k === 'Backspace') {
      if (!canUndo) return
      consume(e)
      void undo()
    } else if (session && !item && !pathMode && isPrimary(k)) {
      // im Lernpfad übernimmt der Abschluss (Done) die Eingabetaste
      consume(e)
      if (finale?.more) void nextRound()
      else leave()
    }
  }

  async function charProgress(i: number) {
    if (!session) return
    session.charIndex = i
    await persist()
  }
</script>

<svelte:window onkeydown={onKey} />

<svelte:head><title>{pathMode ? 'Zeichen schreiben' : 'Zeichen üben'} – Momozì 2</title></svelte:head>

<div class="practice {tint}">
  <header class="bar">
    <button class="icon-btn" onclick={leave} aria-label="Übung beenden" title="Übung beenden (Esc)">
      <Icon name="close" />
    </button>
    <div
      class="progress"
      role="progressbar"
      aria-label="Fortschritt"
      aria-valuemin={0}
      aria-valuemax={100}
      aria-valuenow={percent}
      aria-valuetext="{percent} Prozent, {done} von {goal} Karten erledigt"
      title="{done} von {goal} Karten erledigt"
    >
      <div class="fill fill-x" style:--p={goal ? (done / goal) * 100 : 0}></div>
    </div>
    <button
      class="icon-btn small-icon"
      class:flag-on={!!item && isFlagged(item.word)}
      disabled={!item}
      aria-pressed={!!item && isFlagged(item.word)}
      onclick={toggleFlag}
      aria-label="Wort markieren"
      title="Wort markieren, landet im Deck „Markiert“ (M)"
    >
      <Icon name="flag" size={22} />
    </button>
    <button class="icon-btn small-icon" disabled={!canUndo} onclick={undo} aria-label="Rückgängig" title="Letzten Schritt rückgängig machen (Z)">
      <Icon name="undo" size={22} />
    </button>
    <QuickMenu
      bind:open={menuOpen}
      hearingPaused={hearing.paused}
      onhearing={setHearingPaused}
      hearingNote="Nur für diese Runde: Nichts spielt von selbst."
    />
  </header>
  {#if (node && !pathDone) || session?.deckId || (item && !isReviewedWord(item.word))}
    <p class="deck-label small muted">
      {#if node}Zeichen schreiben{#if nodeRange}{' · '}{nodeRange}{/if}{/if}
      {#if session?.deckId}{deckName(session.deckId)}{/if}
      {#if item && !isReviewedWord(item.word)}<span class="badge dict" title="Aus dem Wörterbuch: Bedeutung nicht von Hand geprüft, mit Absicht ohne Aussprache">ungeprüft</span>{/if}
    </p>
  {/if}

  <main class="body">
    {#if error}
      <div class="done">
        <h2>Das hat nicht geklappt</h2>
        <p class="muted">{error}</p>
      </div>
      <div class="dock bottom solo">
        <div class="dock-inner"><button class="btn primary" onclick={leave}>Zum Lernpfad</button></div>
      </div>
    {:else if pathMode && !nodeWords.length}
      <div class="done">
        <h2>Diesen Schritt gibt es nicht (mehr)</h2>
        <p class="muted">Im Lernpfad steht, was als Nächstes dran ist.</p>
      </div>
      <div class="dock bottom solo">
        <div class="dock-inner"><button class="btn primary" onclick={leave}>Zum Lernpfad</button></div>
      </div>
    {:else if pathDone}
      <Done {...pathDone} onclose={leave} />
    {:else if !session}
      <p class="muted center">Wird vorbereitet …</p>
    {:else if pathMode && !item}
      <p class="muted center">Wird gespeichert …</p>
    {:else if !item}
      <div class="done">
        {#if total === 0}
          <div class="seal quiet" aria-hidden="true"><span lang="zh-Hans">休</span></div>
          <h2>Gerade gibt es nichts zu üben</h2>
          {#if session.deckId}
            <p class="muted">In „{deckName(session.deckId)}“ ist gerade nichts fällig und alle Wörter sind schon eingeführt.</p>
          {:else}
            <p class="muted">Alle fälligen Karten sind erledigt und das Tageslimit für neue Wörter ist erreicht, oder es ist kein Deck aktiv.</p>
          {/if}
        {:else}
          <div class="seal" aria-hidden="true"><span lang="zh-Hans">好</span></div>
          {#if finale}
            <h2 class="rise" style:--d="0.25s">{finale.title}</h2>
            <p class="muted sub rise" style:--d="0.35s">{finale.sub}</p>
            <div class="stats rise" style:--d="0.45s">
              <div><strong><CountUp to={session.stats.learned} /></strong><span>neu gelernt</span></div>
              <div><strong><CountUp to={session.stats.good} /></strong><span>gewusst</span></div>
              <div><strong><CountUp to={session.stats.again} /></strong><span>nochmal</span></div>
            </div>
            <!-- die Serie nur, wenn sie mit dieser Runde gewachsen ist (erste Übung des Tages) -->
            {#if !todayBefore && streak.today}
              <div class="streak-row rise ignite" style:--d="0.8s">
                <span class="flame"><Icon name="flame" size={20} /></span>
                <span><strong>{streak.days}</strong> {streak.days === 1 ? 'Tag' : 'Tage'} in Folge</span>
                <span class="plus">+1</span>
              </div>
            {/if}
          {/if}
        {/if}
      </div>
      <div class="dock bottom solo">
        <div class="dock-inner">
          {#if finale?.more}
            <button class="btn" onclick={leave}>Fertig</button>
            <button class="btn primary" onclick={nextRound}>Nächste Runde <kbd class="key">↵</kbd></button>
          {:else}
            <button class="btn primary" onclick={leave}>Fertig <kbd class="key">↵</kbd></button>
          {/if}
        </div>
      </div>
    {:else}
      {#key session.index}
        <!-- Aufgabenwechsel wie in der Lektion: die alte gleitet hinaus, die neue herein, die Tasten unten bleiben, teilen
             sich oder gehen mit (lib/lesson/task-slide.ts, lib/lesson/dock-handoff.ts) -->
        <div class="card-in" in:taskIn out:taskOut>
        {#if item.kind === 'learn'}
          <LearnCard word={item.word} ondone={learned} onchar={(ch) => (learnChar = ch)} wordLink={!pathMode} />
        {:else if item.type === 'write'}
          <WriteQuiz
            word={item.word}
            startChar={session.charIndex}
            showPinyin={writePinyin(item.word)}
            simple={pathMode}
            repeat={!schedules(item)}
            {comebacks}
            info
            wordLink={!pathMode}
            onrate={rate}
            onprogress={charProgress}
          />
        {:else if item.type === 'tone'}
          <ToneQuiz word={item.word} {comebacks} wordLink={!pathMode} onrate={rate} />
        {:else}
          <RevealQuiz word={item.word} type={item.type} repeat={!schedules(item)} {comebacks} wordLink={!pathMode} onrate={rate} />
        {/if}
        </div>
      {/key}
    {/if}
  </main>
  {#if item}
    <p class="keys-help small muted" aria-hidden="true">
      <kbd>↵</kbd> weiter · {#if pathMode}<kbd>1</kbd> <kbd>2</kbd>{:else}<kbd>1</kbd>–<kbd>4</kbd>{/if} bewerten · <kbd>1</kbd>–<kbd>5</kbd> Töne · <kbd>T</kbd> Tipp · <kbd>N</kbd> neu zeichnen ·
      <kbd>M</kbd> markieren · <kbd>Z</kbd> rückgängig · <kbd>P</kbd> anhören · <kbd>Esc</kbd> beenden
    </p>
  {/if}
</div>

<style>
  /* Rahmen und Abfrage-Layout (.practice, .bar, .body, .q-*, Kürzel-Übersicht) stehen in app.css, gemeinsam mit dem
     freien Zeichnen (Sketch.svelte) */
  /* Hülle für den Aufgabenwechsel: so hoch wie die Fläche, damit die Karte darin wie vorher bis unten reichen kann
     (zweispaltig min-height: 100 %); die Karte selbst wächst nicht mit, die Zeichenfläche misst an ihr den freien Platz */
  .body:has(> .card-in) {
    display: flex;
    flex-direction: column;
  }
  .card-in {
    flex: 1 0 auto;
    display: flex;
    flex-direction: column;
  }
  .progress {
    flex: 1;
    height: 12px;
    border-radius: 6px;
    background: var(--surface-2);
    overflow: hidden;
  }
  .fill {
    height: 100%;
    background: var(--accent);
    border-radius: 6px;
  }
  .deck-label {
    display: flex;
    align-items: center;
    justify-content: center;
    gap: 8px;
    text-align: center;
    margin: -2px 0 0;
  }
  .flag-on {
    color: var(--accent);
  }
  .flag-on :global(svg) {
    fill: currentColor;
  }
  .small-icon:disabled {
    opacity: 0.3;
  }
  .center {
    text-align: center;
    margin-top: 30vh;
  }
  .done {
    text-align: center;
    display: flex;
    flex-direction: column;
    align-items: center;
    gap: 12px;
    padding-top: 8vh;
  }
  .done h2 {
    margin: 6px 0 0;
    font-size: 1.4rem;
  }
  .done p {
    margin: 0;
  }
  /* Siegel wie am Ende einer Lektion (components/lesson/Done.svelte) */
  .seal {
    width: 116px;
    height: 116px;
    border-radius: 22px;
    background: var(--seal);
    color: var(--seal-ink);
    display: flex;
    align-items: center;
    justify-content: center;
    box-shadow:
      inset 0 0 0 5px rgb(255 255 255 / 0.18),
      0 10px 30px rgb(184 67 44 / 0.3);
    transform: rotate(-4deg);
    animation: stamp 0.45s cubic-bezier(0.2, 0.8, 0.3, 1.2) both;
  }
  .seal.quiet {
    background: var(--surface-2);
    color: var(--muted);
    box-shadow: none;
  }
  .seal span {
    font-family: var(--font-zh);
    font-size: 76px;
    line-height: 1;
  }
  @keyframes stamp {
    from {
      opacity: 0;
      transform: scale(1.7) rotate(-14deg);
    }
    70% {
      opacity: 1;
      transform: scale(0.94) rotate(-3deg);
    }
  }
  /* nacheinander von unten einblenden; die Verzögerung steht je Element in --d */
  .rise {
    animation: rise var(--dur-calm) var(--spring-calm) both;
    animation-delay: var(--d, 0s);
  }
  @keyframes rise {
    from {
      opacity: 0;
      transform: translateY(10px);
    }
  }
  .stats {
    display: flex;
    gap: 12px;
    width: 100%;
    margin-top: 8px;
  }
  .stats div {
    flex: 1;
    background: var(--surface);
    border: 1px solid var(--line);
    border-radius: var(--radius);
    padding: 14px 6px;
    display: flex;
    flex-direction: column;
  }
  .stats strong {
    font-size: 1.8rem;
  }
  .stats span {
    color: var(--muted);
    font-size: 0.85rem;
  }
  .streak-row {
    display: inline-flex;
    align-items: center;
    gap: 8px;
    padding: 8px 16px;
    border-radius: 999px;
    font-weight: 650;
    background: var(--surface-2);
  }
  /* wie am Ende einer Lektion: grau, beim Aufflammen orange */
  .flame {
    display: inline-flex;
    color: var(--muted);
  }
  .flame :global(svg path) {
    fill: currentColor;
    fill-rule: evenodd;
  }
  /* Serie gerade gewachsen: Flamme zündet, „+1“ steigt auf */
  .streak-row.ignite .flame {
    color: var(--hint);
    animation: ignite 0.7s ease-out both;
    animation-delay: calc(var(--d) + 0.15s);
  }
  @keyframes ignite {
    0% {
      opacity: 0;
      transform: scale(0.4);
    }
    55% {
      opacity: 1;
      transform: scale(1.35) rotate(-8deg);
    }
    75% {
      transform: scale(0.92) rotate(4deg);
    }
  }
  .plus {
    font-size: 0.85rem;
    color: var(--good);
    animation: rise 0.6s ease-out both;
    animation-delay: calc(var(--d) + 0.5s);
  }
</style>

<script module lang="ts">
  /** zuletzt oben gezeigte Tagesserie (bleibt erhalten, während man eine Lektion oder Übung macht) */
  let headerDays: number | undefined
</script>

<script lang="ts">
  // Lernpfad: Lektionen je HSK-Stufe in Einheiten, eine nach der anderen, dazwischen Training (gemischte Übung zu den
  // Lektionen davor), Geschichte (Erzähltext mit Fragen), Gespräch (Rollenspiel im Alltag, vorerst zum Lesen) und
  // Podcast (zum Hören; kommt später). XP je Teil und je Knoten füllen die Stufe, dazu die Tagesserie. Bewusst keine
  // weitere Spielmechanik. Die freie Wiederholung der Lernkartei steht im Tab „Üben“ (PracticeHub.svelte).
  // Aussehen: ein scrollbarer Weg statt einer Liste. Jede Einheit ist ein Abschnitt mit farbigem Kopf (Nummer, Titel,
  // Symbol der Einheit) und eigener Farbe (--unit-N in app.css, ab Einheit 9 wieder von vorn). Der Kopf bleibt beim
  // Scrollen unter der Kopfzeile stehen, bis der Kopf der nächsten Einheit ihn hinausschiebt. Darunter schlängelt sich
  // ein Weg durch die großen Knoten, in jeder Einheit anders (lib/trail.ts: Bögen verschiedener Weite, Stationen wie
  // Training und Geschichte außen am Scheitel, der Test in der Mitte); die Beschriftung steht auf der Seite mit mehr
  // Platz. Der Weg ist bis zum nächsten Knoten dunkelgrau (gegangen), danach hellgrau. Jeder Knoten zeigt das Symbol
  // seiner Art, Lektionen alle dasselbe (ein Bleistift). Eine Lektion hat meist mehrere kurze Teile; ein Ring um den
  // Knoten zeigt, wie viele geschafft sind. Beim Öffnen steht der nächste Knoten etwa in der Mitte des Bildschirms.
  // Der nächste Knoten atmet (ein Lichthof wird langsam größer und kleiner), gesperrte tragen unten rechts ein kleines
  // Schloss. Einen kleinen Stempel 好 im Siegelrot oben rechts gibt es sparsam, nur am bestandenen Test einer Einheit und
  // am Abschlusstest, je Knoten etwas anders gedreht und versetzt (lib/stamp.ts). Bei „Bewegung reduzieren“ steht der
  // Lichthof still.
  // Zurück im Pfad bewegt sich einmal, was seit dem letzten Besuch geschafft ist (lib/path-return.ts): Ring, Stempel,
  // der Weg tuscht sich bis zum nächsten Knoten, der kurz aufspringt.
  // Keine Knöpfe über dem Weg: Man tippt auf einen Knoten und startet im kleinen Fenster. Eine geschaffte Lektion
  // bietet dort „Wiederholen“ (gemischte Runde aus allen Teilen).
  // Oben in der Kopfzeile: die angezeigte HSK-Stufe (Antippen: Stufe wählen, mit dem Stand je Stufe), die Tagesserie
  // (Antippen: was zählt) und die XP (Antippen: XP-Balken der Stufe). Gezeigt wird eine Stufe, ohne Angabe die der
  // nächsten Lektion (#/?hsk=2).
  // Ein Tipp auf den Kopf einer Einheit zeigt eine kurze Übersicht: Umfang, was man lernt (ein, zwei Sätze, Unit.goal),
  // was außer den Lektionen kommt, eigener Stand, dazu ein Verweis auf den Lehrplan (lib/syllabus.ts, unitOverview).
  // Vorspringen: Die erste Lektion einer noch gesperrten Einheit trägt unter ihrer Beschriftung „Springen“ (wo sonst
  // „Als Nächstes“ steht); Antippen öffnet „Zu Einheit N springen?“, ebenso der Knopf im Fenster jedes anderen
  // gesperrten Knotens der Einheit (dort neben dem grauen Knopf „Gesperrt“ mit Schloss statt des Start-Knopfs). Zwei Wege: ein freiwilliger Einstufungstest zu dem, was man überspringt
  // (#/einstufung?ziel=…, Lesson.svelte), oder direkt „Ich weiß, was ich tue“. Übersprungenes bleibt offen
  // (lib/placement.ts).
  // Testmodus (Optionen): alle Lektionen sind frei, damit sich spätere Lektionen direkt ausprobieren lassen.
  // Beim allerersten Öffnen stellt Momo sich kurz vor (Hinweis „hallo“, lib/momo/hints.ts).
  import { onDestroy, onMount, tick, untrack } from 'svelte'
  import Header from '../components/Header.svelte'
  import Icon from '../components/Icon.svelte'
  import RollNumber from '../components/RollNumber.svelte'
  import PartRing from '../components/PartRing.svelte'
  import Popup from '../components/Popup.svelte'
  import UnitSeal from '../components/momo/UnitSeal.svelte'
  import { audio, audioIndex } from '../lib/audio.svelte'
  import { unitHue } from '../lib/colors'
  import {
    AUSSPRACHE_ID,
    isNodeStep,
    lessonRange,
    partCount,
    stepPath,
    trainingLessons,
    unitStepsOf,
    type PathNodeEntry,
    type PathStep,
    type PathUnitSteps,
  } from '../lib/content'
  import { course } from '../lib/course.svelte'
  import { EXAM_MINUTES, examTaskCount } from '../lib/exam'
  import { isIconName, type IconName } from '../lib/icons'
  import { beginnerPhase, currentLevel, levelSummaries, partsDone, stepStates, unitsDone, type StepState } from '../lib/progress'
  import { placementMinutes, skippedUnits, tasksPerUnit, unitStart } from '../lib/placement'
  import { unitOverview } from '../lib/syllabus'
  import { doneLessons, jumpTo, progress } from '../lib/progress.svelte'
  import { dueSummary, tooMuchDue } from '../lib/memory'
  import { go, route } from '../lib/router.svelte'
  import { greetDue } from '../lib/momo/hints'
  import { momo, queueMomo } from '../lib/momo/momo.svelte'
  import { allStages, doneCount } from '../lib/pinyin-course'
  import { loadPinyinProgress, pinyinProgress } from '../lib/pinyin-progress.svelte'
  import { app } from '../lib/state.svelte'
  import { hasStamp, stampPose } from '../lib/stamp'
  import { streak, streakRiseFrom } from '../lib/streak.svelte'
  import { labelSides, trailOffsets, trailSegments, type Point } from '../lib/trail'
  import { WALK_S, lastPath, pathChanges, rememberPath, returnTimeline, type PathSnapshot } from '../lib/path-return'

  const data = course.data!

  const done = $derived.by(() => {
    void progress.lessons
    return doneLessons()
  })
  // Knoten „Aussprache“ (freiwillig, vor Lektion 1): sein Stand ist der von „Pinyin lernen“
  void loadPinyinProgress()
  const pinyinTotal = data.pinyin ? allStages(data.pinyin).length : 0
  const pinyinDone = $derived(data.pinyin ? doneCount(data.pinyin, pinyinProgress.value) : 0)
  /** geschafft: Lektionen und Knoten, dazu „Aussprache“, sobald alle Etappen von „Pinyin lernen“ geschafft sind */
  const doneSteps = $derived(pinyinTotal && pinyinDone >= pinyinTotal ? new Set([...done, AUSSPRACHE_ID]) : done)
  /** nach einem Sprung: Stelle der Einheit, zu der man gesprungen ist (davor bleibt alles offen) */
  const states = $derived(stepStates(data.steps, doneSteps, app.settings.unlockAll, unitStart(data.steps, progress.jump)))
  /** Zustand je Schritt (nach id) */
  const stateOf = $derived(new Map(data.steps.map((s, i) => [s.id, states[i]])))
  const summaries = $derived(levelSummaries(data.path, progress.lessons, data.levels, data.nodes))
  /** Teile eines Schritts: Lektionen haben meist mehrere, die anderen Knoten einen */
  const totalOf = (s: PathStep) => (s.kind === 'aussprache' ? pinyinTotal : isNodeStep(s) ? 1 : partCount(s))
  /** geschaffte Teile eines Schritts („Aussprache“: Etappen von „Pinyin lernen“) */
  const partsOf = (s: PathStep) => (s.kind === 'aussprache' ? Math.min(pinyinDone, pinyinTotal) : partsDone(progress.lessons.get(s.id), totalOf(s)))
  const level = $derived(currentLevel(data.path, done, Math.max(0, unitStart(data.path, progress.jump))))
  /** Stelle des nächsten Schritts (-1: alles geschafft) */
  const current = $derived(states.indexOf('current'))
  const nextStep = $derived<PathStep | undefined>(data.steps[current])
  /** bis hierher ist man gekommen (nächster Knoten oder letzter geschaffter): der Weg dorthin ist gegangen */
  const reached = $derived(new Set(data.steps.slice(0, Math.max(states.indexOf('current'), states.lastIndexOf('done')) + 1).map((s) => s.id)))
  /** jetziger Stand, für den Vergleich beim nächsten Besuch (lib/path-return.ts) */
  const snapshot = (): PathSnapshot => ({
    parts: new Map(data.steps.filter((s) => totalOf(s) > 1).map((s) => [s.id, partsOf(s)])),
    reached: new Set(reached),
    done: new Set(data.steps.filter((s) => hasStamp(s.kind) && stateOf.get(s.id) === 'done').map((s) => s.id)),
  })
  /**
   * Zurück im Pfad: Was seit dem letzten Besuch geschafft ist, bewegt sich einmal (Ring füllt sich, Stempel, Weg tuscht
   * sich bis zum nächsten Knoten, der aufspringt), danach steht alles still
   */
  const fresh = untrack(() => pathChanges(lastPath(), snapshot(), nextStep?.id ?? null))
  const timeline = returnTimeline(fresh)
  /** Reihenfolge der neu gegangenen Abschnitte: einer nach dem anderen */
  const walkOrder = new Map([...fresh.walked].map((id, k) => [id, k]))
  untrack(() => rememberPath(snapshot()))
  onDestroy(() => rememberPath(snapshot()))
  /** Audiodatenbank erreichbar? Sonst läuft die vorläufige Aussprache aus Momozì */
  const newAudio = $derived(audio.ready && !!audioIndex())

  /** Stufen mit ihren Einheiten (in Pfad-Reihenfolge) */
  const units = unitStepsOf(data.steps)
  /** Form des Wegs je Einheit (lib/trail.ts): seitliche Lage der Knoten und Seite ihrer Beschriftung */
  const shapes = new Map(
    units.map((u) => {
      const x = trailOffsets(u.steps.map((s) => s.kind), u.number)
      return [u.id, { x, sides: labelSides(x) }]
    }),
  )
  /** gezeichneter Weg je Einheit: Größe der Fläche und ein Wegstück von Knoten zu Knoten */
  let ways = $state<Record<string, { w: number; h: number; d: string[] }>>({})

  /** Weg einer Einheit an ihren Knoten messen und zeichnen, neu bei jeder Größenänderung (Breite, Schrift, Umbruch) */
  function drawWay(id: string) {
    return (box: HTMLElement) => {
      const draw = () => {
        const b = box.getBoundingClientRect()
        const points: Point[] = [...box.querySelectorAll<HTMLElement>('.spot')].map((spot) => {
          const r = spot.getBoundingClientRect()
          return { x: r.left + r.width / 2 - b.left, y: r.top + r.height / 2 - b.top }
        })
        ways[id] = { w: b.width, h: b.height, d: trailSegments(points) }
      }
      const observer = new ResizeObserver(draw)
      observer.observe(box)
      return () => observer.disconnect()
    }
  }
  const levels = data.levels.map((lvl) => ({ level: lvl, units: units.filter((u) => u.level === lvl) }))
  /** angezeigte Stufe: aus der Adresse, sonst die Stufe der nächsten Lektion; nur Stufen mit Lektionen */
  const asked = Number(route.query.get('hsk'))
  const shown = $derived(levels.some((l) => l.level === asked && l.units.length) ? asked : level)
  const shownUnits = $derived(levels.find((l) => l.level === shown)?.units ?? [])
  /** Stufen ohne Lektionen: in der Auswahl nur als Hinweis */
  const later = levels.filter((l) => !l.units.length).map((l) => l.level)

  let picker = $state(false)
  /**
   * Siegel im Fenster der Stufe: je Einheit der angezeigten Stufe ihr Siegel mit dem Zeichen, das Momo zum Abschluss
   * geschrieben hat (lib/recap.ts); offene Einheiten als grauer Umriss mit ihrem Symbol. Bewusst still, ohne Zähler oder
   * Belohnung: nur zum Nachsehen, wie weit man ist
   */
  const sealed = $derived(unitsDone(data.steps, doneSteps))
  /** Fenster zur Tagesserie bzw. zu den XP (Knöpfe in der Kopfzeile) */
  /** Anfangszeit, bis die ersten Lektionen geschafft sind: Nur dann stellt Momo sich beim ersten Öffnen vor */
  const beginner = $derived(beginnerPhase(data.path, done))
  let streakOpen = $state(false)
  // Tagesserie oben: Ist sie gewachsen, seit die Anzeige sie zuletzt zeigte (etwa nach der ersten Lektion des Tages),
  // zählt die Zahl beim Zurückkommen einmal sichtbar weiter und die Anzeige leuchtet kurz auf
  const streakFrom = streakRiseFrom(headerDays, streak.days)
  $effect(() => {
    headerDays = streak.days
  })
  let xpOpen = $state(false)
  /** Stand der angezeigten Stufe für den XP-Balken */
  const shownSummary = $derived(summaries.find((x) => x.level === shown))

  function pick(lvl: number) {
    picker = false
    if (lvl !== shown) go(lvl === level ? '/' : `/?hsk=${lvl}`, { replace: true })
  }

  let open = $state.raw<PathStep | null>(null)
  const openState = $derived<StepState>(open ? (stateOf.get(open.id) ?? 'locked') : 'locked')
  /** Fälliges in der Lernkartei, wenn ein Fenster offen ist: Bei sehr viel rät eine neue Lektion zum Wiederholen */
  const due = $derived(open ? dueSummary(progress.items.values(), Date.now()) : null)

  /** Einheit, zu der man vorspringen kann: ihr erster Schritt ist noch gesperrt (kommt erst nach dem nächsten) */
  const canJump = (unitId: string) => {
    const first = data.steps.find((s) => s.unitId === unitId && !(isNodeStep(s) && s.soon))
    return !!first && stateOf.get(first.id) === 'locked'
  }
  /**
   * erste Schritte noch gesperrter Einheiten: tragen „Springen“, Antippen öffnet gleich das Fenster zum Springen (die
   * Lektion selbst ist ja noch nicht dran)
   */
  const jumpStarts = $derived(
    new Set(
      units.flatMap((u) => {
        const first = u.steps.find((s) => !(isNodeStep(s) && s.soon))
        return first && stateOf.get(first.id) === 'locked' ? [first.id] : []
      }),
    ),
  )
  /** Einheit im Fenster „Zu Einheit N springen?“ */
  let jumpUnit = $state.raw<PathUnitSteps | null>(null)
  /** Einheit, deren Übersicht offen ist (Tipp auf ihren Kopf) */
  let overview = $state.raw<PathUnitSteps | null>(null)
  /** was ein Sprung dorthin überspringt: offene Lektionen je Einheit */
  const skipped = $derived(jumpUnit ? skippedUnits(data.steps, done, current, jumpUnit.id) : [])
  const skippedLessons = $derived(skipped.reduce((n, u) => n + u.lessons.length, 0))
  /** „Einheit 1“, „Einheit 1 und 2“, „Einheit 1 bis 4“ */
  const skippedRange = $derived.by(() => {
    const [a, b] = [skipped[0]?.number, skipped[skipped.length - 1]?.number]
    return skipped.length > 2 ? `Einheit ${a} bis ${b}` : skipped.length === 2 ? `Einheit ${a} und ${b}` : `Einheit ${a}`
  })
  const placementTasks = $derived(skipped.length * tasksPerUnit(skipped.length))

  function askJump(unitId: string) {
    open = null
    jumpUnit = units.find((u) => u.id === unitId) ?? null
  }

  /** Tipp auf „Gesperrt“: kurz rot, das Schloss wackelt; ein neuer Tipp startet die Rückmeldung von vorn */
  let denied = $state(false)
  let deniedTimer = 0
  function deny() {
    clearTimeout(deniedTimer)
    denied = false
    requestAnimationFrame(() => {
      denied = true
      deniedTimer = window.setTimeout(() => (denied = false), 520)
    })
  }

  /** aus der Übersicht einer Einheit in den Lehrplan, dort gleich bei dieser Einheit */
  function moreAbout(u: PathUnitSteps) {
    overview = null
    go(`/lehrplan?einheit=${encodeURIComponent(u.id)}`)
  }

  function placement(u: PathUnitSteps) {
    jumpUnit = null
    go(`/einstufung?ziel=${encodeURIComponent(u.id)}`)
  }

  /** „Ich weiß, was ich tue“: gleich springen und den neuen nächsten Knoten ins Bild holen */
  async function jumpNow(u: PathUnitSteps) {
    jumpUnit = null
    await jumpTo(u.id)
    await tick()
    way?.querySelector<HTMLElement>('.stop.current .spot')?.scrollIntoView({ block: 'center', behavior: 'smooth' })
  }

  function start(s: PathStep) {
    open = null
    go(stepPath(s))
  }

  /**
   * Symbol je Art; alle Lektionen teilen sich eins, das Symbol der Einheit steht im Kopf ihres Abschnitts. Zeichen-Knoten
   * tragen statt eines Symbols das Zeichen 字, wie die Kachel „Zeichen üben“ unter „Üben“.
   */
  const KIND_ICONS: Readonly<Record<Exclude<PathStep['kind'], 'zeichen' | 'aussprache'>, IconName>> = {
    neu: 'pencil',
    wiederholung: 'clipboardCheck',
    test: 'trophy',
    training: 'dumbbell',
    geschichte: 'book',
    gespraech: 'chat',
    podcast: 'headphones',
  }

  /** Lektionen, die ein Training übt: „Lektion 1 bis 3“ */
  const trainingLabel = (t: PathNodeEntry) => lessonRange(trainingLessons(data.steps, t)) || 'Gemischte Übung'
  /** Lektionen, aus denen die Zeichen eines Zeichen-Knotens stammen */
  const zeichenLabel = (z: PathNodeEntry) => lessonRange(data.path.filter((l) => z.covers?.includes(l.id)))
  /** Wörter eines Zeichen-Knotens zum Anzeigen */
  const zeichenWords = (z: PathNodeEntry) => (z.write ?? []).flatMap((k) => data.words.get(k) ?? [])

  /** Beschriftung neben einem Knoten: kurzer Titel und eine kleine Zeile darunter */
  function label(s: PathStep): { title: string; sub: string } {
    switch (s.kind) {
      case 'neu':
        return { title: s.title, sub: `Lektion ${s.number}` }
      case 'wiederholung':
        return { title: 'Test', sub: `alles aus Einheit ${s.unitNumber}` }
      case 'test':
        return { title: 'Abschlusstest', sub: `alles aus HSK ${s.level}` }
      case 'training':
        return { title: 'Training', sub: trainingLabel(s) }
      case 'zeichen':
        return { title: s.title, sub: zeichenLabel(s) }
      case 'aussprache':
        return { title: s.title, sub: 'Pinyin und Töne · freiwillig' }
      case 'geschichte':
        return { title: s.title, sub: 'Geschichte' }
      case 'gespraech':
        return { title: s.title, sub: 'Gespräch' }
      case 'podcast':
        return { title: s.title, sub: 'Podcast · kommt später' }
    }
  }

  /** Kopfzeile im Fenster eines Knotens */
  function popupTitle(s: PathStep): string {
    if (s.kind === 'test') return s.title
    if (!isNodeStep(s)) return `Lektion ${s.number} · ${s.title}`
    if (s.kind === 'zeichen') return `${s.title} · ${zeichenLabel(s)}`
    if (s.kind === 'aussprache') return `${s.title} · Pinyin und Töne`
    return `${KIND_NAMES[s.kind]} · ${s.kind === 'training' ? trainingLabel(s) : s.title}`
  }

  const KIND_NAMES: Readonly<Record<Exclude<PathNodeEntry['kind'], 'zeichen' | 'aussprache'>, string>> = {
    training: 'Training',
    geschichte: 'Geschichte',
    gespraech: 'Gespräch',
    podcast: 'Podcast',
  }

  /** schon ganz geschafft: Starten bringt eine Wiederholung (Lektion mit Teilen: gemischte Runde aus allen Teilen) */
  const again = (s: PathStep, st: StepState) => st === 'done' || partsOf(s) >= totalOf(s)

  /** Beschriftung zum Starten: welcher Teil dran ist */
  function startLabel(s: PathStep, st: StepState): string {
    const total = totalOf(s)
    const n = partsOf(s)
    if (s.kind === 'test') return st === 'done' ? 'Noch einmal ablegen' : 'Zur Prüfung'
    if (s.kind === 'geschichte' || s.kind === 'gespraech') return again(s, st) ? 'Noch einmal lesen' : 'Lesen'
    if (again(s, st)) return s.kind === 'neu' ? 'Wiederholen' : 'Noch einmal üben'
    if (total === 1) return 'Starten'
    return n ? `Weiter mit Teil ${n + 1} von ${total}` : `Teil 1 von ${total} starten`
  }

  /** der Weg (alle Abschnitte), um den nächsten Knoten ins Bild zu holen */
  let way: HTMLElement | undefined = $state()
  // Beim Öffnen der Seite den nächsten Knoten etwa in die Mitte holen, und zwar in die Mitte des freien Bereichs unter
  // Kopfzeile und Einheitenkopf (scroll-margin am Knoten, siehe .stop.current .spot). Erst im nächsten Bild, nach dem
  // Sprung nach oben beim Seitenwechsel in App.svelte. Ganz oben im Pfad bleibt die Seite oben stehen.
  onMount(() => {
    const frame = requestAnimationFrame(() => {
      const spot = way?.querySelector<HTMLElement>('.stop.current .spot')
      if (!spot) return
      spot.scrollIntoView({ block: 'center' })
      // nicht mitten im Wechsel zweier Einheitenköpfe stehen bleiben (vom vorigen Kopf nur ein Streifen zu sehen),
      // sondern auf den näheren sauberen Stand rücken: neuer Kopf genau oben oder der vorige ganz darüber
      const unit = spot.closest('.unit')
      const wrap = unit?.querySelector<HTMLElement>('.banner-wrap')
      const prev = unit?.previousElementSibling?.classList.contains('unit') ? unit.previousElementSibling.querySelector<HTMLElement>('.banner-wrap') : null
      if (!wrap || !prev) return
      const over = wrap.getBoundingClientRect().top - parseFloat(getComputedStyle(wrap).top)
      const h = prev.offsetHeight
      if (over > 0 && over < h) window.scrollBy(0, over <= h / 2 ? over : over - h)
    })
    // Beim allerersten Öffnen stellt Momo sich kurz vor (keine Einführungstour), damit er nicht überraschend mitten in
    // Lektion 1 auftaucht; scharf bleibt nur die Wahl der HSK-Stufe oben (für alle, die schon etwas können)
    const greet = beginner && greetDue(new Set(momo.seen)) ? queueMomo(['hallo'], { spot: () => document.querySelector('.level-pill') }) : () => {}
    return () => {
      cancelAnimationFrame(frame)
      greet()
    }
  })
</script>

<svelte:head><title>Lernen – Momozì 2</title></svelte:head>

<Header title="Lernen">
  {#snippet actions()}
    <div class="status">
      <button class="pill level-pill" aria-haspopup="dialog" aria-label="HSK {shown}, Stufe wählen" onclick={() => (picker = true)}>
        HSK {shown}<span class="caret" aria-hidden="true"><Icon name="chevron" size={16} stroke={2.5} /></span>
      </button>
      <button
        class="pill flame"
        class:lit={streak.today}
        class:ignite={streakFrom !== undefined}
        class:streak-pop={streakFrom !== undefined}
        style:--pop-delay="0.45s"
        aria-haspopup="dialog"
        aria-label="{streak.days} {streak.days === 1 ? 'Tag' : 'Tage'} in Folge"
        onclick={() => (streakOpen = true)}
      >
        <Icon name="flame" size={18} /><RollNumber from={streakFrom} to={streak.days} delay={500} />
      </button>
      <button class="pill xp" aria-haspopup="dialog" onclick={() => (xpOpen = true)}>{progress.xp} XP</button>
    </div>
  {/snippet}
</Header>

<div class="page no-dock">
  <div class="main" bind:this={way}>
    {#each shownUnits as u (u.id)}
      {@const shape = shapes.get(u.id)}
      <section class="unit tint {unitHue(u.number)}" aria-labelledby="unit-{u.id}">
        <!-- bleibt beim Scrollen oben stehen, bis der Kopf der nächsten Einheit kommt -->
        <div class="banner-wrap">
          <header class="banner">
            <span class="banner-text">
              <span class="kicker">Einheit {u.number}</span>
              <!-- der ganze Kopf ist die Tippfläche (::after), der Knopf trägt Name und Fokus: Übersicht der Einheit -->
              <h3 id="unit-{u.id}">
                <button class="unit-btn" aria-haspopup="dialog" onclick={() => (overview = u)}
                  >{u.title}<span class="caret" aria-hidden="true"><Icon name="chevron" size={18} stroke={2.75} /></span></button
                >
              </h3>
            </span>
            {#if isIconName(u.icon)}<span class="banner-icon" aria-hidden="true"><Icon name={u.icon} size={30} /></span>{/if}
          </header>
        </div>
        <!-- der Weg liegt unter den Knoten: ein Stück je Schritt, dunkel bis zum nächsten Knoten, danach hell -->
        <div class="trail-box" {@attach drawWay(u.id)}>
          {#if ways[u.id]}
            {@const way = ways[u.id]}
            <svg class="way" width={way.w} height={way.h} viewBox="0 0 {way.w} {way.h}" aria-hidden="true">
              {#each way.d as d, i (i)}
                {@const to = u.steps[i + 1]?.id ?? ''}
                <path {d} class:walked={reached.has(to) && !walkOrder.has(to)} />
                <!-- neu gegangen: die Tusche läuft einmal am Weg entlang -->
                {#if walkOrder.has(to)}<path {d} class="ink" pathLength="1" style:animation-delay="{timeline.trail + WALK_S * (walkOrder.get(to) ?? 0)}s" />{/if}
              {/each}
            </svg>
          {/if}
          <ol class="trail">
            {#each u.steps as s, i (s.id)}
              {@const st = stateOf.get(s.id) ?? 'locked'}
              {@const total = totalOf(s)}
              {@const ring = total > 1 && st !== 'locked'}
              {@const lb = label(s)}
              {@const jumpHere = jumpStarts.has(s.id)}
              <!-- Knoten seitlich versetzt (--dx), die Beschriftung auf der Seite mit mehr Platz -->
              <li
                class="stop {st}"
                class:flip={shape?.sides[i] === 'left'}
                class:popped={fresh.popped === s.id}
                style:--dx={shape?.x[i] ?? 0}
                style:--pop-delay={fresh.popped === s.id ? `${timeline.pop}s` : undefined}
              >
                <button class="node" aria-haspopup="dialog" onclick={() => (jumpHere ? askJump(u.id) : (open = s))}>
                  <span class="spot" class:ringed={ring} aria-hidden="true">
                    {#if ring}<PartRing {total} done={partsOf(s)} from={fresh.ringFrom.get(s.id)} delay={timeline.ring} size={84} stroke={5} />{/if}
                    <!-- Symbol bleibt auch geschafft (gefüllte Fläche) und gesperrt (blass) stehen -->
                    <span class="dot" class:ringed={ring}
                      >{#if s.kind === 'zeichen'}<span class="glyph" lang="zh-Hans">字</span>{:else if s.kind === 'aussprache'}<span class="glyph latin"
                          >ā</span
                        >{:else}<Icon
                          name={KIND_ICONS[s.kind]}
                          size={30}
                        />{/if}</span
                    >
                    {#if st === 'locked' && !(isNodeStep(s) && s.soon)}<span class="lock-badge"><Icon name="lock" size={13} stroke={2.5} /></span>{/if}
                    {#if st === 'done' && hasStamp(s.kind)}
                      {@const pose = stampPose(s.id)}
                      <span
                        class="stamp"
                        class:fresh={fresh.stamped.has(s.id)}
                        style:--rot="{pose.rot}deg"
                        style:--sx="{pose.dx}px"
                        style:--sy="{pose.dy}px"
                        style:--stamp-delay="{timeline.stamp}s"
                        lang="zh-Hans">好</span
                      >
                    {/if}
                  </span>
                  <span class="label">
                    <span class="title">{lb.title}</span>
                    <span class="sub">{lb.sub}</span>
                    {#if st === 'current'}<span class="next-badge">Als Nächstes</span>{/if}
                    {#if jumpHere}<span class="jump-badge"><Icon name="jump" size={15} stroke={2.25} />Springen</span>{/if}
                  </span>
                  {#if st === 'done' || st === 'locked'}<span class="sr-only">{st === 'done' ? 'geschafft' : 'gesperrt'}</span>{/if}
                  {#if ring}<span class="sr-only">{partsOf(s)} von {total} Teilen geschafft</span>{/if}
                </button>
              </li>
            {/each}
          </ol>
        </div>
      </section>
    {:else}
      <p class="muted">Für HSK {shown} folgen die Lektionen.</p>
    {/each}
    {#if !nextStep && shownUnits.length}
      <p class="card finish">Alle bisherigen Lektionen geschafft. Weitere folgen. Wiederholen kannst du jederzeit unter „Üben“.</p>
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
    {#if shownUnits.some((u) => data.recaps.has(u.id))}
      {@const count = shownUnits.filter((u) => sealed.has(u.id)).length}
      <section class="seals" aria-labelledby="seals-title">
        <div class="seals-head">
          <h3 id="seals-title">Siegel in HSK {shown}</h3>
          <span class="muted small">{count} von {shownUnits.length} Einheiten</span>
        </div>
        <ul>
          {#each shownUnits as u (u.id)}
            {@const on = sealed.has(u.id)}
            {@const hanzi = data.recaps.get(u.id)?.hanzi}
            <li class={unitHue(u.number)} class:off={!on} aria-label="Einheit {u.number}, {u.title}: {on ? `geschafft${hanzi ? `, Zeichen ${hanzi}` : ''}` : 'noch offen'}">
              <span class="sq" aria-hidden="true">
                {#if on}<UnitSeal number={u.number} icon={u.icon} />{:else if isIconName(u.icon)}<Icon name={u.icon} size={22} />{/if}
              </span>
              <span class="zc" lang="zh-Hans" aria-hidden="true">{on && hanzi ? hanzi : ''}</span>
            </li>
          {/each}
        </ul>
      </section>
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
      ein Training, eine Geschichte, ein Gespräch, eine Wiederholung, einen Einstufungstest oder die Hörübung zu den Tönen abschließt.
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
      XP gibt es für jeden geschafften Teil einer Lektion, für Trainings, Geschichten, Gespräche, jede Wiederholung und jeden
      Einstufungstest.{#if shownSummary?.lessons}{' '}Der
        Balken zeigt, wie weit du in HSK {shownSummary.level} bist.{/if}
    </p>
  </Popup>
{/if}

{#if open}
  {@const l = open}
  {@const total = totalOf(l)}
  {@const n = partsOf(l)}
  <Popup title={popupTitle(l)} sheet onclose={() => (open = null)}>
    <!-- Teile und Start-Knopf in der Farbe der Einheit -->
    <div class="tint {unitHue(l.unitNumber)}">
      {#if l.kind === 'test'}
        <!-- klar als längere Prüfung erkennbar, nicht als schnelle Lektion (Startseite: views/Exam.svelte) -->
        <p class="exam-facts">
          <Icon name="trophy" size={18} /><span
            >{@render dotted(['Prüfung', `${examTaskCount((data.readings.get(l.level) ?? []).length > 0)} Aufgaben`, `etwa ${EXAM_MINUTES} Minuten`])}</span
          >
        </p>
      {/if}
      {#if l.kind === 'aussprache'}
        {@render aussprache(n, total)}
      {:else}
      {#if l.goal}<p class="goal">{l.goal}</p>{/if}
      {#if l.kind === 'zeichen'}
        <p class="goal">Ein paar Zeichen aus den Lektionen davor: erst die Strichfolge ansehen und nachzeichnen, dann aus dem Kopf schreiben.</p>
        <p class="write-words zh" lang="zh-Hans">
          {#each zeichenWords(l) as w, i (w.s + w.n)}{#if i}<span class="gap"></span>{/if}<span class="nowrap">{w.s}</span>{/each}
        </p>
      {/if}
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
      {:else if openState === 'locked' && canJump(l.unitId)}
        <!-- statt des Start-Knopfs zwei gleich große Knöpfe: der Ausweg zurückhaltend, rechts das Schloss -->
        <div class="start lock-row">
          <button class="btn jump-btn" onclick={() => askJump(l.unitId)} aria-label="Zu Einheit {l.unitNumber} springen"
            ><Icon name="jump" size={20} />Springen</button
          >
          {@render lockButton()}
        </div>
      {:else if openState === 'locked'}
        <div class="start">{@render lockButton()}</div>
        <p class="lock-hint">Erst die Schritte davor abschließen. Zum Ausprobieren lassen sich unter Optionen alle Lektionen freischalten.</p>
      {:else}
        {#if l.kind === 'neu' && total > 1 && again(l, openState)}
          <p class="again">Die Wiederholung fragt Sätze und Wörter aus allen Teilen gemischt ab, jedes Mal eine andere Auswahl.</p>
        {/if}
        {#if l.kind === 'neu' && !again(l, openState) && due && tooMuchDue(due)}
          <!-- sehr viel fällig (DUE_NUDGE): ein Rat, kein Hindernis; die Lektion lässt sich trotzdem starten -->
          <p class="due-nudge">
            <span class="due-icon" aria-hidden="true"><Icon name="replay" size={18} stroke={2.25} /></span>
            <span><strong>Erst wiederholen?</strong> {due.words + due.sentences} Wörter und Sätze sind fällig. Eine Runde Wiederholen festigt sie, bevor Neues dazukommt.</span>
          </p>
          <button class="btn block due-btn" onclick={() => go('/wiederholen')}>Erst wiederholen</button>
        {/if}
        <button class="btn primary block start" onclick={() => start(l)}>{startLabel(l, openState)}</button>
      {/if}
      {/if}
    </div>
  </Popup>
{/if}

<!-- Fenster des Knotens „Aussprache“: kurz erklärt, Stand von „Pinyin lernen“, dorthin und zu den Tönen; freiwillig (zu: Kreuz oder Wischen) -->
{#snippet aussprache(n: number, total: number)}
  <p class="goal">
    Chinesisch schreibt man mit Zeichen, jedes steht für eine Silbe. Wie ein Zeichen klingt, zeigt das Pinyin darüber, eine
    Umschrift in lateinischen Buchstaben. Viele Buchstaben spricht man darin anders aus als im Deutschen, etwa x, q oder zh.
    Lern Pinyin deshalb am besten zuerst, sonst prägt sich eine falsche Aussprache ein.
  </p>
  <p class="goal">
    Dazu kommen vier Töne, sie ändern die Bedeutung: <span class="tone1">ā</span> bleibt hoch, <span class="tone2">á</span> steigt,
    <span class="tone3">ǎ</span> sinkt und steigt wieder, <span class="tone4">à</span> fällt. So heißt <span class="nowrap">mā Mama</span>,
    <span class="nowrap">mǎ dagegen Pferd.</span>
  </p>
  <div class="pop-parts">
    <span class="segments" aria-hidden="true">
      {#each Array.from({ length: total }, (_, i) => i) as i (i)}<span class:on={i < n}></span>{/each}
    </span>
    <span class="small muted"
      >{n >= total ? `Pinyin: alle ${total} Etappen geschafft` : n ? `Pinyin: ${n} von ${total} Etappen geschafft` : `Pinyin: ${total} kurze Etappen`}</span
    >
  </div>
  <button class="btn primary block start" onclick={() => go('/pinyin')}
    >{n >= total ? 'Pinyin wiederholen' : n ? 'Weiter mit Pinyin' : 'Pinyin lernen'}</button
  >
  {#if data.tones}<button class="btn block tones-btn" onclick={() => go('/toene')}>Töne hören</button>{/if}
  <p class="optional-hint small muted">Freiwillig: Du kannst auch gleich mit Lektion 1 anfangen. Beides findest du jederzeit unter „Üben“.</p>
{/snippet}

<!-- gesperrt: antippbar, damit es eine Rückmeldung gibt (kurz rot, das Schloss wackelt); öffnet nichts -->
{#snippet lockButton()}
  <button class="btn block locked" class:denied aria-disabled="true" onclick={deny}
    ><span class="lock-icon"><Icon name="lock" size={20} /></span>Gesperrt</button
  >
{/snippet}

<!-- Aufzählung mit Mittelpunkten; umbrochen wird nur zwischen den Einträgen -->
{#snippet dotted(list: readonly string[])}
  {#each list as item, i (i)}<span class="nowrap">{item}</span>{#if i < list.length - 1}{' · '}{/if}{/each}
{/snippet}

{#if overview}
  {@const u = overview}
  {@const o = unitOverview(u.steps, done, data.words, data.grammar)}
  <Popup title="Einheit {u.number} · {u.title}" sheet onclose={() => (overview = null)}>
    <!-- kurz: Umfang, was man lernt, was sonst kommt, eigener Stand; alles Weitere steht im Lehrplan -->
    <div class="tint {unitHue(u.number)}">
      <p class="ov-facts">{@render dotted(o.facts)}</p>
      {#if u.goal}<p class="ov-row"><span class="ov-label">Was du lernst</span><span>{u.goal}</span></p>{/if}
      {#if o.extras.length}<p class="ov-row"><span class="ov-label">Außerdem</span><span>{@render dotted(o.extras)}</span></p>{/if}
      <div class="ov-state">
        <span class="bar" aria-hidden="true"><span style="width: {o.complete ? 100 : o.lessons ? (100 * o.done) / o.lessons : 0}%"></span></span>
        <span class="small muted"
          >{o.complete ? 'Alles geschafft' : o.done ? `${o.done} von ${o.lessons} Lektionen geschafft` : 'Noch keine Lektion geschafft'}</span
        >
      </div>
      <button class="ov-more" onclick={() => moreAbout(u)}>Mehr im Lehrplan<Icon name="chevron" size={18} /></button>
    </div>
  </Popup>
{/if}

{#if jumpUnit}
  {@const u = jumpUnit}
  <Popup title="Zu Einheit {u.number} springen?" sheet onclose={() => (jumpUnit = null)}>
    <div class="tint {unitHue(u.number)}">
      <p class="jump-target">
        <span class="jump-icon" aria-hidden="true"><Icon name="jump" size={26} /></span>
        <span><strong>{u.title}</strong><br /><span class="muted small">Einheit {u.number} · HSK {u.level}</span></span>
      </p>
      {#if skipped.length}
        <p class="jump-skip">
          Du überspringst {skippedLessons === 1 ? 'eine Lektion' : `${skippedLessons} Lektionen`} aus {skippedRange}. Sie bleiben offen,
          du kannst sie jederzeit nachholen.
        </p>
        <button class="choice main" onclick={() => placement(u)}>
          <span class="choice-title">Einstufungstest machen</span>
          <span class="choice-sub"
            >Etwa {placementTasks} Fragen zum übersprungenen Stoff, {placementMinutes(placementTasks)} Minuten. Ab 80 % richtig
            springst du.</span
          >
        </button>
      {:else}
        <p class="jump-skip">Dazwischen ist nur noch Training oder Lesestoff offen. Das bleibt offen, du kannst es jederzeit nachholen.</p>
      {/if}
      <button class="choice" onclick={() => jumpNow(u)}>
        <span class="choice-title">Ich weiß, was ich tue</span>
        <span class="choice-sub">Direkt springen, ganz ohne Test.</span>
      </button>
    </div>
  </Popup>
{/if}

<style>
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
    /* wächst mit der Schriftgröße (Optionen) nur bis 17 px, damit „Lernen“ daneben am Handy ganz lesbar bleibt */
    font-size: min(0.9rem, 17px);
    font-weight: 700;
    white-space: nowrap;
    cursor: pointer;
  }
  /* größere Schrift (Optionen): Knöpfe etwas schmaler, damit „Lernen“ daneben am Handy ganz bleibt */
  :global(:root[data-large-text]) .status {
    gap: 4px;
  }
  :global(:root[data-large-text]) .pill {
    padding: 0 9px;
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
  .flame :global(svg) {
    color: var(--muted);
  }
  .flame.lit :global(svg) {
    color: var(--hint);
  }
  /* Serie gerade gewachsen: Die Flamme geht an, während die Anzeige aufleuchtet (.streak-pop in app.css) */
  .flame.ignite :global(svg) {
    animation: flame-ignite 0.6s 0.4s ease-out both;
  }
  @keyframes flame-ignite {
    from {
      color: var(--muted);
      transform: scale(0.8);
    }
    60% {
      transform: scale(1.3);
    }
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
    background: var(--xp);
    border-radius: 4px;
  }
  .later {
    margin: 12px 2px 0;
  }
  /* Siegel der Einheiten: vier je Zeile, offene als gestrichelter Umriss */
  .seals {
    margin-top: 18px;
    padding-top: 14px;
    border-top: 1px solid var(--line);
  }
  .seals-head {
    display: flex;
    align-items: baseline;
    justify-content: space-between;
    gap: 10px;
  }
  .seals h3 {
    margin: 0;
    font-size: 1rem;
  }
  .seals ul {
    list-style: none;
    margin: 12px 0 0;
    padding: 0;
    display: grid;
    grid-template-columns: repeat(4, minmax(0, 1fr));
    gap: 12px 10px;
  }
  .seals li {
    display: flex;
    flex-direction: column;
    align-items: center;
    gap: 4px;
  }
  .sq {
    width: 52px;
    height: 52px;
    display: grid;
    place-items: center;
    transform: rotate(-4deg);
  }
  .off .sq {
    transform: none;
    border-radius: 12px;
    border: 2px dashed var(--line);
    color: var(--outline);
  }
  .zc {
    font-family: var(--font-zh);
    font-size: 1.15rem;
    line-height: 1;
    min-height: 1em;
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
  .proto {
    margin: 8px 4px 0;
  }
  /* Ende des Pfads, wenn alles geschafft ist */
  .finish {
    margin: 0 0 16px;
    line-height: 1.45;
  }

  /* Weg: Abschnitte je Einheit, schmal und mittig, auch auf großen Bildschirmen */
  .main {
    width: 100%;
    max-width: 560px;
    margin: 0 auto;
    /* Höhe des Einheitenkopfs samt Rand darüber, für die Mitte beim Öffnen (der Kopf ist meist einzeilig) */
    --banner-h: 96px;
  }
  .unit {
    /* Knoten, Ring darum, Abstand zwischen zwei Knoten und wie weit ein Knoten höchstens zur Seite rückt (Anteil der
       Breite, lib/trail.ts gibt je Knoten -1 bis 1 vor) */
    --node: 64px;
    --spot: 84px;
    --gap: 46px;
    --swing: min(23%, 110px);
    --line: var(--u-line);
  }
  /* Kopf der Einheit: bleibt unter der Kopfzeile stehen, solange sein Abschnitt zu sehen ist (sticky im Abschnitt).
     Der Abstand zur nächsten Einheit steht im Abschnitt (unten im Weg), darum schiebt der nächste Kopf ihn genau dann
     hinaus, wenn er oben ankommt. Der Rand in Seitenfarbe deckt den Weg auch an den runden Ecken ab, der Verlauf
     darunter lässt die Knoten weich verschwinden. */
  .banner-wrap {
    position: sticky;
    top: calc(var(--safe-top) + var(--header-h));
    z-index: 3;
    padding-top: 8px;
    background: var(--bg);
  }
  .banner-wrap::after {
    content: '';
    position: absolute;
    left: 0;
    right: 0;
    top: 100%;
    height: 14px;
    background: linear-gradient(var(--bg), transparent);
    pointer-events: none;
  }
  .banner {
    display: flex;
    align-items: center;
    gap: 14px;
    padding: 16px 16px 16px 20px;
    border-radius: 20px;
    background: var(--u);
    color: var(--unit-ink);
  }
  .banner-text {
    flex: 1;
    min-width: 0;
    display: flex;
    flex-direction: column;
    gap: 2px;
  }
  .kicker {
    font-size: 0.78rem;
    font-weight: 750;
    letter-spacing: 0.06em;
    text-transform: uppercase;
    opacity: 0.9;
  }
  .banner h3 {
    margin: 0;
    font-size: 1.25rem;
    line-height: 1.25;
    font-weight: 800;
    text-wrap: balance;
  }
  /* Titel als Knopf: der ganze Kopf ist die Tippfläche (::after über dem Kopf); der kleine Pfeil zeigt, dass ein Fenster
     aufgeht (wie bei „HSK 1“ oben) */
  .banner {
    position: relative;
  }
  .unit-btn {
    display: inline;
    padding: 0;
    border: 0;
    background: none;
    color: inherit;
    font: inherit;
    text-align: left;
    cursor: pointer;
    -webkit-tap-highlight-color: transparent;
  }
  .unit-btn::after {
    content: '';
    position: absolute;
    inset: 0;
    border-radius: 20px;
  }
  .unit-btn:focus-visible {
    outline: none;
  }
  .unit-btn:focus-visible::after {
    outline: 2px solid var(--accent);
    outline-offset: 2px;
  }
  .unit-btn .caret {
    display: inline-flex;
    margin: 0 0 0 4px;
    vertical-align: -2px;
    color: inherit;
    opacity: 0.8;
  }
  .banner:active {
    filter: brightness(0.96);
  }
  .banner-icon {
    width: 56px;
    height: 56px;
    flex-shrink: 0;
    border-radius: 50%;
    display: inline-flex;
    align-items: center;
    justify-content: center;
    background: var(--unit-veil);
  }
  /* unten der Abstand zur nächsten Einheit (siehe .banner-wrap) */
  .trail {
    position: relative;
    list-style: none;
    margin: 0;
    padding: 30px 0 32px;
    display: flex;
    flex-direction: column;
    gap: var(--gap);
  }
  /* Weg unter den Knoten (SVG, gezeichnet in drawWay): breit und rund, gegangen dunkelgrau, noch offen hellgrau */
  .trail-box {
    position: relative;
  }
  .way {
    position: absolute;
    left: 0;
    top: 0;
    overflow: visible;
    pointer-events: none;
  }
  .way path {
    fill: none;
    stroke: var(--trail-off);
    stroke-width: 10;
    stroke-linecap: round;
    transition: stroke 0.4s ease-out;
  }
  .way path.walked {
    stroke: var(--trail-on);
  }
  /* neu gegangener Abschnitt: die Tusche läuft einmal am Weg entlang (ohne Bewegung steht er gleich dunkel da) */
  .way path.ink {
    stroke: var(--trail-on);
    stroke-dasharray: 1;
    stroke-dashoffset: 0;
    animation: ink 0.6s ease-in-out backwards;
  }
  @keyframes ink {
    from {
      stroke-dashoffset: 1;
    }
  }
  /* nächster Knoten, bei dem der Weg gerade angekommen ist: springt einmal auf */
  .stop.popped .dot {
    animation: node-pop 0.5s var(--pop-delay, 0s) cubic-bezier(0.3, 0.7, 0.4, 1.4) backwards;
  }
  @keyframes node-pop {
    from {
      transform: scale(0.7);
    }
  }
  .stop {
    position: relative;
  }
  /* Knoten um --dx versetzt: Spalte 1 reicht bis kurz vor den Knoten, Spalte 3 nimmt den Rest */
  .node {
    position: relative;
    z-index: 1;
    width: 100%;
    display: grid;
    grid-template-columns: calc(50% + var(--dx, 0) * var(--swing) - var(--spot) / 2 - 12px) var(--spot) minmax(0, 1fr);
    column-gap: 12px;
    align-items: start;
    padding: 0;
    border: 0;
    background: none;
    color: inherit;
    font: inherit;
    text-align: left;
    cursor: pointer;
    touch-action: manipulation;
    -webkit-tap-highlight-color: transparent;
  }
  .node:focus-visible {
    outline: none;
  }
  .node:focus-visible .dot {
    outline: 3px solid var(--u);
    outline-offset: 4px;
  }
  /* Platz für Knoten und Ring; die Fläche in Seitenfarbe lässt die Linie kurz vor dem Ring enden */
  .spot {
    grid-column: 2;
    grid-row: 1;
    position: relative;
    width: var(--spot);
    height: var(--spot);
    display: flex;
    align-items: center;
    justify-content: center;
    border-radius: 50%;
    background: var(--bg);
  }
  /* Beim Öffnen steht der nächste Knoten in der Mitte des freien Bereichs: unter Kopfzeile und Einheitenkopf, über
     der Tab-Leiste (scrollIntoView zentriert den Knoten samt diesem Rand) */
  .stop.current .spot {
    scroll-margin-top: calc(var(--safe-top) + var(--header-h) + var(--banner-h));
    scroll-margin-bottom: var(--tabbar-space);
  }
  .spot :global(.ring) {
    position: absolute;
    inset: 0;
    width: 100%;
    height: 100%;
    pointer-events: none;
  }
  .dot {
    width: var(--node);
    height: var(--node);
    border-radius: 50%;
    display: inline-flex;
    align-items: center;
    justify-content: center;
    border: 3px solid var(--u);
    background: var(--surface);
    color: var(--u);
    transition: transform 0.1s ease;
  }
  .node:active .dot {
    transform: scale(0.95);
  }
  .stop.done .dot {
    background: var(--u);
    color: var(--unit-ink);
    box-shadow: inset 0 -4px 0 rgb(0 0 0 / 0.16);
  }
  /* der nächste Knoten atmet: ein Lichthof in der Farbe der Einheit, langsam größer und kleiner (bei „Bewegung
     reduzieren“ steht er still) */
  .dot {
    position: relative;
  }
  .stop.current .spot::before {
    content: '';
    position: absolute;
    inset: 0;
    border-radius: 50%;
    background: var(--u-soft);
    animation: breathe 2.8s ease-in-out infinite alternate;
  }
  .stop.current .dot:not(.ringed) {
    box-shadow: 0 0 0 4px var(--bg);
  }
  /* mit Ring um den Knoten: der Lichthof liegt außen um den Ring */
  .stop.current .spot.ringed::before {
    inset: -7px;
  }
  @keyframes breathe {
    from {
      transform: scale(0.88);
      opacity: 0.5;
    }
    to {
      transform: scale(1.04);
      opacity: 1;
    }
  }
  /* gesperrt: kleines Schloss unten rechts am Knoten, im selben Grau wie der Knoten */
  .lock-badge {
    position: absolute;
    right: calc((var(--spot) - var(--node)) / 2 - 4px);
    bottom: calc((var(--spot) - var(--node)) / 2 - 4px);
    width: 24px;
    height: 24px;
    border-radius: 50%;
    display: inline-flex;
    align-items: center;
    justify-content: center;
    background: var(--surface-2);
    color: var(--muted);
    box-shadow: 0 0 0 2px var(--bg);
  }
  /* bestandener Test: kleiner Stempel 好 oben rechts, je Knoten etwas anders (lib/stamp.ts); bewusst klein und ohne
     Schatten, damit er nicht vom Weg ablenkt */
  .stamp {
    position: absolute;
    right: calc((var(--spot) - var(--node)) / 2 - 9px);
    top: calc((var(--spot) - var(--node)) / 2 - 9px);
    width: 23px;
    height: 23px;
    border-radius: 6px;
    display: inline-flex;
    align-items: center;
    justify-content: center;
    background: var(--seal);
    color: var(--seal-ink);
    font-family: var(--font-zh);
    font-size: 15px;
    line-height: 1;
    opacity: 0.92;
    box-shadow:
      inset 0 0 0 2px rgb(255 255 255 / 0.2),
      0 0 0 2px var(--bg);
    transform: translate(var(--sx), var(--sy)) rotate(var(--rot));
    pointer-events: none;
  }
  /* gerade geschafft: der Stempel wird einmal aufgedrückt */
  .stamp.fresh {
    animation: stamp-in 0.4s var(--stamp-delay, 0s) cubic-bezier(0.2, 0.8, 0.3, 1.2) backwards;
  }
  @keyframes stamp-in {
    from {
      opacity: 0;
      transform: translate(var(--sx), var(--sy)) rotate(calc(var(--rot) - 14deg)) scale(1.9);
    }
  }
  /* gesperrt: grau statt in der Farbe der Einheit, damit gesperrte Knoten hinter dem nächsten zurücktreten */
  .stop.locked .dot {
    background: var(--surface-2);
    border-color: var(--surface-2);
    color: var(--muted);
  }
  .stop.locked .dot :global(svg),
  .stop.locked .dot .glyph {
    opacity: 0.5;
  }
  /* Zeichen-Knoten: das Zeichen 字 statt eines Symbols, etwa so groß wie die Symbole */
  .glyph {
    font-family: var(--font-zh);
    font-size: 30px;
    line-height: 1;
  }
  /* Knoten „Aussprache“: ā wie auf der Kachel „Töne“, etwas tiefer gesetzt, damit es optisch mittig sitzt */
  .glyph.latin {
    font-family: inherit;
    font-size: 32px;
    font-weight: 700;
    transform: translateY(-2px);
  }
  /* Podcast ohne Aufnahme: gestrichelter Rand, Symbol blass */
  .stop.soon .dot {
    border-style: dashed;
    border-color: var(--u-line);
    color: var(--muted);
  }
  .label {
    grid-column: 3;
    grid-row: 1;
    min-height: var(--spot);
    display: flex;
    flex-direction: column;
    justify-content: center;
    align-items: flex-start;
    gap: 2px;
    min-width: 0;
  }
  .stop.flip .label {
    grid-column: 1;
    align-items: flex-end;
    text-align: right;
  }
  /* etwas kleiner, damit lange Wörter wie „Entschuldigung!“ am Handy ganz in die Spalte passen (ohne Silbentrennung,
     die Safari auch dort setzt, wo das Wort in die nächste Zeile passt). Bei größerer Schrift (Optionen) passen sie
     nicht mehr: Dann trennt die Silbentrennung, und wo sie nicht greift, bricht das Wort am Zeilenende um, statt über
     den Rand zu laufen. */
  .title {
    font-size: 0.95rem;
    font-weight: 700;
    line-height: 1.25;
    overflow-wrap: anywhere;
  }
  :global(:root[data-large-text]) .title {
    -webkit-hyphens: auto;
    hyphens: auto;
  }
  .sub {
    font-size: 0.84rem;
    line-height: 1.3;
    color: var(--muted);
  }
  .stop.locked .title,
  .stop.soon .title {
    color: var(--muted);
  }
  .next-badge {
    margin-top: 4px;
    padding: 2px 10px;
    border-radius: 999px;
    background: var(--u);
    color: var(--unit-ink);
    font-size: 0.75rem;
    font-weight: 750;
    white-space: nowrap;
  }
  /* erste Lektion einer gesperrten Einheit: an der Stelle von „Als Nächstes“, aber nur umrandet */
  .jump-badge {
    display: inline-flex;
    align-items: center;
    gap: 5px;
    margin-top: 5px;
    padding: 2px 10px 2px 8px;
    border: 1.5px solid var(--u);
    border-radius: 999px;
    background: var(--surface);
    color: var(--ink);
    font-size: 0.75rem;
    font-weight: 750;
    white-space: nowrap;
  }
  .jump-badge :global(svg) {
    color: var(--u);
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
  /* Wörter eines Zeichen-Knotens, groß und mit Abstand */
  .write-words {
    margin: 12px 0 0;
    font-size: 1.7rem;
    line-height: 1.4;
  }
  .write-words .gap {
    display: inline-block;
    width: 0.6em;
  }
  .exam-facts {
    display: flex;
    align-items: center;
    gap: 8px;
    margin: 0 0 8px;
    font-size: 0.95rem;
    font-weight: 700;
    color: var(--accent);
  }
  .exam-facts :global(svg) {
    flex: none;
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
  /* geschaffte Lektion: was „Wiederholen“ bringt */
  .again {
    margin: 14px 0 0;
    color: var(--muted);
    font-size: 0.92rem;
    line-height: 1.45;
  }
  .again + .start {
    margin-top: 12px;
  }
  /* sehr viel fällig: Rat zum Wiederholen über dem Start-Knopf, ruhig, der Knopf dazu nur umrandet */
  .due-nudge {
    display: flex;
    gap: 10px;
    margin: 14px 0 0;
    font-size: 0.92rem;
    line-height: 1.45;
  }
  .due-icon {
    flex: none;
    display: grid;
    place-items: center;
    width: 30px;
    height: 30px;
    border-radius: 50%;
    background: var(--u-soft);
    color: var(--u);
  }
  .due-btn {
    margin-top: 12px;
    background: transparent;
    border: 1.5px solid var(--u);
    color: var(--u);
  }
  .due-btn + .start {
    margin-top: 10px;
  }
  /* Fenster „Aussprache“: Töne als zweiter Weg (umrandet), darunter leise, dass alles freiwillig ist */
  .tones-btn {
    margin-top: 10px;
    background: transparent;
    border: 1.5px solid var(--u);
    color: var(--u);
  }
  .optional-hint {
    margin: 14px 0 0;
    line-height: 1.45;
  }
  /* Fenster „Zu Einheit N springen?“: Ziel, was übersprungen wird, zwei Wege als große Knöpfe */
  .jump-target {
    display: flex;
    align-items: center;
    gap: 12px;
    margin: 2px 0 0;
    line-height: 1.35;
  }
  .jump-icon {
    width: 48px;
    height: 48px;
    flex-shrink: 0;
    border-radius: 50%;
    display: inline-flex;
    align-items: center;
    justify-content: center;
    background: var(--u);
    color: var(--unit-ink);
  }
  .jump-skip {
    margin: 14px 0 0;
    line-height: 1.45;
  }
  .choice {
    display: flex;
    flex-direction: column;
    gap: 3px;
    width: 100%;
    margin-top: 12px;
    padding: 13px 16px;
    border-radius: var(--radius);
    border: 1px solid var(--line);
    background: var(--surface);
    color: var(--ink);
    font: inherit;
    text-align: left;
    cursor: pointer;
  }
  .choice.main {
    margin-top: 16px;
    border-color: transparent;
    background: var(--accent);
    color: var(--accent-ink);
  }
  .choice:focus-visible {
    outline: 2px solid var(--accent);
    outline-offset: 2px;
  }
  .choice-title {
    font-weight: 750;
    font-size: 1.02rem;
  }
  .choice-sub {
    font-size: 0.88rem;
    line-height: 1.4;
    opacity: 0.85;
  }
  /* gesperrter Knoten: grauer Knopf mit Schloss an der Stelle des Start-Knopfs, in einer springbaren Einheit links
     daneben gleich groß der Sprung, nur umrandet in der Farbe der Einheit */
  .btn.locked {
    background: var(--surface-2);
    border-color: transparent;
    color: var(--muted);
    cursor: default;
    transition:
      background-color 0.4s ease-out,
      border-color 0.4s ease-out,
      color 0.4s ease-out;
  }
  /* Rückmeldung beim Antippen: kurz rot, dann zurück; das Schloss wackelt wie beim Rütteln */
  .btn.locked.denied {
    background: var(--bad-soft);
    border-color: var(--bad);
    color: var(--bad);
    transition-duration: 0.06s;
  }
  .lock-icon {
    display: inline-flex;
    transform-origin: 50% 15%;
  }
  .denied .lock-icon {
    animation: lock-wiggle 0.45s ease-in-out;
  }
  @keyframes lock-wiggle {
    20% {
      transform: rotate(-16deg);
    }
    40% {
      transform: rotate(13deg);
    }
    60% {
      transform: rotate(-8deg);
    }
    80% {
      transform: rotate(4deg);
    }
  }
  .lock-row {
    display: flex;
    gap: 10px;
  }
  .lock-row > .btn {
    flex: 1 1 0;
    min-width: 0;
    padding: 0 12px;
  }
  .jump-btn {
    background: transparent;
    border: 1.5px solid var(--u);
    color: var(--u);
  }
  .lock-hint {
    margin: 10px 0 0;
    color: var(--muted);
    font-size: 0.88rem;
    line-height: 1.45;
  }
  /* Übersicht einer Einheit: wenige Zeilen, Beschriftung klein über dem Text */
  .nowrap {
    white-space: nowrap;
  }
  .ov-facts {
    margin: 0;
    color: var(--muted);
    font-size: 0.92rem;
    line-height: 1.45;
  }
  .ov-row {
    display: flex;
    flex-direction: column;
    gap: 2px;
    margin: 14px 0 0;
    line-height: 1.45;
  }
  .ov-label {
    font-size: 0.75rem;
    font-weight: 750;
    letter-spacing: 0.06em;
    text-transform: uppercase;
    color: var(--muted);
  }
  .ov-state {
    display: flex;
    flex-direction: column;
    gap: 6px;
    margin: 16px 0 0;
  }
  .ov-state .bar span {
    background: var(--u);
  }
  .ov-more {
    display: inline-flex;
    align-items: center;
    gap: 2px;
    min-height: 44px;
    margin: 8px -4px -6px;
    padding: 0 4px;
    border: 0;
    border-radius: 10px;
    background: none;
    color: var(--ink);
    font: inherit;
    font-weight: 700;
    cursor: pointer;
  }
  .ov-more:focus-visible {
    outline: 2px solid var(--accent);
  }
  @media (hover: hover) and (pointer: fine) {
    .node:hover .dot {
      transform: scale(1.04);
    }
    .banner:hover {
      filter: brightness(1.05);
    }
    .node:hover .jump-badge {
      background: var(--u-soft);
    }
    .choice:hover {
      filter: brightness(1.04);
    }
  }
  @media (prefers-reduced-motion: reduce) {
    .dot {
      transition: none;
    }
  }
  /* schmale Handys (bis 380 px): Knoten etwas kleiner, damit die Beschriftung genug Platz hat */
  @media (max-width: 380px) {
    .unit {
      --node: 58px;
      --spot: 76px;
    }
    .node {
      column-gap: 10px;
    }
  }
</style>

<script module lang="ts">
  /** zuletzt oben gezeigte Tagesserie (bleibt erhalten, während man eine Lektion oder Übung macht) */
  let headerDays: number | undefined
  /** Rolle und Station, von der aus zuletzt etwas gestartet wurde: Zurück im Pfad steht man wieder dort */
  let returnTo: { unit: string; step: string } | undefined
  /** Momo hat beim Öffnen der App schon einmal gehüpft (danach steht er beim Wiederkommen einfach da) */
  let greeted = false
  /**
   * Stufe gewechselt (changeLevel): Die Seite baut sich mit der neuen Adresse neu auf, federt zurück und rollt aus
   */
  let levelEntry = 0
</script>

<script lang="ts">
  // Lernpfad als Handrolle: Lektionen je HSK-Stufe in Einheiten, eine nach der anderen, dazwischen Training (gemischte
  // Übung zu den Lektionen davor), Geschichte (Erzähltext mit Fragen), Gespräch (Rollenspiel im Alltag) und Podcast (zum
  // Hören, mit Fragen; ohne Aufnahme zum Lesen). XP je Teil und je Knoten füllen die Stufe, dazu die Tagesserie. Bewusst
  // keine weitere Spielmechanik. Die freie Wiederholung der Lernkartei steht im Tab „Üben“ (PracticeHub.svelte).
  // Aussehen (bewusst kein Schlangenpfad nach unten): Jede Einheit ist eine quer liegende Rolle mit einer
  // Tuschlandschaft in einem Hauch ihrer Farbe (lib/path/roll.ts). Man sieht immer nur eine Rolle und wischt sie zur
  // Seite; die Stationen liegen auf einem Weg, der bis zum nächsten Knoten dunkel ist und danach gepunktet. Momo sitzt
  // auf dem nächsten Knoten (dort, wo man zuletzt Neues geschafft hat, momoIndex), der atmet (ein Lichthof wird langsam
  // größer und kleiner). Am Ende der Rolle wartet das Siegel der Einheit: das Zeichen, das Momo zum Abschluss schreibt
  // (components/RollSeal.svelte); ein Tipp darauf zeigt die Kurzübersicht der Einheit (lib/syllabus.ts, unitOverview).
  // Den bestandenen Test einer Einheit und den Abschlusstest markiert ein kleiner Stempel 好 (lib/path/stamp.ts).
  // Oben der Kopf der Rolle: links und rechts Pfeile zur vorigen und nächsten Rolle (eine gesperrte trägt ein Schloss),
  // dazwischen Siegel, „Einheit N · Rolle N von 8“, Titel und Stand. Ein Tipp darauf
  // öffnet „Alle Rollen“: geschaffte liegen ganz offen mit Siegel, die laufende so weit offen, wie man darin ist,
  // gesperrte sind zusammengerollt. Beim Wechsel rollt sich die neue Rolle von links auf (der Stab fährt nach rechts).
  // Darunter das Fenster der gewählten Station mit einem Zeiger auf sie: Art, Titel, Lernziel, Teile, Start-Knopf. Es
  // hat immer dieselbe Höhe, damit die Rolle beim Antippen nicht springt. Ein Tipp auf eine Station wählt sie.
  // Zurück im Pfad bewegt sich einmal, was seit dem letzten Besuch geschafft ist (lib/path/path-return.ts): Ring, Stempel,
  // der Weg tuscht sich bis zum nächsten Knoten, und Momo springt hinüber. Ist eine Einheit neu geschafft, stempelt das
  // Siegel am Ende ihrer Rolle, sie rollt sich ein, und die nächste rollt sich auf.
  // Station ganz geschafft (der Pfad springt nicht sofort zur nächsten): Zurück im Pfad steht man bei ihr, sie ist
  // gewählt, und Momo sitzt noch auf ihr. Ihr Ring wächst bis zum Ende, schließt sich zum vollen Kreis, pulsiert einmal
  // leicht und fällt in den Knoten, der sich dabei ganz in der Farbe der Einheit füllt. Dann tuscht sich der Weg, Momo
  // hüpft zur nächsten Station, und das Fenster geht mit. Von einer geschafften Lektion geht es deshalb nicht mehr
  // direkt in die nächste (nur von Teil zu Teil derselben Lektion), sondern immer erst hierher zurück. Die Seite steht
  // fest wie eine App: Nur die Rolle lässt sich verschieben, am Rechner auch mit Mausrad und Ziehen. Oben in der
  // Kopfzeile: die angezeigte HSK-Stufe (Antippen: Stufe wählen, components/LevelPicker.svelte), die
  // Tagesserie (Antippen: was zählt) und die XP (Antippen: XP-Balken der Stufe). Gezeigt wird eine Stufe, ohne Angabe
  // die der nächsten Lektion (#/?hsk=2).
  // Gesperrte Rollen: Sie lassen sich frei aufrollen und ansehen, in voller Farbe, mit Landschaft, Stationen und
  // Lernzielen. Kein Fenster springt dabei auf (wirkte wie Werbung); oben auf der Rolle steht nur ein Schild „Noch
  // gesperrt“ (Rollen einer späteren Stufe: „Beginnt nach HSK 1“), und das Fenster unten hat statt des Start-Knopfs
  // einen Knopf „Zu Einheit N springen“ (in eine andere Stufe „Zu HSK 2 springen“). Er führt zum Vorspringen. Zwei Wege: ein freiwilliger Einstufungstest zu dem, was man überspringt
  // (#/einstufung?ziel=…, Lesson.svelte), oder direkt „Ich weiß, was ich tue“. Übersprungenes bleibt offen
  // (lib/path/placement.ts).
  // Meisterprüfung (lib/path/mastery.ts): freiwillig, je Rolle eine, sobald ihr Test geschafft ist. Sie steht bewusst
  // nicht auf der Rolle und springt nach dem Test nicht auf, damit es mit der nächsten Rolle weitergeht: Angeboten wird
  // sie nur in „Alle Rollen“, als kleine Zeile „Meistern“ unter einer geschafften Rolle (Momo erklärt sie dort einmal,
  // Hinweis „meistern“). Gemeistert wird die Rolle farbig (Blau-Grün-Malerei statt Tusche), im Pfad und als kleines
  // Bild in „Alle Rollen“; zurück aus der bestandenen Prüfung malt sich die Farbe einmal von links über die Rolle.
  // Testmodus (Optionen): alle Lektionen sind frei, damit sich spätere Lektionen direkt ausprobieren lassen.
  // Beim allerersten Öffnen stellt Momo sich kurz vor (Hinweis „hallo“) und erklärt auf der nächsten Seite die Rolle
  // („rolle“, lib/momo/hints.ts). Bei „Bewegung reduzieren“ steht alles still, Rollen wechseln ohne Aufrollen.
  // Im Kopf stehen unter „x von n“ winzige Stationspunkte (zum Ausprobieren), was im Bild der Rolle ist, kräftig. Das
  // Aufrollen beim Wechsel von Hand dauert 0,7 s und lässt sich mit Tipp oder Taste überspringen. Ist die gewählte
  // Station aus dem Bild gewischt, holt ein Chip am Rand sie zurück. Tastatur: ← / → wählt die Station, Enter startet,
  // Bild auf / Bild ab wechselt die Rolle. Im Querformat (pathMode in lib/path/roll.ts) läuft die Rolle über die ganze
  // Breite; mit genug Höhe wird das Fenster zweispaltig (rechts die Teile mit ihren neuen Wörtern), mit wenig Höhe
  // steht es als Karte rechts neben der Rolle. „Alle Rollen“ ist dort ein Raster aus 4 × 2.
  import { fade } from 'svelte/transition'
  import { onDestroy, onMount, tick, untrack } from 'svelte'
  import Header from '../components/Header.svelte'
  import Facts from '../components/Facts.svelte'
  import Icon from '../components/Icon.svelte'
  import EdgeDrop from '../components/EdgeDrop.svelte'
  import RollNumber from '../components/RollNumber.svelte'
  import RollSeal from '../components/RollSeal.svelte'
  import PartRing from '../components/PartRing.svelte'
  import Popup from '../components/Popup.svelte'
  import Momo from '../components/momo/Momo.svelte'
  import LiveMomo from '../components/momo/LiveMomo.svelte'
  import LevelPicker from '../components/LevelPicker.svelte'
  import { unitHue } from '../lib/colors'
  import { sideBounce } from '../lib/edge-bounce'
  import {
    byTeil,
    isNodeStep,
    lessonRange,
    lessonsOfPart,
    newWordsOf,
    partCount,
    partsOf as lessonParts,
    stepPath,
    trainingLessons,
    unitStepsOf,
    type PathNodeEntry,
    type PathStep,
    type PathUnitSteps,
  } from '../lib/content'
  import { course } from '../lib/course.svelte'
  import { examFacts, isMidTest, testName } from '../lib/exam'
  import { canMaster } from '../lib/path/mastery'
  import type { IconName } from '../lib/icons'
  import { storyKind } from '../lib/story'
  import { beginnerPhase, currentLevel, frontIndex, levelSummaries, momoIndex, partsDone, stepStates, unitsDone, type LessonState } from '../lib/progress'
  import { placementMinutes, skippedRange, skippedUnits, skippedWords, tasksPerUnit, unitLabel, unitStart } from '../lib/path/placement'
  import { unitOverview } from '../lib/syllabus'
  import { doneLessons, jumpTo, progress } from '../lib/progress.svelte'
  import { dueSummary, tooMuchDue } from '../lib/memory'
  import { displayPinyin } from '../lib/pinyin/pinyin'
  import { go, route } from '../lib/router.svelte'
  import { greetDue, type MomoHintId } from '../lib/momo/hints'
  import { momo, queueMomo } from '../lib/momo/momo.svelte'
  import { app } from '../lib/state.svelte'
  import { playSfx } from '../lib/audio/audio.svelte'
  import { cuesOn, stampCue } from '../lib/cues'
  import { rollSfx } from '../lib/audio/sounds'
  import { hasStamp, stampPose } from '../lib/path/stamp'
  import { streak, streakRiseFrom } from '../lib/streak.svelte'
  import { miniLandscape, rollLandscape } from '../lib/path/scenery'
  import { washLayers } from '../lib/path/wash'
  import { bakeLayers } from '../lib/path/bake'
  import { BOUNCY, CALM, SNAPPY, cssEase, enter, leave, spring } from '../lib/motion'
  import {
    ROD_R,
    bundleOpacity,
    bundleRadius,
    centerOn,
    easeInOut,
    inkPath,
    pathMode,
    rollEase,
    rollLayout,
    rollUpPlan,
    shelfShare,
    stationDots,
    unrollPlan,
    wayPoints,
    type Pt,
    type RollPlan,
  } from '../lib/path/roll'
  import { pageMoving } from '../lib/page-motion'
  import { glide } from '../lib/glide'
  import { GROW_S, JOIN_S, SINK_S, WALK_S, hasChanges, lastPath, momoStartIndex, pathChanges, rememberPath, returnTimeline, type PathSnapshot } from '../lib/path/path-return'

  const data = course.data!

  const done = $derived.by(() => {
    void progress.lessons
    return doneLessons()
  })
  /** nach einem Sprung: Stelle der Einheit, zu der man gesprungen ist (davor bleibt alles offen) */
  const jumpStart = $derived(unitStart(data.steps, progress.jump))
  /** erster offener Schritt hinter dem letzten geschafften: bis hierher ist der Pfad frei und der Weg gegangen */
  const front = $derived(frontIndex(data.steps, done, jumpStart))
  /**
   * Momos Station: dort, wo man zuletzt Neues geschafft hat (auch in Übersprungenem, das man nachholt), nach einem
   * Sprung in der Einheit, zu der man gesprungen ist; Wiederholungen bewegen ihn nicht
   */
  const momoStation = $derived(
    momoIndex(data.steps, progress.lessons, done, progress.jumpAt !== undefined ? { start: jumpStart, at: progress.jumpAt } : undefined),
  )
  const states = $derived(stepStates(data.steps, done, app.settings.unlockAll, jumpStart, momoStation))
  /** Zustand je Schritt (nach id) */
  const stateOf = $derived(new Map(data.steps.map((s, i) => [s.id, states[i]])))
  const stateIn = (s: PathStep): LessonState => stateOf.get(s.id) ?? 'locked'
  const summaries = $derived(levelSummaries(data.path, progress.lessons, data.levels, data.nodes))
  /** Teile eines Schritts: Lektionen haben meist mehrere, die anderen Knoten einen */
  const totalOf = (s: PathStep) => (isNodeStep(s) ? 1 : partCount(s))
  /** geschaffte Teile eines Schritts */
  const partsOf = (s: PathStep) => partsDone(progress.lessons.get(s.id), totalOf(s))
  /** nächster Schritt: Momos Station (fehlt: alles geschafft) */
  const nextStep = $derived<PathStep | undefined>(data.steps[states.indexOf('current')])
  /** Stufe, in der man gerade lernt: die von Momos Station (sonst die der nächsten Lektion bzw. der letzten) */
  const level = $derived(nextStep?.level ?? currentLevel(data.path, done, Math.max(0, unitStart(data.path, progress.jump))))
  /** bis hierher ist man gekommen (erster offener Knoten oder letzter geschaffter): der Weg dorthin ist gegangen */
  const reached = $derived(new Set(data.steps.slice(0, Math.max(front, states.lastIndexOf('done')) + 1).map((s) => s.id)))
  /** geschaffte Einheiten: ihre Rolle trägt das Siegel */
  const sealed = $derived(unitsDone(data.steps, done))
  /** gemeisterte Einheiten (Meisterprüfung bestanden): ihre Rolle ist farbig */
  const mastered = $derived(new Set(progress.mastered.keys()))
  /** jetziger Stand, für den Vergleich beim nächsten Besuch (lib/path/path-return.ts) */
  const snapshot = (): PathSnapshot => ({
    parts: new Map(data.steps.filter((s) => totalOf(s) > 1).map((s) => [s.id, partsOf(s)])),
    reached: new Set(reached),
    done: new Set(data.steps.filter((s) => hasStamp(s.kind) && stateOf.get(s.id) === 'done').map((s) => s.id)),
    sealed: new Set(sealed),
    mastered: new Set(mastered),
    finished: new Set(data.steps.filter((s) => stateOf.get(s.id) === 'done').map((s) => s.id)),
  })
  /**
   * Zurück im Pfad: Was seit dem letzten Besuch geschafft ist, bewegt sich einmal (Ring füllt sich, Stempel, Weg tuscht
   * sich bis zum nächsten Knoten, Momo springt hinüber; eine geschaffte Rolle wird gesiegelt und eingerollt)
   */
  const fresh = untrack(() => pathChanges(lastPath(), snapshot(), nextStep?.id ?? null))
  const timeline = returnTimeline(fresh)
  /** Reihenfolge der neu gegangenen Abschnitte: einer nach dem anderen */
  const walkOrder = new Map([...fresh.walked].map((id, k) => [id, k]))
  /**
   * Gibt es etwas zu bewegen, wartet es, bis der Pfad wirklich zu sehen ist (sonst liefe die Animation schon, bevor man
   * zurück ist): Bis dahin stehen alle Bewegungen der Rolle still (.held), und als gesehen gilt der neue Stand erst,
   * wenn sie losgehen. Verlässt man den Pfad vorher, kommt sie beim nächsten Mal.
   */
  const moving = hasChanges(fresh)
  let held = $state(moving)
  let played = !moving
  if (!moving) untrack(() => rememberPath(snapshot()))
  onDestroy(() => {
    if (played) rememberPath(snapshot())
  })

  /** Stufen mit ihren Einheiten (in Pfad-Reihenfolge) */
  const units = unitStepsOf(data.steps)
  const levels = data.levels.map((lvl) => ({ level: lvl, units: units.filter((u) => u.level === lvl) }))
  /** angezeigte Stufe: aus der Adresse, sonst die Stufe der nächsten Lektion; nur Stufen mit Lektionen */
  const asked = Number(route.query.get('hsk'))
  const shown = $derived(levels.some((l) => l.level === asked && l.units.length) ? asked : level)
  const shownUnits = $derived(levels.find((l) => l.level === shown)?.units ?? [])
  /** Stufen ohne Lektionen: in der Auswahl nur als Hinweis */
  const later = levels.filter((l) => !l.units.length).map((l) => l.level)

  let picker = $state(false)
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
    if (lvl !== shown) void changeLevel(lvl)
  }

  /** zählt als Station der Rolle (der freiwillige Knoten „Aussprache“ nicht) */
  const counts = (s: PathStep) => !(isNodeStep(s) && s.optional)
  /** Stand einer Rolle: geschaffte und alle Stationen */
  const tally = (u: PathUnitSteps) => {
    const list = u.steps.filter(counts)
    return { done: list.filter((s) => stateIn(s) === 'done').length, total: list.length }
  }
  /** Rolle gesperrt: ihr erster Schritt kommt erst nach dem nächsten (dann lässt sich zu ihr springen) */
  const canJump = (unitId: string) => {
    const first = data.steps.find((s) => s.unitId === unitId && counts(s))
    return !!first && stateOf.get(first.id) === 'locked'
  }
  /** Zeichen auf dem Siegel einer Einheit (das Zeichen, das Momo zum Abschluss schreibt) */
  const hanziOf = (u: PathUnitSteps) => data.recaps.get(u.id)?.hanzi

  // ---------- welche Rolle, welche Station ----------

  /** gerade neu geschaffte Einheit der Stufe: ihre Rolle wird gesiegelt und eingerollt, danach rollt die nächste auf */
  const finaleUnit = untrack(() => shownUnits.filter((u) => fresh.sealed.has(u.id)).pop())
  const finaleNext = untrack(() => {
    if (!finaleUnit) return undefined
    // Momo sitzt jetzt auf einer späteren Rolle (nachgeholte Lücke geschafft, vorn ging es schon weiter): zu ihm
    const momoRoll = nextStep && nextStep.unitId !== finaleUnit.id ? shownUnits.find((u) => u.id === nextStep!.unitId) : undefined
    if (momoRoll && shownUnits.indexOf(momoRoll) > shownUnits.indexOf(finaleUnit)) return momoRoll
    const next = shownUnits[shownUnits.indexOf(finaleUnit) + 1]
    return next && !canJump(next.id) ? next : undefined
  })

  /** Rolle beim Öffnen: die gerade geschaffte, sonst die, von der aus man gestartet ist, sonst die des nächsten Schritts */
  function defaultView(list = shownUnits): string | null {
    if (!list.length) return null
    if (finaleUnit && list.includes(finaleUnit)) return finaleUnit.id
    if (returnTo && list.some((u) => u.id === returnTo!.unit)) return returnTo.unit
    if (nextStep && list.some((u) => u.id === nextStep!.unitId)) return nextStep.unitId
    return (list.find((u) => !sealed.has(u.id) && !canJump(u.id)) ?? list.find((u) => !sealed.has(u.id)) ?? list[list.length - 1]).id
  }
  let viewId = $state<string | null>(untrack(defaultView))
  /** zurück von einer früheren Station: wieder sie wählen; ging es auf der laufenden Rolle weiter, den nächsten Schritt */
  let selId = $state<string | null>(
    untrack(() => (returnTo && returnTo.unit === viewId && nextStep?.unitId !== returnTo.unit ? returnTo.step : null)),
  )
  /** gerade ganz geschaffte Station dieser Rolle: Ihr Ring schließt sich und fällt in den Knoten (ohne Bewegung: nicht) */
  const closeId = untrack(() =>
    fresh.closed && !reduce() && shownUnits.find((u) => u.id === viewId)?.steps.some((s) => s.id === fresh.closed) ? fresh.closed : null,
  )
  /** solange sich die Station schließt (danach sieht sie aus wie jede geschaffte) */
  let closing = $state<string | null>(closeId)
  /** der Ring ist in den Knoten gesunken: Momo sitzt jetzt auf dem kleineren, gefüllten Knoten */
  let sunk = $state(false)
  if (closeId) selId = closeId
  returnTo = undefined
  const view = $derived(shownUnits.find((u) => u.id === viewId) ?? null)
  // andere Stufe gewählt: deren Rolle zeigen
  $effect(() => {
    const list = shownUnits
    untrack(() => {
      if (!list.some((u) => u.id === viewId)) {
        viewId = defaultView()
        selId = null
      }
    })
  })

  /** vorgewählte Station: die nächste, sonst die erste offene, sonst die letzte */
  function defaultSel(u: PathUnitSteps): PathStep | null {
    const list = u.steps.filter(counts)
    return list.find((s) => stateIn(s) === 'current') ?? list.find((s) => stateIn(s) !== 'done') ?? list[list.length - 1] ?? null
  }
  const sel = $derived(view ? (view.steps.find((s) => s.id === selId && counts(s)) ?? defaultSel(view)) : null)
  const selState = $derived<LessonState>(sel ? stateIn(sel) : 'locked')
  // andere Station gewählt: der Inhalt des Fensters blendet kurz über, statt hart zu wechseln (nur Deckkraft und ein
  // Hauch Bewegung, das Fenster selbst bleibt stehen)
  let shownSel: string | null = null
  $effect(() => {
    const id = sel?.id ?? null
    const box = card
    untrack(() => {
      const was = shownSel
      shownSel = id
      if (!box || !was || was === id || reduce()) return
      for (const el of box.querySelectorAll<HTMLElement>(':scope > :not(.notch)'))
        el.animate([{ opacity: 0.2, transform: 'translateY(3px)' }, { opacity: 1, transform: 'none' }], { duration: 220, easing: 'cubic-bezier(0.2, 0.8, 0.2, 1)' })
    })
  })
  /** Fälliges in der Lernkartei: Bei sehr viel rät eine neue Lektion zum Wiederholen */
  const due = $derived(sel?.kind === 'neu' ? dueSummary(progress.items.values(), Date.now()) : null)

  /** angezeigte Rolle noch gesperrt: ansehen ja, starten nein */
  const viewLocked = $derived(!!view && canJump(view.id))
  /**
   * Ziel eines laufenden Rollenwechsels von Hand: Der Kopf zeigt es gleich beim ersten Tipp, die Pfeile zählen von dort
   * weiter (ein zweiter Tipp blättert also eine Rolle weiter, während die Rolle noch rollt)
   */
  let headId = $state<string | null>(null)
  const head = $derived((headId && shownUnits.find((u) => u.id === headId)) || view)
  const viewIndex = $derived(head ? shownUnits.indexOf(head) : -1)
  /** Teile der angezeigten Stufe (ab HSK 5): je Teil seine Rollen; sonst eine Gruppe mit allen */
  const shownParts = $derived(byTeil(shownUnits))
  /** Siegel einer Stufe für die Stufenwahl, je Teil (auch für eine nur angetippte) */
  function pickerSeals(level: number) {
    const units = levels.find((l) => l.level === level)?.units ?? []
    if (!units.some((u) => data.recaps.has(u.id))) return []
    return byTeil(units).map((g) => ({
      teil: g.teil,
      units: g.units.map((u) => ({ id: u.id, number: u.number, title: u.title, icon: u.icon, level: u.level, on: sealed.has(u.id), hanzi: data.recaps.get(u.id)?.hanzi })),
    }))
  }
  /** Teil der Rolle im Kopf; in einer Stufe ohne Teile die ganze Stufe */
  const headPart = $derived(shownParts.find((g) => head && g.units.includes(head)))
  const prevUnit = $derived(viewIndex > 0 ? shownUnits[viewIndex - 1] : undefined)
  const nextUnit = $derived(viewIndex >= 0 ? shownUnits[viewIndex + 1] : undefined)

  // ---------- Maße der Rolle ----------

  /** Rand der Scrollfläche über und unter dem Papier, Papierkante, Abstand des Papiers vom Anfang der Fläche */
  const PAD = 16
  const EDGE = 7
  const OFF = 18
  let strip = $state<HTMLElement>()
  let paper = $state<HTMLElement>()
  // Landschaft als Bild (lib/path/bake.ts): neu gemalt, wenn sich Rolle, Farbe (gemeistert) oder Thema ändern
  let sceneDefs = $state<SVGDefsElement>()
  let washG = $state<SVGGElement>()
  let baked = $state<string | null>(null)
  let themeTick = $state(0)
  onMount(() => {
    const mq = matchMedia('(prefers-color-scheme: dark)')
    const on = () => themeTick++
    mq.addEventListener('change', on)
    const mo = new MutationObserver(on)
    mo.observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme'] })
    return () => {
      mq.removeEventListener('change', on)
      mo.disconnect()
    }
  })
  onDestroy(() => {
    if (baked) URL.revokeObjectURL(baked)
  })
  let card = $state<HTMLElement>()
  let paperH = $state(0)
  /** sichtbare Breite für das Papier: kurze Rollen reichen auf breiten Bildschirmen bis an den Rand (lib/path/roll.ts) */
  let paperFill = $state(0)
  const layout = $derived(view && paperH > 40 ? rollLayout(view.steps.length, paperH, view.number, paperFill) : null)
  const scenery = $derived(
    view && layout ? washLayers(rollLandscape(view.number, layout, view.level), layout.width, layout.height, view.number * 31 + view.level) : null,
  )
  const way = $derived(layout ? wayPoints(layout) : [])
  const isSealed = $derived(!!view && sealed.has(view.id))
  const headSealed = $derived(!!head && sealed.has(head.id))
  const isMastered = $derived(!!view && mastered.has(view.id))
  /**
   * Gerade gemeistert (zurück aus der Prüfung): Über der Tuschrolle liegt dieselbe Landschaft in Farbe, und eine Maske
   * mit weichem Rand gibt sie von links nach rechts frei; erst über den sichtbaren Teil, dann rasch über den Rest
   */
  const paintUnit = untrack(() => (viewId && fresh.mastered.has(viewId) ? viewId : null))
  let painting = $state(!!paintUnit)
  $effect(() => {
    const S0 = scenery
    const L0 = layout
    const defs = sceneDefs
    const g = washG
    void themeTick
    void (isMastered && !(painting && view?.id === paintUnit))
    if (!S0 || !L0 || !defs || !g) return
    let gone = false
    const old = untrack(() => baked)
    baked = null
    if (old) URL.revokeObjectURL(old)
    tick()
      .then(() => bakeLayers(defs, g, L0.width, L0.height))
      .then((url) => {
        if (gone) {
          if (url) URL.revokeObjectURL(url)
        } else baked = url
      })
    return () => {
      gone = true
    }
  })
  let paintGo = $state(false)
  let paintFrom = $state(0)
  let paintMid = $state(0)
  /** Dauer und weicher Rand (px) des Farbstrichs */
  const PAINT_S = 2.6
  const PAINT_EDGE = 90
  function startPaint() {
    if (!painting) return
    if (reduce() || !strip || !layout) {
      painting = false
      return
    }
    paintFrom = strip.scrollLeft - OFF - PAINT_EDGE
    paintMid = strip.scrollLeft - OFF + strip.clientWidth + PAINT_EDGE
    paintGo = true
    hopMomo()
    setTimeout(() => (painting = false), (PAINT_S + 0.4) * 1000)
  }
  /** Stelle im Weg (way), bis zu der er dunkel ist */
  const walkedTo = $derived.by(() => {
    if (!view || !way.length) return 0
    if (isSealed) return way.length - 1
    let last = -1
    view.steps.forEach((s, i) => {
      if (reached.has(s.id)) last = i
    })
    return last + 1
  })
  /** neu gegangen (beim Zurückkommen): ab dieser Stelle tuscht sich der Weg einmal bis walkedTo */
  const inkFrom = $derived.by(() => {
    if (!view) return -1
    const i = view.steps.findIndex((s) => walkOrder.has(s.id))
    return i < 0 ? -1 : Math.max(0, i)
  })
  const pathDone = $derived(way.length ? inkPath(way.slice(0, (inkFrom >= 0 ? Math.min(inkFrom, walkedTo) : walkedTo) + 1)) : '')
  const pathInk = $derived(inkFrom >= 0 && walkedTo > inkFrom ? inkPath(way.slice(inkFrom, walkedTo + 1)) : '')
  const pathOpen = $derived(walkedTo < way.length - 1 ? inkPath(way.slice(walkedTo)) : '')

  /** Stelle auf dem Papier, die beim Wählen einer Station in die Mitte kommt (bei geschaffter Rolle mit dem Siegel) */
  function focusX(s: PathStep | null): number {
    if (!view || !layout || !s) return 0
    const i = view.steps.indexOf(s)
    const p = layout.pts[i]
    if (!p) return 0
    return isSealed && i === view.steps.length - 1 ? (p.x + layout.seal.x) / 2 : p.x
  }

  /** meiste Teile einer Lektion: so viele Zeilen hat die Liste der Teile im breiten Fenster immer */
  const maxParts = Math.max(1, ...data.steps.filter((s) => !isNodeStep(s)).map((s) => partCount(s)))

  /** kleines Bild einer Rolle in „Alle Rollen“ */
  const ART_W = 112
  const ART_H = 44

  // ---------- Momo ----------

  const curIndex = $derived(view ? view.steps.findIndex((s) => stateIn(s) === 'current') : -1)
  /** Station, auf der Momo sitzt (die nächste), wenn sie auf dieser Rolle liegt */
  const momoStep = $derived<PathStep | null>(view && curIndex >= 0 ? (view.steps[curIndex] ?? null) : null)
  const momoTarget = $derived<Pt | null>(layout && curIndex >= 0 ? layout.pts[curIndex] : null)
  /** beim Zurückkommen: erst auf der Station davor, dann springt er hinüber */
  let momoFrom = $state<Pt | null>(null)
  let momoHidden = $state(false)
  let momoHop = $state(false)
  /** Station der zuerst gezeigten Rolle, von der Momo beim Zurückkommen losgeht (-1: er sitzt gleich an seiner) */
  const firstView = untrack(() => viewId)
  function startIndex(): number {
    if (!view || view.id !== firstView) return -1
    return momoStartIndex({
      closing: closing ? view.steps.findIndex((s) => s.id === closing) : -1,
      finale: !!finaleUnit,
      inkFrom,
      current: curIndex,
      popped: !!fresh.popped && fresh.popped === view.steps[curIndex]?.id,
      reduce: reduce(),
    })
  }
  /** hat place() Momo übernommen? Bis dahin steht er schon an der Startstation (kein Aufblitzen an der neuen) */
  let momoPlaced = $state(false)
  const momoStart = $derived(!momoPlaced && layout ? (layout.pts[startIndex()] ?? null) : null)
  /** Momo steht nicht an seiner Station (Start beim Zurückkommen, Sprung zum Siegel) */
  const momoOff = $derived(momoFrom ?? momoStart)
  const momoAt = $derived(momoOff ?? momoTarget)
  /** auf sehr niedrigen Rollen etwas kleiner, damit er nicht über den Rand ragt */
  const momoSize = $derived(paperH < 150 ? 40 : 50)
  /** so lange springt Momo von einer Station zur nächsten (.momo-on.jump) */
  const MOMO_JUMP_MS = 560
  /** Momo springt gerade in einem Bogen zur nächsten Station */
  let momoJump = $state(false)
  /** Momo geht gerade hinüber zum Siegel (finale) */
  let momoWalk = $state(false)
  /** von der Station, auf der er sitzt (momoFrom), zur nächsten springen: in die Knie, Bogen, landen und nachfedern */
  function jumpMomo() {
    momoJump = true
    momoFrom = null
    setTimeout(() => (momoJump = false), 1250)
  }
  function hopMomo() {
    momoHop = false
    requestAnimationFrame(() => (momoHop = true))
  }

  // ---------- Bewegung ----------

  function reduce() {
    return typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches
  }
  /** läuft gerade ein Auf- oder Einrollen: Antippen wartet */
  let busy = $state(false)
  /** neue Stufe gewählt: Rolle und Kopf bleiben unsichtbar, bis sie hereinkommen (enterLevel) */
  const entryDir = levelEntry
  levelEntry = 0
  let entering = $state(untrack(() => entryDir !== 0 && !!view))
  /** Siegel am Ende gerade aufgedrückt */
  let stampSeal = $state(false)
  let frame = 0
  /** Tipp oder Taste während des Aufrollens: gleich ans Ende springen */
  let skipping = false
  function skipRoll() {
    if (busy) skipping = true
  }
  function play(ms: number, step: (t: number) => void, ease: (t: number) => number = easeInOut): Promise<void> {
    skipping = false
    // Klang der Rolle (lib/audio/sounds.ts, Seide); übersprungen: rasch ausblenden
    const sound = cuesOn() ? playSfx(rollSfx(ms / 1000)) : null
    return new Promise<void>((done) => {
      const t0 = performance.now()
      const f = (now: number) => {
        const t = skipping ? 1 : Math.min(1, (now - t0) / ms)
        step(ease(t))
        if (t < 1) frame = requestAnimationFrame(f)
        else {
          if (skipping) sound?.stop()
          done()
        }
      }
      frame = requestAnimationFrame(f)
    })
  }
  const wait = (ms: number) => new Promise((r) => setTimeout(r, ms))

  /**
   * Beschnitt des Papiers beim Auf- und Einrollen: Das Papier reicht bis unter das Bündel um den Stab (Mitte `edge` −
   * ROD_R, Halbmesser `r`), der Rest ist noch eingerollt. Oben und unten ragen Stäbe samt Knäufen und der Schatten über
   * das Papier hinaus; dort bleibt Luft, damit der Sockel der Rolle die ganze Zeit zu sehen ist.
   */
  function rollClip(edge: number, r: number) {
    // knapp innerhalb des Bündels, sonst blitzt an seiner Kante ein Haar breit Papier dahinter durch
    const side = edge - ROD_R + r - 1
    const cap = Math.max(edge + 4, side)
    const air = 'calc(100% + 40px)'
    return `polygon(-40px -40px, ${cap}px -40px, ${cap}px 0, ${side}px 0, ${side}px 100%, ${cap}px 100%, ${cap}px ${air}, -40px ${air})`
  }

  /**
   * Rolle in einem Zwischenstand zeichnen: Kante des Papiers bei `edge` (px vom Anfang), dort der Stab mit dem noch
   * eingerollten Papier als Bündel darum. `spin`: gerollter Weg, dreht die Fasern auf dem Bündel mit.
   */
  // Die Werte des Bündels stehen direkt am Stab und am Bündel, nicht am Papier: CSS-Variablen erben, und am Papier
  // berechnete der Browser in jedem Bild den Stil aller Knoten der Landschaft neu (in HSK 5 gut 240, Rollenwechsel ruckelte)
  const ROLL_VARS = ['--rod-dx', '--bundle-r', '--bundle-o', '--bundle-spin'] as const
  const rollParts = (p: HTMLElement) => [...p.querySelectorAll<HTMLElement>(':scope > .rod.end, :scope > .bundle')]
  function drawRoll(edge: number, spin: number) {
    const p = paper
    if (!p || !layout) return
    const w = layout.width
    const r = bundleRadius(edge, w)
    p.classList.add('rolling')
    p.style.clipPath = rollClip(edge, r)
    for (const el of rollParts(p)) {
      el.style.setProperty('--rod-dx', `${edge - w}px`)
      el.style.setProperty('--bundle-r', `${r}px`)
      el.style.setProperty('--bundle-o', String(bundleOpacity(edge, w)))
      el.style.setProperty('--bundle-spin', `${spin}px`)
    }
  }
  function clearRoll() {
    const p = paper
    if (!p) return
    p.classList.remove('rolling')
    p.style.clipPath = ''
    for (const el of rollParts(p)) for (const k of ROLL_VARS) el.style.removeProperty(k)
  }

  /** eine Rollbewegung nach `plan` abspielen; `slow` streckt sie (Abschluss einer Einheit) */
  function rollPlay(plan: RollPlan, ease: (t: number) => number, slow = 1): Promise<void> {
    const { from, to, stop } = plan
    drawRoll(from, 0)
    return play(Math.round(plan.ms * slow * stop), (t) => {
      const edge = from + (to - from) * ease(t * stop)
      drawRoll(edge, edge - from)
    }, (t) => t)
  }

  /** linker Rand des sichtbaren Ausschnitts auf dem Papier */
  const viewLeft = (s: HTMLElement) => s.scrollLeft - OFF

  /**
   * neue Rolle aufrollen: Das Bild steht gleich an seinem Ziel (die gewählte Station in der Mitte), die geschlossene
   * Rolle liegt am linken Rand und rollt nach rechts auf, bis das Papier endet oder das Bündel aus dem Bild gerollt ist
   * (lib/path/roll.ts unrollPlan). So sieht man auf dem Handy wie auf dem iPad dieselbe ruhige Bewegung.
   */
  async function unroll(slow = 1) {
    const s = strip
    if (!s || !paper || !layout) return
    s.scrollLeft = centerOn(focusX(sel), s.clientWidth, OFF)
    momoHidden = true
    await rollPlay(unrollPlan(layout.width, viewLeft(s), s.clientWidth), rollEase, slow)
    clearRoll()
    momoHidden = false
    hopMomo()
  }

  /** Rolle ganz eingerollt hinstellen (Anfang von unroll), etwa bevor sie hereinkommt */
  function showRolled() {
    const s = strip
    if (!s || !layout) return
    s.scrollLeft = centerOn(focusX(sel), s.clientWidth, OFF)
    drawRoll(unrollPlan(layout.width, viewLeft(s), s.clientWidth).from, 0)
    momoHidden = true
  }

  /** Rolle einrollen: Der Stab kommt vom rechten Bildrand und rollt bis an den linken (lib/path/roll.ts rollUpPlan) */
  async function rollUp(ease: (t: number) => number = easeInOut, slow = 1) {
    const s = strip
    if (!s || !paper || !layout) return
    await rollPlay(rollUpPlan(layout.width, viewLeft(s), s.clientWidth), ease, slow)
  }

  /**
   * Einrollen beim Wechsel von Hand: zügig und schneller werdend (wie Gehen in lib/motion.ts), damit die neue Rolle bald
   * kommt
   */
  const ROLL_AWAY = 0.5
  const rollAwayEase = (t: number) => t * t * (1.6 - 0.6 * t)
  /** läuft gerade ein Wechsel von Hand (dann nimmt er weitere Tipps auf die Pfeile an) */
  let switching = false

  /**
   * andere Rolle zeigen: die offene einrollen, dann die neue aufrollen. Der Kopf zeigt die neue sofort. Ein weiterer Tipp
   * auf einen Pfeil, solange es läuft, springt ans Ende der laufenden Bewegung und geht gleich zur nächsten Rolle weiter.
   */
  async function switchTo(u: PathUnitSteps | undefined) {
    if (!u) return
    if (busy) {
      if (switching && u.id !== headId) {
        headId = u.id
        skipping = true
      }
      return
    }
    if (u.id === viewId) return
    if (reduce()) {
      viewId = u.id
      selId = null
      momoFrom = null
      await tick()
      strip?.scrollTo({ left: centerOn(focusX(sel), strip.clientWidth, OFF) })
      return
    }
    busy = true
    switching = true
    momoFrom = null
    headId = u.id
    while (headId && headId !== viewId) {
      await rollUp(rollAwayEase, ROLL_AWAY)
      viewId = headId
      selId = null
      await tick()
      await unroll()
    }
    headId = null
    switching = false
    busy = false
  }

  /**
   * Andere HSK-Stufe: Die Rolle rollt sich ein, und wenn der Stab links anschlägt, stößt der Rückstoß den ganzen Bereich
   * (Kopf, Rolle, Fenster) ein Stück nach rechts. Beim Zurückfedern steht schon die neue Stufe da (eingerollt, in ihrer
   * Farbe), die Stufe oben ploppt auf, dann rollt die neue Rolle aus. Ohne Bewegung (oder ohne Rolle): gleich wechseln.
   */
  async function changeLevel(lvl: number) {
    const to = lvl === level ? '/' : `/?hsk=${lvl}`
    if (reduce() || busy || !view || !strip) return go(to, { replace: true })
    busy = true
    momoFrom = null
    // das Fenster läuft erst in die Stufe zurück, dann rollt die Rolle ein
    await wait(120)
    // Der Stab läuft ungebremst in den Anschlag, sein Schwung geht auf den Bereich über: der gleitet aus und kommt am
    // äußersten Punkt zur Ruhe, sodass der Neuaufbau dort keinen Ruck macht.
    await rollUp(easeInSine, LEVEL_ROLL_UP)
    await document
      .querySelector<HTMLElement>('.learn')
      ?.animate([{ translate: '0 0' }, { translate: `${LEVEL_KICK}px 0` }], {
        duration: 240,
        easing: 'cubic-bezier(0.61, 1, 0.88, 1)',
        fill: 'forwards',
      })
      .finished.catch(() => {})
    // die Seite baut sich für die neue Stufe neu auf; dort federt sie zurück (enterLevel)
    levelEntry = 1
    go(to, { replace: true })
  }

  /** Einrollen vor dem Stufenwechsel: zügig, damit der Anschlag Schwung hat */
  const LEVEL_ROLL_UP = 0.75
  /** so weit (px) stößt der Anschlag des Stabs beim Einrollen den Bereich nach rechts */
  const LEVEL_KICK = 36
  /** Rückweg nach dem Stoß: weich, mit kaum sichtbarem Nachschwingen */
  const LEVEL_BACK = spring(0.55, 0.15)
  /** anfahren und ungebremst ankommen */
  const easeInSine = (t: number) => 1 - Math.cos((t * Math.PI) / 2)

  /** neue Stufe nach changeLevel: von rechts zurückfedern, Stufe oben ploppt auf, dann ausrollen */
  async function enterLevel() {
    busy = true
    momoPlaced = true
    showRolled()
    entering = false
    document
      .querySelector<HTMLElement>('.learn')
      ?.animate([{ translate: `${LEVEL_KICK}px 0` }, { translate: '0 0' }], { duration: LEVEL_BACK.ms, easing: cssEase(LEVEL_BACK) })
    document
      .querySelector<HTMLElement>('.level-pill')
      ?.animate([{ scale: 0.8 }, { scale: 1 }], { duration: BOUNCY.ms, easing: cssEase(BOUNCY) })
    await wait(260)
    await unroll()
    busy = false
  }

  /** Abschluss einer Einheit: Ein- und Aufrollen feierlicher als beim Wechsel von Hand */
  const FINALE_SLOW = 1.3

  /** gerade geschaffte Einheit: Siegel aufdrücken, einrollen, nächste Rolle aufrollen */
  async function finale() {
    if (!finaleUnit || !strip) return
    busy = true
    strip.scrollLeft = strip.scrollWidth
    stampSeal = true
    // Stempel, wenn das Siegel aufkommt (RollSeal: 60 % von 0,7 s)
    stampCue(reduce() ? 0 : 0.42)
    // Momo springt vom Test hinüber zum Siegel
    const l = layout
    if (l && !reduce()) {
      momoFrom = l.pts[l.pts.length - 1] ?? null
      await wait(450)
      momoWalk = true
      momoFrom = { x: l.seal.x - 62, y: l.seal.y + 49 }
      await wait(700)
      momoWalk = false
      hopMomo()
      await wait(900)
    } else await wait(1600)
    if (finaleNext) {
      momoFrom = null
      await wait(250)
      await rollUp(easeInOut, FINALE_SLOW)
      viewId = finaleNext.id
      selId = null
      stampSeal = false
      await tick()
      await unroll(FINALE_SLOW)
    }
    busy = false
  }

  /** Pfeil oder Zeile in „Alle Rollen“: Rolle aufrollen, auch eine gesperrte (zum Ansehen) */
  function openRoll(u: PathUnitSteps | undefined) {
    if (!u) return
    shelf = false
    void switchTo(u)
  }

  /** Station wählen und in die Mitte holen; „Aussprache“ öffnet gleich */
  function choose(s: PathStep) {
    if (dragged || busy) return
    if (isNodeStep(s) && s.optional) return go(stepPath(s))
    selId = s.id
    if (strip) strip.scrollTo({ left: centerOn(focusX(s), strip.clientWidth, OFF), behavior: reduce() ? 'auto' : 'smooth' })
  }

  // ---------- Zeiger des Fensters ----------

  let notchX = $state(40)
  let notchOn = $state(true)
  /**
   * Momos Station (die nächste) aus dem Bild gewischt: auf welcher Seite sie liegt. Dann holt ein Chip am Rand sie zurück
   * (nur für Momos Station, nicht für jede gewählte; in gesperrten und fertigen Rollen sitzt Momo nicht, dort gibt es
   * keinen Chip)
   */
  let momoAway = $state<'left' | 'right' | null>(null)
  /** sichtbarer Ausschnitt der Rolle (x auf dem Papier), für die Stationspunkte im Kopf */
  let seen = $state<{ from: number; to: number }>({ from: 0, to: Infinity })
  let notchFrame = 0
  function placeNotch() {
    cancelAnimationFrame(notchFrame)
    notchFrame = requestAnimationFrame(() => {
      if (!strip || !layout || !view) return
      const from = strip.scrollLeft - OFF
      seen = { from, to: from + strip.clientWidth }
      // Momos Station ganz aus dem Bild: ein Chip am Rand zeigt zu ihr zurück
      const m = momoStep ? layout.pts[view.steps.indexOf(momoStep)] : undefined
      const mx = m ? OFF + m.x - strip.scrollLeft : 0
      momoAway = !m ? null : mx < 8 ? 'left' : mx > strip.clientWidth - 8 ? 'right' : null
      if (!sel || !card) return
      const p = layout.pts[view.steps.indexOf(sel)]
      if (!p) return
      const sx = OFF + p.x - strip.scrollLeft
      const sr = strip.getBoundingClientRect()
      const cr = card.getBoundingClientRect()
      const x = sr.left + sx - cr.left
      notchX = Math.min(Math.max(x, 26), card.clientWidth - 26)
      notchOn = x > -12 && x < card.clientWidth + 12
    })
  }
  /** zurück zu Momos Station (Chip am Rand): wählen und in die Mitte holen */
  function backToMomo() {
    if (momoStep) choose(momoStep)
  }

  // ---------- Anordnung je Fläche ----------

  /**
   * Anordnung von Rolle und Fenster nach der Fläche, die die Seite hat (nicht nach dem Gerät, damit auch iPad Split View
   * und schmale Fenster am Rechner passen): 'stack' Fenster unter der Rolle (Handy, Tablet hochkant), 'wide' breit und
   * quer (iPad, PC, Handy quer): Fenster unter der Rolle, zweispaltig; das Fenster steht immer unter der Rolle, nie daneben
   */
  let mode = $state<'stack' | 'wide'>('stack')
  function learnArea(el: HTMLElement) {
    // Breite ohne die Begrenzung der Spalte (im Querformat läuft die Rolle über die ganze Fläche neben der Navigation)
    const host = el.parentElement ?? el
    const ro = new ResizeObserver(() => {
      const w = host.clientWidth - (parseFloat(getComputedStyle(host).paddingLeft) || 0)
      mode = pathMode(w, el.clientHeight)
      placeNotch()
    })
    ro.observe(el)
    ro.observe(host)
    return () => ro.disconnect()
  }
  $effect(() => {
    void sel
    void layout
    tick().then(placeNotch)
  })

  // ---------- Ziehen mit der Maus, Mausrad ----------

  let drag: { x: number; s: number; moved: boolean } | null = null
  let dragged = false
  function rollInput(el: HTMLElement) {
    const down = (e: PointerEvent) => {
      if (e.pointerType !== 'mouse' || e.button !== 0 || busy) return
      drag = { x: e.clientX, s: el.scrollLeft, moved: false }
    }
    const move = (e: PointerEvent) => {
      if (!drag) return
      const dx = e.clientX - drag.x
      if (Math.abs(dx) > 4) drag.moved = true
      if (drag.moved) el.scrollLeft = drag.s - dx
    }
    const up = () => {
      if (drag?.moved) {
        dragged = true
        setTimeout(() => (dragged = false), 60)
      }
      drag = null
    }
    const wheel = (e: WheelEvent) => {
      if (Math.abs(e.deltaY) <= Math.abs(e.deltaX)) return
      el.scrollLeft += e.deltaY
      e.preventDefault()
    }
    const resize = new ResizeObserver(() => {
      paperH = el.clientHeight - 2 * PAD - 2 * EDGE
      paperFill = el.clientWidth - 2 * OFF
      placeNotch()
    })
    resize.observe(el)
    // Rand federt am Handy wie unter iOS (dort tut es der Browser selbst)
    const unBounce = sideBounce(el, () => paper, () => busy)
    el.addEventListener('pointerdown', down)
    el.addEventListener('wheel', wheel, { passive: false })
    window.addEventListener('pointermove', move)
    window.addEventListener('pointerup', up)
    return () => {
      unBounce()
      resize.disconnect()
      el.removeEventListener('pointerdown', down)
      el.removeEventListener('wheel', wheel)
      window.removeEventListener('pointermove', move)
      window.removeEventListener('pointerup', up)
    }
  }

  // ---------- Fenster ----------

  let shelf = $state(false)
  /**
   * im Fenster „Alle Rollen“ gezeigter Teil einer Stufe mit Teilen (ab HSK 5): Wie zwei eng gekoppelte Stufen steht
   * immer nur ein Teil da, oben umschaltbar; beim Öffnen der Teil der Rolle im Kopf
   */
  let shelfTeil = $state<1 | 2>(1)
  function openShelf() {
    shelfTeil = headPart?.teil ?? 1
    shelf = true
  }
  /** Einheit im Fenster „Zu Einheit N springen?“ */
  let jumpUnit = $state.raw<PathUnitSteps | null>(null)
  /** Einheit, deren Übersicht offen ist (Tipp auf das Siegel am Ende der Rolle) */
  let overview = $state.raw<PathUnitSteps | null>(null)
  /** was ein Sprung dorthin überspringt: offene Lektionen je Einheit */
  const skipped = $derived(jumpUnit ? skippedUnits(data.steps, done, front, jumpUnit.id) : [])
  /** „69 Lektionen und 18 Tests“: Lektionen wie auf der Stufenwahl nur mit neuem Stoff, Tests und Wiederholungen eigens */
  const skippedCount = $derived.by(() => {
    const all = skipped.flatMap((u) => u.lessons)
    const n = (kind: string) => all.filter((l) => l.kind === kind).length
    const named = (k: number, one: string, many: string) => (k === 0 ? [] : [k === 1 ? one : `${k} ${many}`])
    const parts = [
      ...named(n('neu'), 'eine Lektion', 'Lektionen'),
      ...named(n('wiederholung'), 'eine Wiederholung', 'Wiederholungen'),
      ...named(n('test'), 'einen Test', 'Tests'),
    ]
    return parts.length > 1 ? `${parts.slice(0, -1).join(', ')} und ${parts[parts.length - 1]}` : (parts[0] ?? '')
  })
  /**
   * „Einheit 1 bis 4“; liegt das Ziel in einer anderen Stufe als der übersprungene Stoff, mit Stufe: „HSK 1, Einheit 1
   * bis 8“ (placement.ts). Sonst läse man beim Sprung zu HSK 2 „Einheit 1 bis 8“ als Einheiten von HSK 2.
   */
  const skippedText = $derived(skippedRange(skipped, jumpUnit?.level ?? level))
  const placementTasks = $derived(skipped.length * tasksPerUnit(skipped.length))

  /** Knopf auf einer gesperrten Rolle: „Zu Einheit 5 springen“, in eine andere Stufe „Zu HSK 2 springen“ */
  function jumpLabel(u: PathUnitSteps): string {
    if (u.level === level) return `Zu Rolle ${u.number} springen`
    return u.number === 1 ? `Zu HSK ${u.level} springen` : `Zu HSK ${u.level}, Rolle ${u.number} springen`
  }

  function askJump(unitId: string) {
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

  /** Meisterprüfung der Rolle starten (aus „Alle Rollen“); zurück steht man wieder auf dieser Rolle */
  function startMastery(u: PathUnitSteps) {
    shelf = false
    returnTo = { unit: u.id, step: '' }
    go(`/meistern?einheit=${encodeURIComponent(u.id)}`)
  }

  // „Alle Rollen“ offen und eine Rolle lässt sich meistern: Momo erklärt die Meisterprüfung einmal (Zeile „Meistern“ scharf)
  $effect(() => {
    if (!shelf) return
    const any = untrack(() => shownUnits.some((u) => canMaster(u.id, sealed) && !mastered.has(u.id)))
    if (!any) return
    return queueMomo(['meistern'], { spot: () => document.querySelector('.master-chip') })
  })

  /** aus der Übersicht einer Einheit in den Lehrplan, dort gleich bei dieser Einheit */
  function moreAbout(u: PathUnitSteps) {
    overview = null
    shelf = false
    go(`/lehrplan?einheit=${encodeURIComponent(u.id)}`)
  }

  function placement(u: PathUnitSteps) {
    jumpUnit = null
    go(`/einstufung?ziel=${encodeURIComponent(u.id)}`)
  }

  /** „Ich weiß, was ich tue“: gleich springen und die Rolle der Einheit aufrollen */
  async function jumpNow(u: PathUnitSteps) {
    const words = skippedWords(skipped, u.id)
    jumpUnit = null
    await jumpTo(u.id, {}, words)
    await tick()
    await switchTo(u)
    // in eine neue Stufe gesprungen: Momo begrüßt sie gleich hier, nicht erst beim nächsten Öffnen des Pfads
    if (u.level > 1) stufeHint = queueMomo(['stufe'], { spot: () => document.querySelector('.level-pill') })
  }
  let stufeHint = () => {}

  function start(s: PathStep) {
    skipRoll()
    returnTo = { unit: s.unitId, step: s.id }
    go(stepPath(s))
  }

  /** Symbol je Art; Zeichen-Knoten tragen statt eines Symbols das Zeichen 字, „Aussprache“ ein ā */
  const KIND_ICONS: Readonly<Record<Exclude<PathStep['kind'], 'zeichen' | 'aussprache'>, IconName>> = {
    neu: 'pencil',
    wiederholung: 'clipboardCheck',
    test: 'trophy',
    training: 'dumbbell',
    geschichte: 'book',
    gespraech: 'chat',
    podcast: 'headphones',
  }
  const KIND_NAMES: Readonly<Record<Exclude<PathNodeEntry['kind'], 'zeichen' | 'aussprache'>, string>> = {
    training: 'Training',
    geschichte: 'Geschichte',
    gespraech: 'Gespräch',
    podcast: 'Podcast',
  }

  /** Lektionen, die ein Training übt: „Lektion 1 bis 3“ */
  const trainingLabel = (t: PathNodeEntry) => lessonRange(trainingLessons(data.steps, t)) || 'Gemischte Übung'
  /** Lektionen, aus denen die Zeichen eines Zeichen-Knotens stammen */
  /** Titel je Lektion (für die Teile eines Tests im Fenster) */
  const titleOf = new Map(data.path.map((l) => [l.id, l.title]))
  const zeichenLabel = (z: PathNodeEntry) => lessonRange(data.path.filter((l) => z.covers?.includes(l.id)))
  /** Wörter eines Zeichen-Knotens zum Anzeigen */
  const zeichenWords = (z: PathNodeEntry) => (z.write ?? []).flatMap((k) => data.words.get(k) ?? [])

  /** Symbol einer Station; Alltagstexte haben ein eigenes (storyKind) */
  const stepIcon = (s: PathStep): IconName =>
    s.kind === 'geschichte' ? storyKind(data.texts.get(s.id)?.form).icon : KIND_ICONS[s.kind as keyof typeof KIND_ICONS]

  /** Beschriftung unter einer Station: kurz */
  function shortTitle(s: PathStep): string {
    if (s.kind === 'wiederholung') return 'Test'
    if (s.kind === 'test') return testName(s)
    return s.title
  }

  /** kleine Zeile über dem Titel im Fenster: Art der Station */
  function kicker(s: PathStep): string {
    switch (s.kind) {
      case 'neu':
        return `Lektion ${s.number}`
      case 'wiederholung':
        return `Test · alles aus Rolle ${s.unitNumber}`
      case 'test':
        return [isMidTest(s) ? 'Prüfung über Band 1' : 'Prüfung', ...examFacts(s.level)].join(' · ')
      case 'training':
        return `Training · ${trainingLabel(s)}`
      case 'zeichen':
        return zeichenLabel(s) ? `Zeichen · ${zeichenLabel(s)}` : 'Zeichen'
      case 'aussprache':
        return 'Pinyin und Töne · freiwillig'
      case 'podcast':
        return s.unvoiced ? 'Podcast · zum Lesen' : 'Podcast'
      case 'geschichte':
        return storyKind(data.texts.get(s.id)?.form).name
      default:
        return KIND_NAMES[s.kind]
    }
  }

  /** schon ganz geschafft: Starten bringt eine Wiederholung (Lektion mit Teilen: gemischte Runde aus allen Teilen) */
  const again = (s: PathStep, st: LessonState) => st === 'done' || partsOf(s) >= totalOf(s)
  /** sehr viel fällig (DUE_NUDGE): Rat zum Wiederholen vor einer neuen Lektion */
  const nudge = $derived(!!sel && sel.kind === 'neu' && selState !== 'locked' && !again(sel, selState) && !!due && tooMuchDue(due))

  /** Text im Fenster (höchstens drei Zeilen): Hinweis, wo einer nötig ist, sonst das Lernziel */
  function cardText(s: PathStep, st: LessonState): string {
    // in einer gesperrten Rolle steht das Lernziel als Vorschau da; der Knopf darunter sagt, dass sie noch zu ist
    if (st === 'locked' && !viewLocked) {
      const list = view?.steps.filter(counts) ?? []
      const before = list[list.indexOf(s) - 1]
      const tail = app.settings.unlockAll ? '' : ' Unter Optionen → Experimentell lassen sich alle Lektionen freischalten.'
      return before ? `Kommt nach „${shortTitle(before)}“.${tail}` : `Erst die Schritte davor abschließen.${tail}`
    }
    if (s.kind === 'podcast' && s.unvoiced) return 'Die Aufnahmen kommen noch. Bis dahin liest du den Podcast als Text.'
    if (nudge && due)
      return `Erst wiederholen? ${due.words + due.sentences} Wörter und Sätze sind fällig. Eine Runde Wiederholen festigt sie, bevor Neues dazukommt.`
    if (s.kind === 'neu' && totalOf(s) > 1 && again(s, st))
      return 'Die Wiederholung fragt Sätze und Wörter aus allen Teilen gemischt ab, jedes Mal eine andere Auswahl.'
    return s.goal ?? ''
  }

  /** Zeile unter dem Lernziel: Teile (wie viele geschafft), neue Wörter, Dauer je Teil (etwa 5 bis 7 Minuten) */
  function partFacts(total: number, n: number, newWords: number): string[] {
    const parts = n >= total && total > 1 ? `Alle ${total} Teile geschafft` : n ? `${n} von ${total} Teilen geschafft` : total > 1 ? `${total} Teile` : ''
    return [parts, newWords && n < total ? `${newWords} neue Wörter` : '', total > 1 && n < total ? 'je 5–7 Min.' : ''].filter(Boolean)
  }

  /** Beschriftung zum Starten: welcher Teil dran ist */
  function startLabel(s: PathStep, st: LessonState): string {
    const total = totalOf(s)
    const n = partsOf(s)
    if (s.kind === 'test') return st === 'done' ? 'Noch einmal ablegen' : 'Zur Prüfung'
    // ein Podcast ohne Aufnahme (unvoiced) wird gelesen
    const read = s.kind === 'geschichte' || s.kind === 'gespraech' || (s.kind === 'podcast' && s.unvoiced)
    if (read) return again(s, st) ? 'Noch einmal lesen' : 'Lesen'
    if (s.kind === 'podcast') return again(s, st) ? 'Noch einmal hören' : 'Anhören'
    if (again(s, st)) return s.kind === 'neu' ? 'Wiederholen' : 'Noch einmal üben'
    if (total === 1) return 'Starten'
    return n ? `Weiter mit Teil ${n + 1} von ${total}` : `Teil 1 von ${total} starten`
  }

  // Beim Öffnen (sobald die Rolle ihre Maße hat) die gewählte Station in die Mitte holen; kommt man zurück und der Weg
  // geht weiter, steht Momo erst auf der Station davor und springt hinüber, während das Bild mitläuft. Ist gerade eine
  // Einheit geschafft, läuft stattdessen ihr Abschluss (finale).
  let placed = false
  $effect(() => {
    if (placed || !layout || !strip) return
    placed = true
    untrack(() =>
      tick().then(async () => {
        if (entering) {
          startPaint()
          return void enterLevel()
        }
        if (held) {
          // schon an die Stelle, an der es losgeht; bewegt wird erst, wenn man den Pfad sieht
          prePlace()
          await pathVisible()
          if (destroyed) return
          rememberPath(snapshot())
          played = true
          held = false
        }
        place()
        startPaint()
      }),
    )
  })
  let destroyed = false
  onDestroy(() => (destroyed = true))

  /**
   * Der Pfad ist zu sehen: Seite im Vordergrund, kein Hinweis von Momo darüber, und zwei Bilder sind gezeichnet (nach dem
   * Zurückkommen aus einer Lektion, nach einem Neuladen der App und auf langsamen Geräten)
   */
  function pathVisible(): Promise<void> {
    return new Promise((done) => {
      const timer = setInterval(check, 100)
      function check() {
        if (destroyed) return finish()
        // auch erst, wenn die Lektion ganz weggefahren ist (lib/page-motion.ts)
        if (document.visibilityState !== 'visible' || momo.open || pageMoving()) return
        finish()
      }
      function finish() {
        clearInterval(timer)
        requestAnimationFrame(() => requestAnimationFrame(() => setTimeout(done, 150)))
      }
      check()
    })
  }

  /** Stellung vor dem Losgehen: so, wie place() beginnt, aber ohne Zeitgeber */
  function prePlace() {
    if (!strip || !view || !layout) return
    const at = layout.pts[startIndex()]
    if (at) {
      momoFrom = at
      strip.scrollLeft = centerOn(at.x, strip.clientWidth, OFF)
    } else if (finaleUnit) strip.scrollLeft = strip.scrollWidth
    else strip.scrollLeft = centerOn(focusX(sel), strip.clientWidth, OFF)
  }
  function place() {
    if (!strip || !view || !layout) return
    // gerade ganz geschaffte Station: erst bei ihr stehen, bis sie sich geschlossen hat; dann hüpft Momo weiter (oder die
    // Einheit ist geschafft, dann folgt ihr Abschluss)
    const start = startIndex()
    momoPlaced = true
    const first = !greeted
    greeted = true
    const at = closing ? layout.pts[start] : undefined
    if (at) {
      momoFrom = at
      strip.scrollLeft = centerOn(at.x, strip.clientWidth, OFF)
      setTimeout(() => (sunk = true), timeline.fall * 1000)
      setTimeout(() => (closing = null), (timeline.filled + 0.4) * 1000)
      if (finaleUnit) {
        setTimeout(() => void finale(), (timeline.stamp + 0.35) * 1000)
        return
      }
      setTimeout(
        () => {
          // Momo springt in einem Bogen hinüber, während sich der Weg tuscht, und das Bild läuft im selben Takt mit
          jumpMomo()
          // hat man inzwischen eine andere Station gewählt, bleibt sie gewählt
          if (selId !== closeId) return
          selId = null
          void tick().then(() => {
            const s = strip
            if (!s) return
            const a = s.scrollLeft
            const b = centerOn(focusX(sel), s.clientWidth, OFF)
            void play(MOMO_JUMP_MS, (t) => (s.scrollLeft = a + (b - a) * t))
          })
        },
        timeline.trail * 1000,
      )
      return
    }
    if (finaleUnit) return void finale()
    const from = layout.pts[start]
    if (from) {
      momoFrom = from
      strip.scrollLeft = centerOn(from.x, strip.clientWidth, OFF)
      setTimeout(
        () => {
          jumpMomo()
          const s = strip
          if (!s) return
          const a = s.scrollLeft
          const b = centerOn(focusX(sel), s.clientWidth, OFF)
          void play(MOMO_JUMP_MS, (t) => (s.scrollLeft = a + (b - a) * t))
        },
        (timeline.trail + WALK_S * 0.5) * 1000,
      )
    } else {
      strip.scrollLeft = centerOn(focusX(sel), strip.clientWidth, OFF)
      // gerade geöffnet: einmal Hallo hüpfen
      if (first && !reduce()) setTimeout(hopMomo, 300)
    }
  }

  /**
   * Tastatur (Rechner, iPad mit Tastatur): ← / → wählt die vorige bzw. nächste Station und holt sie ins Bild, Enter
   * startet die gewählte, Bild auf / Bild ab wechselt die Rolle. Während des Aufrollens springt jede Taste ans Ende.
   */
  function onKey(e: KeyboardEvent) {
    if (e.defaultPrevented || e.metaKey || e.ctrlKey || e.altKey) return
    if (shelf || picker || streakOpen || xpOpen || overview || jumpUnit || momo.open) return
    const t = e.target
    if (t instanceof HTMLElement && t.closest('input, textarea, select, [contenteditable], [role="dialog"]')) return
    if (busy) {
      skipRoll()
      return
    }
    if (!view) return
    if (e.key === 'PageDown' || e.key === 'PageUp') {
      e.preventDefault()
      openRoll(e.key === 'PageDown' ? nextUnit : prevUnit)
      return
    }
    if (e.key === 'ArrowLeft' || e.key === 'ArrowRight') {
      const list = view.steps.filter(counts)
      if (!list.length) return
      e.preventDefault()
      const i = sel ? list.indexOf(sel) : -1
      const next = list[Math.min(list.length - 1, Math.max(0, i + (e.key === 'ArrowRight' ? 1 : -1)))]
      choose(next)
      // Fokus auf die Station, damit ihr Fokusring zeigt, wo man ist
      void tick().then(() => document.querySelector<HTMLElement>(`.learn .nd[data-step="${next.id}"]`)?.focus({ preventScroll: true }))
      return
    }
    if (e.key === 'Enter' && !e.repeat) {
      // auf anderen Knöpfen gehört Enter dem Knopf; auf der Station oder der Seite startet es die gewählte
      if (t instanceof HTMLElement && t.closest('button, a')) {
        const nd = t.closest<HTMLElement>('.nd')
        // eine andere Station mit Fokus (Tab): Enter wählt sie wie ein Tipp
        if (!nd || nd.dataset.step !== sel?.id) return
      }
      if (!sel || selState === 'locked') return
      e.preventDefault()
      start(sel)
    }
  }

  onMount(() => {
    window.addEventListener('keydown', onKey)
    // Momo: beim allerersten Öffnen stellt er sich vor (nur für Neue) und erklärt im selben Auftritt gleich die Rolle,
    // noch bevor man sie benutzt; wer ihn schon kennt, bekommt nur die Rolle. Nicht mitten ins Einrollen einer
    // geschafften Einheit.
    // In einer neuen Stufe (nach dem Abschlusstest der vorigen oder nach einem Sprung dorthin) begrüßt er sie einmal.
    const ids: MomoHintId[] = beginner && greetDue(new Set(momo.seen)) ? ['hallo', 'rolle'] : ['rolle']
    if (level > 1 && shown === level) ids.push('stufe')
    const hint = finaleUnit
      ? () => {}
      : queueMomo(ids, {
          chain: true,
          spot: (id) => (id === 'hallo' || id === 'stufe' ? document.querySelector('.level-pill') : document.querySelector('.learn .wrap')),
        })
    return () => {
      window.removeEventListener('keydown', onKey)
      cancelAnimationFrame(frame)
      cancelAnimationFrame(notchFrame)
      hint()
      stufeHint()
    }
  })
</script>

<svelte:head><title>Lernen – Momozì 2</title></svelte:head>

<Header title="Lernen">
  {#snippet actions()}
    <div class="status" data-fold>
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

<div class="learn {mode}" class:entering {@attach learnArea}>
  {#if view && head}
    {@const t = tally(head)}
    {@const nextLocked = !!nextUnit && canJump(nextUnit.id)}
    {@const prevLocked = !!prevUnit && canJump(prevUnit.id)}
    <!-- Kopf der Rolle: Pfeile zur vorigen und nächsten Rolle, dazwischen der Tipp auf „Alle Rollen“ -->
    <div class="rhead tint {unitHue(head.number, head.level)}">
      <button
        class="roll-nav"
        class:locked={prevLocked}
        disabled={!prevUnit}
        aria-label={prevLocked ? `Rolle ${viewIndex} ansehen, noch gesperrt` : 'Vorige Rolle'}
        onclick={() => openRoll(prevUnit)}><Icon name="back" size={24} /></button
      >
      <button class="rtitle" data-flask aria-haspopup="dialog" aria-label="Alle Rollen zeigen" onclick={openShelf}>
        <span class="useal"><RollSeal hanzi={hanziOf(head)} sealed={headSealed} /></span>
        <span class="rtext">
          <span class="rkicker"
            >{#if headPart?.teil}Band {headPart.teil} · Rolle {headPart.units.indexOf(head) + 1} von {headPart.units.length}{:else}Rolle
              {viewIndex + 1} von {shownUnits.length}{/if}</span
          >
          <span class="rname">{head.title}<span class="caret" aria-hidden="true"><Icon name="chevron" size={16} stroke={2.5} /></span></span>
        </span>
        <span class="rcount">
          <span>{t.done} von {t.total}</span>
          <!-- Stationspunkte (zum Ausprobieren): je Station ein winziger Punkt, geschaffte gefüllt, die nächste größer;
               was gerade im Bild der Rolle ist, steht kräftig, der Rest blass -->
          {#if layout && head === view}
            {@const list = view.steps.map((s, i) => [s, i] as const).filter(([s]) => counts(s))}
            <span class="sdots" aria-hidden="true">
              {#each stationDots(list.map(([, i]) => layout.pts[i]?.x ?? 0), list.map(([s]) => stateIn(s)), seen.from, seen.to) as d, k (k)}<i
                  class="sd {d.state}"
                  class:in={d.inView}
                ></i>{/each}
            </span>
          {/if}
        </span>
      </button>
      <button
        class="roll-nav"
        class:locked={nextLocked}
        disabled={!nextUnit}
        aria-label={nextLocked ? `Rolle ${viewIndex + 2} ansehen, noch gesperrt` : 'Nächste Rolle'}
        onclick={() => openRoll(nextUnit)}
        ><Icon name="chevron" size={24} /></button
      >
    </div>

    <!-- die Rolle: quer zum Wischen, Landschaft, Weg, Stationen, Momo, Siegel am Ende -->
    <div class="wrap tint {unitHue(view.number, view.level)}" class:mastered={isMastered && !(painting && view.id === paintUnit)}>
      <div class="strip" class:busy bind:this={strip} {@attach rollInput} onscroll={placeNotch}>
        <i class="pad"></i>
        {#if layout && scenery}
          {@const L = layout}
          {@const S = scenery}
          {@const recap = data.recaps.get(view.id)}
          <div class="paper" class:held bind:this={paper} style:width="{L.width}px" style:height="{L.height + 2 * EDGE}px">
            <svg class="scene" width={L.width} height={L.height} viewBox="0 0 {L.width} {L.height}" aria-hidden="true">
              <defs bind:this={sceneDefs}>
                <linearGradient id="roll-far2" x1="0" y1="0" x2="0" y2="1"><stop offset="0" class="far2-top" /><stop offset="0.75" class="far-bottom" /></linearGradient>
                <linearGradient id="roll-far" x1="0" y1="0" x2="0" y2="1"><stop offset="0" class="far-top" /><stop offset="0.75" class="far-bottom" /></linearGradient>
                <linearGradient id="roll-mid" x1="0" y1="0" x2="0" y2="1"><stop offset="0" class="mid-top" /><stop offset="0.8" class="mid-bottom" /></linearGradient>
                <linearGradient id="roll-mist" x1="0" y1="0" x2="0" y2="1"
                  ><stop offset="0" class="mist-c" stop-opacity="0" /><stop offset="0.55" class="mist-c mist-peak" /><stop
                    offset="1"
                    class="mist-c"
                    stop-opacity="0"
                  /></linearGradient
                >
                <linearGradient id="roll-dusk" x1="0" y1="0" x2="1" y2="0"><stop offset="0" class="dusk-c" stop-opacity="0" /><stop offset="1" class="dusk-c" /></linearGradient>
                <!-- Lavierung (lib/path/wash.ts): Ränder leicht verschoben und weich, ein Wasserrand, fleckige Deckkraft; die
                     Ferne verschwimmt stärker -->
                <filter id="wash-near" x="-1%" y="-4%" width="102%" height="108%" color-interpolation-filters="sRGB">
                  <feTurbulence type="fractalNoise" baseFrequency="0.05" numOctaves="2" seed="4" result="n" />
                  <feDisplacementMap in="SourceGraphic" in2="n" scale="2.2" xChannelSelector="R" yChannelSelector="G" result="d" />
                  <feGaussianBlur in="d" stdDeviation="0.5" result="b" />
                  <feMorphology in="b" operator="erode" radius="1" result="er" />
                  <feComposite in="b" in2="er" operator="out" result="edge" />
                  <feColorMatrix in="edge" type="matrix" values="1 0 0 0 0  0 1 0 0 0  0 0 1 0 0  0 0 0 0.3 0" result="rim" />
                  <feTurbulence type="fractalNoise" baseFrequency="0.03 0.06" numOctaves="2" seed="9" result="g" />
                  <feColorMatrix in="g" type="matrix" values="0 0 0 0 0  0 0 0 0 0  0 0 0 0 0  0 0 0 -0.7 1.2" result="ga" />
                  <feComposite in="b" in2="ga" operator="in" result="blot" />
                  <feMerge><feMergeNode in="blot" /><feMergeNode in="rim" /></feMerge>
                </filter>
                <filter id="wash-far" x="-1%" y="-6%" width="102%" height="112%" color-interpolation-filters="sRGB">
                  <feTurbulence type="fractalNoise" baseFrequency="0.018" numOctaves="3" seed="2" result="n" />
                  <feDisplacementMap in="SourceGraphic" in2="n" scale="7" xChannelSelector="R" yChannelSelector="G" result="d" />
                  <feGaussianBlur in="d" stdDeviation="1.4" result="b" />
                  <feTurbulence type="fractalNoise" baseFrequency="0.012 0.04" numOctaves="2" seed="5" result="g" />
                  <feColorMatrix in="g" type="matrix" values="0 0 0 0 0  0 0 0 0 0  0 0 0 0 0  0 0 0 -0.9 1.25" result="ga" />
                  <feComposite in="b" in2="ga" operator="in" />
                </filter>
              </defs>
              <!-- je Landschaft neue Pfade statt weiterverwendeter mit neuer Klasse und Form: Safari am iPad zeichnete nach dem
                   Rollenwechsel die Hügel mit Verlauf nicht, bis die Seite aus anderem Grund neu gezeichnet wurde -->
              <!-- die lavierte Landschaft als einmal gemaltes Bild (lib/path/bake.ts); bis es fertig ist, die Formen selbst -->
              {#if baked}<image href={baked} x="0" y="0" width={L.width} height={L.height} />{/if}
              <g bind:this={washG} style:display={baked ? 'none' : null}
                >{#key S}{#each S as g, gi (gi)}<g class="wl-{g.kind}">{#each g.shapes as sh, i (i)}<path class="ink-{sh.c}" d={sh.d} transform={sh.t} opacity={sh.o} />{/each}</g>{/each}{/key}</g
              >
              {#if painting && view.id === paintUnit}
                <!-- gerade gemeistert: dieselbe Landschaft in Farbe, eine Maske gibt sie von links nach rechts frei -->
                {@const RW = L.width + 2 * PAINT_EDGE}
                <defs>
                  <linearGradient id="paint-fade" x1="0" y1="0" x2="1" y2="0"
                    ><stop offset="0" stop-color="#fff" /><stop offset={1 - PAINT_EDGE / RW} stop-color="#fff" /><stop offset="1" stop-color="#000" /></linearGradient
                  >
                  <mask id="paint-mask" maskUnits="userSpaceOnUse" x="0" y="0" width={L.width} height={L.height}>
                    <rect
                      class="paint-rect"
                      class:go={paintGo}
                      x={-RW}
                      y="0"
                      width={RW}
                      height={L.height}
                      fill="url(#paint-fade)"
                      style:--from="{paintFrom}px"
                      style:--mid="{paintMid}px"
                      style:--to="{L.width + PAINT_EDGE}px"
                      style:--paint-s="{PAINT_S}s"
                    />
                  </mask>
                </defs>
                <g class="mastered paint-layer" mask="url(#paint-mask)">
                  <defs>
                    <linearGradient id="roll-far2-m" x1="0" y1="0" x2="0" y2="1"><stop offset="0" class="far2-top" /><stop offset="0.75" class="far-bottom" /></linearGradient>
                    <linearGradient id="roll-far-m" x1="0" y1="0" x2="0" y2="1"><stop offset="0" class="far-top" /><stop offset="0.75" class="far-bottom" /></linearGradient>
                    <linearGradient id="roll-mid-m" x1="0" y1="0" x2="0" y2="1"><stop offset="0" class="mid-top" /><stop offset="0.8" class="mid-bottom" /></linearGradient>
                    <linearGradient id="roll-mist-m" x1="0" y1="0" x2="0" y2="1"
                      ><stop offset="0" class="mist-c" stop-opacity="0" /><stop offset="0.55" class="mist-c mist-peak" /><stop
                        offset="1"
                        class="mist-c"
                        stop-opacity="0"
                      /></linearGradient
                    >
                    <linearGradient id="roll-dusk-m" x1="0" y1="0" x2="1" y2="0"><stop offset="0" class="dusk-c" stop-opacity="0" /><stop offset="1" class="dusk-c" /></linearGradient>
                  </defs>
                  <rect class="paint-paper" x="0" y="0" width={L.width} height={L.height} />
                  {#key S}{#each S as g, gi (gi)}<g class="wl-{g.kind}">{#each g.shapes as sh, i (i)}<path class="ink-{sh.c}" d={sh.d} transform={sh.t} opacity={sh.o} />{/each}</g>{/each}{/key}
                </g>
              {/if}
              {#if pathDone}<path class="way done" d={pathDone} />{/if}
              {#if pathInk}<path class="way done ink" d={pathInk} pathLength="1" style:animation-delay="{timeline.trail}s" />{/if}
              {#if pathOpen}<path class="way open" d={pathOpen} />{/if}
            </svg>
            <span class="rod" aria-hidden="true"></span>
            <span class="rod end" aria-hidden="true"></span>
            <!-- beim Auf- und Einrollen: das noch eingerollte Papier um den Stab (drawRoll) -->
            <span class="bundle" aria-hidden="true"></span>

            <!-- Siegel der Einheit am Ende: Tipp zeigt die Kurzübersicht der Einheit -->
            <button
              class="seal-spot"
              style:left="{L.seal.x}px"
              style:top="{L.seal.y}px"
              aria-haspopup="dialog"
              aria-label="Rolle {view.number}: {isSealed ? 'Siegel erhalten' : 'Siegel noch offen'}, Übersicht zeigen"
              onclick={() => !busy && (overview = view)}
            >
              <RollSeal hanzi={hanziOf(view)} sealed={isSealed} faint={!isSealed} fresh={stampSeal} />
            </button>
            <span class="cap" style:left="{L.seal.x}px" style:top="{L.seal.y + 48}px">
              {isSealed ? 'Siegel erhalten' : 'Hier kommt das Siegel hin'}
              {#if recap}<span class="muted">{displayPinyin(recap.pinyin)} · {recap.meaning}</span>{/if}
            </span>

            {#each view.steps as s, i (s.id)}
              {@const p = L.pts[i]}
              {@const st = stateIn(s)}
              {@const total = totalOf(s)}
              {@const ring = total > 1 && st !== 'locked' && st !== 'done'}
              {@const big = st === 'current'}
              <button
                class="nd {st}"
                class:ringed={ring}
                class:popped={fresh.popped === s.id}
                class:closing={closing === s.id}
                style:--fall-delay={closing === s.id ? `${timeline.fall}s` : undefined}
                style:--s0={closing === s.id ? (total > 1 ? 1.04 : 56 / 46) : undefined}
                style:--b0={closing === s.id ? (total > 1 ? '0px' : '4px') : undefined}
                style:left="{p.x}px"
                style:top="{p.y}px"
                style:--pop-delay={fresh.popped === s.id ? `${timeline.pop}s` : undefined}
                aria-label="{s.kind === 'neu' ? `Lektion ${s.number}: ` : ''}{shortTitle(s)}, {st === 'done'
                  ? 'geschafft'
                  : st === 'locked'
                    ? 'gesperrt'
                    : st === 'current'
                      ? 'als Nächstes'
                      : 'offen'}{ring ? `, ${partsOf(s)} von ${total} Teilen` : ''}"
                aria-pressed={sel?.id === s.id}
                data-step={s.id}
                onclick={() => choose(s)}
              >
                {#if ring}<PartRing {total} done={partsOf(s)} from={fresh.ringFrom.get(s.id)} delay={timeline.ring} size={big ? 72 : 60} stroke={4} />
                {:else if closing === s.id}
                  <!-- gerade ganz geschafft: Ring wächst zu Ende, schließt sich, pulsiert und fällt in den Knoten -->
                  <span class="close-ring" style:--pulse-delay="{timeline.pulse}s" style:--fall-delay="{timeline.fall}s"
                    ><PartRing
                      {total}
                      done={total}
                      from={fresh.ringFrom.get(s.id) ?? (total === 1 ? 0 : undefined)}
                      delay={timeline.ring}
                      join={timeline.join}
                      growS={GROW_S}
                      joinS={JOIN_S}
                      beat={timeline.pulse}
                      beatS={SINK_S}
                      size={72}
                      stroke={4}
                    /></span
                  >
                {/if}
                <span class="dot"
                  >{#if s.kind === 'zeichen'}<span class="glyph" lang="zh-Hans">字</span>{:else if s.kind === 'aussprache'}<span class="glyph latin">ā</span
                    >{:else}<Icon name={stepIcon(s)} size={big ? 26 : 22} />{/if}</span
                >
                {#if st === 'done' && hasStamp(s.kind)}
                  {@const pose = stampPose(s.id)}
                  <span
                    class="stamp"
                    class:fresh={fresh.stamped.has(s.id)}
                    style:--rot="{pose.rot}deg"
                    style:--sx="{pose.dx}px"
                    style:--sy="{pose.dy}px"
                    style:--stamp-delay="{timeline.stamp}s"
                    lang="zh-Hans"
                    aria-hidden="true">好</span
                  >
                {/if}
              </button>
              <button
                class="lb {st}"
                class:sel={sel?.id === s.id}
                style:left="{p.x}px"
                style:top="{p.y + (ring ? (big ? 39 : 33) : big ? 34 : 27)}px"
                tabindex="-1"
                aria-hidden="true"
                onclick={() => choose(s)}>{shortTitle(s)}</button
              >
            {/each}
            {#if painting && paintGo && view.id === paintUnit}
              <!-- Momo malt: läuft mit dem Rand der Farbe über die Rolle -->
              <span
                class="paint-momo"
                style:width="{momoSize}px"
                style:height="{momoSize}px"
                style:top="{Math.round(L.height * 0.18)}px"
                style:--from="{paintFrom + PAINT_EDGE * 0.4}px"
                style:--mid="{paintMid + PAINT_EDGE * 0.4}px"
                style:--to="{L.width + PAINT_EDGE}px"
                style:--paint-s="{PAINT_S}s"
                aria-hidden="true"><Momo size={momoSize} pose="freut" /></span
              >
            {/if}
            {#if momoAt && !momoHidden && !(painting && view.id === paintUnit)}
              <span class="momo-on" class:hop={momoHop} class:jump={momoJump} class:walk={momoWalk} out:fade={{ duration: 220 }} style:width="{momoSize}px" style:height="{momoSize}px" style:transform="translate({momoAt.x}px, {momoAt.y - (momoOff ? (closing && !sunk ? 36 : 29) : curIndex >= 0 && view.steps[curIndex] && totalOf(view.steps[curIndex]) > 1 ? 36 : 29)}px)"
                ><span class="momo-arc"><LiveMomo size={momoSize} /></span></span
              >
            {/if}
          </div>
        {/if}
        <i class="pad"></i>
      </div>
      <!-- Momos Station aus dem Bild gewischt: ein Tropfen aus dem Rand (mit Momo) holt sie zurück -->
      {#if momoStep}
        <EdgeDrop side={momoAway && !busy ? momoAway : null} label="Zurück zu Momo: {shortTitle(momoStep)}" onclick={backToMomo}
          ><span class="chip-momo"><Momo size={22} /></span><span class="ellipsis">{shortTitle(momoStep)}</span></EdgeDrop
        >
      {/if}
      <!-- gesperrte Rolle: nur ein Schild oben auf dem Bild, kein Fenster; Wischen geht hindurch. Erst, wenn die Rolle
           steht (beim Auf- und Einrollen hinge es sonst über leerem Grund) -->
      {#if viewLocked && !busy && !entering}
        <span class="locktag" in:enter={{ scale: 0.85, spring: SNAPPY }} out:leave={{ scale: 0.9 }}><Icon name="lock" size={18} />{view.level > level
            ? `Beginnt nach HSK ${view.level - 1}`
            : 'Noch gesperrt'}</span>
      {/if}
    </div>

    <!-- Fenster der gewählten Station: Zeiger auf sie, immer gleich hoch -->
    {#if sel}
      {@const s = sel}
      {@const st = selState}
      {@const total = totalOf(s)}
      {@const n = partsOf(s)}
      {@const words = s.kind === 'neu' ? lessonParts(s).map((p) => newWordsOf(p).flatMap((k) => data.words.get(k)?.s ?? [])) : []}
      <!-- Test einer Einheit: je Teil, aus welchen Lektionen er fragt -->
      {@const covers = s.kind === 'wiederholung' && total > 1 ? lessonParts(s).map((p) => lessonsOfPart(p).flatMap((id) => titleOf.get(id) ?? [])) : []}
      <section class="card tint {unitHue(view.number, view.level)}" style:--rows={maxParts} bind:this={card} aria-live="polite" aria-label="Gewählte Station">
        <span
          class="notch"
          class:off={!notchOn}
          style:left={`${notchX}px`}
          aria-hidden="true"
        ></span>
        <div class="c-main">
        <p class="kind" class:locked={st === 'locked'}>
          {#if s.kind === 'zeichen'}<span class="kind-glyph" lang="zh-Hans">字</span>{:else if s.kind !== 'aussprache'}<Icon
              name={stepIcon(s)}
              size={16}
            />{/if}<span class="ellipsis">{kicker(s)}{st === 'done' ? ' · geschafft' : ''}</span>
        </p>
        <h2 class="ellipsis">{s.title}</h2>
        <!-- Lernziel und Umfang stehen beisammen; der freie Platz für längere Texte liegt darunter (.about) -->
        <div class="about">
        {#if s.kind === 'zeichen' && st !== 'locked'}
          <p class="text write-words zh" lang="zh-Hans">
            {#each zeichenWords(s) as w, i (w.s + w.n)}{#if i}<span class="gap"></span>{/if}<span class="nowrap">{w.s}</span>{/each}
          </p>
        {:else}
          <p class="text">{cardText(s, st)}</p>
        {/if}
        <!-- Teile: Balken mit einem Abschnitt je Teil (Tippen oder Zeigen nennt seine neuen Wörter), dazu Umfang und Dauer -->
        <div class="parts" class:none={total < 2 && !words.length}>
          {#if total > 1}
            <span class="segments">
              {#each Array.from({ length: total }, (_, i) => i) as i (i)}<span
                  class:on={i < n}
                  title="Teil {i + 1}{words[i]?.length ? `: ${words[i].join(' ')}` : ''}{i < n ? ' (geschafft)' : ''}"
                ></span>{/each}
            </span>
          {/if}
          <span class="small muted facts"><Facts list={partFacts(total, n, words.flat().length)} /></span>
        </div>
        </div>
        </div>
        <div class="c-side">
        <!-- breites Fenster (iPad quer, PC): die Teile als Liste mit ihren neuen Wörtern, geschaffte mit Häkchen -->
        {#if covers.some((c) => c.length)}
          <ol class="part-list">
            {#each covers as list, i (i)}
              <li class:done={i < n} class:next={i === n && st !== 'locked'}>
                <span class="pl-mark" aria-hidden="true">{#if i < n}<Icon name="check" size={14} stroke={3} />{:else}{i + 1}{/if}</span>
                <span class="pl-name">Teil {i + 1}</span>
                <span class="pl-none ellipsis">{list.join(' · ')}</span>
              </li>
            {/each}
          </ol>
        {:else if total > 1 && words.length}
          <ol class="part-list">
            {#each words as list, i (i)}
              <li class:done={i < n} class:next={i === n && st !== 'locked'}>
                <span class="pl-mark" aria-hidden="true">{#if i < n}<Icon name="check" size={14} stroke={3} />{:else}{i + 1}{/if}</span>
                <span class="pl-name">Teil {i + 1}</span>
                {#if list.length}<span class="pl-words" lang="zh-Hans">{list.join(' ')}</span>{:else}<span class="pl-none">Sätze üben</span>{/if}
              </li>
            {/each}
          </ol>
        {:else}
          <!-- Station ohne Teile: derselbe Platz bleibt frei, damit das Fenster gleich hoch bleibt -->
          <ol class="part-list" aria-hidden="true"></ol>
        {/if}
        {#if st === 'locked' && viewLocked}
          <!-- gesperrte Rolle: ein Knopf zum Sprung; dass sie noch zu ist, sagt das Schild oben auf der Rolle -->
          <button class="btn primary block" onclick={() => askJump(view.id)}><Icon name="jump" size={20} />{jumpLabel(view)}</button>
        {:else if st === 'locked'}
          <button class="btn block locked" class:denied aria-disabled="true" onclick={deny}
            ><span class="lock-icon"><Icon name="lock" size={20} /></span>Gesperrt</button
          >
        {:else if nudge}
          <!-- sehr viel fällig: ein Rat, kein Hindernis; die Lektion lässt sich trotzdem starten -->
          <div class="two">
            <button class="btn due-btn" onclick={() => go('/wiederholen')}>Erst wiederholen</button>
            <button class="btn primary" onclick={() => start(s)}>{startLabel(s, st)}</button>
          </div>
        {:else}
          <button class="btn primary block" onclick={() => start(s)}>{startLabel(s, st)}</button>
        {/if}
        </div>
      </section>
    {/if}
  {:else}
    <p class="muted empty">Für HSK {shown} folgen die Lektionen.</p>
  {/if}
</div>

{#snippet rollRow(u: PathUnitSteps)}
  {@const t = tally(u)}
  {@const shape = sealed.has(u.id) ? 'full' : canJump(u.id) ? 'closed' : 'part'}
  {@const mini = miniLandscape(u.number, ART_W, ART_H, u.level)}
  {@const won = mastered.has(u.id)}
  {@const offer = !won && canMaster(u.id, sealed)}
  <!-- links die Rolle als kleines Bild (wie weit sie offen ist), rechts Titel und Stand: so bleibt beides lesbar,
       auch am schmalen Handy und mit großer Schrift. Gemeistert ist das Bild farbig; lässt sie sich meistern, steht
       darunter klein „Meistern“ -->
  <div class="row-wrap" class:offer>
  <button
    class="row {shape} tint {unitHue(u.number, u.level)}"
    class:mastered={won}
    class:here={u.id === viewId}
    aria-current={u.id === viewId ? 'true' : undefined}
    onclick={() => openRoll(u)}
    aria-label="Rolle {u.number}, {u.title}, {won ? 'gemeistert' : shape === 'full' ? 'geschafft' : shape === 'part' ? `${t.done} von ${t.total}` : 'noch zusammengerollt'}"
  >
    <span class="art" aria-hidden="true">
      {#if shape === 'full'}
        <span class="sheet"
          ><svg viewBox="0 0 {ART_W} {ART_H}" preserveAspectRatio="none">{#each mini as sh, i (i)}<path class="mini-{sh.c}" d={sh.d} />{/each}</svg>
          <span class="row-seal"><RollSeal hanzi={hanziOf(u)} sealed={true} /></span></span
        >
      {:else if shape === 'part'}
        <span class="sheet" style:width="{shelfShare(t.done, t.total) * 78}%"
          ><svg viewBox="0 0 {ART_W} {ART_H}" preserveAspectRatio="xMinYMid slice">{#each mini as sh, i (i)}<path class="mini-{sh.c}" d={sh.d} />{/each}</svg></span
        >
        <span class="row-rod"></span>
        <!-- der Rest der Rolle blass statt leer, damit es nicht wie ein Ladeplatzhalter aussieht -->
        <span class="row-rest"
          ><svg viewBox="0 0 {ART_W} {ART_H}" preserveAspectRatio="xMaxYMid slice">{#each mini as sh, i (i)}<path class="mini-{sh.c}" d={sh.d} />{/each}</svg></span
        >
      {:else}
        <span class="cyl"
          ><span class="cap-l"></span><span class="silk"
            ><span class="slip" lang="zh-Hans">{hanziOf(u) ?? u.number}</span></span
          ><span class="cap-r"></span></span
        >
      {/if}
    </span>
    <span class="row-text">
      <span class="row-title">{u.number} · {u.title}</span>
      <span class="row-sub">
        {#if won}Gemeistert · {t.total} Schritte
        {:else if shape === 'full'}Geschafft · {t.total} Schritte
        {:else if shape === 'part'}<b>{t.done} von {t.total}</b> Schritten
        {:else}{t.total} Schritte{/if}
      </span>
    </span>
  </button>
  {#if offer}
    <button class="master-chip tint {unitHue(u.number, u.level)}" aria-label="Rolle {u.number} meistern: Meisterprüfung starten" onclick={() => startMastery(u)}
      ><Icon name="brush" size={16} />Meistern</button
    >
  {/if}
  </div>
{/snippet}

{#if shelf}
  <Popup title="Alle Rollen" sheet wide onclose={() => (shelf = false)}>
    {@const teile = shownParts.filter((g) => g.teil)}
    {@const fertig = (us: PathUnitSteps[]) => us.filter((u) => sealed.has(u.id)).length}
    {#if teile.length}
      {@const g = teile.find((x) => x.teil === shelfTeil) ?? teile[0]}
      <div class="segmented part-switch" role="group" {@attach glide} aria-label="Band von HSK {shown}">
        {#each teile as x (x.teil)}
          <button aria-pressed={x.teil === g.teil} onclick={() => (shelfTeil = x.teil!)}
            >Band {x.teil}<span class="part-range">Rollen {x.units[0].number}–{x.units[x.units.length - 1].number}</span></button
          >
        {/each}
      </div>
      <p class="muted small shelf-sub">HSK {shown} · Band {g.teil} · {fertig(g.units)} von {g.units.length} fertig</p>
      <div class="rlist">
        {#each g.units as u (u.id)}{@render rollRow(u)}{/each}
      </div>
    {:else}
      <p class="muted small shelf-sub">HSK {shown} · {fertig(shownUnits)} von {shownUnits.length} fertig</p>
      <div class="rlist">
        {#each shownUnits as u (u.id)}{@render rollRow(u)}{/each}
      </div>
    {/if}
    <p class="muted small shelf-note">Je weiter eine Rolle offen ist, desto weiter bist du darin.</p>
    {#if !nextStep}
      <p class="small shelf-note">Alle bisherigen Lektionen geschafft. Weitere folgen. Wiederholen kannst du jederzeit unter „Üben“.</p>
    {/if}
    {#if view}<button class="ov-more" onclick={() => moreAbout(view)}>Mehr im Lehrplan<Icon name="chevron" size={18} /></button>{/if}
  </Popup>
{/if}

{#if picker}
  <Popup title="HSK-Stufe" sheet onclose={() => (picker = false)}>
    <LevelPicker
      {summaries}
      {shown}
      {later}
      onpick={pick}
      sealsOf={pickerSeals}
    />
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
        <span class="bar" role="progressbar" aria-label="XP in HSK {x.level}" aria-valuemin={0} aria-valuemax={x.maxXp} aria-valuenow={x.xp}
          ><span style="width: {x.maxXp ? (100 * x.xp) / x.maxXp : 0}%"></span></span
        >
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

<!-- Aufzählung mit Mittelpunkten; umbrochen wird nur zwischen den Einträgen -->

{#if overview}
  {@const u = overview}
  {@const o = unitOverview(u.steps, done, data.words, data.grammar)}
  <Popup title="Rolle {u.number} · {u.title}" sheet onclose={() => (overview = null)}>
    <!-- kurz: Umfang, was man lernt, was sonst kommt, eigener Stand; alles Weitere steht im Lehrplan -->
    <div class="tint {unitHue(u.number, u.level)}">
      <div class="ov-facts"><Facts list={o.facts} /></div>
      {#if u.goal}<p class="ov-row"><span class="ov-label">Was du lernst</span><span>{u.goal}</span></p>{/if}
      {#if o.extras.length}<p class="ov-row"><span class="ov-label">Außerdem</span><Facts list={o.extras} /></p>{/if}
      <div class="ov-state">
        <span class="bar" aria-hidden="true"><span style="width: {o.complete ? 100 : o.lessons ? (100 * o.done) / o.lessons : 0}%"></span></span>
        <span class="small muted">{o.complete ? 'Alles geschafft' : o.done ? `${o.done} von ${o.lessons} Lektionen geschafft` : 'Noch keine Lektion geschafft'}</span>
      </div>
      <button class="ov-more" onclick={() => moreAbout(u)}>Mehr im Lehrplan<Icon name="chevron" size={18} /></button>
    </div>
  </Popup>
{/if}

{#if jumpUnit}
  {@const u = jumpUnit}
  <Popup title="Zu {unitLabel(u, level)} springen?" sheet onclose={() => (jumpUnit = null)}>
    <div class="tint {unitHue(u.number, u.level)}">
      <p class="jump-target">
        <span class="jump-icon" aria-hidden="true"><Icon name="jump" size={26} /></span>
        <span><strong>{u.title}</strong><br /><span class="muted small">Rolle {u.number} · HSK {u.level} · noch gesperrt</span></span>
      </p>
      {#if skipped.length}
        <p class="jump-skip">
          Du überspringst {skippedCount} aus {skippedText}. Sie bleiben offen,
          du kannst sie jederzeit nachholen. Ihre Wörter fragt „Wiederholen“ nach und nach ab.
        </p>
        <button class="choice main" onclick={() => placement(u)}>
          <span class="choice-title">Einstufungstest machen</span>
          <span class="choice-sub">Etwa {placementTasks} Fragen zum übersprungenen Stoff, {placementMinutes(placementTasks) === 1 ? 'eine Minute' : `${placementMinutes(placementTasks)} Minuten`}. Ab 80 % richtig springst du.</span>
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
  .pill:global(.pressed) {
    background: var(--press-tint);
  }
  .pill:focus-visible {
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

  /* ---------- Seite: fest wie eine App, nur die Rolle bewegt sich ---------- */
  /* nur die echte Seite: Ihr Abbild auf der Bühne der Menüleiste (lib/tab-pager.ts) liegt tiefer und sperrte sonst
     jede andere Seite, solange die Bühne bereitliegt */
  :global(html:has(.shell > .learn)) {
    overflow: hidden;
  }
  /* neue Stufe: steht vom Anschlag des Einrollens nach rechts versetzt, bis sie zurückfedert (enterLevel) */
  .learn.entering {
    translate: 36px 0;
  }
  .learn {
    /* Farben der Rolle: Papier, Kante, Landschaft (im dunklen Schema unten) */
    --paper: #fbf6ea;
    --paper-edge: #e3d5ba;
    --paper-line: #cdbb98;
    --far: #e7e0d1;
    --far-ink: #d6ccb8;
    --roof: #a89c87;
    --blossom: #d98a9a;
    --glow: #d9a441;
    --far-low: #f3ede0;
    --mid: #d9d0be;
    --mid-low: #eee7d8;
    --ground: #ddd3c0;
    --tree: #6a6256;
    --motif: #cfc4ae;
    /* Nebel und Wolken: im Hellen Papier, im Dunklen hell wie Mondnebel (dunkler Nebel wirkte wie ein Schleier) */
    --mist: var(--paper);
    --mist-a: 0.85;
    /* Papierfaser: feines Rauschen, einmal als Kachel gerechnet; im Dunklen kürzer und kaum sichtbar, sonst Streifen */
    --fiber: url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='300' height='300'%3E%3Cfilter id='p'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='0.9 0.035' numOctaves='2' stitchTiles='stitch'/%3E%3CfeColorMatrix values='0 0 0 0 0.45 0 0 0 0 0.38 0 0 0 0 0.28 0 0 0 0.1 0'/%3E%3C/filter%3E%3Crect width='300' height='300' filter='url(%23p)'/%3E%3C/svg%3E");
    --cloud-ink: var(--far-ink);
    --rod: linear-gradient(90deg, #3e2414, #8a5a35 45%, #4a2a16);
    --rod-cap: #2e1a0d;
    height: calc(100dvh - var(--safe-top) - var(--header-h));
    max-width: var(--col);
    margin: 0 auto;
    display: flex;
    flex-direction: column;
    padding-bottom: calc(var(--tabbar-space) + 10px);
    /* passt es gar nicht (Handy quer), lässt sich die Seite innen schieben, statt dass das Fenster abgeschnitten wird */
    overflow: hidden auto;
    /* Fenster und Rolle richten sich nach der Höhe, die wirklich da ist, gemessen in Schriftgrößen (em): Mit großer
       Schrift wird das Fenster also früher knapper, und nichts rutscht unter die Tab-Leiste */
    container: learn / size;
  }
  @media (prefers-color-scheme: dark) {
    :global(:root:not([data-theme='light'])) .learn {
      --paper: #1e1b17;
      --paper-edge: #3a3229;
      --paper-line: #4a4033;
      --far: #2e2a24;
      --far-ink: #3d372f;
      --roof: #5c544a;
      --blossom: #c97f8f;
      --glow: #c99a4e;
      --far-low: #211e1a;
      --mid: #37322b;
      --mid-low: #26231e;
      --ground: #2c2822;
      --tree: #a39a8b;
      --motif: #48413a;
      --mist: #cfc7b8;
      --mist-a: 0.12;
      /* helle Tusche auf dunklem Papier verliert beim Mischen mehr als dunkle auf hellem */
      --ink-mix: 94%;
      --cloud-ink: #978f81;
      --fiber: url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='300' height='300'%3E%3Cfilter id='p'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='0.7 0.2' numOctaves='2' stitchTiles='stitch'/%3E%3CfeColorMatrix values='0 0 0 0 0.6 0 0 0 0 0.55 0 0 0 0 0.48 0 0 0 0.035 0'/%3E%3C/filter%3E%3Crect width='300' height='300' filter='url(%23p)'/%3E%3C/svg%3E");
    }
  }
  :global(:root[data-theme='dark']) .learn {
    --paper: #1e1b17;
    --paper-edge: #3a3229;
    --paper-line: #4a4033;
    --far: #2e2a24;
    --far-ink: #3d372f;
    --roof: #5c544a;
    --blossom: #c97f8f;
    --glow: #c99a4e;
    --far-low: #211e1a;
    --mid: #37322b;
    --mid-low: #26231e;
    --ground: #2c2822;
    --tree: #a39a8b;
    --motif: #48413a;
    --mist: #cfc7b8;
    --mist-a: 0.12;
    /* helle Tusche auf dunklem Papier verliert beim Mischen mehr als dunkle auf hellem */
    --ink-mix: 94%;
    --cloud-ink: #978f81;
    --fiber: url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='300' height='300'%3E%3Cfilter id='p'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='0.7 0.2' numOctaves='2' stitchTiles='stitch'/%3E%3CfeColorMatrix values='0 0 0 0 0.6 0 0 0 0 0.55 0 0 0 0 0.48 0 0 0 0.035 0'/%3E%3C/filter%3E%3Crect width='300' height='300' filter='url(%23p)'/%3E%3C/svg%3E");
  }
  .empty {
    margin: 24px 16px;
  }

  /* Kopf der Rolle: Pfeile außen, dazwischen Siegel, Einheit, Titel, Stand */
  .rhead {
    flex: none;
    display: flex;
    align-items: center;
    gap: 2px;
    padding: 2px 4px 0;
    margin-bottom: 4px;
  }
  .roll-nav {
    flex: none;
    width: 44px;
    height: 44px;
    border: 0;
    border-radius: 50%;
    background: none;
    color: var(--ink);
    display: grid;
    place-items: center;
    cursor: pointer;
  }
  .roll-nav:disabled {
    color: var(--outline);
    cursor: default;
  }
  /* Rolle in dieser Richtung noch gesperrt (auch die vorige, wenn man eine spätere gesperrte ansieht): derselbe Pfeil,
     so grau wie der Zurück-Pfeil auf der ersten Rolle (bewusst kein Schloss); antippen zeigt die Rolle trotzdem zum
     Anschauen */
  .roll-nav.locked {
    color: var(--outline);
  }
  .roll-nav:not(:disabled):global(.pressed) {
    background: var(--press-tint);
  }
  .rtitle {
    flex: 1;
    min-width: 0;
    display: flex;
    align-items: center;
    gap: 10px;
    padding: 6px 4px;
    border: 0;
    border-radius: 14px;
    background: none;
    color: inherit;
    font: inherit;
    text-align: left;
    cursor: pointer;
  }
  .rtitle:global(.pressed) {
    background: var(--press-tint);
  }
  .useal {
    flex: none;
    width: 36px;
    height: 36px;
  }
  .rtext {
    flex: 1;
    min-width: 0;
    display: flex;
    flex-direction: column;
  }
  /* Kopf und Beschriftungen auf der Rolle wachsen mit der Schriftgröße (Optionen) nur ein Stück: Die Rolle selbst ist in
     Pixeln gebaut, und am Handy soll der Kopf nicht drei Zeilen hoch werden */
  .rkicker {
    font-size: min(0.78rem, 13.5px);
    font-weight: 600;
    color: var(--muted);
    white-space: nowrap;
    overflow: hidden;
    text-overflow: ellipsis;
  }
  .rname {
    font-size: min(1.1rem, 20px);
    font-weight: 800;
    letter-spacing: -0.01em;
    line-height: 1.2;
    text-wrap: balance;
  }
  .rname .caret {
    margin: 0 0 0 3px;
    vertical-align: -2px;
  }
  .rcount {
    flex: none;
    display: flex;
    flex-direction: column;
    align-items: flex-end;
    gap: 4px;
    font-size: min(0.8rem, 14px);
    font-weight: 650;
    color: var(--muted);
    white-space: nowrap;
  }
  /* Stationspunkte unter „x von n“: winzig, geschaffte gefüllt, die nächste etwas größer; was im Bild ist, kräftig */
  .sdots {
    display: flex;
    flex-wrap: wrap;
    justify-content: flex-end;
    align-items: center;
    gap: 2px;
    /* am Handy zwei Reihen unter „x von n“, damit der Titel daneben Platz behält; quer in einer Reihe */
    max-width: 60px;
  }
  .learn.wide .sdots {
    max-width: 150px;
  }
  .sd {
    width: 5px;
    height: 5px;
    border-radius: 50%;
    box-sizing: border-box;
    border: 1px solid var(--u);
    opacity: 0.38;
    transition: opacity 0.2s;
  }
  .sd.in {
    opacity: 1;
  }
  .sd.done {
    background: var(--u);
  }
  .sd.current {
    width: 7px;
    height: 7px;
    border-width: 2px;
  }
  .sd.locked {
    border-color: var(--outline);
  }

  /* die Rolle: Papier quer in einer Scrollfläche, die Stäbe ragen oben und unten etwas über */
  /* Auf hohen Bildschirmen (iPad) wird die Rolle nicht beliebig hoch: Rolle und Fenster stehen dann zusammen mittig */
  .wrap {
    position: relative;
    flex: 1;
    min-height: 190px;
    max-height: 520px;
    margin-top: auto;
  }
  .wrap::before,
  .wrap::after {
    content: '';
    position: absolute;
    top: 0;
    bottom: 0;
    width: 14px;
    z-index: 3;
    pointer-events: none;
  }
  .wrap::before {
    left: 0;
    background: linear-gradient(90deg, var(--bg), transparent);
  }
  .wrap::after {
    right: 0;
    background: linear-gradient(270deg, var(--bg), transparent);
  }
  /* gesperrte Rolle: Schild im Himmel über den Stationen (die liegen tiefer, ROOM_ABOVE in lib/path/roll.ts) */
  .locktag {
    position: absolute;
    z-index: 4;
    left: 50%;
    top: calc(16px + 7px + min(17%, 64px));
    translate: -50% -50%;
    display: inline-flex;
    align-items: center;
    gap: 8px;
    padding: 9px 18px 9px 14px;
    border-radius: 999px;
    border: 1px solid color-mix(in srgb, var(--line) 80%, transparent);
    background: color-mix(in srgb, var(--surface) 80%, transparent);
    -webkit-backdrop-filter: blur(10px);
    backdrop-filter: blur(10px);
    box-shadow: var(--shadow-float);
    color: var(--ink);
    font-size: min(1rem, 17px);
    font-weight: 800;
    white-space: nowrap;
    pointer-events: none;
  }
  .locktag :global(svg) {
    color: var(--muted);
  }
  .strip {
    position: absolute;
    inset: 0;
    display: flex;
    align-items: flex-start;
    padding: 16px 0;
    overflow-x: auto;
    overflow-y: hidden;
    overscroll-behavior-x: contain;
    scrollbar-width: none;
    touch-action: pan-x;
    cursor: grab;
  }
  .strip::-webkit-scrollbar {
    display: none;
  }
  .strip.busy {
    pointer-events: none;
  }
  .pad {
    flex: none;
    width: 18px;
    height: 1px;
  }
  .paper {
    position: relative;
    flex: none;
    background: var(--paper) var(--fiber);
    border-block: 7px solid var(--paper-edge);
    box-shadow:
      inset 0 1px 0 var(--paper-line),
      inset 0 -1px 0 var(--paper-line),
      0 5px 12px rgb(60 40 20 / 0.12);
  }
  .scene {
    position: absolute;
    left: 0;
    top: 0;
    display: block;
    /* Tusche heller, zum Papier hin: keine dunklen Kanten (die Tusche der Rolle kommt über --tree-ink vom .wrap,
       ein Bezug von --tree auf sich selbst wäre ungültig) */
    --tree: color-mix(in srgb, var(--tree-ink) var(--ink-mix, 78%), var(--paper));
  }
  .wrap {
    --tree-ink: var(--tree);
  }
  /* lavierte Schichten (lib/path/wash.ts, Filter oben im SVG) */
  .wl-near {
    filter: url(#wash-near);
  }
  .wl-far {
    filter: url(#wash-far);
  }
  .far-top {
    stop-color: var(--far-ink);
    stop-color: color-mix(in srgb, var(--u) 34%, var(--far-ink));
  }
  .far2-top {
    stop-color: var(--far);
    stop-color: color-mix(in srgb, var(--u) 24%, var(--far));
  }
  .far-bottom {
    stop-color: var(--far-low);
  }
  .mid-top {
    stop-color: var(--mid);
    stop-color: color-mix(in srgb, var(--u) 22%, var(--mid));
  }
  .mid-bottom {
    stop-color: var(--mid-low);
  }
  .mist-c {
    stop-color: var(--mist, var(--paper));
  }
  .mist-peak {
    stop-opacity: var(--mist-a, 0.85);
  }
  .dusk-c {
    stop-color: color-mix(in srgb, var(--u) 14%, var(--far));
  }
  .ink-far2 {
    fill: url(#roll-far2);
  }
  .ink-far {
    fill: url(#roll-far);
  }
  .ink-mid {
    fill: url(#roll-mid);
  }
  .ink-mist {
    fill: url(#roll-mist);
  }
  .ink-dusk {
    fill: url(#roll-dusk);
  }
  .ink-farline,
  .ink-midline,
  .ink-ripple,
  .ink-cloud,
  .ink-bird,
  .ink-rain,
  .ink-ink {
    fill: none;
    stroke-linecap: round;
  }
  .ink-farline {
    stroke: color-mix(in srgb, var(--u) 20%, var(--tree));
    stroke-width: 1.4;
    opacity: 0.28;
  }
  .ink-midline {
    stroke: var(--motif);
    stroke-width: 1.3;
  }
  .ink-ripple {
    stroke: var(--motif);
    stroke-width: 1.4;
  }
  .ink-cloud {
    stroke: color-mix(in srgb, var(--u) 16%, var(--cloud-ink, var(--far-ink)));
    stroke-width: 4;
  }
  .ink-bird {
    stroke: var(--tree);
    stroke-width: 1.5;
    opacity: 0.55;
  }
  .ink-rain {
    stroke: var(--tree);
    stroke-width: 1;
    opacity: 0.3;
  }
  .ink-ink {
    stroke: color-mix(in srgb, var(--u) 25%, var(--tree));
    stroke-width: 1.6;
    opacity: 0.45;
  }
  .ink-arch-far {
    fill: color-mix(in srgb, var(--u) 7%, var(--motif));
  }
  .ink-water {
    fill: color-mix(in srgb, var(--u) 6%, var(--mid-low));
  }
  .ink-arch {
    fill: color-mix(in srgb, var(--u) 24%, var(--roof));
    opacity: 0.58;
  }
  .ink-wall {
    /* getönt statt Papierweiß: weiße Wände standen wie ausgeschnitten im lavierten Bild */
    fill: color-mix(in srgb, var(--roof) 14%, var(--paper));
    stroke: color-mix(in srgb, var(--u) 25%, var(--motif));
    stroke-width: 1.2;
  }
  .ink-roof {
    fill: color-mix(in srgb, var(--u) 20%, var(--roof));
    opacity: 0.68;
  }
  .ink-ground {
    fill: var(--ground);
  }
  .ink-inkfill {
    fill: color-mix(in srgb, var(--u) 20%, var(--tree));
    opacity: 0.34;
  }
  .ink-leaf {
    fill: color-mix(in srgb, var(--u) 40%, var(--tree));
    opacity: 0.38;
  }
  .ink-sun {
    fill: var(--seal);
    opacity: 0.75;
  }
  .ink-moon {
    fill: var(--paper);
    stroke: var(--tree);
    stroke-width: 1;
    opacity: 0.8;
  }
  .ink-star {
    fill: var(--tree);
    opacity: 0.5;
  }
  .ink-accent {
    fill: var(--seal);
    opacity: 0.6;
  }
  .ink-blossom {
    fill: var(--blossom);
    opacity: 0.75;
  }
  .ink-snow {
    fill: var(--paper);
    opacity: 0.92;
  }
  .ink-flake {
    fill: var(--tree);
    opacity: 0.22;
  }
  .ink-glow {
    fill: var(--glow);
    opacity: 0.55;
  }
  .ink-halo {
    fill: var(--glow);
    opacity: 0.18;
  }
  .ink-twig {
    fill: none;
    stroke: color-mix(in srgb, var(--u) 25%, var(--tree));
    stroke-width: 0.9;
    stroke-linecap: round;
    opacity: 0.55;
  }
  .ink-spark,
  .ink-spark-red {
    fill: none;
    stroke: var(--glow);
    stroke-width: 1.4;
    stroke-linecap: round;
    opacity: 0.8;
  }
  .ink-spark-red {
    stroke: var(--seal);
    opacity: 0.6;
  }

  /* Gemeisterte Rolle (lib/path/mastery.ts): Blau-Grün-Malerei statt Tusche. Ferne Gipfel in Azurit, Hügel in Malachit,
     Boden grünlicher Ocker, Dächer in Goldocker, Linien in dunklem Grün; Papier und Siegelrot bleiben */
  .mastered {
    --far: #c6dbe8;
    --far-ink: #86afcf;
    --far-low: #eef4ef;
    --mid: #9fcbb0;
    --mid-low: #e2eee4;
    --ground: #c4d6ad;
    --roof: #b4864a;
    --tree: #3d5c4d;
    --motif: #a3c2b1;
    --blossom: #e08597;
    --glow: #d9a441;
  }
  @media (prefers-color-scheme: dark) {
    :global(:root:not([data-theme='light'])) .mastered {
      --far: #22323e;
      --far-ink: #2e4b61;
      --far-low: #1b211f;
      --mid: #2a4537;
      --mid-low: #1e2822;
      --ground: #2c3b29;
      --roof: #8d6c3d;
      --tree: #9cc1ab;
      --motif: #3a5446;
      --blossom: #c97f8f;
    --glow: #c99a4e;
      --glow: #c99a4e;
    }
  }
  :global(:root[data-theme='dark']) .mastered {
    --far: #22323e;
    --far-ink: #2e4b61;
    --far-low: #1b211f;
    --mid: #2a4537;
    --mid-low: #1e2822;
    --ground: #2c3b29;
    --roof: #8d6c3d;
    --tree: #9cc1ab;
    --motif: #3a5446;
    --blossom: #c97f8f;
    --glow: #c99a4e;
  }
  .mastered .ink-water {
    fill: color-mix(in srgb, #6fa7c4 30%, var(--mid-low));
  }
  .mastered .ink-leaf {
    fill: color-mix(in srgb, #3f8f6a 55%, var(--tree));
    opacity: 0.6;
  }
  .mastered .ink-farline {
    opacity: 0.4;
  }
  /* Farbschicht beim Einmalen: eigene Verläufe (die Ton-Werte gelten in ihr), Papier darunter deckt die Tusche ab */
  .paint-layer .ink-far2 {
    fill: url(#roll-far2-m);
  }
  .paint-layer .ink-far {
    fill: url(#roll-far-m);
  }
  .paint-layer .ink-mid {
    fill: url(#roll-mid-m);
  }
  .paint-layer .ink-mist {
    fill: url(#roll-mist-m);
  }
  .paint-layer .ink-dusk {
    fill: url(#roll-dusk-m);
  }
  .paint-paper {
    fill: var(--paper);
  }
  .paint-momo {
    position: absolute;
    left: 0;
    z-index: 3;
    pointer-events: none;
    margin-left: -25px;
    animation:
      paint var(--paint-s) 0.35s ease-in-out both,
      paint-momo-out var(--paint-s) 0.35s linear both;
  }
  @keyframes paint-momo-out {
    0%,
    70% {
      opacity: 1;
    }
    82%,
    100% {
      opacity: 0;
    }
  }
  .paint-rect.go {
    animation: paint var(--paint-s) 0.35s ease-in-out both;
  }
  @keyframes paint {
    from {
      transform: translateX(var(--from));
    }
    78% {
      transform: translateX(var(--mid));
    }
    to {
      transform: translateX(var(--to));
    }
  }
  .way {
    fill: none;
    stroke-width: 3.2;
    stroke-linecap: round;
  }
  .way.done {
    stroke: var(--trail-on);
  }
  .way.open {
    stroke: var(--muted);
    opacity: 0.75;
    stroke-dasharray: 0.5 8;
  }
  /* neu gegangen: die Tusche läuft einmal am Weg entlang */
  .way.ink {
    stroke-dasharray: 1;
    stroke-dashoffset: 0;
    animation: ink 0.9s ease-in-out backwards;
  }
  @keyframes ink {
    from {
      stroke-dashoffset: 1;
    }
  }
  .rod {
    position: absolute;
    left: 0;
    top: -20px;
    bottom: -20px;
    width: 16px;
    border-radius: 3px;
    background: var(--rod);
    z-index: 2;
    pointer-events: none;
  }
  /* beim Auf- und Einrollen verschoben (--rod-dx), per translate statt left */
  .rod.end {
    left: calc(100% - 16px);
    translate: var(--rod-dx, 0px) 0;
  }
  /*
   * Papier, das noch um den Stab gewickelt ist: ein Zylinder in Papierfarbe mit den Randstreifen oben und unten, so dick,
   * wie noch Papier aufgerollt ist (--bundle-r), mit Fasern, die beim Rollen mitlaufen (--bundle-spin), und einem
   * weichen Schatten auf das offene Papier. Der Stab selbst schaut nur oben und unten mit den Knäufen heraus.
   */
  .bundle {
    display: none;
    position: absolute;
    z-index: 5;
    top: -7px;
    bottom: -7px;
    left: calc(100% - 8px - var(--bundle-r, 8px));
    width: calc(2 * var(--bundle-r, 8px));
    translate: var(--rod-dx, 0px) 0;
    opacity: var(--bundle-o, 1);
    border-radius: 5px / 3px;
    background:
      linear-gradient(90deg, rgb(70 45 20 / 0.34), rgb(70 45 20 / 0.06) 22%, rgb(255 255 255 / 0.5) 38%, rgb(255 255 255 / 0) 55%, rgb(70 45 20 / 0.12) 78%, rgb(70 45 20 / 0.4)),
      repeating-linear-gradient(90deg, rgb(90 60 30 / 0.07) 0 1px, transparent 1px 5px) var(--bundle-spin, 0px) 0 / 100% 100%,
      linear-gradient(var(--paper-edge) 7px, var(--paper) 7px calc(100% - 7px), var(--paper-edge) calc(100% - 7px));
    box-shadow:
      -5px 0 9px -4px rgb(60 40 20 / 0.32),
      inset 0 0 0 0.5px rgb(60 40 20 / 0.18);
    pointer-events: none;
  }
  .paper:global(.rolling) .bundle {
    display: block;
  }
  .rod::before,
  .rod::after {
    content: '';
    position: absolute;
    left: -3px;
    width: 22px;
    height: 9px;
    border-radius: 3px;
    background: var(--rod-cap);
  }
  .rod::before {
    top: 0;
  }
  .rod::after {
    bottom: 0;
  }

  /* Stationen: geschafft gefüllt in der Farbe der Einheit, die nächste größer mit Ring, gesperrte gestrichelt */
  .nd {
    position: absolute;
    z-index: 2;
    width: 46px;
    height: 46px;
    translate: -50% -50%;
    padding: 0;
    border: 0;
    border-radius: 50%;
    background: none;
    color: inherit;
    display: grid;
    place-items: center;
    cursor: pointer;
    touch-action: manipulation;
    -webkit-tap-highlight-color: transparent;
  }
  .nd :global(.ring) {
    position: absolute;
    left: 50%;
    top: 50%;
    translate: -50% -50%;
    pointer-events: none;
  }
  .dot {
    position: relative;
    width: 100%;
    height: 100%;
    border-radius: 50%;
    display: grid;
    place-items: center;
    background: var(--u);
    color: var(--unit-ink);
    box-shadow: 0 3px 0 rgb(0 0 0 / 0.2);
    transition: transform var(--dur-release) var(--spring-snappy);
  }
  /* gedrückt sinkt der Knoten ein (auch beim Tipp auf seinen Namen darunter) */
  .nd:global(.pressed) .dot,
  .nd:has(+ .lb:global(.pressed)) .dot {
    transform: translateY(2px) scale(0.96);
  }
  .nd.current,
  .nd.open {
    width: 56px;
    height: 56px;
  }
  .nd.open {
    width: 50px;
    height: 50px;
  }
  .nd.current .dot,
  .nd.open .dot {
    background: var(--surface);
    color: var(--u);
    box-shadow:
      inset 0 0 0 4px var(--u),
      0 0 0 4px var(--paper);
  }
  .nd.open .dot {
    box-shadow:
      inset 0 0 0 2.5px var(--u),
      0 0 0 3px var(--paper);
  }
  /* mit Ring (Lektion mit mehreren Teilen): der Ring zeigt die Teile, der Knoten selbst ohne eigenen Rand */
  .nd.ringed .dot {
    width: calc(100% - 8px);
    height: calc(100% - 8px);
    box-shadow: 0 0 0 3px var(--paper);
  }
  /* der nächste Knoten atmet: ein Lichthof in der Farbe der Einheit; ohne Animation steht er in der Anfangslage */
  .nd.current::before {
    content: '';
    position: absolute;
    inset: -9px;
    border-radius: 50%;
    background: var(--u-soft);
    transform: scale(0.88);
    opacity: 0.5;
    animation: breathe 2.8s ease-in-out infinite alternate;
  }
  /* auf der Bühne der Menüleiste (Abbild) und solange dort gewischt wird, steht er still; ist man auf der Seite
     angekommen, atmet er von vorn (lib/tab-pager.ts, data-paging) */
  :global(:root[data-paging]) .nd.current::before,
  :global([data-pager]) .nd.current::before {
    animation: none;
  }
  .nd.current.ringed::before {
    inset: -14px;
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
  .nd.locked .dot {
    background: var(--paper);
    color: var(--muted);
    outline: 2px dashed var(--outline);
    outline-offset: -2px;
    box-shadow: none;
  }
  .nd.locked .dot > :global(svg),
  .nd.locked .glyph {
    opacity: 0.6;
  }
  /* bis der Pfad zu sehen ist, steht alles still, was sich beim Zurückkommen bewegt (held) */
  .paper.held :global(*),
  .paper.held :global(*)::before,
  .paper.held :global(*)::after {
    animation-play-state: paused !important;
  }
  /* gerade ganz geschafft (lib/path/path-return.ts): Der volle Ring hebt sich leicht und sinkt in einem Zug in den Knoten;
     der füllt sich dabei von außen nach innen in der Farbe der Einheit, als liefe der Ring in ihn hinein, und federt beim
     Landen kurz nach */
  .close-ring {
    position: absolute;
    left: 50%;
    top: 50%;
    width: 72px;
    height: 72px;
    translate: -50% -50%;
    pointer-events: none;
    animation: ring-sink 0.5s var(--pulse-delay, 0s) forwards;
  }
  /* Puls: ein Atemzug, der Ring dehnt sich auf und fällt ohne Halt sofort in den Knoten; der Strich wird beim Aufdehnen
     dicker und beim Fallen dünn (PartRing, beat) */
  @keyframes ring-sink {
    0% {
      scale: 1;
      opacity: 1;
      animation-timing-function: cubic-bezier(0.25, 0.75, 0.45, 1);
    }
    38% {
      scale: 1.24;
      opacity: 1;
      animation-timing-function: cubic-bezier(0.3, 0.12, 0.8, 0.5);
    }
    80% {
      opacity: 0.85;
    }
    100% {
      scale: 0.5;
      opacity: 0;
    }
  }
  .nd.closing .dot {
    animation: dot-fill 0.26s var(--fall-delay, 0s) linear backwards;
  }
  /* gefüllt: ein kurzer Ring schlägt vom Knoten nach außen, wie ein Herzschlag */
  .nd.closing::after {
    content: '';
    position: absolute;
    inset: 0;
    border-radius: 50%;
    border: 3px solid var(--u);
    opacity: 0;
    pointer-events: none;
    animation: node-beat 0.4s calc(var(--fall-delay, 0s) + 0.2s) cubic-bezier(0.2, 0.8, 0.3, 1);
  }
  @keyframes node-beat {
    from {
      scale: 0.9;
      opacity: 0.7;
    }
    to {
      scale: 1.9;
      opacity: 0;
    }
  }
  @keyframes dot-fill {
    0% {
      scale: var(--s0, 1);
      background: var(--surface);
      color: var(--u);
      box-shadow:
        inset 0 0 0 var(--b0, 0px) var(--u),
        0 0 0 4px var(--paper);
      animation-timing-function: cubic-bezier(0.5, 0, 0.9, 0.6);
    }
    62% {
      scale: 1;
      background: var(--surface);
      color: var(--unit-ink);
      box-shadow:
        inset 0 0 0 32px var(--u),
        0 0 0 4px var(--paper);
      animation-timing-function: cubic-bezier(0.2, 0.6, 0.35, 1);
    }
    80% {
      scale: 1.12;
      background: var(--u);
      box-shadow:
        inset 0 0 0 32px var(--u),
        0 3px 0 rgb(0 0 0 / 0.2);
    }
    100% {
      scale: 1;
      background: var(--u);
      color: var(--unit-ink);
      box-shadow:
        inset 0 0 0 32px var(--u),
        0 3px 0 rgb(0 0 0 / 0.2);
    }
  }
  /* gerade angekommen: springt einmal auf */
  .nd.popped .dot {
    animation: node-pop 0.5s var(--pop-delay, 0s) cubic-bezier(0.3, 0.7, 0.4, 1.4) backwards;
  }
  @keyframes node-pop {
    from {
      transform: scale(0.7);
    }
  }
  .nd:focus-visible {
    outline: none;
  }
  .nd:focus-visible .dot {
    outline: 3px solid var(--u);
    outline-offset: 4px;
  }
  .glyph {
    font-family: var(--font-zh);
    font-size: 24px;
    line-height: 1;
  }
  .glyph.latin {
    font-family: inherit;
    font-size: 25px;
    font-weight: 700;
    transform: translateY(-2px);
  }
  /* bestandener Test: kleiner Stempel 好 oben rechts, je Knoten etwas anders (lib/path/stamp.ts) */
  .stamp {
    position: absolute;
    right: -8px;
    top: -8px;
    width: 21px;
    height: 21px;
    border-radius: 5px;
    display: grid;
    place-items: center;
    background: var(--seal);
    color: var(--seal-ink);
    font-family: var(--font-zh);
    font-size: 14px;
    line-height: 1;
    box-shadow:
      inset 0 0 0 2px rgb(255 255 255 / 0.2),
      0 0 0 2px var(--paper);
    transform: translate(var(--sx), var(--sy)) rotate(var(--rot));
    pointer-events: none;
    z-index: 1;
  }
  .stamp.fresh {
    animation: stamp-in 0.4s var(--stamp-delay, 0s) cubic-bezier(0.2, 0.8, 0.3, 1.2) backwards;
  }
  @keyframes stamp-in {
    from {
      opacity: 0;
      transform: translate(var(--sx), var(--sy)) rotate(calc(var(--rot) - 14deg)) scale(1.9);
    }
  }
  /* Beschriftung: über dem Nebel am Rand, mit einem Hof in der Farbe des Papiers, damit sie auf der Landschaft lesbar
     bleibt */
  .lb {
    position: absolute;
    z-index: 4;
    width: 108px;
    translate: -50% 0;
    padding: 2px 0 4px;
    border: 0;
    background: none;
    color: var(--ink);
    opacity: 0.9;
    font: inherit;
    font-size: min(0.82rem, 14px);
    font-weight: 650;
    line-height: 1.25;
    text-shadow:
      0 0 2px var(--paper),
      0 0 4px var(--paper),
      0 0 7px var(--paper);
    text-align: center;
    cursor: pointer;
    /* Zeilen nur an Wortgrenzen oder Trennstellen; ein Wort ohne Trennstelle macht die Beschriftung etwas breiter,
       statt vor „!“ oder „?“ zu brechen (das Satzzeichen stünde sonst allein in der Zeile). Sie bleibt mittig unter
       der Station (translate). */
    min-width: min-content;
    hyphens: auto;
    text-wrap: balance;
    -webkit-tap-highlight-color: transparent;
  }
  .lb.locked {
    color: var(--muted);
    opacity: 1;
  }
  .lb.current {
    opacity: 1;
    font-weight: 800;
    font-size: min(0.86rem, 14.6px);
  }
  /* gewählte Station: kurzer Strich in der Farbe der Einheit unter der Beschriftung */
  .lb.sel::after {
    content: '';
    display: block;
    width: 30px;
    height: 3px;
    margin: 4px auto 0;
    border-radius: 2px;
    background: var(--u);
    animation: underline-in var(--dur-snappy) var(--spring-snappy) both;
  }
  @keyframes underline-in {
    from {
      transform: scaleX(0);
    }
  }
  /* Lage per transform statt left/top: läuft auf dem Grafikchip, ohne das Papier neu zu setzen */
  .momo-on {
    position: absolute;
    left: 0;
    top: 0;
    z-index: 3;
    width: 50px;
    height: 50px;
    translate: -50% -100%;
    pointer-events: none;
  }
  /* nur wenn er bewusst hinübergeht (zum Siegel, finale); sonst steht er fest auf seinem Platz, auch wenn sich die Rolle
     beim Öffnen noch zurechtrückt */
  .momo-on.walk {
    transition: transform 0.7s cubic-bezier(0.4, 1.3, 0.5, 1);
  }
  .momo-on.hop .momo-arc {
    animation: hop 0.5s 2;
  }
  /* Sprung zur nächsten Station: Er geht kurz in die Knie, fliegt in einem Bogen (waagrecht gleichmäßig, senkrecht
     erst steigend, dann fallend), federt beim Landen nach und macht drüben noch einen kleinen Hüpfer; der Flug dauert
     0,56 s (MOMO_JUMP_MS), alles 1,18 s */
  .momo-on.jump {
    transition: transform 0.56s cubic-bezier(0.45, 0, 0.55, 1) 0.08s;
  }
  .momo-arc {
    display: block;
    width: 100%;
    height: 100%;
    transform-origin: 50% 100%;
  }
  .momo-on.jump .momo-arc {
    animation: momo-arc 1.18s linear;
  }
  @keyframes momo-arc {
    0% {
      transform: translateY(0) scale(1, 1);
      animation-timing-function: ease-out;
    }
    7% {
      transform: translateY(0) scale(1.1, 0.86);
      animation-timing-function: cubic-bezier(0.2, 0.7, 0.4, 1);
    }
    30% {
      transform: translateY(-58px) scale(0.95, 1.07);
      animation-timing-function: cubic-bezier(0.6, 0, 0.8, 0.35);
    }
    54% {
      transform: translateY(0) scale(1.12, 0.84);
      animation-timing-function: ease-out;
    }
    62% {
      transform: translateY(0) scale(1, 1);
      animation-timing-function: cubic-bezier(0.2, 0.7, 0.4, 1);
    }
    /* angekommen: noch ein kleiner Freudenhüpfer */
    75% {
      transform: translateY(-17px) scale(0.97, 1.04);
      animation-timing-function: cubic-bezier(0.6, 0, 0.8, 0.4);
    }
    87% {
      transform: translateY(0) scale(1.06, 0.93);
      animation-timing-function: ease-out;
    }
    100% {
      transform: translateY(0) scale(1, 1);
    }
  }
  @keyframes hop {
    0%,
    100% {
      transform: translateY(0);
    }
    40% {
      transform: translateY(-10px);
    }
  }
  .seal-spot {
    position: absolute;
    z-index: 2;
    width: 76px;
    height: 76px;
    translate: -50% -50%;
    padding: 0;
    border: 0;
    background: none;
    cursor: pointer;
  }
  .seal-spot:focus-visible {
    outline: 3px solid var(--u);
    outline-offset: 4px;
    border-radius: 10px;
  }
  .cap {
    position: absolute;
    z-index: 2;
    width: 124px;
    translate: -50% 0;
    display: flex;
    flex-direction: column;
    font-size: min(0.74rem, 12.6px);
    font-weight: 650;
    line-height: 1.3;
    text-align: center;
    color: var(--ink);
    opacity: 0.85;
    pointer-events: none;
  }

  /* ---------- Fenster der gewählten Station ---------- */
  .card {
    position: relative;
    flex: none;
    width: calc(100% - 32px);
    max-width: 560px;
    margin: 12px auto auto;
    padding: 14px 16px 16px;
    border-radius: 20px;
    display: flex;
    flex-direction: column;
    gap: 7px;
  }
  .notch {
    position: absolute;
    top: -8px;
    width: 14px;
    height: 14px;
    background: var(--surface);
    border-left: 1px solid var(--line);
    border-top: var(--hair) solid var(--line);
    transform: translateX(-50%) rotate(45deg);
    transition: opacity 0.15s;
  }
  .notch.off {
    opacity: 0;
  }
  .kind {
    margin: 0;
    display: flex;
    align-items: center;
    gap: 6px;
    min-width: 0;
    font-size: 0.82rem;
    font-weight: 700;
    color: var(--u);
  }
  .kind.locked {
    color: var(--muted);
  }
  .kind :global(svg),
  .kind-glyph {
    flex: none;
  }
  .kind-glyph {
    font-family: var(--font-zh);
    font-size: 1rem;
    line-height: 1;
  }
  .card h2 {
    margin: 0;
    font-size: min(1.12rem, 22px);
    font-weight: 800;
    letter-spacing: -0.01em;
  }
  /* Lernziel und Umfang: zusammen immer so hoch wie drei Zeilen Text und die Zeile der Teile, damit die Rolle beim
     Wählen nicht springt. Der Umfang folgt gleich auf den Text, der freie Rest bleibt darunter, nicht dazwischen. */
  .about {
    display: flex;
    flex-direction: column;
    gap: 7px;
    min-height: calc(3 * 1.4 * 0.9rem + 7px + 2 * 1.45 * 0.875rem);
  }
  /* höchstens drei Zeilen (auf niedrigen Bildschirmen weniger) */
  .text {
    margin: 0;
    font-size: 0.9rem;
    line-height: 1.4;
    color: var(--muted);
    max-height: 4.2em;
    display: -webkit-box;
    -webkit-box-orient: vertical;
    -webkit-line-clamp: 3;
    line-clamp: 3;
    overflow: hidden;
  }
  /* die Wörter eines Zeichen-Knotens: genau so hoch wie der Text anderer Stationen (3 × 1,4 × 0,9rem), damit das
     Fenster beim Wechsel der Station nicht springt und die Rolle ihre Größe behält */
  .write-words {
    height: 3.78rem;
    font-size: 1.45rem;
    line-height: 1.25;
    color: var(--ink);
    display: block;
  }
  .write-words .gap {
    display: inline-block;
    width: 0.6em;
  }
  /* Teile und Umfang: immer zwei Zeilen hoch (bricht der Umfang um, wird das Fenster nicht höher), damit die Rolle beim
     Wechsel der Station nicht springt; eine dritte Zeile fällt weg */
  .parts {
    display: flex;
    align-items: center;
    gap: 10px;
    height: calc(2 * 1.45 * 0.875rem);
  }
  .facts {
    line-height: 1.45;
    max-height: 2.9em;
    overflow: hidden;
  }
  .parts.none {
    visibility: hidden;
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
  .card .btn {
    margin-top: 2px;
  }
  .two {
    display: flex;
    gap: 10px;
  }
  .two > .btn {
    flex: 1 1 0;
    min-width: 0;
    padding: 0 10px;
  }
  .due-btn {
    background: transparent;
    border: 1.5px solid var(--u);
    color: var(--u);
  }
  /* gesperrt: grauer Knopf mit Schloss; antippen: kurz rot, das Schloss wackelt */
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
  /* wenig Höhe (kleines Handy, große Schrift, Tablet quer): das Fenster wird knapper, die Rolle bleibt groß genug */
  @container learn (max-height: 36em) {
    /* niedrige Rolle: Schild kleiner und ganz oben, damit Siegel und Stationen frei bleiben */
    .locktag {
      top: calc(16px + 7px + 22px);
      padding: 6px 13px 6px 10px;
      font-size: min(0.9rem, 15px);
    }
    .text {
      max-height: 2.8em;
      -webkit-line-clamp: 2;
      line-clamp: 2;
    }
    .about {
      gap: 6px;
      min-height: calc(2 * 1.4 * 0.9rem + 6px + 2 * 1.45 * 0.875rem);
    }
    .write-words {
      height: 2.52rem;
      font-size: 1.3rem;
    }
    .card {
      margin-top: 10px;
      padding: 12px 14px 14px;
      gap: 6px;
    }
  }
  @container learn (max-height: 29em) {
    .text {
      max-height: 1.4em;
      -webkit-line-clamp: 1;
      line-clamp: 1;
    }
    .about {
      min-height: calc(1.4 * 0.9rem);
    }
    .write-words {
      height: 1.26rem;
      font-size: 1rem;
    }
    .parts {
      display: none;
    }
    .card .btn {
      min-height: 46px;
    }
    .wrap {
      min-height: 170px;
    }
  }

  /* Momo im Tropfen „Zurück zu Momo“ (EdgeDrop) */
  .chip-momo {
    display: inline-flex;
    margin: 0 4px 0 2px;
    flex: none;
  }

  /* Fenster: Hauptteil und Seite; untereinander (Handy, Tablet hochkant) wirken die Hüllen nicht */
  .c-main,
  .c-side {
    display: contents;
  }
  .part-list {
    display: none;
  }

  /* ---------- Querformat (pathMode in lib/path/roll.ts) ---------- */
  /* breit und hoch genug (iPad quer, PC): Die Rolle läuft über die ganze Breite neben der Navigation. Ihr Kopf steht
     links in einer Linie mit der Kopfzeile darüber (--head-col, app.css), Pfeile, Titel und Stand dicht beieinander statt
     über die Breite verteilt; ein Strich trennt den Stand ab. Das Fenster geht unter der Rolle über dieselbe Breite wie die
     Kopfzeile (Rolle und Fenster wirken wie ein Block) und wird zweispaltig: links Art, Titel, Lernziel, rechts die Teile
     und der Knopf */
  .learn.wide {
    max-width: none;
  }
  .learn.wide .rhead {
    width: 100%;
    max-width: var(--head-col);
    margin-inline: auto;
    padding-inline: calc(4px + var(--head-pad));
  }
  .learn.wide .rtitle {
    flex: 0 1 auto;
  }
  /* feste Breiten für Titel und Stand, damit der Pfeil zur nächsten Rolle beim Durchklicken immer an derselben Stelle
     steht: 16em fasst den längsten Rollentitel in einer Zeile (längere brechen um), 10.5em den Stand mit bis zu 16 Punkten */
  .learn.wide .rtext {
    flex: 0 1 auto;
    width: 16em;
  }
  .learn.wide .rcount {
    min-width: 10.5em;
    align-items: flex-start;
    margin-left: 18px;
    padding-left: 20px;
    border-left: 1px solid var(--line);
  }
  .learn.wide .wrap {
    max-height: min(560px, 58vh);
  }
  .learn.wide .card {
    width: auto;
    max-width: none;
    margin-inline: calc(4px + var(--head-pad));
    display: grid;
    grid-template-columns: minmax(0, 1fr) minmax(0, 340px);
    column-gap: 28px;
    padding: 16px 20px 18px;
  }
  .learn.wide .c-main,
  .learn.wide .c-side {
    display: flex;
    flex-direction: column;
    gap: 7px;
    min-width: 0;
  }
  .learn.wide .c-side {
    justify-content: flex-end;
  }
  /* so hoch wie die Lektion mit den meisten Teilen (maxParts), damit die Rolle beim Wechsel der Station stillsteht */
  .learn.wide .part-list {
    display: flex;
    flex-direction: column;
    gap: 2px;
    min-height: calc(var(--rows, 1) * 1.7 * 0.85rem + (var(--rows, 1) - 1) * 2px);
    margin: 0 0 6px;
    padding: 0;
    list-style: none;
  }
  .learn.wide .parts .segments {
    display: none;
  }
  .part-list li {
    display: flex;
    align-items: center;
    gap: 8px;
    min-width: 0;
    height: 1.7em;
    font-size: 0.85rem;
    color: var(--muted);
  }
  .pl-mark {
    flex: none;
    width: 20px;
    height: 20px;
    border-radius: 50%;
    display: grid;
    place-items: center;
    border: 1.5px solid var(--line);
    font-size: 0.7rem;
    font-weight: 750;
  }
  .part-list li.done .pl-mark {
    background: var(--u);
    border-color: var(--u);
    color: var(--unit-ink);
  }
  .part-list li.next {
    color: var(--ink);
    font-weight: 650;
  }
  .part-list li.next .pl-mark {
    border-color: var(--u);
    color: var(--u);
  }
  .pl-name {
    flex: none;
    font-weight: 650;
  }
  .pl-none {
    min-width: 0;
    font-size: 0.8rem;
  }
  .pl-words {
    min-width: 0;
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
    font-family: var(--font-zh);
    font-size: 1rem;
  }
  /* quer mit wenig Höhe (Handy quer, flache Fenster): Das Fenster bleibt unter der Rolle, wird aber knapp: links Art,
     Titel und Teile, rechts der Knopf; Lernziel und Teile-Liste stehen im Fenster erst bei mehr Höhe */
  @media (max-height: 520px) {
    .learn.wide .wrap {
      max-height: 46vh;
    }
    .learn.wide .card {
      grid-template-columns: minmax(0, 1fr) minmax(0, 300px);
      align-items: center;
      padding: 10px 16px 12px;
    }
    .learn.wide .c-main {
      gap: 3px;
    }
    .learn.wide .c-main .text,
    .learn.wide .part-list {
      display: none;
    }
    .learn.wide .about {
      min-height: 0;
    }
    .learn.wide .parts .segments {
      display: flex;
    }
    .learn.wide .c-side {
      justify-content: center;
    }
  }
  /* ganz flach (kleine Android-Handys quer, 360 px hoch): die Rolle darf etwas niedriger werden, damit das Fenster passt */
  @media (max-height: 380px) {
    .learn.wide .wrap {
      min-height: 160px;
    }
  }

  /* ---------- Alle Rollen ---------- */
  .shelf-sub {
    margin: -4px 0 12px;
    font-weight: 600;
  }
  /* Umschalter Teil 1 / Teil 2 */
  .part-switch {
    margin: 0 0 12px;
  }
  .part-switch button {
    display: flex;
    flex-direction: column;
    align-items: center;
    gap: 1px;
  }
  .part-range {
    font-size: 0.75rem;
    font-weight: 500;
    color: var(--muted);
  }
  .rlist {
    display: flex;
    flex-direction: column;
    gap: 4px;
    margin: 0 -8px;
    --paper: #fbf6ea;
    --paper-edge: #e3d5ba;
    --far: #e3dccd;
    --far-ink: #d6ccb8;
    --ground: #cfc4ae;
    --mid-low: #eee7d8;
    --roof: #a89c87;
    --motif: #cfc4ae;
    --tree: #6a6256;
    --blossom: #d98a9a;
    --glow: #d9a441;
  }
  @media (prefers-color-scheme: dark) {
    :global(:root:not([data-theme='light'])) .rlist {
      --paper: #2a2620;
      --paper-edge: #4a4034;
      --far: #3a342c;
      --far-ink: #4a4237;
      --ground: #4a4136;
      --mid-low: #2e2a24;
      --roof: #6a6155;
      --motif: #5a5246;
      --tree: #a39a8b;
      --blossom: #c97f8f;
    --glow: #c99a4e;
      --glow: #c99a4e;
    }
  }
  :global(:root[data-theme='dark']) .rlist {
    --paper: #2a2620;
    --paper-edge: #4a4034;
    --far: #3a342c;
    --far-ink: #4a4237;
    --ground: #4a4136;
    --mid-low: #2e2a24;
    --roof: #6a6155;
    --motif: #5a5246;
    --tree: #a39a8b;
    --blossom: #c97f8f;
    --glow: #c99a4e;
  }
  .row {
    display: flex;
    align-items: center;
    gap: 14px;
    width: 100%;
    min-height: 64px;
    padding: 8px;
    border: 0;
    border-radius: 14px;
    background: none;
    color: inherit;
    font: inherit;
    text-align: left;
    cursor: pointer;
    -webkit-tap-highlight-color: transparent;
  }
  .row.here {
    background: var(--surface-2);
  }
  .row:global(.pressed) {
    background: var(--press-tint);
  }
  .row:focus-visible {
    outline: 2px solid var(--accent);
    outline-offset: 1px;
  }
  /* das kleine Bild der Rolle: immer gleich groß, damit die Titel daneben eine Linie bilden */
  .art {
    flex: none;
    position: relative;
    width: 112px;
    height: 48px;
    display: flex;
    align-items: center;
  }
  .sheet {
    position: relative;
    flex: none;
    height: 44px;
    width: 100%;
    overflow: hidden;
    background: var(--paper);
    border-block: 3px solid var(--paper-edge);
    border-radius: 2px;
  }
  .sheet svg {
    position: absolute;
    inset: 0;
    width: 100%;
    height: 100%;
  }
  .mini-far {
    fill: var(--far);
    fill: color-mix(in srgb, var(--u) 14%, var(--far-ink));
  }
  .mini-ground,
  .mini-water {
    fill: var(--ground);
  }
  .mini-water {
    fill: color-mix(in srgb, var(--u) 8%, var(--mid-low));
  }
  .mini-arch,
  .mini-roof {
    fill: var(--roof);
    opacity: 0.7;
  }
  .mini-wall {
    fill: var(--paper);
    stroke: var(--motif);
    stroke-width: 0.8;
  }
  .mini-accent,
  .mini-sun {
    fill: var(--seal);
    opacity: 0.75;
  }
  .mini-blossom {
    fill: var(--blossom);
  }
  .mini-snow {
    fill: var(--paper);
  }
  .mini-inkfill,
  .mini-star {
    fill: var(--tree);
    opacity: 0.55;
  }
  .mini-mist {
    fill: var(--paper);
    opacity: 0.6;
  }
  .mini-glow {
    fill: var(--glow);
  }
  .mini-halo {
    fill: var(--glow);
    opacity: 0.3;
  }
  .mini-spark,
  .mini-spark-red {
    fill: none;
    stroke: var(--glow);
    stroke-width: 0.8;
    stroke-linecap: round;
  }
  .mini-spark-red {
    stroke: var(--seal);
  }
  .mini-moon {
    fill: var(--tree);
    opacity: 0.6;
  }
  .mini-ink {
    fill: none;
    stroke: var(--tree);
    stroke-width: 1;
    stroke-linecap: round;
    opacity: 0.6;
  }
  .row-seal {
    position: absolute;
    right: 6px;
    top: 6px;
    width: 26px;
    height: 26px;
  }
  .row-rod {
    flex: none;
    width: 7px;
    height: 50px;
    border-radius: 3px;
    background: linear-gradient(90deg, #3e2414, #8a5a35 45%, #4a2a16);
  }
  .row-rest {
    position: relative;
    flex: 1;
    align-self: center;
    height: 36px;
    margin-left: 4px;
    overflow: hidden;
    border-radius: 2px;
    opacity: 0.28;
    filter: grayscale(0.6);
  }
  .row-rest svg {
    position: absolute;
    inset: 0;
    width: 100%;
    height: 100%;
  }
  .cyl {
    flex: 1;
    display: flex;
    align-items: center;
    opacity: 0.8;
  }
  .cap-l,
  .cap-r {
    flex: none;
    width: 6px;
    height: 40px;
    border-radius: 2px;
    background: #4a3a2c;
  }
  .silk {
    flex: 1;
    min-width: 0;
    height: 28px;
    border-radius: 3px;
    display: flex;
    align-items: center;
    justify-content: center;
    background-color: var(--u);
    background-image: linear-gradient(180deg, rgb(255 255 255 / 0.36), rgb(255 255 255 / 0) 40%, rgb(0 0 0 / 0.2));
  }
  .slip {
    min-width: 28px;
    height: 22px;
    padding: 0 6px;
    border-radius: 2px;
    display: grid;
    place-items: center;
    background: var(--paper);
    color: var(--u);
    font-family: var(--font-zh);
    font-size: 15px;
    line-height: 1;
  }
  .row-text {
    flex: 1;
    min-width: 0;
    display: flex;
    flex-direction: column;
    gap: 2px;
  }
  .row-title {
    font-size: 0.92rem;
    font-weight: 750;
    line-height: 1.25;
    overflow-wrap: break-word;
    hyphens: auto;
  }
  .row-sub {
    font-size: 0.8rem;
    font-weight: 600;
    line-height: 1.3;
    color: var(--muted);
  }
  .row-sub b {
    color: var(--u);
    font-weight: 750;
  }
  .row.closed .row-title {
    color: var(--muted);
  }
  /* lässt sich meistern: darunter klein „Meistern“, unter dem Titel, nicht als eigene Zeile der Liste */
  .row-wrap {
    position: relative;
  }
  .row-wrap.offer .row {
    padding-bottom: calc(8px + 2.1rem);
    align-items: flex-start;
  }
  .master-chip {
    position: absolute;
    left: calc(8px + 112px + 14px);
    bottom: 8px;
    display: inline-flex;
    align-items: center;
    gap: 6px;
    min-height: 1.85rem;
    padding: 0 12px 0 10px;
    border: 1px solid var(--line);
    border-radius: 999px;
    background: var(--surface);
    color: var(--u);
    font: inherit;
    font-size: 0.8rem;
    font-weight: 700;
    cursor: pointer;
    -webkit-tap-highlight-color: transparent;
  }
  .master-chip:global(.pressed) {
    background: var(--press-tint);
  }
  .master-chip:focus-visible {
    outline: 2px solid var(--accent);
    outline-offset: 1px;
  }
  /* gemeistert: das kleine Bild leicht farbig (Blau-Grün wie die Rolle, etwas blasser) */
  .row.mastered {
    --far: #d3e4ee;
    --far-ink: #9fc0d9;
    --ground: #bcd3a9;
    --mid-low: #e2eee6;
    --roof: #b78f5a;
    --motif: #a7c5b4;
    --tree: #48685a;
  }
  @media (prefers-color-scheme: dark) {
    :global(:root:not([data-theme='light'])) .row.mastered {
      --far: #2a3c48;
      --far-ink: #36566d;
      --ground: #34462f;
      --mid-low: #24302a;
      --roof: #8d6c3d;
      --motif: #42604f;
      --tree: #9cc1ab;
    }
  }
  :global(:root[data-theme='dark']) .row.mastered {
    --far: #2a3c48;
    --far-ink: #36566d;
    --ground: #34462f;
    --mid-low: #24302a;
    --roof: #8d6c3d;
    --motif: #42604f;
    --tree: #9cc1ab;
  }
  .row.mastered .mini-water {
    fill: color-mix(in srgb, #6fa7c4 30%, var(--mid-low));
  }
  .shelf-note {
    margin: 14px 0 0;
    text-align: center;
  }
  /* Querformat (iPad quer, PC; gleiche Bedingung wie Popup wide): Raster aus 4 × 2 Kacheln, oben die Rolle als Bild */
  @media (min-width: 900px) and (min-height: 500px) and (orientation: landscape) {
    .rlist {
      display: grid;
      grid-template-columns: repeat(4, minmax(0, 1fr));
      gap: 10px;
      margin: 0;
    }
    /* Kacheln einer Reihe gleich hoch; „Meistern“ unten links in der Kachel statt neben dem Bild wie in der Liste */
    .row-wrap {
      display: flex;
    }
    .row-wrap .row {
      flex: 1;
      justify-content: flex-start;
    }
    .row-wrap.offer .row {
      align-items: stretch;
      padding-bottom: calc(12px + 2.2rem);
    }
    .master-chip {
      left: 12px;
      bottom: 12px;
    }
    .row {
      flex-direction: column;
      align-items: stretch;
      gap: 10px;
      padding: 12px;
      border: 1px solid var(--line);
      background: var(--surface);
    }
    .row.here {
      border-color: var(--u);
      box-shadow: inset 0 0 0 1px var(--u);
      background: var(--surface);
    }
    .art {
      width: 100%;
      height: 76px;
    }
    .sheet {
      height: 72px;
    }
    .row-rod {
      height: 78px;
    }
    .row-rest {
      height: 58px;
    }
    .cap-l,
    .cap-r {
      height: 62px;
    }
    .silk {
      height: 44px;
    }
    .row-seal {
      width: 30px;
      height: 30px;
    }
  }

  /* ---------- Tagesserie, XP ---------- */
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

  /* ---------- Springen, Übersicht der Einheit ---------- */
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
    .nd:hover .dot {
      transform: scale(1.05);
    }
    .rtitle:hover,
    .roll-nav:not(:disabled):hover {
      background: var(--surface-2);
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
</style>

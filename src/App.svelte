<script lang="ts">
  import { onMount, untrack } from 'svelte'
  import TabBar from './components/TabBar.svelte'
  import Icon from './components/Icon.svelte'
  import Logo from './components/Logo.svelte'
  import MomoLayer from './components/momo/MomoLayer.svelte'
  import ToneTip from './components/ToneTip.svelte'
  import { audio, audioUrls } from './lib/audio/audio.svelte'
  import { introducedSentencesOf, newWordsOf } from './lib/content'
  import { course, retryCourse } from './lib/course.svelte'
  import { edgeBounce } from './lib/edge-bounce'
  import { scheduleWarmUp } from './lib/offline.svelte'
  import { routeTarget, targetLocked } from './lib/path/access'
  import { canMaster } from './lib/path/mastery'
  import { unitStart } from './lib/path/placement'
  import { nextLesson, stepStates, unitsDone } from './lib/progress'
  import { doneLessons, progress } from './lib/progress.svelte'
  import { dismissMomo, momo } from './lib/momo/momo.svelte'
  import { applyUpdate, pwa } from './lib/pwa.svelte'
  import { go, route } from './lib/router.svelte'
  import { app, initApp } from './lib/state.svelte'
  import { dbState } from './lib/db-state.svelte'
  import { SNAPPY, enter, leave } from './lib/motion'
  import { swipeAway } from './lib/swipe-away'
  import { initZeichen } from './lib/zeichen/state.svelte'
  import { initSync } from './lib/sync/auto.svelte'
  import { ScrollMemory, restoreScroll } from './lib/scroll-memory'
  import { isFocus, pageMoving } from './lib/page-motion'
  import Aussprache from './views/Aussprache.svelte'
  import ClipExample from './views/clips/ClipExample.svelte'
  import ClipsHome from './views/clips/ClipsHome.svelte'
  import Exam from './views/Exam.svelte'
  import GrammarList from './views/GrammarList.svelte'
  import Kultur from './views/Kultur.svelte'
  import Lesson from './views/Lesson.svelte'
  import Licenses from './views/Licenses.svelte'
  import Locked from './views/Locked.svelte'
  import Path from './views/Path.svelte'
  import PinyinArea from './views/pinyin/PinyinArea.svelte'
  import PinyinStage from './views/pinyin/PinyinStage.svelte'
  import PracticeHub from './views/PracticeHub.svelte'
  import Settings from './views/Settings.svelte'
  import BackupSync from './views/BackupSync.svelte'
  import SpeakTrial from './views/SpeakTrial.svelte'
  import Storage from './views/Storage.svelte'
  import Story from './views/Story.svelte'
  import Syllabus from './views/Syllabus.svelte'
  import TonePractice from './views/TonePractice.svelte'
  import ToneArea from './views/tones/ToneArea.svelte'
  import ToneStage from './views/tones/ToneStage.svelte'

  let error = $state('')
  /** Merker, dass nach einem Ladefehler schon einmal von selbst neu geladen wurde (gilt bis zum nächsten guten Start) */
  const RELOADED = 'momozi-reloaded'
  /** Meldung des Browsers, wenn ein Teil der App nicht geladen wurde (Chrome, Safari, Firefox) */
  const loadFailed = (m: string) => /dynamically imported module|Importing a module script failed|error loading dynamically/i.test(m)

  /** Größe der Seite beobachten (auch wenn Teile nachladen, etwa „Zeichen üben“) */
  function observeFit(el: HTMLElement) {
    const ro = new ResizeObserver(checkFit)
    ro.observe(el)
    return () => ro.disconnect()
  }

  /** passt die Seite auf den Bildschirm (höchstens 1 px darüber, Rundung)? Dann scrollt das Dokument nicht */
  function checkFit() {
    const root = document.documentElement
    root.classList.toggle('fits', root.scrollHeight - window.innerHeight <= 1)
  }

  // Startbild aus index.html (#boot): blendet aus, sobald die App steht, und gleich, wenn es etwas zu lesen gibt
  // (Fehler, Datenbank wartet auf ein anderes Fenster)
  $effect(() => {
    if (!app.ready && !error && dbState.wait !== 'blocked') return
    const boot = document.getElementById('boot')
    if (!boot) return
    boot.classList.add('gone')
    setTimeout(() => boot.remove(), 360)
  })

  // „Zeichen üben“ im Hintergrund vorladen, sobald die App ruht (nicht während eines Übergangs), damit der Bereich
  // ohne „Lädt …“ aufgeht
  $effect(() => {
    if (!app.ready) return
    const idle = (f: () => void) => ('requestIdleCallback' in window ? requestIdleCallback(f, { timeout: 4000 }) : setTimeout(f, 1500))
    const t = setTimeout(function later() {
      if (pageMoving()) return void setTimeout(later, 500)
      idle(() => void initZeichen().catch(() => {}))
    }, 1500)
    return () => clearTimeout(t)
  })

  onMount(() => {
    initApp()
      .then(() => sessionStorage.removeItem(RELOADED))
      // automatischer Abgleich mit dem zweiten Gerät (lib/sync/auto.svelte.ts), erst wenn der Lernstand geladen ist
      .then(() => initSync().catch((e) => console.warn('Abgleich', e)))
      .catch((e) => {
        const message = e instanceof Error ? e.message : String(e)
        // Teil der App nicht geladen (Netz hakte, Update halb da): einmal von selbst neu laden, dann erst die Meldung
        if (loadFailed(message) && !sessionStorage.getItem(RELOADED)) {
          sessionStorage.setItem(RELOADED, '1')
          location.reload()
          return
        }
        error = message
      })
    // Tastenkürzel-Hinweise (kbd.key in app.css) auch auf Geräten zeigen, die sich nicht als Maus melden, sobald
    // wirklich eine Taste gedrückt wird (iPad mit Tastatur); eine Berührung blendet sie wieder aus
    const root = document.documentElement
    const onKey = (e: KeyboardEvent) => {
      if (e.metaKey || e.ctrlKey || e.altKey) return
      if (e.target instanceof HTMLElement && e.target.closest('input, textarea, [contenteditable]')) return
      root.classList.add('keys-used')
    }
    const onPointer = (e: PointerEvent) => {
      if (e.pointerType === 'touch') root.classList.remove('keys-used')
    }
    window.addEventListener('keydown', onKey, true)
    window.addEventListener('pointerdown', onPointer, true)
    // Seiten, deren Inhalt auf den Bildschirm passt (Üben, Zeichen …), lassen sich nicht verschieben wie eine Webseite
    // (html.fits in app.css); wird der Inhalt länger (große Schrift, aufgeklappte Liste), scrollt sie wieder
    window.addEventListener('resize', checkFit)
    // Lage der Seite fürs Zurückkommen (scroll-memory.ts); gemessen beim Scrollen, weil beim Seitenwechsel die alte
    // Seite schon fort ist
    // gescrollt: Kopfzeilen werden durchscheinend mit feiner Linie (app.css, „Kopfzeilen“)
    const onScroll = () => {
      lastY = window.scrollY
      root.toggleAttribute('data-scrolled', lastY > 2)
    }
    window.addEventListener('scroll', onScroll, { passive: true })
    return () => {
      window.removeEventListener('scroll', onScroll)
      window.removeEventListener('keydown', onKey, true)
      window.removeEventListener('pointerdown', onPointer, true)
      window.removeEventListener('resize', checkFit)
    }
  })

  const viewKey = $derived(route.path + '?' + route.query.toString())
  const narrow = $derived(['/einstellungen', '/sync', '/speicher', '/lizenzen', '/lehrplan', '/sprechen'].includes(route.path))
  /**
   * Lektion, Training, Wiederholung, Runde zu einer Grammatikregel, Einstufungstest, Meisterprüfung, Abschlusstest, Geschichte,
   * Gespräch, Hörübung Töne, eine Etappe unter „Töne“ oder „Pinyin üben“, unter „Zeichen üben“ Übungsrunde (auch die eines
   * Zeichen-Knotens im Pfad) und freies Zeichnen, ein Clip mit echten Sprechern, die Erklärkarte des Knotens
   * „Aussprache“: Vollbild ohne Tab-Leiste (Liste in lib/page-motion.ts, dort kommen sie auch von unten herein)
   */
  const focus = $derived(isFocus(route.path))
  /**
   * Gesperrter Schritt des Lernpfads, über seine Adresse geöffnet (lib/path/access.ts): Hinweis statt der Seite. Zählt
   * beim Öffnen; was währenddessen frei wird (die Lektion geschafft), ändert an der offenen Seite nichts.
   */
  const locked = $derived.by(() => {
    const target = routeTarget(route.path, route.query)
    const data = course.data
    if (!target || !data || !app.ready) return null
    return untrack(() => {
      const done = doneLessons()
      const unlockAll = app.settings.unlockAll
      const states = stepStates(data.steps, done, unlockAll, unitStart(data.steps, progress.jump))
      const sealed = unitsDone(data.steps, done)
      return targetLocked(target, data.steps, states, (u) => canMaster(u, sealed, unlockAll)) ? target : null
    })
  })
  const zeichenArea = $derived(route.path === '/zeichen' || route.path.startsWith('/zeichen/'))
  /** „Zeichen üben“ (mit Hanzi Writer und FSRS) erst beim ersten Öffnen laden, damit der Start nicht darauf wartet */
  let zeichenModule: Promise<typeof import('./views/zeichen/ZeichenArea.svelte')> | null = null
  function loadZeichen() {
    zeichenModule ??= import('./views/zeichen/ZeichenArea.svelte').catch((e) => {
      zeichenModule = null
      throw e
    })
    return zeichenModule
  }

  // frühere Adressen: #/schreiben (Kachel „Zeichen üben“, bevor der Bereich kam) und der Tab „Wörter“ (die Suche gehört
  // jetzt zu „Zeichen üben“)
  $effect(() => {
    if (route.path === '/schreiben') go('/zeichen', { replace: true })
    else if (route.path === '/woerter') go('/zeichen/woerter', { replace: true })
  })

  /** Scrollposition je Seite: zurück und beim Reiterwechsel wieder dort, wo man war; neu geöffnet oben */
  const scrolls = new ScrollMemory()
  let shownKey = ''
  let lastY = 0

  $effect(() => {
    const key = viewKey
    untrack(() => {
      if (shownKey) scrolls.leave(shownKey, lastY)
      shownKey = key
      const y = scrolls.arrive(key, route.nav)
      window.scrollTo(0, 0)
      lastY = 0
      // neue Seite: erst wieder scrollen lassen, dann nachmessen, sobald sie steht
      document.documentElement.classList.remove('fits')
      if (y > 0) restoreScroll(y)
      else requestAnimationFrame(() => requestAnimationFrame(checkFit))
      // Momos Hinweis gehört zur Seite, auf der er kam
      dismissMomo()
    })
  })

  // Offline-Vorrat: Aussprache der aktuellen und der nächsten Lektion vorladen (nach Start und nach jeder Lektion,
  // auch nach dem Wechsel der Stimme, sobald ihre Aufnahmen bekannt sind)
  $effect(() => {
    if (!app.ready || !audio.ready) return
    void progress.lessons
    void audio.stamp
    const data = course.data
    if (!data) return
    // nach einem Sprung ab der Einheit, zu der man gesprungen ist
    const i = nextLesson(data.path, doneLessons(), Math.max(0, unitStart(data.path, progress.jump)))
    const next = data.path.slice(i, i + 2)
    scheduleWarmUp(() =>
      audioUrls(
        next.flatMap(newWordsOf),
        // mit den Abwandlungen, die in den Teilen je einmal drankommen
        next.flatMap((l) => [...introducedSentencesOf(l), ...(l.variants ?? [])]).flatMap((id) => data.sentences.get(id) ?? []),
      ),
    )
  })
</script>

{#if error}
  <div class="page">
    <h1>Hoppla</h1>
    {#if loadFailed(error)}
      <p>Die Verbindung hat kurz gehakt, deshalb fehlt ein Teil der App.</p>
    {:else}
      <p>Die App konnte nicht starten.</p>
    {/if}
    <button class="btn" onclick={() => location.reload()}>Nochmal versuchen</button>
    <p class="error-detail">{error}</p>
  </div>
{:else if !app.ready}
  <div class="splash" role="status" aria-label="Lädt">
    <Logo size={88} />
    {#if dbState.wait === 'blocked'}
      <!-- die neue Datenbank wartet auf ein Fenster mit älterer App (lib/db.ts) -->
      <p class="splash-note">Momozì 2 ist noch in einem anderen Fenster offen. Schließe es, dann geht es hier weiter.</p>
    {/if}
  </div>
{:else}
  <div class="shell" class:nav={!focus} class:narrow {@attach observeFit} {@attach edgeBounce}>
    {#key viewKey}
      {#if !course.complete && route.path !== '/'}
        <!-- Die großen Dateien späterer Stufen laden noch (lib/course.svelte.ts): Nur der Lernpfad kommt ohne sie aus -->
        <div class="splash" role="status" aria-label="Lädt">
          {#if course.failed}
            <p class="splash-note">Ein Teil der Lerninhalte konnte nicht laden. Besteht eine Internetverbindung?</p>
            <button class="btn" onclick={() => void retryCourse(app.wordLists)}>Nochmal versuchen</button>
          {:else}
            <Logo size={64} />
          {/if}
        </div>
      {:else if locked}
        <Locked target={locked} />
      {:else if route.path === '/toene-ueben'}
        <TonePractice />
      {:else if route.path === '/toene/etappe'}
        <ToneStage />
      {:else if route.path === '/pinyin/etappe'}
        <PinyinStage />
      {:else if route.path === '/geschichte' || route.path === '/gespraech' || route.path === '/podcast'}
        <Story />
      {:else if route.path === '/pruefung'}
        <Exam />
      {:else if route.path === '/clips/beispiel'}
        <ClipExample />
      {:else if route.path === '/aussprache'}
        <Aussprache />
      {:else if zeichenArea}
        {#await loadZeichen() then m}
          <m.default />
        {:catch}
          <div class="page stack">
            <p>„Zeichen üben“ konnte nicht laden. Besteht eine Internetverbindung?</p>
            <button class="btn" onclick={() => location.reload()}>Neu laden</button>
          </div>
        {/await}
      {:else if focus}
        <Lesson />
      {:else if route.path === '/ueben'}
        <PracticeHub />
      {:else if route.path === '/grammatik'}
        <!-- Unterseite von „Üben“: Grammatik nachlesen und üben -->
        <GrammarList />
      {:else if route.path === '/kultur'}
        <!-- Unterseite von „Üben“: Umgangsformen und Bräuche zum Nachlesen -->
        <Kultur />
      {:else if route.path === '/toene' || route.path === '/toene/uebersicht'}
        <!-- Unterseite von „Üben“ -->
        <ToneArea />
      {:else if route.path === '/pinyin' || route.path === '/pinyin/tabelle'}
        <PinyinArea />
      {:else if route.path === '/clips'}
        <!-- echtes Material: Clips mit echten Sprechern (Gerüst, lib/clips.ts) -->
        <ClipsHome />
      {:else if route.path === '/einstellungen'}
        <Settings />
      {:else if route.path === '/sync'}
        <BackupSync />
      {:else if route.path === '/speicher'}
        <Storage />
      {:else if route.path === '/lizenzen'}
        <Licenses />
      {:else if route.path === '/lehrplan'}
        <Syllabus />
      {:else if route.path === '/sprechen'}
        <SpeakTrial />
      {:else}
        <Path />
      {/if}
    {/key}
    {#if !focus}<TabBar previews={{ '/ueben': PracticeHub, '/einstellungen': Settings }} />{/if}
    {#if momo.open}<MomoLayer />{/if}
    <ToneTip />
    {#if dbState.wait === 'outdated'}
      <!-- ein anderes Fenster hat eine neuere App geöffnet; dieses hat seine Datenbank dafür geschlossen (lib/db.ts) -->
      <div class="update" role="alert" in:enter={{ y: -80, spring: SNAPPY }} out:leave={{ y: -60 }}>
        <span class="grow">In einem anderen Fenster läuft eine neuere Version. Lade neu, damit dein Lernstand gespeichert wird.</span>
        <button class="btn small primary" onclick={() => location.reload()}>Neu laden</button>
      </div>
    {:else if pwa.needRefresh}
      <!-- fährt federnd ein; wegwischen (nach oben oder zur Seite) heißt „Später“ -->
      <div
        class="update swipeable"
        role="status"
        in:enter={{ y: -80, spring: SNAPPY }}
        out:leave={{ y: -60 }}
        {@attach swipeAway(() => (pwa.needRefresh = false))}
      >
        <span class="grow">Neue Version verfügbar</span>
        <button class="btn small primary" onclick={applyUpdate}>Aktualisieren</button>
        <button class="icon-btn" aria-label="Später" onclick={() => (pwa.needRefresh = false)}><Icon name="close" size={18} /></button>
      </div>
    {/if}
  </div>
{/if}

<style>
  .error-detail {
    margin-top: 1.5rem;
    font-size: 0.75rem;
    color: var(--muted);
    overflow-wrap: anywhere;
  }
  .update {
    position: fixed;
    z-index: 20;
    left: calc(var(--nav-w) + 12px);
    right: 12px;
    top: calc(var(--safe-top) + 8px);
    max-width: 536px;
    margin: 0 auto;
    display: flex;
    align-items: center;
    gap: 8px;
    padding: 6px 6px 6px 16px;
    border-radius: var(--radius);
    background: var(--surface);
    border: 1px solid var(--line);
    box-shadow: var(--shadow-float);
    font-weight: 600;
  }
  .swipeable {
    touch-action: none;
    cursor: grab;
  }
  .grow {
    flex: 1;
  }
  .splash {
    min-height: 100dvh;
    display: flex;
    flex-direction: column;
    gap: 20px;
    align-items: center;
    justify-content: center;
  }
  .splash-note {
    max-width: 300px;
    margin: 0;
    padding: 0 16px;
    text-align: center;
    color: var(--muted);
  }
</style>

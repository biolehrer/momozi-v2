<script lang="ts">
  // Optionen, nach Themen gegliedert: je Abschnitt eine Liste, deren Zeilen durch Linien getrennt sind, Erklärungen
  // klein darunter. Reihenfolge: was man beim Lernen am häufigsten umstellt, zuerst. Pinyin-Stufe, „Töne farbig“ und
  // Stimme stehen in derselben Reihenfolge wie im Zahnrad der Lektion (components/QuickMenu.svelte), dort knapp, hier
  // mit Erklärung. Schalter, die es nur zum Testen des Prototyps gibt, stehen gesammelt unter „Experimentell“, der
  // Lehrplan unauffällig unter „Über“.
  import { onMount } from 'svelte'
  import Header from '../components/Header.svelte'
  import Icon from '../components/Icon.svelte'
  import Momo from '../components/momo/Momo.svelte'
  import Popup from '../components/Popup.svelte'
  import TextSizeSetting from '../components/TextSizeSetting.svelte'
  import { momo, resetMomo } from '../lib/momo/momo.svelte'
  import { audio, offersVoice, playVoiceSample } from '../lib/audio/audio.svelte'
  import type { WordVoice } from '../lib/audio/audio-voice'
  import type { KeyboardLayout } from '../lib/lesson/ime'
  import { canVibrate } from '../lib/haptics'
  import { measureStorage } from '../lib/offline.svelte'
  import { inPreview } from '../lib/preview'
  import { STRICT_LEVEL, type PinyinMode } from '../lib/pinyin/pinyin-mode'
  import { course } from '../lib/course.svelte'
  import { currentAutoStatus, setPinyinMode } from '../lib/pinyin/pinyin-mode.svelte'
  import { resetProgress } from '../lib/progress.svelte'
  import { serviceWorkerActive } from '../lib/pwa.svelte'
  import { go } from '../lib/router.svelte'
  import { app, saveSettings, setVoice } from '../lib/state.svelte'
  import { formatBytes } from '../lib/storage'
  import { sync } from '../lib/sync/auto.svelte'
  import { sinceText } from '../lib/sync/since'
  import type { Settings, Theme } from '../lib/types'
  import { glide } from '../lib/glide'
  import { disclose } from '../lib/disclose'
  import { BOUNCY, enter } from '../lib/motion'

  /** Stand der App in Ortszeit, etwa „29.11.2026, 11:47“ */
  const built = new Date(__BUILD_TIME__).toLocaleString('de-DE', { dateStyle: 'medium', timeStyle: 'short' })

  /** Vibration gibt es nur, wo der Browser sie kennt (Android); sonst steht der Schalter ausgegraut mit Grund da */
  const vibrates = canVibrate()

  const themes: { id: Theme; label: string }[] = [
    { id: 'auto', label: 'Automatisch' },
    { id: 'light', label: 'Hell' },
    { id: 'dark', label: 'Dunkel' },
  ]

  async function setTheme(t: Theme) {
    app.settings.theme = t
    await saveSettings()
  }

  /** Stimme der Aussprache (lib/audio/audio-voice.ts): nur wählbar, wenn die Audiodatenbank eine Männerstimme anbietet */
  const voices: { id: WordVoice; label: string }[] = [
    { id: 'f', label: 'Frau' },
    { id: 'm', label: 'Mann' },
  ]
  const voiceChoice = $derived(audio.ready && offersVoice('m'))

  /** Stimme wählen und gleich die Hörprobe darin hören, wenn die Aussprache von selbst spielt */
  async function chooseVoice(v: WordVoice) {
    if (app.settings.voice === v) return
    await setVoice(v)
    if (app.settings.autoplay && app.settings.voice === v) void playVoiceSample()
  }

  /**
   * Pinyin-Stufen (lib/pinyin/pinyin-mode.ts) mit Erklärung. Was „Automatisch“ ab HSK 3 anders macht, steht erst da, wenn
   * der Kurs Lektionen ab HSK 3 hat
   */
  const strictAbout = $derived(
    course.data?.path.some((l) => l.level >= STRICT_LEVEL)
      ? ` Ab HSK ${STRICT_LEVEL} greift es strenger, wie in der Prüfung: kein Pinyin über Wörtern aus HSK 1 und 2, über neuen nur, bis du sie in einer späteren Runde einmal richtig hattest. Das gilt dort auch für Grammatik-Erklärungen.`
      : '',
  )
  /** gilt bei jeder Einstellung, steht darum in jedem „Mehr“ */
  const PINYIN_ALWAYS =
    'Neue Wörter und die Lösung nach jeder Antwort zeigen das Pinyin immer, und ein Tipp auf ein Wort zeigt es kurz an. In Lektionen, Geschichten und Gesprächen lässt es sich auch über das Zahnrad oben rechts umstellen.'
  /** je Stufe ein kurzer Satz; die Regeln von „Automatisch“ stehen hinter „Mehr“, damit die Erklärung kurz bleibt */
  const pinyinModes: { id: PinyinMode; label: string; about: string; more?: string }[] = $derived([
    {
      id: 'immer',
      label: 'Immer',
      about: 'Über jedem Wort, überall.',
      more: 'In Übungen, Geschichten, Gesprächen und Grammatik-Erklärungen. ' + PINYIN_ALWAYS,
    },
    {
      id: 'automatisch',
      label: 'Automatisch',
      about: 'Fällt weg, sobald du ein Wort sicher kannst.',
      more:
        'Sicher ist ein Wort, wenn es in mindestens drei Runden richtig war, zuletzt ohne Fehler. Nach einem Fehler ist das Pinyin sofort wieder da. In den ersten drei Lektionen und in Grammatik-Erklärungen steht es überall.' +
        strictAbout +
        ' ' +
        PINYIN_ALWAYS,
    },
    {
      id: 'aus',
      label: 'Aus',
      about: 'Kein Pinyin, außer bei neuen Wörtern.',
      more: 'Nicht in Übungen, Geschichten, Gesprächen und Grammatik-Erklärungen. ' + PINYIN_ALWAYS,
    },
  ])
  const pinyinShown = $derived(pinyinModes.find((m) => m.id === app.settings.pinyin))

  /** Tastatur beim Zeichen tippen */
  const keyboards: { id: KeyboardLayout; label: string }[] = [
    { id: 'qwertz', label: 'QWERTZ' },
    { id: 'qwerty', label: 'QWERTY' },
  ]
  async function chooseKeyboard(k: KeyboardLayout) {
    if (app.settings.keyboard === k) return
    app.settings.keyboard = k
    await saveSettings()
  }

  type Switch = 'strokeIntro' | 'zeichenInPath' | 'toneColors' | 'autoplay' | 'cueSounds' | 'haptics' | 'unlockAll'
  async function toggle(key: Switch, e: Event & { currentTarget: HTMLInputElement }) {
    ;(app.settings as Settings)[key] = e.currentTarget.checked
    await saveSettings()
  }

  /** Momos Hinweise wieder zeigen (alle, an ihren Stellen); vorher kurz nachfragen, damit ein Versehen nichts auslöst */
  let askMomo = $state(false)
  let momoReset = $state(false)
  async function showMomoAgain() {
    await resetMomo()
    askMomo = false
    momoReset = true
  }

  /** belegter Platz für den Eintrag „Speicher verwalten“ (Seite views/Storage.svelte) */
  let used = $state<number | null>(null)
  // (nicht für das Abbild, das die Menüleiste vorab aufbaut: Messen geht durch alle Zwischenspeicher)
  const preview = inPreview()
  onMount(() => {
    if (preview) return
    measureStorage()
      .then((u) => (used = u ? u.audio + u.dict + u.strokes + u.app : null))
      .catch(() => {})
  })

  /** Zeile „Backup & Sync“ und Symbol oben rechts: kurz, wie es um das Synchronisieren steht (lib/sync/auto.svelte.ts) */
  const syncNote = $derived.by(() => {
    if (!sync.available) return 'Lernstand als Datei exportieren und importieren'
    if (!sync.configured) return 'Mit deinen anderen Geräten abgleichen'
    if (sync.status === 'laeuft') return 'Synchronisiert gerade …'
    if (sync.status === 'offline') return 'Ohne Netz, synchronisiert später'
    if (sync.status === 'fehler') return sync.message
    if (sync.lastAt) return `Synchronisiert ${sinceText(sync.lastAt, Date.now())}`
    return 'Synchronisieren ist an'
  })

  /** Lernstand löschen: erst in einem Fenster nachfragen, was verloren geht, dann löschen */
  let confirmReset = $state(false)
  let resetDone = $state(false)
  async function reset() {
    await resetProgress()
    confirmReset = false
    resetDone = true
  }

  /** Abschnitte der Seite (Inhaltsverzeichnis im Querformat); Reihenfolge wie die Überschriften unten (id opt-1 …) */
  const SECTIONS = ['Zeichen und Pinyin', 'Aussprache', 'Rückmeldung', 'Darstellung', 'Daten auf diesem Gerät', 'Experimentell', 'Über']
  /** zum Abschnitt springen, ohne die Adresse zu ändern (die App nutzt den Hash für ihre Seiten) */
  function jump(e: MouseEvent, n: number) {
    e.preventDefault()
    document.getElementById(`opt-${n}`)?.scrollIntoView({ behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth', block: 'start' })
  }
</script>

<!-- als Abbild für die Menüleiste (lib/preview.ts) keinen Titel setzen, sonst bliebe „Optionen“ im Tab stehen -->
<svelte:head>{#if !preview}<title>Optionen – Momozì 2</title>{/if}</svelte:head>

<Header title="Optionen">
  {#snippet actions()}
    <!-- Sync-Symbol: führt zu „Backup & Sync“, dreht sich beim Synchronisieren, Punkt bei einem Fehler -->
    <button class="icon-btn sync-btn" aria-label="Backup & Sync: {syncNote}" title={syncNote} onclick={() => go('/sync')}>
      <span class="sync-icon" class:on={sync.status === 'laeuft'}><Icon name="sync" /></span>
      {#if sync.status === 'fehler'}<span class="sync-dot" aria-hidden="true"></span>{/if}
    </button>
  {/snippet}
</Header>

<div class="page no-dock opts-page">
  <!-- Inhaltsverzeichnis: nur auf breiten Bildschirmen (Tablet quer, PC) links neben den Abschnitten, haftet beim Scrollen -->
  <nav class="toc" aria-label="Abschnitte" data-edge-hold>
    {#each SECTIONS as name, i (name)}
      <a href="#opt-{i + 1}" onclick={(e) => jump(e, i + 1)}>{name}</a>
    {/each}
  </nav>
  <!-- eine kurze Zeile je Einstellung, alles Weitere aufklappbar dahinter (lib/disclose.ts) -->
  {#snippet line(short: string, long?: string)}
    {#if !long}<span class="muted small block">{short}</span>
    {:else}<details class="more-inline muted small" {@attach disclose}>
        <summary>{short} <span class="more-link">Mehr<span class="more-caret" aria-hidden="true">›</span></span></summary>
        {long}
      </details>
    {/if}
  {/snippet}
  <div class="opts-body">
  <p class="section-title" id="opt-1">Zeichen und Pinyin</p>
  <div class="list">
    <div class="list-item stacked">
      <span class="label" id="pinyin-title">Pinyin über den Zeichen</span>
      <div class="segmented" role="group" {@attach glide} aria-labelledby="pinyin-title">
        {#each pinyinModes as m (m.id)}
          <button aria-pressed={app.settings.pinyin === m.id} onclick={() => setPinyinMode(m.id)}>{m.label}</button>
        {/each}
      </div>
      {#if pinyinShown}{@render line(pinyinShown.about, pinyinShown.more)}{/if}
      {#if app.settings.pinyin === 'automatisch'}<span class="small status">{currentAutoStatus()}</span>{/if}
    </div>
    <label class="list-item">
      <span class="grow">
        <span class="label"
          >Töne farbig <span class="zh tone-sample" lang="zh-Hans" aria-hidden="true"
            ><span class="tone1">妈</span> <span class="tone2">麻</span> <span class="tone3">马</span> <span class="tone4">骂</span>
            <span class="tone5">吗</span></span
          ></span
        >
        <span class="muted small block">Jedes Zeichen in seiner Tonfarbe.</span>
      </span>
      <input type="checkbox" switch class="switch" checked={app.settings.toneColors} onchange={(e) => toggle('toneColors', e)} />
    </label>
    <label class="list-item">
      <span class="grow">
        <span class="label">Strichfolge bei neuen Wörtern</span>
        {@render line('Neue Wörter schreiben sich vor.', 'Ein neues Wort schreibt sich einmal selbst, Strich für Strich in der offiziellen Reihenfolge; das hilft beim Einprägen. Auch ausgeschaltet zeigt ein Tipp aufs Zeichen oder die Pinsel-Taste die Strichfolge.')}
      </span>
      <input type="checkbox" switch class="switch" checked={app.settings.strokeIntro} onchange={(e) => toggle('strokeIntro', e)} />
    </label>
    <!-- Zeichen-Knoten im Lernpfad (course.svelte.ts) und Schreibübungen in den Runden (lib/lesson/writing.ts): bewusst mit Empfehlung, ihn an zu lassen -->
    <label class="list-item">
      <span class="grow">
        <span class="label">Zeichen schreiben im Lernpfad</span>
        {@render line('Du schreibst ab und zu selbst.', 'Am besten an lassen: Wer Zeichen selbst schreibt, erkennt und behält sie leichter. Ein eigener Schritt im Lernpfad; Wörter, die du dort schon geschrieben hast, schreibst du auch in Lektionen und Trainings hin und wieder, ab HSK 3 auch einzelne Zeichen in die Lücke eines Satzes. Ausschalten ist für alle gedacht, die vor allem sprechen und hören lernen wollen. „Zeichen üben“ bleibt in jedem Fall da.')}
      </span>
      <input type="checkbox" switch class="switch" checked={app.settings.zeichenInPath} onchange={(e) => toggle('zeichenInPath', e)} />
    </label>
    <!-- Tastatur der Übung „Zeichen tippen“ (components/lesson/TypeWord.svelte) -->
    <div class="list-item stacked">
      <span class="label" id="keyboard-title">Tastatur beim Zeichen tippen</span>
      <div class="segmented" role="group" {@attach glide} aria-labelledby="keyboard-title">
        {#each keyboards as k (k.id)}
          <button aria-pressed={app.settings.keyboard === k.id} onclick={() => chooseKeyboard(k.id)}>{k.label}</button>
        {/each}
      </div>
      {@render line('QWERTY wie auf chinesischen Handys.', 'QWERTZ wie an deutschen Tastaturen, bei QWERTY sind Y und Z vertauscht. Am Rechner tippst du ohnehin mit deiner eigenen Tastatur.')}
    </div>
  </div>

  <p class="section-title" id="opt-2">Aussprache</p>
  <div class="list">
    {#if voiceChoice}
      <div class="list-item stacked">
        <span class="label" id="voice-title">Stimme</span>
        <div class="segmented" role="group" {@attach glide} aria-labelledby="voice-title">
          {#each voices as v (v.id)}
            <button aria-pressed={app.settings.voice === v.id} onclick={() => chooseVoice(v.id)}>{v.label}</button>
          {/each}
        </div>
        {@render line('Für Wörter, Sätze und die Silbentabelle.', 'In Gesprächen und Podcasts behalten die Rollen ihre Stimmen, die Aufgaben danach kommen in der gewählten. Was es noch nicht in der Männerstimme gibt, spricht die Frauenstimme. In Lektionen auch über das Zahnrad umstellbar.')}
      </div>
    {/if}
    <label class="list-item">
      <span class="grow">
        <span class="label">Aussprache automatisch abspielen</span>
        <span class="muted small block">Für Bus und Bahn ausschalten.</span>
      </span>
      <input type="checkbox" switch class="switch" checked={app.settings.autoplay} onchange={(e) => toggle('autoplay', e)} />
    </label>
  </div>

  <p class="section-title" id="opt-3">Rückmeldung</p>
  <div class="list">
    <label class="list-item" class:off={!app.settings.autoplay}>
      <span class="grow">
        <span class="label">Klänge</span>
        {@render line(
          app.settings.autoplay ? 'Bei Antworten, Rolle und Siegel.' : 'Nur mit automatischer Aussprache.',
          app.settings.autoplay
            ? 'Kurze Klänge bei richtigen und falschen Antworten, beim Auf- und Einrollen der Schriftrolle und beim Siegel, leiser als die Aussprache.'
            : undefined,
        )}
      </span>
      <input
        type="checkbox"
        switch
          class="switch"
        disabled={!app.settings.autoplay}
        checked={app.settings.autoplay && app.settings.cueSounds}
        onchange={(e) => toggle('cueSounds', e)}
      />
    </label>
    <label class="list-item" class:off={!vibrates}>
      <span class="grow">
        <span class="label">Vibration</span>
        <span class="muted small block"
          >{vibrates ? 'Bei Antworten und Bausteinen.' : 'Nur auf Android-Handys möglich.'}</span
        >
      </span>
      <input
        type="checkbox"
        switch
          class="switch"
        disabled={!vibrates}
        checked={vibrates && app.settings.haptics}
        onchange={(e) => toggle('haptics', e)}
      />
    </label>
  </div>

  <p class="section-title" id="opt-4">Darstellung</p>
  <div class="list">
    <div class="list-item stacked">
      <span class="label" id="theme-title">Farbschema</span>
      <div class="segmented" role="group" {@attach glide} aria-labelledby="theme-title">
        {#each themes as th (th.id)}
          <button aria-pressed={app.settings.theme === th.id} onclick={() => setTheme(th.id)}>{th.label}</button>
        {/each}
      </div>
    </div>
    <div class="list-item stacked"><TextSizeSetting /></div>
  </div>

  <p class="section-title" id="opt-5">Daten auf diesem Gerät</p>
  <div class="list">
    <button class="list-item" onclick={() => go('/speicher')}>
      <span class="grow">
        <span class="label block">Speicher verwalten</span>
        <span class="muted small block">Für unterwegs laden, aufräumen</span>
      </span>
      {#if used !== null}<span class="muted small used">{formatBytes(used)}</span>{/if}
      <Icon name="chevron" size={20} />
    </button>
    <button class="list-item" onclick={() => go('/sync')}>
      <span class="grow">
        <span class="label block">Backup & Sync</span>
        <span class="muted small block" class:bad={sync.status === 'fehler'}>{syncNote}</span>
      </span>
      <Icon name="chevron" size={20} />
    </button>
    {#if resetDone}
      <div class="list-item" in:enter={{ y: -6 }}><span class="small">Lernstand gelöscht.</span></div>
    {:else}
      <button class="list-item danger" onclick={() => (confirmReset = true)}>
        <span class="grow label">Lernstand zurücksetzen</span>
      </button>
    {/if}
    <!-- Momo (lib/momo) lässt sich nicht ausschalten: Ein Tipp schließt den Hinweis, und er kommt nicht wieder. Hier
         lassen sich alle seine Hinweise einmal von vorn zeigen. -->
    {#if momo.seen.length}
      <button class="list-item momo-row" onclick={() => (askMomo = true)}>
        <span class="momo-face" aria-hidden="true"><Momo size={32} /></span>
        <span class="grow">
          <span class="label block">Momos Hinweise zurücksetzen</span>
          <span class="muted small block">Momo erklärt alles noch einmal.</span>
        </span>
      </button>
    {:else if momoReset}
      <div class="list-item momo-row" in:enter={{ y: -6 }}>
        <span class="momo-face" aria-hidden="true"><Momo size={32} /></span>
        <span class="grow small">Momo zeigt seine Hinweise wieder, sobald die Stellen drankommen.</span>
      </div>
    {/if}
  </div>
  <div class="foot muted small">
    {@render line(
      'Dein Lernstand liegt auf diesem Gerät und bleibt bei Updates erhalten.',
      'Gemeint sind abgeschlossene Lektionen, XP, Lernkartei, Tagesserie und der Lernstand unter „Zeichen üben“. Unter „Backup & Sync“ synchronisierst du sie mit deinen anderen Geräten oder sicherst sie als Datei. Zurücksetzen behält deine eigenen Decks.',
    )}
  </div>

  <!-- Schalter zum Testen des Prototyps (Abschnitt „Experimentell“). Die Versuchsseite der Sprechprüfung
       (views/SpeakTrial.svelte) bewertet Urteile und sichert falsch beurteilte Aufnahmen als WAV-Datei; Sprechübungen
       selbst gibt es nur verstreut in den Runden. -->
  <p class="section-title" id="opt-6">Experimentell</p>
  <div class="list">
    <label class="list-item">
      <span class="grow">
        <span class="label">Alle Lektionen freischalten</span>
        {@render line('Jede Lektion direkt öffnen.', 'Auch ohne die davor, und unter „Üben“ → Grammatik stehen alle Regeln zum Üben bereit. Was du so schaffst, zählt: Danach bleibt alles davor offen.')}
      </span>
      <input type="checkbox" switch class="switch" checked={app.settings.unlockAll} onchange={(e) => toggle('unlockAll', e)} />
    </label>
    <button class="list-item" onclick={() => go('/sprechen')}>
      <span class="grow">
        <span class="label block">Sprechprüfung testen</span>
        <span class="muted small block">Nachsprechen und Urteile bewerten</span>
      </span>
      <Icon name="chevron" size={20} />
    </button>
  </div>

  <p class="section-title" id="opt-7">Über</p>
  <div class="list">
    <button class="list-item" onclick={() => go('/lehrplan')}>
      <span class="grow">
        <span class="label block">Lehrplan</span>
        <span class="muted small block">Was in welcher Lektion drankommt</span>
      </span>
      <Icon name="chevron" size={20} />
    </button>
    <button class="list-item" onclick={() => go('/lizenzen')}>
      <span class="grow label">Quellen &amp; Lizenzen</span>
      <Icon name="chevron" size={20} />
    </button>
  </div>
  <p class="muted small version">
    Version {__APP_VERSION__} vom {built}{#if __BUILD_COMMIT__}&nbsp;({__BUILD_COMMIT__}){/if} · {serviceWorkerActive()
      ? 'offline verfügbar'
      : 'Offline-Modus noch nicht aktiv'}
  </p>
  </div>
</div>

{#if confirmReset}
  <Popup title="Lernstand zurücksetzen?" onclose={() => (confirmReset = false)}>
    <div class="ask">
      <span class="ask-icon bad-icon" aria-hidden="true" in:enter={{ scale: 0.4, delay: 120, spring: BOUNCY }}><Icon name="trash" size={26} /></span>
      <p>
        Abgeschlossene Lektionen, XP, Lernkartei, Tagesserie und der Lernstand unter „Zeichen üben“ werden gelöscht{sync.configured
          ? ', auch auf deinen verbundenen Geräten'
          : ''}. Deine eigenen Decks bleiben.
      </p>
      <p class="strong">Das lässt sich nicht rückgängig machen.</p>
    </div>
    <div class="ask-row">
      <button class="btn" onclick={() => (confirmReset = false)}>Abbrechen</button>
      <button class="btn bad sure" onclick={reset}>Alles löschen</button>
    </div>
  </Popup>
{/if}

{#if askMomo}
  <Popup title="Momos Hinweise zurücksetzen?" sheet onclose={() => (askMomo = false)}>
    <div class="ask">
      <span class="ask-momo" aria-hidden="true" in:enter={{ y: 14, scale: 0.6, delay: 100, spring: BOUNCY }}><Momo pose="erklaert" size={64} /></span>
      <p>Momo erklärt dann alles noch einmal, sobald es wieder drankommt. Dein Lernstand bleibt, wie er ist.</p>
    </div>
    <div class="ask-row">
      <button class="btn" onclick={() => (askMomo = false)}>Abbrechen</button>
      <button class="btn primary" onclick={showMomoAgain}>Zurücksetzen</button>
    </div>
  </Popup>
{/if}

<style>
  /* Inhaltsverzeichnis (nur breit, siehe unten) */
  .toc {
    display: none;
  }
  @media (orientation: landscape) and (min-width: 1100px) and (min-height: 500px) {
    /* Seite und Titel breiter als die schmale Spalte (--col, App.svelte narrow), damit links das Verzeichnis Platz hat */
    :global(.shell.narrow:has(.opts-page)) {
      --col: 940px;
    }
    .opts-page {
      display: grid;
      grid-template-columns: 200px minmax(0, 1fr);
      column-gap: 40px;
      align-items: start;
    }
    /* steht von Anfang an genau dort, wo es beim Scrollen hängen bleibt (oberer Seitenrand, .page), und bewegt sich
       darum gar nicht; der Abstand zur Schrift bündig mit dem Titel „Optionen“ ist Innenabstand, kein Außenabstand */
    .toc {
      position: sticky;
      top: calc(var(--safe-top) + var(--header-h) + 12px);
      display: flex;
      flex-direction: column;
      gap: 2px;
      margin-left: -12px;
      padding-top: 18px;
    }
    .toc a {
      padding: 8px 12px;
      border-radius: 10px;
      color: var(--muted);
      font-weight: 600;
      text-decoration: none;
    }
    .toc a:hover {
      background: var(--surface-2);
      color: var(--ink);
    }
    .toc a:focus-visible {
      outline: 2px solid var(--accent);
      outline-offset: -2px;
    }
    .section-title {
      scroll-margin-top: calc(var(--safe-top) + var(--header-h) + 8px);
    }
  }
  /* Zeilen einer Liste: Bezeichnung kräftig, Erklärung klein darunter; Schalter und Pfeil rechts */
  .list-item {
    padding: 12px 16px;
  }
  .label {
    font-weight: 600;
  }
  .list-item .muted.block {
    margin-top: 2px;
  }
  /* Umschalter (Pinyin, Stimme, Farbschema, Schriftgröße): Bezeichnung über der Auswahl */
  .list-item.stacked {
    flex-direction: column;
    align-items: stretch;
    gap: 10px;
    padding-block: 14px;
    cursor: default;
  }
  .list-item.stacked:global(.pressed) {
    background: transparent;
  }
  /* „Mehr“ steht leise hinter dem kurzen Satz, damit es nicht wie eine Überschrift wirkt und keine eigene Zeile braucht;
     der Pfeil dreht beim Aufklappen */
  .more-inline summary {
    display: block;
    list-style: none;
    cursor: pointer;
    width: fit-content;
  }
  .more-inline summary::-webkit-details-marker {
    display: none;
  }
  .more-link {
    white-space: nowrap;
    text-decoration: underline;
    text-decoration-color: color-mix(in srgb, currentColor 35%, transparent);
    text-underline-offset: 3px;
  }
  .more-caret {
    display: inline-block;
    margin-left: 3px;
    transition: transform var(--dur-snappy, 0.25s) var(--spring-snappy, ease);
  }
  details[open] > summary .more-caret {
    transform: rotate(90deg);
  }
  .more-inline[open] > summary {
    margin-bottom: 4px;
  }
  /* Stand von „Automatisch“: wie es gerade bei dir aussieht, abgesetzt von der Erklärung */
  .status {
    margin-top: -4px;
  }
  /* nicht verfügbar (Vibration am iPhone, Klänge ohne Aussprache): Bezeichnung blass wie der Schalter */
  .off .label {
    color: var(--muted);
  }
  .tone-sample {
    margin-left: 6px;
    font-size: 1.15em;
    font-weight: 400;
    white-space: nowrap;
  }
  /* Erklärung zu einem ganzen Abschnitt, unter seiner Liste */
  .foot {
    margin: 8px 16px 0;
    line-height: 1.4;
  }
  .used {
    white-space: nowrap;
  }
  .sync-btn {
    position: relative;
  }
  .sync-icon {
    display: inline-flex;
  }
  .sync-icon.on {
    animation: sync-spin 1s linear infinite;
  }
  @keyframes sync-spin {
    to {
      transform: rotate(360deg);
    }
  }
  @media (prefers-reduced-motion: reduce) {
    .sync-icon.on {
      animation: none;
    }
  }
  .sync-dot {
    position: absolute;
    top: 9px;
    right: 9px;
    width: 8px;
    height: 8px;
    border-radius: 50%;
    background: var(--bad);
    box-shadow: 0 0 0 2px var(--bg);
  }
  .bad {
    color: var(--bad);
  }
  .danger {
    color: var(--bad);
  }
  /* Nachfrage-Fenster: Lernstand (deutlich, rot) und Momos Hinweise (ruhig) */
  .ask {
    display: flex;
    flex-direction: column;
    align-items: center;
    text-align: center;
    gap: 10px;
    margin-bottom: 20px;
  }
  .ask p {
    margin: 0;
    max-width: 34ch;
  }
  .ask .strong {
    font-weight: 650;
    color: var(--bad);
  }
  .ask-icon {
    display: grid;
    place-items: center;
    width: 56px;
    height: 56px;
    border-radius: 50%;
  }
  .bad-icon {
    background: var(--bad-soft);
    color: var(--bad);
  }
  .ask-momo {
    display: block;
    line-height: 0;
  }
  .btn.bad.sure {
    background: var(--bad);
    border-color: var(--bad);
    color: var(--bg);
  }
  .ask-row {
    display: grid;
    grid-template-columns: 1fr 1fr;
    gap: 10px;
  }
  .momo-row {
    gap: 12px;
  }
  .momo-face {
    flex: none;
    margin: -4px -2px -4px -4px;
  }
  .version {
    margin: 20px 4px 8px;
  }
</style>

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
  import TextSizeSetting from '../components/TextSizeSetting.svelte'
  import { momo, resetMomo } from '../lib/momo/momo.svelte'
  import { audio, offersVoice, playVoiceSample } from '../lib/audio.svelte'
  import type { WordVoice } from '../lib/audio-voice'
  import type { KeyboardLayout } from '../lib/lesson/ime'
  import { canVibrate } from '../lib/haptics'
  import { measureStorage } from '../lib/offline.svelte'
  import type { PinyinMode } from '../lib/pinyin-mode'
  import { currentAutoStatus, setPinyinMode } from '../lib/pinyin-mode.svelte'
  import { resetProgress } from '../lib/progress.svelte'
  import { serviceWorkerActive } from '../lib/pwa.svelte'
  import { go } from '../lib/router.svelte'
  import { app, saveSettings, setVoice } from '../lib/state.svelte'
  import { formatBytes } from '../lib/storage'
  import { LernstandError } from '../lib/sync/lernstand'
  import { summaryText } from '../lib/sync/merge'
  import { shareLernstand } from '../lib/sync/share'
  import { sync } from '../lib/sync/auto.svelte'
  import { sinceText } from '../lib/sync/since'
  import { importLernstand, lernstandText } from '../lib/sync/store'
  import type { Settings, Theme } from '../lib/types'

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

  /** Stimme der Aussprache (lib/audio-voice.ts): nur wählbar, wenn die Audiodatenbank eine Männerstimme anbietet */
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

  /** Pinyin-Stufen (lib/pinyin-mode.ts) mit Erklärung */
  const pinyinModes: { id: PinyinMode; label: string; about: string }[] = [
    { id: 'immer', label: 'Immer', about: 'Über jedem Wort in Übungen, Geschichten, Gesprächen und Grammatik-Erklärungen.' },
    {
      id: 'automatisch',
      label: 'Automatisch',
      about:
        'Über Wörtern, die du sicher kannst, steht in Übungen, Geschichten und Gesprächen kein Pinyin mehr. Sicher ist ein Wort, wenn es in mindestens drei Runden richtig war, zuletzt ohne Fehler. Nach einem Fehler ist das Pinyin sofort wieder da. In den ersten drei Lektionen und in Grammatik-Erklärungen steht es überall.',
    },
    { id: 'aus', label: 'Aus', about: 'Kein Pinyin in Übungen, Geschichten, Gesprächen und Grammatik-Erklärungen.' },
  ]
  const pinyinAbout = $derived(pinyinModes.find((m) => m.id === app.settings.pinyin)?.about ?? '')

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

  /** zum Testen: Momos Hinweise wieder zeigen (alle, an ihren Stellen) */
  let momoReset = $state(false)
  async function showMomoAgain() {
    await resetMomo()
    momoReset = true
  }

  /** belegter Platz für den Eintrag „Speicher verwalten“ (Seite views/Storage.svelte) */
  let used = $state<number | null>(null)
  onMount(() => {
    measureStorage()
      .then((u) => (used = u ? u.audio + u.dict + u.strokes + u.app : null))
      .catch(() => {})
  })

  /**
   * Lernstand teilen (lib/sync): Die Datei liegt schon bereit, wenn man tippt, denn Safari teilt nur direkt aus einem
   * Tippen heraus
   */
  let lernstand = $state<string | null>(null)
  onMount(() => {
    lernstandText()
      .then((t) => (lernstand = t))
      .catch(() => {})
  })
  let shareNote = $state('')
  async function share() {
    if (!lernstand) return
    const r = await shareLernstand(lernstand)
    shareNote = r === 'downloaded' ? 'Die Datei liegt bei deinen Downloads.' : ''
  }

  /** Zeile „Geräte abgleichen“: kurz, wie es um den automatischen Abgleich steht (lib/sync/auto.svelte.ts) */
  const syncNote = $derived.by(() => {
    if (!sync.configured) return 'Lernstand automatisch zwischen zwei Geräten abgleichen, etwa Handy und iPad'
    if (sync.status === 'offline') return 'Ohne Netz, gleicht später ab'
    if (sync.status === 'fehler') return sync.message
    if (sync.lastAt) return `An, zuletzt abgeglichen ${sinceText(sync.lastAt, Date.now())}`
    return 'An'
  })

  /** Lernstand einlesen: Datei wählen, mit dem Stand hier zusammenführen, danach die App neu laden */
  let fileInput = $state<HTMLInputElement>()
  let importing = $state(false)
  let importNote = $state<{ text: string; changed: boolean; error?: boolean } | null>(null)
  async function readFile(e: Event & { currentTarget: HTMLInputElement }) {
    const file = e.currentTarget.files?.[0]
    e.currentTarget.value = ''
    if (!file) return
    importing = true
    importNote = null
    try {
      const { summary, changed } = await importLernstand(await file.text())
      importNote = { text: summaryText(summary), changed }
    } catch (err) {
      importNote = {
        text: err instanceof LernstandError ? err.message : 'Das Einlesen hat nicht geklappt. Der Lernstand hier ist unverändert.',
        changed: false,
        error: true,
      }
    } finally {
      importing = false
    }
  }

  /** Lernstand löschen: erst nachfragen (zweiter Tipp), dann löschen */
  let confirmReset = $state(false)
  let resetDone = $state(false)
  async function reset() {
    if (!confirmReset) {
      confirmReset = true
      return
    }
    await resetProgress()
    confirmReset = false
    resetDone = true
    lernstand = await lernstandText().catch(() => null)
  }

  /** Abschnitte der Seite (Inhaltsverzeichnis im Querformat); Reihenfolge wie die Überschriften unten (id opt-1 …) */
  const SECTIONS = ['Zeichen und Pinyin', 'Aussprache', 'Rückmeldung', 'Darstellung', 'Daten auf diesem Gerät', 'Experimentell', 'Über']
  /** zum Abschnitt springen, ohne die Adresse zu ändern (die App nutzt den Hash für ihre Seiten) */
  function jump(e: MouseEvent, n: number) {
    e.preventDefault()
    document.getElementById(`opt-${n}`)?.scrollIntoView({ behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth', block: 'start' })
  }
</script>

<svelte:head><title>Optionen – Momozì 2</title></svelte:head>

<Header title="Optionen" />

<div class="page no-dock opts-page">
  <!-- Inhaltsverzeichnis: nur auf breiten Bildschirmen (Tablet quer, PC) links neben den Abschnitten, haftet beim Scrollen -->
  <nav class="toc" aria-label="Abschnitte">
    {#each SECTIONS as name, i (name)}
      <a href="#opt-{i + 1}" onclick={(e) => jump(e, i + 1)}>{name}</a>
    {/each}
  </nav>
  <div class="opts-body">
  <p class="section-title" id="opt-1">Zeichen und Pinyin</p>
  <div class="list">
    <div class="list-item stacked">
      <span class="label" id="pinyin-title">Pinyin über den Zeichen</span>
      <div class="segmented" role="group" aria-labelledby="pinyin-title">
        {#each pinyinModes as m (m.id)}
          <button aria-pressed={app.settings.pinyin === m.id} onclick={() => setPinyinMode(m.id)}>{m.label}</button>
        {/each}
      </div>
      <span class="muted small">{pinyinAbout}</span>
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
        <span class="muted small block">Jedes Zeichen in der Farbe seines Tons, das Pinyin bleibt grau.</span>
      </span>
      <input type="checkbox" class="switch" checked={app.settings.toneColors} onchange={(e) => toggle('toneColors', e)} />
    </label>
    <label class="list-item">
      <span class="grow">
        <span class="label">Strichfolge bei neuen Wörtern</span>
        <span class="muted small block"
          >Ein neues Wort schreibt sich einmal selbst, Strich für Strich in der offiziellen, richtigen Reihenfolge. Das hilft
          beim Einprägen. Auch ausgeschaltet zeigt ein Tipp aufs Zeichen oder die Pinsel-Taste die Strichfolge.</span
        >
      </span>
      <input type="checkbox" class="switch" checked={app.settings.strokeIntro} onchange={(e) => toggle('strokeIntro', e)} />
    </label>
    <!-- Zeichen-Knoten im Lernpfad (course.svelte.ts) und Schreibübungen in den Runden (lib/lesson/writing.ts): bewusst mit Empfehlung, ihn an zu lassen -->
    <label class="list-item">
      <span class="grow">
        <span class="label">Zeichen schreiben im Lernpfad</span>
        <span class="muted small block"
          >Ab und zu kommt im Lernpfad ein Schritt, in dem du Zeichen Strich für Strich schreibst. Wörter, die du dort schon
          geschrieben hast, schreibst du auch in Lektionen und Trainings hin und wieder. Am besten lässt du das an: Wer
          Zeichen selbst schreibt, erkennt und behält sie leichter. Ausschalten ist für alle gedacht, die vor allem sprechen
          und hören lernen wollen. „Zeichen üben“ bleibt in jedem Fall da.</span
        >
      </span>
      <input type="checkbox" class="switch" checked={app.settings.zeichenInPath} onchange={(e) => toggle('zeichenInPath', e)} />
    </label>
    <!-- Tastatur der Übung „Zeichen tippen“ (components/lesson/TypeWord.svelte) -->
    <div class="list-item stacked">
      <span class="label" id="keyboard-title">Tastatur beim Zeichen tippen</span>
      <div class="segmented" role="group" aria-labelledby="keyboard-title">
        {#each keyboards as k (k.id)}
          <button aria-pressed={app.settings.keyboard === k.id} onclick={() => chooseKeyboard(k.id)}>{k.label}</button>
        {/each}
      </div>
      <span class="muted small"
        >QWERTZ wie an deutschen Tastaturen, QWERTY wie auf chinesischen Handys (Y und Z vertauscht). Am Rechner tippst du
        ohnehin mit deiner eigenen Tastatur.</span
      >
    </div>
  </div>
  <p class="foot muted small">
    Neue Wörter und die Lösung nach jeder Antwort zeigen das Pinyin immer, und ein Tipp auf ein Wort zeigt es kurz an. In
    Lektionen, Geschichten und Gesprächen lassen sich Pinyin und „Töne farbig“ auch über das Zahnrad oben rechts umstellen.
  </p>

  <p class="section-title" id="opt-2">Aussprache</p>
  <div class="list">
    {#if voiceChoice}
      <div class="list-item stacked">
        <span class="label" id="voice-title">Stimme</span>
        <div class="segmented" role="group" aria-labelledby="voice-title">
          {#each voices as v (v.id)}
            <button aria-pressed={app.settings.voice === v.id} onclick={() => chooseVoice(v.id)}>{v.label}</button>
          {/each}
        </div>
        <span class="muted small"
          >Gilt für Wörter, Sätze und die Silbentabelle. In Gesprächen und Podcasts behalten die Rollen ihre Stimmen, die
          Aufgaben danach kommen in der gewählten. Was es noch nicht in der Männerstimme gibt, spricht die Frauenstimme. In
          Lektionen auch über das Zahnrad umstellbar.</span
        >
      </div>
    {/if}
    <label class="list-item">
      <span class="grow">
        <span class="label">Aussprache automatisch abspielen</span>
        <span class="muted small block">Für Bus und Bahn ausschalten – die Lautsprecher-Taste funktioniert weiter.</span>
      </span>
      <input type="checkbox" class="switch" checked={app.settings.autoplay} onchange={(e) => toggle('autoplay', e)} />
    </label>
  </div>

  <p class="section-title" id="opt-3">Rückmeldung</p>
  <div class="list">
    <label class="list-item" class:off={!app.settings.autoplay}>
      <span class="grow">
        <span class="label">Klänge</span>
        <span class="muted small block"
          >{app.settings.autoplay
            ? 'Kurze Klänge bei richtigen und falschen Antworten, beim Auf- und Einrollen der Schriftrolle und beim Siegel, leiser als die Aussprache.'
            : 'Spielt nur, wenn „Aussprache automatisch abspielen“ an ist.'}</span
        >
      </span>
      <input
        type="checkbox"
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
          >{vibrates
            ? 'Kurzes Vibrieren bei richtigen und falschen Antworten und beim Antippen von Bausteinen.'
            : 'Auf diesem Gerät nicht möglich. Web-Apps dürfen nur auf Android-Handys vibrieren, nicht auf iPhone und iPad.'}</span
        >
      </span>
      <input
        type="checkbox"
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
      <div class="segmented" role="group" aria-labelledby="theme-title">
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
        <span class="muted small block">Für unterwegs laden, Zwischenspeicher leeren</span>
      </span>
      {#if used !== null}<span class="muted small used">{formatBytes(used)}</span>{/if}
      <Icon name="chevron" size={20} />
    </button>
    {#if sync.available}
      <button class="list-item" onclick={() => go('/abgleich')}>
        <span class="grow">
          <span class="label block">Geräte abgleichen</span>
          <span class="muted small block">{syncNote}</span>
        </span>
        <Icon name="chevron" size={20} />
      </button>
    {/if}
    <button class="list-item" disabled={!lernstand} onclick={share}>
      <span class="grow">
        <span class="label block">Lernstand teilen</span>
        <span class="muted small block">{shareNote || 'Als Datei, etwa für ein anderes Gerät oder als Sicherung'}</span>
      </span>
      <Icon name="share" size={20} />
    </button>
    <button class="list-item" disabled={importing} onclick={() => fileInput?.click()}>
      <span class="grow">
        <span class="label block">Lernstand einlesen</span>
        <span class="muted small block">Datei von einem anderen Gerät. Beide Stände werden zusammengeführt, nichts geht verloren.</span>
      </span>
      <Icon name="download" size={20} />
    </button>
    <input type="file" accept=".json,.txt,application/json,text/plain" hidden bind:this={fileInput} onchange={readFile} />
    {#if importNote}
      <div class="list-item" role="status">
        <span class="grow small" class:bad={importNote.error}>{importNote.text}</span>
        {#if importNote.changed}<button class="btn small" onclick={() => location.reload()}>Weiter</button>{/if}
      </div>
    {/if}
    {#if resetDone}
      <div class="list-item"><span class="small">Lernstand gelöscht.</span></div>
    {:else}
      <button class="list-item danger" class:confirm={confirmReset} onclick={reset}>
        <span class="grow label">{confirmReset ? 'Wirklich alles löschen? Noch einmal tippen' : 'Lernstand zurücksetzen'}</span>
      </button>
      {#if confirmReset}
        <button class="list-item" onclick={() => (confirmReset = false)}><span class="grow">Abbrechen</span></button>
      {/if}
    {/if}
    <!-- Momo (lib/momo) lässt sich nicht ausschalten: Ein Tipp schließt den Hinweis, und er kommt nicht wieder. Hier
         lassen sich alle seine Hinweise einmal von vorn zeigen. -->
    {#if momo.seen.length}
      <button class="list-item momo-row" onclick={showMomoAgain}>
        <span class="momo-face" aria-hidden="true"><Momo size={32} /></span>
        <span class="grow">
          <span class="label block">Momos Hinweise zurücksetzen</span>
          <span class="muted small block">Momo erklärt alles noch einmal, sobald es wieder drankommt.</span>
        </span>
      </button>
    {:else if momoReset}
      <div class="list-item momo-row">
        <span class="momo-face" aria-hidden="true"><Momo size={32} /></span>
        <span class="grow small">Momo zeigt seine Hinweise wieder, sobald die Stellen drankommen.</span>
      </div>
    {/if}
  </div>
  <p class="foot muted small">
    Abgeschlossene Lektionen, XP, Lernkartei, Tagesserie und der Lernstand unter „Zeichen üben“ liegen nur auf diesem Gerät.
    Mit „Geräte abgleichen“ gleichen sie sich von selbst mit einem zweiten Gerät ab, mit „Lernstand teilen“ und „Lernstand
    einlesen“ bringst du sie als Datei hinüber. Farbschema, Schriftgröße,
    Klänge, Vibration und Tastatur bleiben je Gerät. Im Prototyp kann der Lernstand bei Updates verloren gehen. Zurücksetzen
    behält deine eigenen Decks.
  </p>

  <!-- Schalter zum Testen des Prototyps (Wunsch des Nutzers vom 6.12.2026: Abschnitt „Experimentell“, „Momo jedes Mal
       zeigen“ entfällt). Die Versuchsseite der Sprechprüfung (views/SpeakTrial.svelte) bewertet Urteile und sichert falsch
       beurteilte Aufnahmen als WAV-Datei; Sprechübungen selbst gibt es nur verstreut in den Runden. -->
  <p class="section-title" id="opt-6">Experimentell</p>
  <div class="list">
    <label class="list-item">
      <span class="grow">
        <span class="label">Alle Lektionen freischalten</span>
        <span class="muted small block"
          >Jede Lektion lässt sich direkt öffnen, auch ohne die davor, und unter „Üben“ → Grammatik stehen alle Regeln zum Üben
          bereit. Was du so schaffst, zählt: Danach bleibt alles davor offen.</span
        >
      </span>
      <input type="checkbox" class="switch" checked={app.settings.unlockAll} onchange={(e) => toggle('unlockAll', e)} />
    </label>
    <button class="list-item" onclick={() => go('/sprechen')}>
      <span class="grow">
        <span class="label block">Sprechprüfung testen</span>
        <span class="muted small block">Nachsprechen, Urteile bewerten, Aufnahmen sichern</span>
      </span>
      <Icon name="chevron" size={20} />
    </button>
  </div>

  <p class="section-title" id="opt-7">Über</p>
  <div class="list">
    <button class="list-item" onclick={() => go('/lehrplan')}>
      <span class="grow">
        <span class="label block">Lehrplan</span>
        <span class="muted small block">Was in welcher Einheit und Lektion drankommt</span>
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
    .toc {
      position: sticky;
      top: calc(var(--safe-top) + var(--header-h) + 12px);
      display: flex;
      flex-direction: column;
      gap: 2px;
      /* Schrift bündig mit dem Titel „Optionen“ */
      margin: 18px 0 0 -12px;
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
  .list-item.stacked:active {
    background: transparent;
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
  .bad {
    color: var(--bad);
  }
  .danger {
    color: var(--bad);
  }
  .danger.confirm {
    background: var(--bad-soft);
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

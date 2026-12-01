<script lang="ts">
  import { onMount } from 'svelte'
  import Header from '../components/Header.svelte'
  import Icon from '../components/Icon.svelte'
  import Momo from '../components/momo/Momo.svelte'
  import TextSizeSetting from '../components/TextSizeSetting.svelte'
  import { momo, resetMomo } from '../lib/momo/momo.svelte'
  import { audio, offersVoice, playVoiceSample } from '../lib/audio.svelte'
  import type { WordVoice } from '../lib/audio-voice'
  import { canVibrate } from '../lib/haptics'
  import { measureStorage } from '../lib/offline.svelte'
  import type { PinyinMode } from '../lib/pinyin-mode'
  import { currentAutoStatus, setPinyinMode } from '../lib/pinyin-mode.svelte'
  import { resetProgress } from '../lib/progress.svelte'
  import { serviceWorkerActive } from '../lib/pwa.svelte'
  import { go } from '../lib/router.svelte'
  import { app, saveSettings, setVoice } from '../lib/state.svelte'
  import { formatBytes } from '../lib/storage'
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

  async function toggle(key: 'unlockAll' | 'momoAlways' | 'strokeIntro', e: Event & { currentTarget: HTMLInputElement }) {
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
  }
</script>

<svelte:head><title>Optionen – Momozì 2</title></svelte:head>

<Header title="Optionen" />

<div class="page no-dock">
  <p class="section-title">Aussprache</p>
  <label class="card row">
    <span class="spacer">
      <span>Aussprache automatisch abspielen</span>
      <span class="muted small block">Für Bus und Bahn ausschalten – die Lautsprecher-Taste funktioniert weiter.</span>
    </span>
    <input
      type="checkbox"
      class="switch"
      checked={app.settings.autoplay}
      onchange={async (e) => {
        app.settings.autoplay = e.currentTarget.checked
        await saveSettings()
      }}
    />
  </label>
  {#if voiceChoice}
    <div class="card stack" style="margin-top: 12px">
      <span id="voice-title">Stimme</span>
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

  <p class="section-title">Rückmeldung</p>
  <label class="card row">
    <span class="spacer">
      <span>Vibration</span>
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
      onchange={async (e) => {
        app.settings.haptics = e.currentTarget.checked
        await saveSettings()
      }}
    />
  </label>
  <label class="card row">
    <span class="spacer">
      <span>Klänge bei Antworten</span>
      <span class="muted small block"
        >{app.settings.autoplay
          ? 'Ein kurzer Klang bei richtigen und falschen Antworten, etwas leiser als die Aussprache.'
          : 'Spielt nur, wenn „Aussprache automatisch abspielen“ an ist.'}</span
      >
    </span>
    <input
      type="checkbox"
      class="switch"
      disabled={!app.settings.autoplay}
      checked={app.settings.autoplay && app.settings.cueSounds}
      onchange={async (e) => {
        app.settings.cueSounds = e.currentTarget.checked
        await saveSettings()
      }}
    />
  </label>

  <p class="section-title">Lernen</p>
  <div class="card stack">
    <span id="pinyin-title">Pinyin über den Zeichen</span>
    <div class="segmented" role="group" aria-labelledby="pinyin-title">
      {#each pinyinModes as m (m.id)}
        <button aria-pressed={app.settings.pinyin === m.id} onclick={() => setPinyinMode(m.id)}>{m.label}</button>
      {/each}
    </div>
    <span class="muted small"
      >{pinyinAbout}{#if app.settings.pinyin === 'automatisch'}{' '}{currentAutoStatus()}{/if}</span
    >
    <span class="muted small"
      >Neue Wörter und die Lösung nach jeder Antwort zeigen das Pinyin immer. Antippen eines Wortes zeigt es kurz an. In Lektionen,
      Geschichten und Gesprächen lassen sich die Stufe und „Töne farbig“ über das Zahnrad oben rechts umstellen.</span
    >
  </div>
  <label class="card row" style="margin-top: 12px">
    <span class="spacer">
      <span>Strichfolge bei neuen Wörtern</span>
      <span class="muted small block"
        >Ein neues Wort schreibt sich einmal selbst, Strich für Strich in der offiziellen, richtigen Reihenfolge. Das hilft
        beim Einprägen. Auch ausgeschaltet zeigt ein Tipp aufs Zeichen oder die Pinsel-Taste die Strichfolge.</span
      >
    </span>
    <input type="checkbox" class="switch" checked={app.settings.strokeIntro} onchange={(e) => toggle('strokeIntro', e)} />
  </label>
  <label class="card row" style="margin-top: 12px">
    <span class="spacer">
      <span>Alle Lektionen freischalten</span>
      <span class="muted small block"
        >Zum Ausprobieren: Jede Lektion lässt sich direkt öffnen, auch ohne die davor, und unter „Üben“ → Grammatik stehen alle
        Regeln zum Üben bereit.</span
      >
    </span>
    <input type="checkbox" class="switch" checked={app.settings.unlockAll} onchange={(e) => toggle('unlockAll', e)} />
  </label>
  <!-- Zum Testen: Momo (lib/momo) bei jedem Anlass statt nur beim ersten Mal, oder seine Hinweise einmal von vorn.
       Ausschalten lässt er sich nicht: Ein Tipp schließt den Hinweis, und er kommt nicht wieder. -->
  <div class="card stack" style="margin-top: 12px">
    <label class="row">
      <span class="momo-face" aria-hidden="true"><Momo size={40} /></span>
      <span class="spacer">
        <span>Momo jedes Mal zeigen</span>
        <span class="muted small block"
          >Zum Ausprobieren: Momo erklärt bei jedem Anlass, nicht nur beim ersten Mal (in Lektionen jeden Hinweis einmal je Runde).</span
        >
      </span>
      <input type="checkbox" class="switch" checked={app.settings.momoAlways} onchange={(e) => toggle('momoAlways', e)} />
    </label>
    {#if momo.seen.length}
      <button class="btn small" onclick={showMomoAgain}>Momos Hinweise zurücksetzen</button>
    {:else if momoReset}
      <span class="muted small">Momo zeigt seine Hinweise wieder, sobald die Stellen drankommen.</span>
    {/if}
  </div>

  <!-- Zum Testen: Versuchsseite der Sprechprüfung (views/SpeakTrial.svelte). Sprechübungen gibt es nur verstreut in den
       Runden; hier lassen sich Urteile bewerten und falsch beurteilte Aufnahmen als WAV-Datei sichern. -->
  <div class="list" style="margin-top: 12px">
    <button class="list-item" onclick={() => go('/sprechen')}>
      <span class="spacer">
        <span class="block">Sprechprüfung testen</span>
        <span class="muted small block">Zum Ausprobieren: nachsprechen, Urteile bewerten, Aufnahmen sichern</span>
      </span>
      <Icon name="chevron" size={20} />
    </button>
  </div>

  <p class="section-title">Darstellung</p>
  <div class="segmented" role="group" aria-label="Farbschema">
    {#each themes as th (th.id)}
      <button aria-pressed={app.settings.theme === th.id} onclick={() => setTheme(th.id)}>{th.label}</button>
    {/each}
  </div>
  <div style="margin-top: 12px"><TextSizeSetting /></div>
  <label class="card row" style="margin-top: 12px">
    <span class="spacer">
      <span>Töne farbig</span>
      <span class="muted small block"
        >Jedes Zeichen in der Farbe seines Tons, das Pinyin bleibt grau: <span class="zh tone-sample" lang="zh-Hans"
          ><span class="tone1">妈</span> <span class="tone2">麻</span> <span class="tone3">马</span> <span class="tone4">骂</span>
          <span class="tone5">吗</span></span
        ></span
      >
    </span>
    <input
      type="checkbox"
      class="switch"
      checked={app.settings.toneColors}
      onchange={async (e) => {
        app.settings.toneColors = e.currentTarget.checked
        await saveSettings()
      }}
    />
  </label>

  <p class="section-title">Speicher</p>
  <div class="list">
    <button class="list-item" onclick={() => go('/speicher')}>
      <span class="spacer">
        <span class="block">Speicher verwalten</span>
        <span class="muted small block">Für unterwegs laden, Zwischenspeicher leeren</span>
      </span>
      {#if used !== null}<span class="muted small used">{formatBytes(used)}</span>{/if}
      <Icon name="chevron" size={20} />
    </button>
  </div>

  <p class="section-title">Lernstand</p>
  <div class="card stack">
    <span class="muted small"
      >Abgeschlossene Lektionen, XP, Lernkartei, Tagesserie und der Lernstand unter „Zeichen üben“ liegen nur auf diesem Gerät.
      Im Prototyp kann der Lernstand bei Updates verloren gehen. Zurücksetzen behält deine eigenen Decks.</span
    >
    {#if resetDone}
      <span class="small">Lernstand gelöscht.</span>
    {:else}
      <button class="btn small" class:bad={confirmReset} onclick={reset}>
        {confirmReset ? 'Wirklich alles löschen? Noch einmal tippen' : 'Lernstand zurücksetzen'}
      </button>
      {#if confirmReset}<button class="btn small ghost" onclick={() => (confirmReset = false)}>Abbrechen</button>{/if}
    {/if}
  </div>

  <p class="section-title">Über</p>
  <div class="list">
    <button class="list-item" onclick={() => go('/lehrplan')}>
      <span class="spacer">
        <span class="block">Lehrplan</span>
        <span class="muted small block">Was in welcher Einheit und Lektion drankommt</span>
      </span>
      <Icon name="chevron" size={20} />
    </button>
    <button class="list-item" onclick={() => go('/lizenzen')}>
      <span class="spacer">Quellen &amp; Lizenzen</span>
      <Icon name="chevron" size={20} />
    </button>
  </div>
  <p class="muted small" style="margin: 16px 4px">
    Version {__APP_VERSION__} vom {built}{#if __BUILD_COMMIT__}&nbsp;({__BUILD_COMMIT__}){/if} · {serviceWorkerActive()
      ? 'offline verfügbar'
      : 'Offline-Modus noch nicht aktiv'}
  </p>
</div>

<style>
  .momo-face {
    align-self: flex-start;
    margin: -2px 0 -4px -2px;
  }
  .used {
    white-space: nowrap;
  }
  .tone-sample {
    font-size: 1.25em;
    white-space: nowrap;
  }
</style>

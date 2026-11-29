<script lang="ts">
  import Header from '../components/Header.svelte'
  import Icon from '../components/Icon.svelte'
  import type { PinyinMode } from '../lib/pinyin-mode'
  import { currentAutoStatus, setPinyinMode } from '../lib/pinyin-mode.svelte'
  import { resetProgress } from '../lib/progress.svelte'
  import { serviceWorkerActive } from '../lib/pwa.svelte'
  import { SPEAK_PAUSE_MINUTES } from '../lib/lesson/speak'
  import { pauseEndLabel, resumeSpeaking, setSpeaking, speakPaused } from '../lib/speak.svelte'
  import { micSupported } from '../lib/speech/mic.svelte'
  import { go } from '../lib/router.svelte'
  import { app, saveSettings } from '../lib/state.svelte'
  import type { Settings, Theme } from '../lib/types'

  /** Stand der App in Ortszeit, etwa „29.11.2026, 11:47“ */
  const built = new Date(__BUILD_TIME__).toLocaleString('de-DE', { dateStyle: 'medium', timeStyle: 'short' })

  const themes: { id: Theme; label: string }[] = [
    { id: 'auto', label: 'Automatisch' },
    { id: 'light', label: 'Hell' },
    { id: 'dark', label: 'Dunkel' },
  ]

  async function setTheme(t: Theme) {
    app.settings.theme = t
    await saveSettings()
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

  async function toggle(key: 'unlockAll', e: Event & { currentTarget: HTMLInputElement }) {
    ;(app.settings as Settings)[key] = e.currentTarget.checked
    await saveSettings()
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
  }
</script>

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
      Geschichten und Gesprächen lassen sich die Stufe und „Töne farbig“ über das Zahnrad oben rechts umstellen, in Lektionen auch
      die Sprechübungen.</span
    >
  </div>
  <label class="card row" style="margin-top: 12px">
    <span class="spacer">
      <span>Sprechübungen</span>
      <span class="muted small block"
        >Ab und zu ein Wort nachsprechen, höchstens zweimal je Runde. Die App prüft Ton und groben Laut direkt auf dem Gerät, ohne KI,
        und lädt nichts hoch. Jede Sprechübung lässt sich überspringen; „Ich kann gerade nicht sprechen“ blendet sie {SPEAK_PAUSE_MINUTES} Minuten
        aus. Braucht das Mikrofon.{#if !micSupported()}{' '}Dieser Browser erlaubt hier kein Mikrofon, deshalb kommen gerade keine.{/if}</span
      >
      {#if app.settings.speak && speakPaused()}
        <span class="small block pause"
          >Pause bis {pauseEndLabel()} Uhr ·
          <button
            class="link"
            onclick={(e) => {
              e.preventDefault()
              resumeSpeaking()
            }}>jetzt fortsetzen</button
          ></span
        >
      {/if}
    </span>
    <input type="checkbox" class="switch" checked={app.settings.speak} onchange={(e) => setSpeaking(e.currentTarget.checked)} />
  </label>
  <label class="card row" style="margin-top: 12px">
    <span class="spacer">
      <span>Alle Lektionen freischalten</span>
      <span class="muted small block">Zum Ausprobieren: Jede Lektion lässt sich direkt öffnen, auch ohne die davor.</span>
    </span>
    <input type="checkbox" class="switch" checked={app.settings.unlockAll} onchange={(e) => toggle('unlockAll', e)} />
  </label>

  <p class="section-title">Darstellung</p>
  <div class="segmented" role="group" aria-label="Farbschema">
    {#each themes as th (th.id)}
      <button aria-pressed={app.settings.theme === th.id} onclick={() => setTheme(th.id)}>{th.label}</button>
    {/each}
  </div>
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

  <p class="section-title">Versuche</p>
  <div class="list">
    <button class="list-item" onclick={() => go('/sprechen')}>
      <span class="spacer">
        <span class="block">Sprechen (Versuch)</span>
        <span class="muted small block">Nachsprechen und den Ton prüfen lassen – braucht das Mikrofon</span>
      </span>
      <Icon name="chevron" size={20} />
    </button>
  </div>

  <p class="section-title">Lernstand</p>
  <div class="card stack">
    <span class="muted small"
      >Abgeschlossene Lektionen, XP, Lernkartei und Tagesserie liegen nur auf diesem Gerät. Im Prototyp kann der Lernstand bei
      Updates verloren gehen.</span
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
  .tone-sample {
    font-size: 1.25em;
    white-space: nowrap;
  }
  .pause {
    margin-top: 6px;
  }
  .link {
    border: none;
    background: none;
    padding: 0;
    font: inherit;
    color: var(--accent);
    text-decoration: underline;
    cursor: pointer;
  }
</style>

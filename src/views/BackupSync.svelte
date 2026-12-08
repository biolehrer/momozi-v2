<script lang="ts">
  // Seite „Backup & Sync“ (Optionen, auch über das Sync-Symbol oben rechts): Lernstand automatisch mit einem zweiten
  // Gerät synchronisieren (lib/sync/auto.svelte.ts, Dienst in sync-worker/) und als Datei exportieren oder importieren
  // (lib/sync/share.ts, store.ts). Das Zugangswort zum Dienst ist eine Übergangslösung, solange der Dienst nur für den
  // Nutzer da ist; es steht deshalb nicht fest auf der Seite, sondern wird in einem Fenster abgefragt, wenn es gebraucht
  // wird: beim Koppeln und wenn der Dienst das gemerkte Wort abweist.
  import { onDestroy, onMount, tick } from 'svelte'
  import Header from '../components/Header.svelte'
  import Icon from '../components/Icon.svelte'
  import Popup from '../components/Popup.svelte'
  import { changePassword, setupSync, stopSync, sync, syncNow } from '../lib/sync/auto.svelte'
  import { LernstandError } from '../lib/sync/lernstand'
  import { summaryText } from '../lib/sync/merge'
  import { shareLernstand } from '../lib/sync/share'
  import { sinceText } from '../lib/sync/since'
  import { importLernstand, lernstandText } from '../lib/sync/store'

  /** jede halbe Minute neu, damit „vor 2 Min.“ stimmt */
  let now = $state(Date.now())
  const timer = setInterval(() => (now = Date.now()), 30_000)
  onDestroy(() => clearInterval(timer))

  const message = (e: unknown) => (e instanceof Error ? e.message : String(e))

  // ── Koppeln ──────────────────────────────────────────────────────────────
  let role = $state<'first' | 'second'>('first')
  let code = $state('')

  // Fenster für das Zugangswort: beim Koppeln (setup) oder wenn der Dienst das gemerkte abweist (change)
  let ask = $state<'' | 'setup' | 'change'>('')
  let password = $state('')
  let busy = $state(false)
  let askError = $state('')
  let pwInput = $state<HTMLInputElement>()

  async function openAsk(kind: 'setup' | 'change') {
    askError = ''
    password = ''
    ask = kind
    await tick()
    pwInput?.focus()
  }

  async function submitPassword() {
    busy = true
    askError = ''
    try {
      if (ask === 'change') await changePassword(password)
      else await setupSync(password, role === 'second' ? code : undefined)
      ask = ''
      code = ''
    } catch (e) {
      askError = message(e)
    } finally {
      busy = false
      password = ''
    }
  }

  const statusText = $derived.by(() => {
    if (sync.status === 'laeuft') return 'Synchronisiert gerade …'
    if (sync.status === 'offline') return 'Ohne Netz. Die App synchronisiert, sobald wieder Netz da ist.'
    if (sync.status === 'fehler') return sync.message
    if (sync.lastAt) return `Zuletzt synchronisiert ${sinceText(sync.lastAt, now)}.`
    return 'Noch nicht synchronisiert.'
  })

  // Code weitergeben
  let copied = $state(false)
  async function copyCode() {
    try {
      await navigator.clipboard.writeText(sync.code)
      copied = true
      setTimeout(() => (copied = false), 2000)
    } catch {
      /* ohne Zugriff auf die Zwischenablage: Der Code steht ja da */
    }
  }
  const canShare = typeof navigator !== 'undefined' && !!navigator.share
  async function shareCode() {
    try {
      await navigator.share({ text: sync.code })
    } catch {
      /* abgebrochen */
    }
  }

  // Beenden: erst nachfragen (zweiter Tipp)
  let confirm = $state<'' | 'stop' | 'wipe'>('')
  let stopError = $state('')
  async function stop(wipe: boolean) {
    const want = wipe ? 'wipe' : 'stop'
    if (confirm !== want) {
      confirm = want
      return
    }
    stopError = ''
    try {
      await stopSync(wipe)
    } catch (e) {
      stopError = message(e)
    }
    confirm = ''
  }

  // ── Datei ────────────────────────────────────────────────────────────────
  /** Die Datei liegt schon bereit, wenn man tippt, denn Safari teilt nur direkt aus einem Tippen heraus */
  let lernstand = $state<string | null>(null)
  const prepare = () =>
    lernstandText()
      .then((t) => (lernstand = t))
      .catch(() => {})
  onMount(prepare)
  // nach einem Sync mit Neuem die Datei neu bereitlegen
  $effect(() => {
    if (sync.lastAt) void prepare()
  })

  let shareNote = $state('')
  async function exportFile() {
    if (!lernstand) return
    const r = await shareLernstand(lernstand)
    shareNote = r === 'downloaded' ? 'Die Datei liegt bei deinen Downloads.' : ''
  }

  /** Datei wählen, mit dem Stand hier zusammenführen, danach die App neu laden */
  let fileInput = $state<HTMLInputElement>()
  let importing = $state(false)
  let importNote = $state<{ text: string; changed: boolean; error?: boolean } | null>(null)
  async function importFile(e: Event & { currentTarget: HTMLInputElement }) {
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
        text:
          err instanceof LernstandError
            ? err.message
            : 'Das Importieren hat nicht geklappt. Der Lernstand hier ist unverändert.',
        changed: false,
        error: true,
      }
    } finally {
      importing = false
    }
  }
</script>

<svelte:head><title>Backup & Sync – Momozì 2</title></svelte:head>

<Header title="Backup & Sync" backTo="/einstellungen" />

<div class="page no-dock">
  {#if sync.available}
    <p class="section-title">Geräte synchronisieren</p>
    {#if !sync.configured}
      <div class="list">
        <div class="list-item stacked">
          <span class="small">
            Dein Lernstand gleicht sich dann von selbst zwischen deinen Geräten ab, etwa Handy und iPad: beim Öffnen der App
            und nach jeder Runde. Ohne Netz lernst du normal weiter.
          </span>
          <div class="segmented" role="group" aria-label="Neue Sync-Kette oder Gerät hinzufügen">
            <button aria-pressed={role === 'first'} onclick={() => (role = 'first')}>Neue Sync-Kette</button>
            <button aria-pressed={role === 'second'} onclick={() => (role = 'second')}>Gerät hinzufügen</button>
          </div>
          {#if role === 'first'}
            <span class="muted small">Startet die Sync-Kette mit einem Kopplungscode. Mit ihm fügst du danach deine anderen Geräte hinzu.</span>
            <button class="btn primary" onclick={() => openAsk('setup')}>Kopplungscode erstellen</button>
          {:else}
            <label class="muted small" for="sync-code">Kopplungscode von einem Gerät, das schon synchronisiert (Backup & Sync)</label>
            <input
              id="sync-code"
              class="input code-input"
              autocomplete="off"
              autocapitalize="characters"
              spellcheck="false"
              placeholder="XXXX-XXXX-XXXX-XXXX-XXXX"
              bind:value={code}
              onkeydown={(e) => e.key === 'Enter' && code.trim() && openAsk('setup')}
            />
            <button class="btn primary" disabled={!code.trim()} onclick={() => openAsk('setup')}>Hinzufügen</button>
          {/if}
        </div>
      </div>
    {:else}
      <div class="list">
        <div class="list-item stacked" role="status">
          <span class="label" class:bad={sync.status === 'fehler'}>{statusText}</span>
          {#if sync.message && sync.status === 'ok'}<span class="muted small">{sync.message}</span>{/if}
        </div>
        {#if sync.badPassword}
          <button class="list-item" onclick={() => openAsk('change')}>
            <span class="grow label">Zugangswort neu eingeben</span>
            <Icon name="chevron" size={20} />
          </button>
        {/if}
        <button class="list-item" disabled={sync.status === 'laeuft'} onclick={() => void syncNow()}>
          <span class="grow label">Jetzt synchronisieren</span>
          <span class="spin" class:on={sync.status === 'laeuft'}><Icon name="sync" size={20} /></span>
        </button>
        <div class="list-item stacked">
          <span class="muted small">Kopplungscode</span>
          <span class="code" aria-label="Kopplungscode">{sync.code}</span>
          <span class="muted small">
            Weiteres Gerät: dort Optionen → Backup & Sync → Gerät hinzufügen. Behalte den Code für dich, er ist zugleich der
            Schlüssel zu deinem Lernstand.
          </span>
          <span class="row">
            <button class="btn small" onclick={copyCode}>{copied ? 'Kopiert' : 'Kopieren'}</button>
            {#if canShare}<button class="btn small" onclick={shareCode}>Teilen</button>{/if}
          </span>
        </div>
      </div>
    {/if}
  {/if}

  <p class="section-title">Lernstand als Datei</p>
  <div class="list">
    <button class="list-item" disabled={!lernstand} onclick={exportFile}>
      <span class="grow">
        <span class="label block">Lernstand exportieren</span>
        <span class="muted small block">{shareNote || 'Als Datei, etwa als Sicherung oder für ein anderes Gerät'}</span>
      </span>
      <Icon name="share" size={20} />
    </button>
    <button class="list-item" disabled={importing} onclick={() => fileInput?.click()}>
      <span class="grow">
        <span class="label block">Lernstand importieren</span>
        <span class="muted small block">Beide Stände werden zusammengeführt, nichts geht verloren.</span>
      </span>
      <Icon name="download" size={20} />
    </button>
    <input type="file" accept=".json,.txt,application/json,text/plain" hidden bind:this={fileInput} onchange={importFile} />
    {#if importNote}
      <div class="list-item" role="status">
        <span class="grow small" class:bad={importNote.error}>{importNote.text}</span>
        {#if importNote.changed}<button class="btn small" onclick={() => location.reload()}>Weiter</button>{/if}
      </div>
    {/if}
  </div>

  {#if sync.configured}
    <p class="section-title">Synchronisieren beenden</p>
    <div class="list">
      <button class="list-item danger" class:confirm={confirm === 'stop'} onclick={() => stop(false)}>
        <span class="grow">
          <span class="label block">{confirm === 'stop' ? 'Wirklich beenden? Noch einmal tippen' : 'Auf diesem Gerät beenden'}</span>
          <span class="muted small block">Der Lernstand hier bleibt. Deine anderen Geräte synchronisieren weiter.</span>
        </span>
      </button>
      <button class="list-item danger" class:confirm={confirm === 'wipe'} onclick={() => stop(true)}>
        <span class="grow">
          <span class="label block">{confirm === 'wipe' ? 'Wirklich löschen? Noch einmal tippen' : 'Beenden und Stand beim Dienst löschen'}</span>
          <span class="muted small block">Die Lernstände auf den Geräten bleiben. Beende vorher auf deinen anderen Geräten, sonst legen sie den Stand wieder an.</span>
        </span>
      </button>
      {#if confirm}
        <button class="list-item" onclick={() => (confirm = '')}><span class="grow">Abbrechen</span></button>
      {/if}
    </div>
    {#if stopError}<p class="bad small" role="alert">{stopError}</p>{/if}
  {/if}

  <p class="foot muted small">
    Beim Synchronisieren wird der Lernstand auf dem Gerät verschlüsselt, bevor er es verlässt; den Schlüssel kennt nur der
    Kopplungscode. Farbschema, Schriftgröße, Klänge, Vibration und Tastatur bleiben je Gerät, auch beim Importieren.
  </p>
</div>

{#if ask}
  <Popup title="Zugangswort" sheet onclose={() => !busy && (ask = '')}>
    <form
      class="ask"
      onsubmit={(e) => {
        e.preventDefault()
        void submitPassword()
      }}
    >
      <p class="small">
        {ask === 'change'
          ? 'Der Sync-Dienst nimmt das gemerkte Zugangswort nicht mehr an. Gib das neue ein.'
          : 'Der Sync-Dienst ist durch ein Zugangswort geschützt. Die App merkt es sich auf diesem Gerät.'}
      </p>
      <input
        bind:this={pwInput}
        class="input"
        type="password"
        autocomplete="off"
        aria-label="Zugangswort"
        bind:value={password}
      />
      {#if askError}<p class="bad small" role="alert">{askError}</p>{/if}
      <button class="btn primary" type="submit" disabled={busy || !password.trim()}>
        {busy ? 'Einen Moment …' : ask === 'change' ? 'Speichern' : role === 'first' ? 'Code erstellen' : 'Hinzufügen'}
      </button>
    </form>
  </Popup>
{/if}

<style>
  .stacked {
    flex-direction: column;
    align-items: stretch;
    gap: 10px;
  }
  .segmented {
    margin-top: 4px;
  }
  .code-input,
  .code {
    font-family: ui-monospace, 'SF Mono', Menlo, Consolas, monospace;
    letter-spacing: 0.04em;
  }
  .code {
    font-size: 1.15rem;
    font-weight: 600;
    white-space: nowrap;
    user-select: all;
    -webkit-user-select: all;
  }
  .row {
    display: flex;
    gap: 8px;
  }
  .ask {
    display: flex;
    flex-direction: column;
    gap: 12px;
    padding-bottom: 4px;
  }
  .ask p {
    margin: 0;
  }
  .spin {
    display: inline-flex;
    color: var(--muted);
  }
  .spin.on {
    animation: spin 1s linear infinite;
  }
  @keyframes spin {
    to {
      transform: rotate(360deg);
    }
  }
  @media (prefers-reduced-motion: reduce) {
    .spin.on {
      animation: none;
    }
  }
  .bad {
    color: var(--bad);
  }
  .danger {
    color: var(--bad);
  }
  .danger .muted {
    color: var(--muted);
  }
  .danger.confirm {
    background: var(--bad-soft);
  }
  .foot {
    margin: 16px 2px 0;
  }
</style>

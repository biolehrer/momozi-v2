<script lang="ts" module>
  /** Kopplungscode aus einem geöffneten Link, bis das Gerät hinzugefügt ist */
  let linkCode: string | null = null
</script>

<script lang="ts">
  // Seite „Backup & Sync“ (Optionen, auch über das Sync-Symbol oben rechts): Lernstand automatisch mit einem zweiten
  // Gerät synchronisieren (lib/sync/auto.svelte.ts, Dienst in sync-worker/) und als Datei exportieren oder importieren
  // (lib/sync/share.ts, store.ts). Das Zugangswort zum Dienst ist eine Übergangslösung, solange der Dienst nicht für
  // alle offen ist; es steht deshalb nicht fest auf der Seite, sondern wird in einem Fenster abgefragt, wenn es
  // gebraucht wird: beim Koppeln und wenn der Dienst das gemerkte Wort abweist.
  import { onDestroy, onMount, tick } from 'svelte'
  import Header from '../components/Header.svelte'
  import Icon from '../components/Icon.svelte'
  import Popup from '../components/Popup.svelte'
  import QrCode from '../components/QrCode.svelte'
  import QrScanner from '../components/QrScanner.svelte'
  import { route } from '../lib/router.svelte'
  import { changePassword, setupSync, stopSync, sync, syncNow } from '../lib/sync/auto.svelte'
  import { LernstandError } from '../lib/sync/lernstand'
  import { codeFromScan, PAIR_PARAM, pairLink } from '../lib/sync/pairlink'
  import { summaryText } from '../lib/sync/merge'
  import { shareLernstand } from '../lib/sync/share'
  import { sinceText } from '../lib/sync/since'
  import { importLernstand, lernstandText } from '../lib/sync/store'
  import { disclose } from '../lib/disclose'
  import { SNAPPY, enter } from '../lib/motion'

  /** jede halbe Minute neu, damit „vor 2 Min.“ stimmt */
  let now = $state(Date.now())
  const timer = setInterval(() => (now = Date.now()), 30_000)
  onDestroy(() => clearInterval(timer))

  const message = (e: unknown) => (e instanceof Error ? e.message : String(e))

  // ── Koppeln ──────────────────────────────────────────────────────────────
  // Ein Gerät startet die Sync-Kette und zeigt danach einen QR-Code; weitere Geräte scannen ihn in der App (wie bei
  // anderen Diensten zuerst QR-Code, den Code zum Abtippen nur, wenn das nicht klappt). Jeder Schritt ist ein Fenster,
  // das aus seiner Zeile wächst (components/Popup.svelte): Zugangswort, Kamera, QR-Code.
  let role = $state<'first' | 'second'>('first')
  let code = $state('')
  let scanning = $state(false)
  /** Code abtippen statt scannen: steht dann im Fenster mit dem Zugangswort */
  let typing = $state(false)
  /** Fenster mit dem QR-Code zum Hinzufügen offen (gleich nach dem Start der Kette von selbst) */
  let showQr = $state(false)

  const link = $derived(sync.code ? pairLink(sync.code.replace(/-/g, ''), location.origin + location.pathname) : '')

  function startChain() {
    role = 'first'
    typing = false
    void openAsk('setup')
  }

  function addDevice() {
    role = 'second'
    typing = false
    scanning = true
  }

  function scanned(text: string) {
    scanning = false
    code = codeFromScan(text) ?? ''
    void openAsk('setup')
  }

  function typeCode() {
    scanning = false
    typing = true
    code = ''
    void openAsk('setup')
  }

  // Link aus dem QR-Code mit der Kamera-App geöffnet: Code übernehmen und nach dem Zugangswort fragen. Der Code
  // verschwindet gleich aus der Adresse, damit er nicht im Verlauf bleibt; bis zum Hinzufügen merkt ihn linkCode (die
  // Seite kann beim Start der App noch einmal neu aufgebaut werden).
  onMount(() => {
    if (route.query.has(PAIR_PARAM)) {
      linkCode = codeFromScan(route.query.get(PAIR_PARAM) ?? '')
      history.replaceState(history.state, '', '#/sync')
    }
    if (linkCode && !sync.configured) {
      role = 'second'
      code = linkCode
      void openAsk('setup')
    }
  })

  // Fenster für das Zugangswort: beim Koppeln (setup) oder wenn der Dienst das gemerkte abweist (change)
  let ask = $state<'' | 'setup' | 'change'>('')
  let password = $state('')
  let busy = $state(false)
  let askError = $state('')
  let pwInput = $state<HTMLInputElement>()
  let codeInput = $state<HTMLInputElement>()
  /** Fenster mit dem Zugangswort fragt auch nach dem Code (abtippen statt scannen) */
  const askCode = $derived(ask === 'setup' && role === 'second' && typing)

  async function openAsk(kind: 'setup' | 'change') {
    askError = ''
    password = ''
    ask = kind
    await tick()
    ;(askCode ? codeInput : pwInput)?.focus()
  }

  async function submitPassword() {
    busy = true
    askError = ''
    try {
      if (ask === 'change') await changePassword(password)
      else await setupSync(password, role === 'second' ? code : undefined)
      // Nach dem Start der Kette gleich den QR-Code zeigen, sobald das Fenster mit dem Zugangswort zu ist
      if (ask === 'setup' && role === 'first') setTimeout(() => (showQr = true), QR_AFTER_MS)
      linkCode = null
      ask = ''
      code = ''
      typing = false
    } catch (e) {
      askError = message(e)
    } finally {
      busy = false
      password = ''
    }
  }

  /** so lange läuft das Fenster mit dem Zugangswort zu, bevor der QR-Code aufgeht */
  const QR_AFTER_MS = 320

  /** Zustand als Symbol vor der Statuszeile */
  const statusIcon = $derived(
    sync.status === 'fehler' || sync.status === 'offline' ? 'notice' : sync.status === 'laeuft' ? 'sync' : 'check',
  )
  const statusTitle = $derived(sync.status === 'fehler' ? 'Synchronisieren klappt gerade nicht' : 'Synchronisieren ist an')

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

  // Beenden: erst in einem Fenster nachfragen
  let confirm = $state<'' | 'stop' | 'wipe'>('')
  let stopError = $state('')
  let stopping = $state(false)
  async function stop(wipe: boolean) {
    stopError = ''
    stopping = true
    try {
      await stopSync(wipe)
    } catch (e) {
      stopError = message(e)
    }
    stopping = false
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
        <button class="list-item" onclick={startChain}>
          <span class="row-icon" aria-hidden="true"><Icon name="sync" size={22} /></span>
          <span class="grow">
            <span class="label block">Neue Sync-Kette starten</span>
            <span class="muted small block">Auf deinem ersten Gerät. Weitere fügst du danach per QR-Code hinzu.</span>
          </span>
          <Icon name="chevron" size={20} />
        </button>
        <button class="list-item" onclick={addDevice}>
          <span class="row-icon" aria-hidden="true"><Icon name="camera" size={22} /></span>
          <span class="grow">
            <span class="label block">Einer Sync-Kette beitreten</span>
            <span class="muted small block">QR-Code eines Geräts scannen, das schon synchronisiert</span>
          </span>
          <Icon name="chevron" size={20} />
        </button>
      </div>
      <p class="note muted small">
        Dein Lernstand gleicht sich dann von selbst zwischen deinen Geräten ab, etwa Handy und iPad: beim Öffnen der App und
        nach jeder Runde. Ohne Netz lernst du normal weiter.
      </p>
    {:else}
      <div class="list">
        <div class="list-item" role="status">
          {#key statusIcon}
            <span class="row-icon state {sync.status}" aria-hidden="true" in:enter={{ scale: 0.5, spring: SNAPPY }}
              ><Icon name={statusIcon} size={22} /></span
            >
          {/key}
          <span class="grow">
            <span class="label block" class:bad={sync.status === 'fehler'}>{statusTitle}</span>
            <span class="muted small block">{statusText}</span>
            {#if sync.message && sync.status === 'ok'}<span class="muted small block">{sync.message}</span>{/if}
          </span>
        </div>
        {#if sync.badPassword}
          <button class="list-item" onclick={() => openAsk('change')}>
            <span class="row-icon" aria-hidden="true"><Icon name="key" size={22} /></span>
            <span class="grow label">Zugangswort neu eingeben</span>
            <Icon name="chevron" size={20} />
          </button>
        {/if}
        <button class="list-item" disabled={sync.status === 'laeuft'} onclick={() => void syncNow()}>
          <span class="row-icon" aria-hidden="true"><span class="spin" class:on={sync.status === 'laeuft'}><Icon name="sync" size={22} /></span></span>
          <span class="grow label">Jetzt synchronisieren</span>
        </button>
        <button class="list-item" onclick={() => (showQr = true)}>
          <span class="row-icon" aria-hidden="true"><Icon name="qr" size={22} /></span>
          <span class="grow">
            <span class="label block">Gerät hinzufügen</span>
            <span class="muted small block">QR-Code zeigen, für ein weiteres Gerät, etwa Handy oder iPad</span>
          </span>
          <Icon name="chevron" size={20} />
        </button>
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
      <div class="list-item" role="status" in:enter={{ y: -8 }}>
        <span class="grow small" class:bad={importNote.error}>{importNote.text}</span>
        {#if importNote.changed}<button class="btn small" onclick={() => location.reload()}>Weiter</button>{/if}
      </div>
    {/if}
  </div>

  {#if sync.configured}
    <p class="section-title">Synchronisieren beenden</p>
    <div class="list">
      <button class="list-item danger" onclick={() => (confirm = 'stop')}>
        <span class="grow">
          <span class="label block">Auf diesem Gerät beenden</span>
          <span class="muted small block">Der Lernstand hier bleibt. Deine anderen Geräte synchronisieren weiter.</span>
        </span>
      </button>
      <button class="list-item danger" onclick={() => (confirm = 'wipe')}>
        <span class="grow">
          <span class="label block">Beenden und Stand beim Dienst löschen</span>
          <span class="muted small block">Die Lernstände auf den Geräten bleiben. Beende vorher auf deinen anderen Geräten, sonst legen sie den Stand wieder an.</span>
        </span>
      </button>
    </div>
    {#if stopError}<p class="bad small" role="alert" in:enter={{ y: -8 }}>{stopError}</p>{/if}
  {/if}

  <p class="foot muted small">
    Beim Synchronisieren wird der Lernstand auf dem Gerät verschlüsselt, bevor er es verlässt; den Schlüssel kennt nur der
    Kopplungscode. Farbschema, Schriftgröße, Klänge, Vibration und Tastatur bleiben je Gerät, auch beim Importieren.
  </p>
</div>

{#if scanning}
  <QrScanner
    title="QR-Code scannen"
    hint="Halte die Kamera auf den QR-Code unter Backup & Sync auf deinem anderen Gerät."
    accept={(t) => codeFromScan(t) !== null}
    onresult={scanned}
    onclose={() => (scanning = false)}
    fallback="Klappt nicht? Code abtippen"
    onfallback={typeCode}
  />
{/if}

{#if showQr}
  <Popup title="Gerät hinzufügen" sheet onclose={() => (showQr = false)}>
    <div class="qr-box">
      <QrCode text={link} label="QR-Code zum Hinzufügen eines Geräts" />
      <p class="small">
        Auf dem anderen Gerät: Optionen → Backup & Sync → Einer Sync-Kette beitreten. Oder einfach mit der Kamera-App
        scannen.
      </p>
      <p class="muted small">Behalte den Code für dich, er ist zugleich der Schlüssel zu deinem Lernstand.</p>
      <details class="code-more" {@attach disclose}>
        <summary class="link small">Klappt nicht? Code zum Abtippen zeigen</summary>
        <div class="code-box">
          <span class="code" aria-label="Kopplungscode">{sync.code}</span>
          <span class="row">
            <button class="btn small" onclick={copyCode}>{copied ? 'Kopiert' : 'Kopieren'}</button>
            {#if canShare}<button class="btn small" onclick={shareCode}>Teilen</button>{/if}
          </span>
        </div>
      </details>
    </div>
    {#snippet footer()}
      <button class="btn primary wide-btn" onclick={() => (showQr = false)}>Fertig</button>
    {/snippet}
  </Popup>
{/if}

{#if confirm}
  {@const wipe = confirm === 'wipe'}
  <Popup title={wipe ? 'Stand beim Dienst löschen?' : 'Synchronisieren beenden?'} sheet={!wipe} onclose={() => !stopping && (confirm = '')}>
    <div class="ask">
      <p>
        {wipe
          ? 'Synchronisieren endet, und der verschlüsselte Stand beim Sync-Dienst wird gelöscht. Die Lernstände auf den Geräten bleiben. Beende vorher auf deinen anderen Geräten, sonst legen sie den Stand wieder an.'
          : 'Dieses Gerät synchronisiert nicht mehr. Der Lernstand hier bleibt, deine anderen Geräte synchronisieren weiter.'}
      </p>
      <div class="ask-row">
        <button class="btn" onclick={() => (confirm = '')}>Abbrechen</button>
        <button class="btn bad" class:sure={wipe} disabled={stopping} onclick={() => stop(wipe)}>{wipe ? 'Löschen' : 'Beenden'}</button>
      </div>
    </div>
  </Popup>
{/if}

{#if ask}
  <Popup title={askCode ? 'Gerät hinzufügen' : 'Zugangswort'} sheet onclose={() => !busy && (ask = '')}>
    <form
      class="ask"
      onsubmit={(e) => {
        e.preventDefault()
        void submitPassword()
      }}
    >
      {#if askCode}
        <label class="field">
          <span class="small">Kopplungscode, das andere Gerät zeigt ihn unter dem QR-Code</span>
          <input
            bind:this={codeInput}
            class="input code-input"
            autocomplete="off"
            autocapitalize="characters"
            spellcheck="false"
            placeholder="XXXX-XXXX-XXXX-XXXX-XXXX"
            bind:value={code}
          />
        </label>
      {/if}
      <label class="field">
        <span class="small">
          {ask === 'change'
            ? 'Der Sync-Dienst nimmt das gemerkte Zugangswort nicht mehr an. Gib das neue ein.'
            : 'Der Sync-Dienst ist durch ein Zugangswort geschützt. Die App merkt es sich auf diesem Gerät.'}
        </span>
        <input bind:this={pwInput} class="input" type="password" autocomplete="off" aria-label="Zugangswort" bind:value={password} />
      </label>
      {#if askError}<p class="bad small" role="alert" in:enter={{ y: -6 }}>{askError}</p>{/if}
      <button class="btn primary" type="submit" disabled={busy || !password.trim() || (askCode && !code.trim())}>
        {busy ? 'Einen Moment …' : ask === 'change' ? 'Speichern' : role === 'first' ? 'Code erstellen' : 'Hinzufügen'}
      </button>
    </form>
  </Popup>
{/if}

<style>
  /* Zeilen mit Symbol vorn (wie in den Einstellungen von iOS), Bezeichnung kräftig, Erklärung klein darunter */
  .list-item {
    gap: 14px;
    padding: 12px 16px;
  }
  .label {
    font-weight: 600;
  }
  .list-item .muted.block {
    margin-top: 2px;
  }
  .row-icon {
    flex: none;
    display: grid;
    place-items: center;
    width: 36px;
    height: 36px;
    border-radius: 10px;
    background: var(--surface-2);
    color: var(--ink);
  }
  .state.ok,
  .state.laeuft {
    background: var(--good-soft);
    color: var(--good);
  }
  .state.offline {
    color: var(--muted);
  }
  .state.fehler {
    background: var(--bad-soft);
    color: var(--bad);
  }
  .note {
    margin: 8px 16px 0;
    line-height: 1.4;
  }
  /* Fenster „Gerät hinzufügen“: QR-Code mittig, Code zum Abtippen klappt darunter auf */
  .qr-box {
    display: flex;
    flex-direction: column;
    align-items: center;
    text-align: center;
    gap: 10px;
  }
  .qr-box p {
    margin: 0;
    max-width: 34ch;
  }
  .code-more {
    width: 100%;
  }
  .code-more summary {
    list-style: none;
    display: block;
    width: fit-content;
    margin: 0 auto;
  }
  .code-more summary::-webkit-details-marker {
    display: none;
  }
  .code-box {
    display: flex;
    flex-direction: column;
    align-items: center;
    gap: 10px;
    padding: 8px 0 4px;
  }
  .wide-btn {
    width: 100%;
  }
  .field {
    display: flex;
    flex-direction: column;
    gap: 6px;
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
  .link {
    align-self: center;
    background: none;
    border: 0;
    padding: 4px 8px;
    color: var(--muted);
    text-decoration: underline;
    text-underline-offset: 3px;
    cursor: pointer;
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
  .ask-row {
    display: grid;
    grid-template-columns: 1fr 1fr;
    gap: 10px;
    margin-top: 8px;
  }
  .btn.bad.sure {
    background: var(--bad);
    border-color: var(--bad);
    color: var(--bg);
  }
  .foot {
    margin: 16px 2px 0;
  }
</style>

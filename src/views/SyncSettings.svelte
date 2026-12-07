<script lang="ts">
  // Seite „Geräte abgleichen“ (Optionen → Geräte abgleichen): automatischen Abgleich mit einem zweiten Gerät einrichten,
  // Stand zeigen, beenden. Logik in lib/sync/auto.svelte.ts, Dienst in sync-worker/.
  import { onDestroy } from 'svelte'
  import Header from '../components/Header.svelte'
  import { setupSync, stopSync, sync, syncNow } from '../lib/sync/auto.svelte'
  import { sinceText } from '../lib/sync/since'

  /** jede halbe Minute neu, damit „vor 2 Min.“ stimmt */
  let now = $state(Date.now())
  const tick = setInterval(() => (now = Date.now()), 30_000)
  onDestroy(() => clearInterval(tick))

  // Einrichten
  let role = $state<'first' | 'second'>('first')
  let password = $state('')
  let code = $state('')
  let busy = $state(false)
  let error = $state('')

  async function setup() {
    busy = true
    error = ''
    try {
      await setupSync(password, role === 'second' ? code : undefined)
      password = ''
      code = ''
    } catch (e) {
      error = e instanceof Error ? e.message : String(e)
    } finally {
      busy = false
    }
  }

  const statusText = $derived.by(() => {
    if (sync.status === 'laeuft') return 'Gleicht gerade ab …'
    if (sync.status === 'offline') return 'Ohne Netz. Die App gleicht ab, sobald wieder Netz da ist.'
    if (sync.status === 'fehler') return sync.message
    if (sync.lastAt) return `Zuletzt abgeglichen ${sinceText(sync.lastAt, now)}.`
    return 'Noch nicht abgeglichen.'
  })

  // Code weitergeben
  let copied = $state(false)
  async function copyCode() {
    try {
      await navigator.clipboard.writeText(sync.code)
      copied = true
      setTimeout(() => (copied = false), 2000)
    } catch {
      /* ohne Zugriff auf die Zwischenablage: Code steht ja da */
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
      stopError = e instanceof Error ? e.message : String(e)
    }
    confirm = ''
  }
</script>

<svelte:head><title>Geräte abgleichen – Momozì 2</title></svelte:head>

<Header title="Geräte abgleichen" backTo="/einstellungen" />

<div class="page no-dock">
  {#if !sync.configured}
    <p class="lead">
      Dein Lernstand gleicht sich dann von selbst zwischen zwei Geräten ab, etwa Handy und iPad: beim Öffnen der App und
      nach jeder Runde. Ohne Netz lernst du normal weiter, der Abgleich kommt später.
    </p>

    <div class="segmented" role="group" aria-label="Welches Gerät ist das?">
      <button aria-pressed={role === 'first'} onclick={() => (role = 'first')}>Erstes Gerät</button>
      <button aria-pressed={role === 'second'} onclick={() => (role = 'second')}>Zweites Gerät</button>
    </div>
    <p class="muted small hint">
      {role === 'first'
        ? 'Hier entsteht ein Kopplungscode. Den tippst du danach auf dem zweiten Gerät ein.'
        : 'Den Kopplungscode zeigt das erste Gerät auf dieser Seite an.'}
    </p>

    <form
      class="stack form"
      onsubmit={(e) => {
        e.preventDefault()
        void setup()
      }}
    >
      <div class="field">
        <label for="sync-pw">Zugangswort</label>
        <input id="sync-pw" class="input" type="password" autocomplete="off" bind:value={password} />
      </div>
      {#if role === 'second'}
        <div class="field">
          <label for="sync-code">Kopplungscode</label>
          <input
            id="sync-code"
            class="input code-input"
            autocomplete="off"
            autocapitalize="characters"
            spellcheck="false"
            placeholder="XXXX-XXXX-XXXX-XXXX-XXXX"
            bind:value={code}
          />
        </div>
      {/if}
      {#if error}<p class="bad small" role="alert">{error}</p>{/if}
      <button class="btn primary" type="submit" disabled={busy || !password.trim() || (role === 'second' && !code.trim())}>
        {busy ? 'Einen Moment …' : role === 'first' ? 'Kopplungscode erstellen' : 'Koppeln'}
      </button>
    </form>

    <p class="foot muted small">
      Der Lernstand wird auf dem Gerät verschlüsselt, bevor er es verlässt. Den Schlüssel kennt nur der Kopplungscode; der
      Abgleich-Dienst speichert nur einen unlesbaren Block. Farbschema, Schriftgröße, Klänge, Vibration und Tastatur
      bleiben je Gerät.
    </p>
  {:else}
    <div class="list">
      <div class="list-item stacked" role="status">
        <span class="label">{statusText}</span>
        {#if sync.message && sync.status === 'ok'}<span class="muted small">{sync.message}</span>{/if}
      </div>
      <button class="list-item" disabled={sync.status === 'laeuft'} onclick={() => void syncNow()}>
        <span class="grow label">Jetzt abgleichen</span>
      </button>
    </div>

    <p class="section-title">Kopplungscode</p>
    <div class="list">
      <div class="list-item stacked">
        <span class="code" aria-label="Kopplungscode">{sync.code}</span>
        <span class="muted small">
          Auf dem anderen Gerät: Optionen → Geräte abgleichen → Zweites Gerät, dazu das Zugangswort. Behalte den Code für
          dich: Wer ihn und das Zugangswort hat, kann deinen Lernstand lesen.
        </span>
        <span class="row">
          <button class="btn small" onclick={copyCode}>{copied ? 'Kopiert' : 'Kopieren'}</button>
          {#if canShare}<button class="btn small" onclick={shareCode}>Teilen</button>{/if}
        </span>
      </div>
    </div>

    <p class="section-title">Beenden</p>
    <div class="list">
      <button class="list-item danger" class:confirm={confirm === 'stop'} onclick={() => stop(false)}>
        <span class="grow">
          <span class="label block">{confirm === 'stop' ? 'Wirklich beenden? Noch einmal tippen' : 'Abgleich auf diesem Gerät beenden'}</span>
          <span class="muted small block">Der Lernstand hier bleibt. Das andere Gerät gleicht weiter mit dem Dienst ab.</span>
        </span>
      </button>
      <button class="list-item danger" class:confirm={confirm === 'wipe'} onclick={() => stop(true)}>
        <span class="grow">
          <span class="label block">{confirm === 'wipe' ? 'Wirklich löschen? Noch einmal tippen' : 'Beenden und Stand beim Dienst löschen'}</span>
          <span class="muted small block">Die Lernstände auf deinen Geräten bleiben. Danach neu koppeln, mit neuem Code.</span>
        </span>
      </button>
      {#if confirm}
        <button class="list-item" onclick={() => (confirm = '')}><span class="grow">Abbrechen</span></button>
      {/if}
    </div>
    {#if stopError}<p class="bad small" role="alert">{stopError}</p>{/if}
  {/if}
</div>

<style>
  .stacked {
    flex-direction: column;
    align-items: flex-start;
    gap: 6px;
  }
  .lead {
    margin: 4px 0 16px;
  }
  .hint {
    margin: 8px 2px 16px;
  }
  .form {
    gap: 14px;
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
    margin-top: 4px;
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

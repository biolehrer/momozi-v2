<script lang="ts">
  import Header from '../components/Header.svelte'
  import Icon from '../components/Icon.svelte'
  import { serviceWorkerActive } from '../lib/pwa.svelte'
  import { go } from '../lib/router.svelte'
  import { app, saveSettings } from '../lib/state.svelte'
  import type { Theme } from '../lib/types'

  const themes: { id: Theme; label: string }[] = [
    { id: 'auto', label: 'Automatisch' },
    { id: 'light', label: 'Hell' },
    { id: 'dark', label: 'Dunkel' },
  ]

  async function setTheme(t: Theme) {
    app.settings.theme = t
    await saveSettings()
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
        >Pinyin in der Farbe seines Tons: <span class="tone1">mā</span> <span class="tone2">má</span> <span class="tone3">mǎ</span>
        <span class="tone4">mà</span> <span class="tone5">ma</span></span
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

  <p class="section-title">Über</p>
  <div class="list">
    <button class="list-item" onclick={() => go('/lizenzen')}>
      <span class="spacer">Quellen &amp; Lizenzen</span>
      <Icon name="chevron" size={20} />
    </button>
  </div>
  <p class="muted small" style="margin: 16px 4px">
    Version {__APP_VERSION__} · {serviceWorkerActive() ? 'offline verfügbar' : 'Offline-Modus noch nicht aktiv'}
  </p>
</div>

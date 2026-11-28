<script lang="ts">
  import { onMount } from 'svelte'
  import TabBar from './components/TabBar.svelte'
  import Icon from './components/Icon.svelte'
  import Logo from './components/Logo.svelte'
  import { loadWordList } from './lib/data'
  import { scheduleWarmUp } from './lib/offline.svelte'
  import { applyUpdate, pwa } from './lib/pwa.svelte'
  import { route } from './lib/router.svelte'
  import { app, initApp } from './lib/state.svelte'
  import Characters from './views/Characters.svelte'
  import Licenses from './views/Licenses.svelte'
  import Path from './views/Path.svelte'
  import Settings from './views/Settings.svelte'
  import Words from './views/Words.svelte'

  let error = $state('')

  onMount(() => {
    initApp().catch((e) => (error = e instanceof Error ? e.message : String(e)))
  })

  const viewKey = $derived(route.path + '?' + route.query.toString())
  const narrow = $derived(['/einstellungen', '/lizenzen'].includes(route.path))

  $effect(() => {
    void viewKey
    window.scrollTo(0, 0)
  })

  // Offline-Vorrat: Aussprache der nächsten Inhalte vorladen. Bis der Lernpfad steht: HSK 1.
  $effect(() => {
    if (!app.ready) return
    scheduleWarmUp(async () => (await loadWordList('hsk1')).words)
  })
</script>

{#if error}
  <div class="page">
    <h1>Hoppla</h1>
    <p>Die App konnte nicht starten: {error}</p>
    <button class="btn" onclick={() => location.reload()}>Neu laden</button>
  </div>
{:else if !app.ready}
  <div class="splash" role="status" aria-label="Lädt"><Logo size={88} /></div>
{:else}
  <div class="shell nav" class:narrow>
    {#key viewKey}
      {#if route.path === '/zeichen'}
        <Characters />
      {:else if route.path === '/woerter'}
        <Words />
      {:else if route.path === '/einstellungen'}
        <Settings />
      {:else if route.path === '/lizenzen'}
        <Licenses />
      {:else}
        <Path />
      {/if}
    {/key}
    <TabBar />
    {#if pwa.needRefresh}
      <div class="update fade-in" role="status">
        <span class="grow">Neue Version verfügbar</span>
        <button class="btn small primary" onclick={applyUpdate}>Aktualisieren</button>
        <button class="icon-btn" aria-label="Später" onclick={() => (pwa.needRefresh = false)}><Icon name="close" size={18} /></button>
      </div>
    {/if}
  </div>
{/if}

<style>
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
    box-shadow: 0 6px 24px rgb(0 0 0 / 0.15);
    font-weight: 600;
  }
  .grow {
    flex: 1;
  }
  .splash {
    min-height: 100dvh;
    display: flex;
    align-items: center;
    justify-content: center;
  }
</style>

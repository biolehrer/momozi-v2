<script lang="ts">
  import { onMount } from 'svelte'
  import Header from '../components/Header.svelte'
  import { audio } from '../lib/audio.svelte'

  let sources = $state<{ momoziCommit?: string; handedictDate?: string; imported?: string } | null>(null)

  onMount(async () => {
    try {
      sources = await (await fetch(`${import.meta.env.BASE_URL}data/sources.json`)).json()
    } catch {
      /* offline ohne Cache */
    }
  })
</script>

<Header title="Quellen & Lizenzen" backTo="/einstellungen" />

<div class="page no-dock stack">
  <p>Der Code von Momozì 2 steht unter der MIT-Lizenz. Die Wortdaten stammen aus anderen Projekten:</p>
  <div class="card">
    <h2>Wörterbuch</h2>
    <p>
      <a href="https://github.com/gugray/HanDeDict" target="_blank" rel="noopener">HanDeDict</a>, Lizenz
      <a href="https://creativecommons.org/licenses/by-sa/3.0/deed.de" target="_blank" rel="noopener">CC BY-SA 3.0</a>. Einträge
      außerhalb der HSK-Listen sind unverändert übernommen und nicht von Hand geprüft.
    </p>
  </div>
  <div class="card">
    <h2>HSK-Wortlisten</h2>
    <p>
      Wortliste nach HSK 3.0 (<a href="https://github.com/drkameleon/complete-hsk-vocabulary" target="_blank" rel="noopener"
        >complete-hsk-vocabulary</a
      >, MIT), Bedeutungen aus HanDeDict, von Hand überarbeitet und nach Gebrauch geordnet (aus Momozì übernommen). Lizenz CC
      BY-SA wie HanDeDict.
    </p>
  </div>
  {#if audio.index}
    <div class="card">
      <h2>Aussprache</h2>
      <p>KI-Stimme {audio.index.voice.name} ({audio.index.voice.model}), Lizenz {audio.index.voice.license}.</p>
    </div>
  {/if}
  {#if sources}
    <p class="muted small">
      Stand der Wortdaten: {sources.imported} · Momozì {sources.momoziCommit?.slice(0, 7)} · HanDeDict {sources.handedictDate?.slice(0, 10)}
    </p>
  {/if}
</div>

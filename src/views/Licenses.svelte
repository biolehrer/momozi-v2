<script lang="ts">
  import { onMount } from 'svelte'
  import Header from '../components/Header.svelte'
  import { audio, audioIndex, PROVISIONAL_BASE, provisionalIndex } from '../lib/audio.svelte'

  let sources = $state<{ momoziCommit?: string; handedictDate?: string; imported?: string } | null>(null)

  const index = $derived(audio.ready ? audioIndex() : null)
  const prov = $derived(audio.ready ? provisionalIndex() : null)
  /** Sprecherinnen und Sprecher von Lingua Libre in der vorläufigen Aussprache */
  const llSpeakers = $derived.by(() => {
    const out = new Map<string, number>()
    for (const e of Object.values(prov?.words ?? {})) if (e.s === 'll' && e.a) out.set(`${e.a} (${e.l ?? '?'})`, (out.get(`${e.a} (${e.l ?? '?'})`) ?? 0) + 1)
    return [...out].sort((a, b) => b[1] - a[1])
  })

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
  {#if index}
    <div class="card">
      <h2>Aussprache</h2>
      <p>KI-Stimme {index.voice.name} ({index.voice.model}), Lizenz {index.voice.license}.</p>
      {#if index.voices && Object.keys(index.voices).length}
        <p class="muted small">
          Einzelne Wörter mit weiteren Stimmen: {Object.values(index.voices)
            .map((v) => `${v.name} (${v.model}, ${v.license})`)
            .join(', ')}.
        </p>
      {/if}
    </div>
  {/if}
  {#if prov}
    <div class="card">
      <h2>Vorläufige Aussprache</h2>
      <p>
        Bis die neue Audiodatenbank fertig ist, nutzt der Prototyp die Wort-Aufnahmen von
        <a href={PROVISIONAL_BASE} target="_blank" rel="noopener">Momozì</a> und setzt Sätze daraus zusammen. Quellen:
      </p>
      <ul>
        {#each Object.values(prov.sources) as src (src.name)}
          <li>
            {#if src.url}<a href={src.url} target="_blank" rel="noopener">{src.name}</a>{:else}{src.name}{/if}{#if src.license}, Lizenz
              {#if src.licenseUrl}<a href={src.licenseUrl} target="_blank" rel="noopener">{src.license}</a>{:else}{src.license}{/if}{/if}
          </li>
        {/each}
      </ul>
      {#if llSpeakers.length}
        <p class="muted small">Lingua Libre: {llSpeakers.map(([name, n]) => `${name}, ${n} ${n === 1 ? 'Wort' : 'Wörter'}`).join(' · ')}</p>
      {/if}
      <p class="muted small">
        Die Zuordnung jeder Datei steht in <a href="{PROVISIONAL_BASE}audio/CREDITS.txt" target="_blank" rel="noopener">Momozìs CREDITS.txt</a>.
      </p>
    </div>
  {/if}
  {#if sources}
    <p class="muted small">
      Stand der Wortdaten: {sources.imported} · Momozì {sources.momoziCommit?.slice(0, 7)} · HanDeDict {sources.handedictDate?.slice(0, 10)}
    </p>
  {/if}
</div>

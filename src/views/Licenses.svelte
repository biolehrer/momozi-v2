<script lang="ts">
  import { onMount } from 'svelte'
  import Header from '../components/Header.svelte'
  import { audio, audioIndex, PROVISIONAL_BASE, provisionalIndex, variantIndex, type Voice } from '../lib/audio.svelte'

  let sources = $state<{ momoziCommit?: string; handedictDate?: string; imported?: string } | null>(null)

  const index = $derived(audio.ready ? audioIndex() : null)
  const prov = $derived(audio.ready ? provisionalIndex() : null)
  /** weitere Stimmen: Rollen in Gesprächen, Ausweichstimmen einzelner Wörter und die gewählte Männerstimme */
  const otherVoices = $derived.by(() => {
    if (!index) return []
    const v = variantIndex()
    const all: Voice[] = [...Object.values(index.voices ?? {}), ...(v ? [v.voice, ...Object.values(v.voices ?? {})] : [])]
    const out = new Map<string, Voice>()
    for (const x of all) if (x?.name && x.name !== index.voice.name && !out.has(x.name)) out.set(x.name, x)
    return [...out.values()].sort((a, b) => a.name.localeCompare(b.name))
  })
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

<svelte:head><title>Quellen &amp; Lizenzen – Momozì 2</title></svelte:head>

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
  <div class="card">
    <h2>Strichfolgen</h2>
    <p>
      Unter „Zeichen üben“: Strichdaten aus dem Projekt
      <a href="https://github.com/skishore/makemeahanzi" target="_blank" rel="noopener">Make Me a Hanzi</a>
      (<a href="https://github.com/chanind/hanzi-writer-data" target="_blank" rel="noopener">hanzi-writer-data</a>), gewonnen aus
      Schriften von Arphic Technology. Lizenz:
      <a href="strokes/ARPHICPL.TXT" target="_blank" rel="noopener">Arphic Public License</a>.
    </p>
  </div>
  <div class="card">
    <h2>Bilder im Abschlusstest</h2>
    <p>
      Bildzeichen aus <a href="https://github.com/googlefonts/noto-emoji" target="_blank" rel="noopener">Noto Emoji</a>, © Google.
      Lizenz: <a href="pictures/LICENSE.txt" target="_blank" rel="noopener">Apache 2.0</a>.
    </p>
  </div>
  {#if index}
    <div class="card">
      <h2>Aussprache</h2>
      <p>KI-Stimme {index.voice.name} ({index.voice.model}), Lizenz {index.voice.license}.</p>
      {#if otherVoices.length}
        <p class="muted small">
          Weitere Stimmen für die Männerstimme, Rollen in Gesprächen und einzelne Wörter: {otherVoices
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
  <div class="card">
    <h2>Bibliotheken</h2>
    <ul>
      <li>Svelte, MIT-Lizenz</li>
      <li>idb, © Jake Archibald, ISC-Lizenz</li>
      <li>Hanzi Writer, © David Chanin, MIT-Lizenz</li>
      <li>ts-fsrs (Wiederholungsplan FSRS), © Open Spaced Repetition, MIT-Lizenz</li>
      <li>Workbox (Offline-Modus), © Google, MIT-Lizenz</li>
      <li>Vite (nur zum Bauen), MIT-Lizenz</li>
    </ul>
  </div>
  {#if sources}
    <p class="muted small">
      Stand der Wortdaten: {sources.imported} · Momozì {sources.momoziCommit?.slice(0, 7)} · HanDeDict {sources.handedictDate?.slice(0, 10)}
    </p>
  {/if}
</div>

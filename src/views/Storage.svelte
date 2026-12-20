<script lang="ts">
  // Seite „Speicher“ (Optionen → Speicher verwalten): wie viel die App auf dem Gerät belegt und wofür, je HSK-Stufe
  // alles für unterwegs laden (Ton der Wörter, Sätze und Gespräche, Strichfolgen der Zeichen; dazu die Silben unter
  // „Pinyin üben“), den Ton der Sätze einer Stufe wieder löschen (Wörter bleiben, spätere Stufen brauchen sie) und die
  // Zwischenspeicher leeren. Stufen ohne Lektionen (nur Wörter für „Zeichen üben“) stehen
  // eingeklappt unter „Weitere Stufen“. Laden und Messen in lib/offline.svelte.ts, Rechenlogik in lib/storage.ts.
  import { onMount } from 'svelte'
  import Header from '../components/Header.svelte'
  import Icon from '../components/Icon.svelte'
  import Popup from '../components/Popup.svelte'
  import { disclose } from '../lib/disclose'
  import { enter } from '../lib/motion'
  import { audio, audioFiles, offersVoice } from '../lib/audio/audio.svelte'
  import { course } from '../lib/course.svelte'
  import { app } from '../lib/state.svelte'
  import {
    CACHE,
    absoluteUrl,
    cachedUrls,
    clearCaches,
    loadForOffline,
    measureStorage,
    offline,
    removeSentenceAudio,
    sentenceAudioUse,
    stopLoading,
    storagePersisted,
    type StorageUse,
  } from '../lib/offline.svelte'
  import { TABLE_SYLLABLES, syllableKey } from '../lib/pinyin/pinyin-table'
  import {
    NBSP,
    STROKE_FILE_AVG,
    formatBytes,
    hanziOfWords,
    levelContent,
    levelRecordingIds,
    offlineShare,
    sharePercent,
    type OfflineFile,
    type OfflineShare,
  } from '../lib/storage'
  import { fittingLines } from '../lib/story'
  import { strokeUrl } from '../lib/zeichen/strokes'

  /** was sich in einem Zug laden lässt */
  interface Pack {
    id: string
    title: string
    about: string
    /** gehört zu „Weitere Stufen“ */
    more: boolean
    audio: OfflineFile[]
    strokes: OfflineFile[]
  }

  const supported = typeof caches !== 'undefined'

  let use = $state<StorageUse | null>(null)
  let persisted = $state<boolean | null>(null)
  /** Adressen im Zwischenspeicher (Ton und Strichfolgen) */
  let cached = $state.raw<ReadonlySet<string>>(new Set())
  let measured = $state(false)
  let online = $state(navigator.onLine)
  let showMore = $state(false)
  let confirmClear = $state(false)
  let cleared = $state(false)
  /** Satzaufnahmen je Stufe auf dem Gerät */
  let sentenceUse = $state.raw<ReadonlyMap<number, { bytes: number; files: number }>>(new Map())
  let confirmLevel = $state<number | null>(null)
  let removedLevel = $state<number | null>(null)

  const absolute = (files: OfflineFile[]) => files.map((f) => ({ url: absoluteUrl(f.url), bytes: f.bytes }))

  const packs = $derived.by((): Pack[] => {
    const d = course.data
    if (!d || !audio.ready) return []
    const out: Pack[] = []
    for (const level of d.levels) {
      const c = levelContent(level, d)
      // Lernsätze und Zeilen der Gespräche und Podcasts (eigene Aufnahmen je Sprecher), im Rollenspiel auch die zweite
      // passende Antwort
      const talk = d.nodes
        .filter((n) => n.level === level && (n.kind === 'gespraech' || n.kind === 'podcast'))
        .flatMap((n) => d.texts.get(n.id)?.lines ?? [])
        .flatMap(fittingLines)
      const files = audioFiles(c.words, [...c.sentences.flatMap((id) => d.sentences.get(id) ?? []), ...talk])
      if (!files.length) continue
      out.push({
        id: `hsk${level}`,
        title: `HSK ${level}`,
        about: c.lessons ? 'Ton der Wörter, Sätze, Gespräche und Podcasts, Strichfolgen der Zeichen' : 'Ton der Wörter und Strichfolgen für „Zeichen üben“',
        more: !c.lessons,
        audio: absolute(files),
        strokes: hanziOfWords(c.words).map((ch) => ({ url: absoluteUrl(strokeUrl(ch)), bytes: STROKE_FILE_AVG })),
      })
    }
    if (d.pinyin) {
      const keys = TABLE_SYLLABLES.flatMap((s) => [1, 2, 3, 4].map((t) => syllableKey(s, t)))
      const files = audioFiles([], [], keys)
      if (files.length) {
        // nach den Stufen mit Lektionen, vor den übrigen
        const at = out.findIndex((p) => p.more)
        out.splice(at < 0 ? out.length : at, 0, {
          id: 'silben',
          title: 'Silbentabelle',
          about: 'Ton aller Silben unter „Pinyin“',
          more: false,
          audio: absolute(files),
          strokes: [],
        })
      }
    }
    return out
  })
  /** je Stufe mit Lektionen: IDs ihrer Satzaufnahmen (Sätze mit Abwandlungen, Gespräche, Podcasts, Abschlusstest) */
  const recordings = $derived.by(() => {
    const d = course.data
    const out = new Map<number, Set<string>>()
    if (!d) return out
    for (const level of d.levels) {
      const c = levelContent(level, d)
      if (!c.lessons) continue
      const texts = d.nodes.filter((n) => n.level === level).flatMap((n) => d.texts.get(n.id) ?? [])
      out.set(level, levelRecordingIds(c.sentences, texts, d.exam.get(level)))
    }
    return out
  })
  /** Stufen, deren Sätze gerade Platz belegen */
  const removable = $derived([...sentenceUse].filter(([, u]) => u.files > 0).map(([level, u]) => ({ level, ...u })))
  const main = $derived(packs.filter((p) => !p.more))
  const hidden = $derived(packs.filter((p) => p.more))
  /** Stand je Zeile; rechnet nur neu, wenn sich der Zwischenspeicher ändert, nicht bei jeder geladenen Datei */
  const shares = $derived(new Map<string, OfflineShare>(packs.map((p) => [p.id, offlineShare([...p.audio, ...p.strokes], cached)])))
  const percent = (share: number) => `${sharePercent(share, false)}${NBSP}%`

  const total = $derived(use ? use.audio + use.dict + use.strokes + use.app : 0)
  const clearable = $derived(use ? use.audio + use.dict + use.strokes : 0)
  const count = (n: number) => n.toLocaleString('de-DE')

  /** Zwischenspeicher neu ansehen: was liegt schon da, wie viel ist belegt */
  async function refresh() {
    if (!supported) return
    const [a, s, u, p] = await Promise.all([cachedUrls(CACHE.audio), cachedUrls(CACHE.strokes), measureStorage(), storagePersisted()])
    cached = new Set([...a, ...s])
    use = u
    persisted = p
    measured = true
    await measureSentences()
  }

  async function measureSentences() {
    if (!supported) return
    const entries = await Promise.all([...recordings].map(async ([level, ids]) => [level, await sentenceAudioUse(ids)] as const))
    sentenceUse = new Map(entries)
  }

  /** Ton der Sätze einer Stufe löschen, nachdem das Fenster gefragt hat (confirmLevel) */
  async function removeLevel(level: number) {
    confirmLevel = null
    const ids = recordings.get(level)
    if (!ids) return
    await removeSentenceAudio(ids)
    offline.last = null
    removedLevel = level
    await refresh()
  }

  // sobald die Lerninhalte da sind (beim Öffnen der Seite noch nicht immer), messen, was ihre Sätze belegen
  $effect(() => {
    if (recordings.size) void measureSentences()
  })

  function load(p: Pack) {
    cleared = false
    removedLevel = null
    void loadForOffline(p.id, [
      { cache: CACHE.audio, urls: offlineShare(p.audio, cached).missing },
      { cache: CACHE.strokes, urls: offlineShare(p.strokes, cached).missing },
    ])
  }

  /** Zwischenspeicher leeren, nachdem das Fenster gefragt hat (confirmClear) */
  async function clear() {
    confirmClear = false
    await clearCaches()
    offline.last = null
    cleared = true
    await refresh()
  }

  // nach jedem Laden (auch dem stillen Vorrat) neu ansehen
  let wasRunning = false
  $effect(() => {
    const running = offline.running
    if (wasRunning && !running) void refresh()
    wasRunning = running
  })

  onMount(() => {
    void refresh()
    const update = () => (online = navigator.onLine)
    window.addEventListener('online', update)
    window.addEventListener('offline', update)
    return () => {
      window.removeEventListener('online', update)
      window.removeEventListener('offline', update)
    }
  })
</script>

<svelte:head><title>Speicher – Momozì 2</title></svelte:head>

<Header title="Speicher" backTo="/einstellungen" />

{#snippet pack(p: Pack)}
  {@const s = shares.get(p.id)!}
  {@const loading = offline.job === p.id}
  {@const complete = measured && !s.missing.length}
  {@const live = loading && offline.total ? s.share + (1 - s.share) * (offline.done / offline.total) : s.share}
  {@const failed = !loading && !complete && offline.last?.job === p.id ? offline.last.failed : 0}
  <div class="pack">
    <div class="pack-text">
      <span class="pack-title">{p.title}</span>
      <span class="muted small">{p.about}</span>
      <span class="bar" aria-hidden="true"><span class="fill-x" class:complete style:--p={measured ? 100 * live : 0}></span></span>
      <span class="small" class:muted={!complete}>
        {#if !measured}
          …
        {:else if loading}
          Lädt … {percent(live)}
        {:else if complete}
          Auf dem Gerät{NBSP}· etwa{NBSP}{formatBytes(s.totalBytes)}
        {:else if s.share > 0}
          {percent(s.share)} auf dem Gerät{NBSP}· fehlen etwa{NBSP}{formatBytes(s.missingBytes)}
        {:else}
          etwa{NBSP}{formatBytes(s.totalBytes)}
        {/if}
      </span>
      {#if failed}
        <span class="small failed">{count(failed)} {failed === 1 ? 'Datei ließ' : 'Dateien ließen'} sich nicht laden.</span>
      {/if}
    </div>
    {#if loading}
      <button class="btn small" onclick={stopLoading}>Anhalten</button>
    {:else if complete}
      <span class="done" aria-label="Auf dem Gerät"><Icon name="check" size={22} stroke={2.5} /></span>
    {:else}
      <button class="btn small" disabled={!measured || !online || offline.job !== null} onclick={() => load(p)}>Laden</button>
    {/if}
  </div>
{/snippet}

<div class="page no-dock">
  <p class="intro">Momozì legt auf diesem Gerät ab, was es zum Lernen braucht, damit vieles auch ohne Internet geht.</p>
  {#if !supported}
    <div class="card">
      <span class="muted small">Dieser Browser kann nichts für unterwegs speichern.</span>
    </div>
  {:else}
    <p class="section-title">Belegt</p>
    <div class="card stack">
      <div class="total">
        <span>Auf diesem Gerät</span>
        <strong>{measured ? formatBytes(total) : '…'}</strong>
      </div>
      {#if use}
        <dl class="parts">
          <div>
            <dt>Aussprache{#if use.audioFiles}{' '}<span class="muted">· {count(use.audioFiles)}{NBSP}Aufnahmen</span>{/if}</dt>
            <dd class="size">{formatBytes(use.audio)}</dd>
            <dd class="about">Gehörte Wörter und Sätze bleiben gespeichert, die aktuelle und die nächste Lektion lädt die App von selbst vor.</dd>
          </div>
          <div>
            <dt>Strichfolgen{#if use.strokeFiles}{' '}<span class="muted">· {count(use.strokeFiles)}{NBSP}Zeichen</span>{/if}</dt>
            <dd class="size">{formatBytes(use.strokes)}</dd>
            <dd class="about">Wie die Zeichen geschrieben werden, für „Zeichen üben“ und das Schreiben im Lernpfad.</dd>
          </div>
          <div>
            <dt>Wörterbuch</dt>
            <dd class="size">{use.dict ? formatBytes(use.dict) : 'nicht geladen'}</dd>
            <dd class="about">Nur wenn du unter „Zeichen üben“ auch im Wörterbuch suchst, dann etwa{NBSP}10{NBSP}MB.</dd>
          </div>
          {#if use.app}
            <div>
              <dt>App mit Lerninhalten</dt>
              <dd class="size">{formatBytes(use.app)}</dd>
              <dd class="about">Die App selbst mit allen Lektionen und Wortlisten. Sie bleibt immer offline da.</dd>
            </div>
          {/if}
        </dl>
      {/if}
      <span class="muted small"
        >Dein Lernstand mit Fortschritt, Lernkartei und Einstellungen liegt getrennt davon und braucht kaum Platz.</span
      >
      {#if persisted === true}
        <span class="muted small">Dauerhaft gespeichert: Auch wenn der Platz knapp wird, löscht der Browser nichts davon.</span>
      {:else if persisted === false}
        <span class="muted small"
          >Nicht dauerhaft gespeichert: Wird der Platz auf dem Gerät knapp, darf der Browser die Daten der App löschen, auch den
          Lernstand.</span
        >
      {/if}
    </div>

    <p class="section-title">Für unterwegs laden</p>
    <div class="card stack">
      <span class="muted small"
        >Lädt alles einer Stufe auf einmal, damit Lektionen und „Zeichen üben“ ohne Internet gehen. Was schon auf dem Gerät
        liegt, lädt die App nicht noch einmal.{#if audio.ready && offersVoice('m')}{' '}Wörter, Sätze und Silben kommen in der
          gewählten Stimme, soweit es sie darin schon gibt ({app.settings.voice === 'm' ? 'Männerstimme' : 'Frauenstimme'},
          umstellbar unter Optionen → Aussprache).{/if}</span
      >
      {#if !online}<span class="small offline-note">Ohne Internet lässt sich gerade nichts laden.</span>{/if}
      {#if !audio.ready || !course.data}
        <span class="muted small">Lädt …</span>
      {:else if !packs.length}
        <span class="muted small">Die Aussprache ist gerade nicht erreichbar.</span>
      {:else}
        <div class="packs">
          {#each main as p (p.id)}{@render pack(p)}{/each}
        </div>
        {#if hidden.length}
          <!-- Stufen ohne Lektionen: klappen weich auf (lib/disclose.ts), der Pfeil dreht sich mit -->
          <details class="more-packs" bind:open={showMore} {@attach disclose}>
            <summary class="more">
              <span class="spacer"
                >Weitere Stufen: {hidden[0].title}{hidden.length > 1 ? ` bis ${hidden[hidden.length - 1].title}` : ''}</span
              >
              <span class="chev" aria-hidden="true"><Icon name="chevron" size={18} /></span>
            </summary>
            <div class="packs">
              {#each hidden as p (p.id)}{@render pack(p)}{/each}
            </div>
          </details>
        {/if}
      {/if}
    </div>

    {#if removable.length || removedLevel !== null}
      <p class="section-title">Sätze einer Stufe löschen</p>
      <div class="card stack">
        <span class="muted small"
          >Etwa wenn du eine Stufe abgeschlossen hast: Löscht den Ton ihrer Sätze, Gespräche und Podcasts. Die Wörter bleiben,
          weil spätere Stufen sie brauchen, ebenso dein Lernstand. Kommen die Sätze beim Wiederholen wieder dran, lädt die App
          sie bei Bedarf neu, sobald Internet da ist.</span
        >
        {#if removedLevel !== null}<span class="small" in:enter={{ y: -6 }}>HSK {removedLevel}: Ton der Sätze gelöscht.</span>{/if}
        {#if removable.length}
          <div class="packs">
            {#each removable as l (l.level)}
              <div class="pack">
                <div class="pack-text">
                  <span class="pack-title">HSK {l.level}</span>
                  <span class="muted small">{count(l.files)}{NBSP}{l.files === 1 ? 'Aufnahme' : 'Aufnahmen'}{NBSP}· etwa{NBSP}{formatBytes(l.bytes)}</span>
                </div>
                <button class="btn small" disabled={offline.job !== null} onclick={() => (confirmLevel = l.level)}>Löschen</button>
              </div>
            {/each}
          </div>
        {/if}
      </div>
    {/if}

    <p class="section-title">Zwischenspeicher leeren</p>
    <div class="card stack">
      <span class="muted small"
        >Löscht gespeicherten Ton, das Wörterbuch und die Strichfolgen, etwa um Platz zu schaffen. Lernstand, Einstellungen und
        die App selbst bleiben. Was fehlt, lädt die App bei Bedarf wieder, sobald Internet da ist.</span
      >
      {#if cleared}<span class="small" in:enter={{ y: -6 }}>Zwischenspeicher geleert.</span>{/if}
      <button class="btn small" disabled={!measured || !clearable} onclick={() => (confirmClear = true)}>Zwischenspeicher leeren</button>
    </div>
  {/if}
</div>


<!-- Nachfragen, bevor etwas gelöscht wird: ruhig, denn die App lädt alles bei Bedarf wieder -->
{#if confirmLevel !== null}
  {@const lv = confirmLevel}
  <Popup title="Ton der Sätze von HSK {lv} löschen?" sheet onclose={() => (confirmLevel = null)}>
    <p class="ask">
      Ton der Sätze, Gespräche und Podcasts von HSK {lv}. Die Wörter und dein Lernstand bleiben. Kommen die Sätze wieder dran,
      lädt die App sie neu, sobald Internet da ist.
    </p>
    <div class="ask-row">
      <button class="btn" onclick={() => (confirmLevel = null)}>Abbrechen</button>
      <button class="btn primary" onclick={() => removeLevel(lv)}>Löschen</button>
    </div>
  </Popup>
{/if}
{#if confirmClear}
  <Popup title="Zwischenspeicher leeren?" sheet onclose={() => (confirmClear = false)}>
    <p class="ask">
      Gespeicherter Ton, das Wörterbuch und die Strichfolgen werden gelöscht. Lernstand, Einstellungen und die App bleiben. Was
      fehlt, lädt die App bei Bedarf wieder.
    </p>
    <div class="ask-row">
      <button class="btn" onclick={() => (confirmClear = false)}>Abbrechen</button>
      <button class="btn primary" onclick={clear}>Leeren</button>
    </div>
  </Popup>
{/if}

<style>
  .total {
    display: flex;
    align-items: baseline;
    justify-content: space-between;
    gap: 12px;
  }
  .total strong {
    font-size: 1.25rem;
    font-weight: 700;
    white-space: nowrap;
  }
  .intro {
    margin: 4px 4px 0;
    color: var(--muted);
    font-size: 0.95rem;
    line-height: 1.45;
  }
  /* je Bereich: Name und Größe in einer Zeile, darunter kurz, was dahintersteckt */
  .parts {
    margin: 0;
    display: flex;
    flex-direction: column;
    gap: 12px;
  }
  .parts div {
    display: grid;
    grid-template-columns: minmax(0, 1fr) auto;
    column-gap: 12px;
    row-gap: 2px;
    align-items: baseline;
  }
  .parts dt {
    min-width: 0;
  }
  .parts dd {
    margin: 0;
  }
  .size {
    white-space: nowrap;
    font-variant-numeric: tabular-nums;
  }
  .about {
    grid-column: 1 / -1;
    color: var(--muted);
    font-size: 0.875rem;
    line-height: 1.4;
  }
  .offline-note {
    color: var(--hint);
  }
  .packs {
    display: flex;
    flex-direction: column;
  }
  .pack {
    display: flex;
    align-items: center;
    gap: 12px;
    padding: 12px 0;
    border-top: var(--hair) solid var(--line);
  }
  .pack-text {
    flex: 1;
    min-width: 0;
    display: flex;
    flex-direction: column;
    gap: 4px;
  }
  .pack-title {
    font-weight: 650;
  }
  .bar {
    display: block;
    height: 6px;
    margin: 4px 0 2px;
    border-radius: 3px;
    background: var(--surface-2);
    overflow: hidden;
  }
  .bar span {
    display: block;
    height: 100%;
    border-radius: 3px;
    background: var(--link);
  }
  .bar span.complete {
    background: var(--good);
  }
  .failed {
    color: var(--bad);
  }
  .pack .btn {
    flex-shrink: 0;
  }
  .done {
    flex-shrink: 0;
    width: 44px;
    display: inline-flex;
    justify-content: center;
    color: var(--good);
  }
  .ask {
    margin: 0 0 20px;
    line-height: 1.45;
  }
  .ask-row {
    display: grid;
    grid-template-columns: 1fr 1fr;
    gap: 10px;
  }
  .more-packs {
    margin: -4px 0 -6px;
  }
  .more {
    list-style: none;
    display: flex;
    align-items: center;
    gap: 8px;
    width: 100%;
    min-height: 44px;
    padding: 8px 0 6px;
    border: none;
    border-top: var(--hair) solid var(--line);
    background: transparent;
    color: var(--link);
    font: inherit;
    font-size: 0.95rem;
    text-align: left;
    cursor: pointer;
  }
  .more::-webkit-details-marker {
    display: none;
  }
  .chev {
    display: inline-flex;
    transform: rotate(90deg);
    transition: transform var(--dur-snappy) var(--spring-snappy);
  }
  details[open]:not([data-closing]) .chev {
    transform: rotate(-90deg);
  }
</style>

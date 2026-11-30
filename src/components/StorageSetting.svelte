<script lang="ts">
  // Abschnitt „Speicher“ in den Optionen: wie viel die App auf dem Gerät belegt, je HSK-Stufe alles für unterwegs laden
  // (Ton der Wörter und Sätze, Strichfolgen der Zeichen; dazu die Silben unter „Pinyin üben“) und die Zwischenspeicher
  // leeren. Stufen ohne Lektionen (nur Wörter für „Zeichen üben“) stehen eingeklappt unter „Weitere Stufen“.
  // Laden und Messen in lib/offline.svelte.ts, Rechenlogik in lib/storage.ts.
  import { onMount } from 'svelte'
  import { audio, audioFiles } from '../lib/audio.svelte'
  import { course } from '../lib/course.svelte'
  import {
    CACHE,
    absoluteUrl,
    cachedUrls,
    clearCaches,
    loadForOffline,
    measureStorage,
    offline,
    stopLoading,
    storagePersisted,
    type StorageUse,
  } from '../lib/offline.svelte'
  import { TABLE_SYLLABLES, syllableKey } from '../lib/pinyin-table'
  import {
    NBSP,
    STROKE_FILE_AVG,
    formatBytes,
    hanziOfWords,
    levelContent,
    offlineShare,
    sharePercent,
    type OfflineFile,
    type OfflineShare,
  } from '../lib/storage'
  import { strokeUrl } from '../lib/zeichen/strokes'
  import Icon from './Icon.svelte'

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

  const absolute = (files: OfflineFile[]) => files.map((f) => ({ url: absoluteUrl(f.url), bytes: f.bytes }))

  const packs = $derived.by((): Pack[] => {
    const d = course.data
    if (!d || !audio.ready) return []
    const out: Pack[] = []
    for (const level of d.levels) {
      const c = levelContent(level, d)
      const files = audioFiles(c.words, c.sentences.flatMap((id) => d.sentences.get(id) ?? []))
      if (!files.length) continue
      out.push({
        id: `hsk${level}`,
        title: `HSK ${level}`,
        about: c.lessons ? 'Ton der Wörter und Sätze, Strichfolgen der Zeichen' : 'Ton der Wörter und Strichfolgen für „Zeichen üben“',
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
          about: 'Ton aller Silben unter „Pinyin üben“',
          more: false,
          audio: absolute(files),
          strokes: [],
        })
      }
    }
    return out
  })
  const shown = $derived(packs.filter((p) => showMore || !p.more))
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
  }

  function load(p: Pack) {
    cleared = false
    void loadForOffline(p.id, [
      { cache: CACHE.audio, urls: offlineShare(p.audio, cached).missing },
      { cache: CACHE.strokes, urls: offlineShare(p.strokes, cached).missing },
    ])
  }

  async function clear() {
    if (!confirmClear) {
      confirmClear = true
      return
    }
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

{#if !supported}
  <div class="card">
    <span class="muted small">Dieser Browser kann nichts für unterwegs speichern.</span>
  </div>
{:else}
  <div class="card stack">
    <div class="total">
      <span>Belegt auf diesem Gerät</span>
      <strong>{measured ? formatBytes(total) : '…'}</strong>
    </div>
    {#if use}
      <dl class="parts">
        <div>
          <dt>Aussprache{#if use.audioFiles}{' '}<span class="muted">· {count(use.audioFiles)}{NBSP}Aufnahmen</span>{/if}</dt>
          <dd>{formatBytes(use.audio)}</dd>
        </div>
        {#if use.dict}
          <div>
            <dt>Wörterbuch</dt>
            <dd>{formatBytes(use.dict)}</dd>
          </div>
        {/if}
        <div>
          <dt>Strichfolgen{#if use.strokeFiles}{' '}<span class="muted">· {count(use.strokeFiles)}{NBSP}Zeichen</span>{/if}</dt>
          <dd>{formatBytes(use.strokes)}</dd>
        </div>
        {#if use.app}
          <div>
            <dt>App mit Lerninhalten</dt>
            <dd>{formatBytes(use.app)}</dd>
          </div>
        {/if}
      </dl>
    {/if}
    {#if persisted === true}
      <span class="muted small">Dauerhaft gespeichert: Auch wenn der Platz knapp wird, löscht der Browser nichts davon.</span>
    {:else if persisted === false}
      <span class="muted small"
        >Nicht dauerhaft gespeichert: Wird der Platz auf dem Gerät knapp, darf der Browser die Daten der App löschen, auch den
        Lernstand.</span
      >
    {/if}
  </div>

  <div class="card stack" style="margin-top: 12px">
    <div class="stack tight">
      <span>Für unterwegs laden</span>
      <span class="muted small"
        >Damit alles auch ohne Internet geht. Die aktuelle und die nächste Lektion legt die App von selbst bereit.</span
      >
      {#if !online}<span class="small offline-note">Ohne Internet lässt sich gerade nichts laden.</span>{/if}
    </div>
    {#if !audio.ready || !course.data}
      <span class="muted small">Lädt …</span>
    {:else if !packs.length}
      <span class="muted small">Die Aussprache ist gerade nicht erreichbar.</span>
    {:else}
      <div class="packs">
        {#each shown as p (p.id)}
          {@const s = shares.get(p.id)!}
          {@const loading = offline.job === p.id}
          {@const complete = measured && !s.missing.length}
          {@const live = loading && offline.total ? s.share + (1 - s.share) * (offline.done / offline.total) : s.share}
          {@const failed = !loading && !complete && offline.last?.job === p.id ? offline.last.failed : 0}
          <div class="pack">
            <div class="pack-text">
              <span class="pack-title">{p.title}</span>
              <span class="muted small">{p.about}</span>
              <span class="bar" aria-hidden="true"><span class:complete style:width="{measured ? 100 * live : 0}%"></span></span>
              <span class="small" class:muted={!complete}>
                {#if !measured}
                  …
                {:else if loading}
                  Lädt … {percent(live)}
                {:else if complete}
                  Auf dem Gerät{NBSP}· etwa {formatBytes(s.totalBytes)}
                {:else if s.share > 0}
                  {percent(s.share)} auf dem Gerät{NBSP}· fehlen etwa {formatBytes(s.missingBytes)}
                {:else}
                  etwa {formatBytes(s.totalBytes)}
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
        {/each}
      </div>
      {#if hidden.length}
        <button class="more" aria-expanded={showMore} onclick={() => (showMore = !showMore)}>
          <span class="spacer"
            >{showMore ? 'Weniger Stufen zeigen' : `Weitere Stufen: ${hidden[0].title}${hidden.length > 1 ? ` bis ${hidden[hidden.length - 1].title}` : ''}`}</span
          >
          <span class="chev" class:open={showMore}><Icon name="chevron" size={18} /></span>
        </button>
      {/if}
    {/if}
  </div>

  <div class="card stack" style="margin-top: 12px">
    <span class="muted small"
      >Leeren löscht gespeicherten Ton, das Wörterbuch und die Strichfolgen. Lernstand, Einstellungen und die App selbst
      bleiben. Was fehlt, lädt die App bei Bedarf wieder, sobald Internet da ist.</span
    >
    {#if cleared}<span class="small">Zwischenspeicher geleert.</span>{/if}
    <button class="btn small" class:bad={confirmClear} disabled={!measured || (!clearable && !confirmClear)} onclick={clear}>
      {confirmClear ? 'Wirklich leeren? Noch einmal tippen' : 'Zwischenspeicher leeren'}
    </button>
    {#if confirmClear}<button class="btn small ghost" onclick={() => (confirmClear = false)}>Abbrechen</button>{/if}
  </div>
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
  .parts {
    margin: 0;
    display: flex;
    flex-direction: column;
    gap: 6px;
  }
  .parts div {
    display: flex;
    align-items: baseline;
    justify-content: space-between;
    gap: 12px;
    font-size: 0.95rem;
  }
  .parts dt {
    min-width: 0;
  }
  .parts dd {
    margin: 0;
    white-space: nowrap;
    font-variant-numeric: tabular-nums;
  }
  .tight {
    gap: 4px;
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
    border-top: 1px solid var(--line);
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
    transition: width 0.3s ease;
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
  .more {
    display: flex;
    align-items: center;
    gap: 8px;
    width: 100%;
    min-height: 44px;
    margin: -4px 0 -6px;
    padding: 8px 0 0;
    border: none;
    border-top: 1px solid var(--line);
    background: transparent;
    color: var(--link);
    font: inherit;
    font-size: 0.95rem;
    text-align: left;
    cursor: pointer;
  }
  .chev {
    display: inline-flex;
    transform: rotate(90deg);
    transition: transform 0.2s ease;
  }
  .chev.open {
    transform: rotate(-90deg);
  }
</style>

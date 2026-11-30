<script lang="ts">
  // Reiter „Tabelle“ unter „Pinyin üben“ (#/pinyin/tabelle): alle Silben des Hochchinesischen, Anlaute als Spalten,
  // Auslaute als Zeilen (lib/pinyin-table.ts). Die Tabelle scrollt in einem eigenen Feld in beide Richtungen, Kopfzeile
  // und erste Spalte bleiben stehen. Antippen einer Silbe öffnet ein kleines Fenster mit den vier Tönen zum Anhören, je
  // mit einem einsilbigen Wort aus den HSK-Listen als Beispiel, und dem Weg zu den Etappen, die Anlaut und Auslaut
  // erklären. Silben ohne jede Aufnahme stehen blass; einzelne fehlende Töne heißen im Fenster „Ton kommt noch“.
  import Hanzi from '../../components/Hanzi.svelte'
  import Popup from '../../components/Popup.svelte'
  import ToneContour from '../../components/tones/ToneContour.svelte'
  import { audio, hasSyllableAudio, playSyllable, preloadSyllables } from '../../lib/audio.svelte'
  import { course } from '../../lib/course.svelte'
  import { shortMeaning } from '../../lib/lesson/distractors'
  import { examplesBySyllable, NO_INITIAL_STAGE, stagesBySound, type PinyinFile } from '../../lib/pinyin-course'
  import { cellOf, markSyllable, syllableAt, syllableKey, TABLE_FINALS, TABLE_INITIALS } from '../../lib/pinyin-table'
  import { go } from '../../lib/router.svelte'
  import type { ToneNumber } from '../../lib/tones'

  let { file }: { file: PinyinFile } = $props()

  const TONES = [1, 2, 3, 4] as const
  /** Anlautgruppen wie in den Etappen; jede zweite Gruppe leicht getönt */
  const GROUPS = [[''], ['b', 'p', 'm', 'f'], ['d', 't', 'n', 'l'], ['g', 'k', 'h'], ['j', 'q', 'x'], ['zh', 'ch', 'sh', 'r'], ['z', 'c', 's']]
  const groupOf = new Map(GROUPS.flatMap((g, i) => g.map((x) => [x, i] as const)))

  const data = course.data!
  const examples = examplesBySyllable(data.words, (k) => data.wordLevel.get(k), (k) => !!data.names?.has(k))
  const initialStages = $derived(stagesBySound(file, 'initial'))
  const finalStages = $derived(stagesBySound(file, 'final'))

  let open = $state<string | null>(null)

  /** hat die Silbe in mindestens einem Ton eine Aufnahme? */
  function audible(syl: string): boolean {
    void audio.stamp
    return audio.ready && TONES.some((t) => hasSyllableAudio(syllableKey(syl, t)))
  }

  function show(syl: string) {
    open = syl
    preloadSyllables(TONES.map((t) => syllableKey(syl, t)))
  }

  const cell = $derived(open ? cellOf(open) : null)
  const finalLabel = $derived(cell ? (TABLE_FINALS.find((f) => f.id === cell.final)?.label ?? cell.final) : '')
  const written = $derived(open ? open.replace(/v/g, 'ü') : '')
  /** Zusammensetzung der Silbe in Worten; die Schreibweise nur, wenn sie von Anlaut + Auslaut abweicht (yi, ju, gui) */
  const parts = $derived.by(() => {
    if (!cell) return ''
    const both = cell.initial ? `Anlaut ${cell.initial} + Auslaut ${finalLabel}` : `ohne Anlaut, Auslaut ${finalLabel}`
    const plain = `${cell.initial}${finalLabel.replace(/^-/, '')}`
    return plain === written ? both : `${both}, geschrieben ${written}`
  })
  const initialStage = $derived(cell ? initialStages.get(cell.initial) : undefined)
  const finalStage = $derived(finalLabel ? finalStages.get(finalLabel) : undefined)
  /** Etappe zur Schreibweise bei Silben ohne Anlaut (y und w) */
  const spellingStage = $derived(
    cell && !cell.initial && /^[iuv]/.test(cell.final) ? file.units.flatMap((u) => u.stages).find((s) => s.id === NO_INITIAL_STAGE) : undefined,
  )

  function openStage(id: string) {
    open = null
    go(`/pinyin/etappe?id=${id}`)
  }
</script>

<div class="page table-page no-dock">
  <p class="hint muted small">Tippe eine Silbe an, um sie in allen vier Tönen zu hören. Oben stehen die Anlaute, links die Auslaute.</p>

  <div class="table-scroll" role="region" aria-label="Silbentabelle" tabindex="-1">
    <table>
      <thead>
        <tr>
          <th class="corner" scope="col"><span class="sr-only">Auslaut</span></th>
          {#each TABLE_INITIALS as i (i)}
            <th scope="col" class:alt={groupOf.get(i)! % 2 === 1} title={i ? `Anlaut ${i}` : 'ohne Anlaut'}>{i || '–'}</th>
          {/each}
        </tr>
      </thead>
      <tbody>
        {#each TABLE_FINALS as f, r (f.id)}
          <tr class:group-start={r > 0 && TABLE_FINALS[r - 1].group !== f.group}>
            <th scope="row" title="Auslaut {f.label}">{f.label}</th>
            {#each TABLE_INITIALS as i (i)}
              {@const syl = syllableAt(i, f.id)}
              <td class:alt={groupOf.get(i)! % 2 === 1}>
                {#if syl}
                  <button class="cell" class:mute={!audible(syl)} class:current={open === syl} onclick={() => show(syl)}
                    >{syl.replace(/v/g, 'ü')}</button
                  >
                {/if}
              </td>
            {/each}
          </tr>
        {/each}
      </tbody>
    </table>
  </div>
  <p class="legend muted small"><span class="swatch" aria-hidden="true"></span> blass: Aufnahmen kommen noch</p>
</div>

{#if open && cell}
  <Popup title="Silbe {written}" sheet onclose={() => (open = null)}>
    <p class="parts">{parts}</p>
    <div class="tones">
      {#each TONES as t (t)}
        {@const key = syllableKey(open, t)}
        {@const playable = audio.ready && hasSyllableAudio(key)}
        {@const ex = examples.get(key)}
        <button class="tone-row" class:active={audio.playing === `p:${key}`} disabled={!playable} onclick={() => playSyllable(key)}>
          <ToneContour tone={t as ToneNumber} size={36} />
          <span class="py tone{t}">{markSyllable(open, t)}</span>
          <span class="ex">
            {#if !playable}
              <span class="muted small">Ton kommt noch</span>
            {:else if ex}
              <span class="zh" lang="zh-Hans"><Hanzi s={ex.s} n={ex.n} /></span>
              <span class="muted small m">{shortMeaning(ex.m)}</span>
            {/if}
          </span>
        </button>
      {/each}
    </div>
    {#if initialStage || finalStage || spellingStage}
      <div class="more">
        {#if initialStage}<button class="btn small" onclick={() => openStage(initialStage.id)}>Etappe {initialStage.title}</button>{/if}
        {#if finalStage && finalStage.id !== initialStage?.id}<button class="btn small" onclick={() => openStage(finalStage.id)}>Etappe {finalStage.title}</button>{/if}
        {#if spellingStage}<button class="btn small" onclick={() => openStage(spellingStage.id)}>Etappe {spellingStage.title}</button>{/if}
      </div>
    {/if}
  </Popup>
{/if}

<style>
  .table-page {
    max-width: 1100px;
  }
  .hint {
    margin: 0 4px 10px;
    line-height: 1.4;
  }
  /* eigenes Scrollfeld: so bleiben Kopfzeile und erste Spalte beim Scrollen in beide Richtungen stehen */
  .table-scroll {
    overflow: auto;
    max-height: calc(100dvh - var(--safe-top) - var(--header-h) - var(--tabbar-space) - 110px);
    border: 1px solid var(--line);
    border-radius: 16px;
    background: var(--surface);
    overscroll-behavior: contain;
    -webkit-overflow-scrolling: touch;
  }
  .table-scroll:focus {
    outline: none;
  }
  table {
    border-collapse: separate;
    border-spacing: 0;
  }
  th,
  td {
    padding: 0;
    text-align: center;
  }
  thead th {
    position: sticky;
    top: 0;
    z-index: 2;
    height: 38px;
    min-width: 54px;
    background: var(--surface-2);
    border-bottom: 1px solid var(--line);
    font-weight: 750;
    font-size: 0.95rem;
  }
  /* jede zweite Anlautgruppe leicht rötlich; als Schicht über der deckenden Grundfarbe, weil die Akzentfarbe im
     dunklen Schema durchscheint (die Kopfzeile muss beim Scrollen decken) */
  thead th.alt,
  td.alt {
    background-image: linear-gradient(var(--accent-soft), var(--accent-soft));
  }
  thead th.alt {
    background-color: var(--surface-2);
  }
  tbody th {
    position: sticky;
    left: 0;
    z-index: 1;
    min-width: 50px;
    padding: 0 8px;
    background: var(--surface-2);
    border-right: 1px solid var(--line);
    font-weight: 750;
    font-size: 0.95rem;
    text-align: left;
  }
  .corner {
    left: 0;
    z-index: 3;
    border-right: 1px solid var(--line);
  }
  /* neue Reihe von Auslauten (mit i, u, ü): feine Linie darüber */
  tr.group-start > * {
    border-top: 2px solid var(--line);
  }
  .cell {
    width: 100%;
    min-width: 54px;
    height: 40px;
    padding: 0 4px;
    border: 0;
    background: none;
    color: var(--ink);
    font: inherit;
    font-size: 0.95rem;
    font-weight: 600;
    cursor: pointer;
    touch-action: manipulation;
    -webkit-tap-highlight-color: transparent;
  }
  .cell.mute {
    color: var(--muted);
    opacity: 0.55;
  }
  .cell.current {
    background: var(--accent);
    color: var(--accent-ink);
    opacity: 1;
    border-radius: 8px;
  }
  .cell:focus-visible {
    outline: 2px solid var(--accent);
    outline-offset: -2px;
    border-radius: 8px;
  }
  .legend {
    display: flex;
    align-items: center;
    gap: 6px;
    margin: 8px 4px 0;
  }
  .swatch {
    width: 12px;
    height: 12px;
    border-radius: 3px;
    background: var(--muted);
    opacity: 0.35;
  }
  .parts {
    margin: 0 0 12px;
    line-height: 1.4;
  }
  .tones {
    display: flex;
    flex-direction: column;
    gap: 8px;
  }
  .tone-row {
    display: flex;
    align-items: center;
    gap: 12px;
    min-height: 56px;
    padding: 6px 14px;
    border-radius: 14px;
    border: 1px solid var(--line);
    border-bottom-width: 3px;
    background: var(--surface);
    color: var(--ink);
    font: inherit;
    text-align: left;
    cursor: pointer;
    touch-action: manipulation;
    -webkit-tap-highlight-color: transparent;
  }
  .tone-row:disabled {
    cursor: default;
    border-style: dashed;
    border-bottom-width: 1px;
  }
  .tone-row.active {
    border-color: var(--accent);
    background: var(--accent-soft);
  }
  .py {
    min-width: 4.2em;
    font-size: 1.35rem;
    font-weight: 650;
  }
  .ex {
    flex: 1;
    min-width: 0;
    display: flex;
    align-items: baseline;
    gap: 8px;
  }
  .ex .zh {
    font-size: 1.4rem;
  }
  .m {
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
  }
  .more {
    display: flex;
    flex-wrap: wrap;
    gap: 8px;
    margin-top: 14px;
  }
  .sr-only {
    position: absolute;
    width: 1px;
    height: 1px;
    overflow: hidden;
    clip: rect(0 0 0 0);
    white-space: nowrap;
  }
  @media (hover: hover) and (pointer: fine) {
    .cell:not(.current):hover {
      background: var(--accent-soft);
      border-radius: 8px;
    }
    .tone-row:not(:disabled):not(.active):hover {
      background: var(--surface-2);
    }
  }
</style>

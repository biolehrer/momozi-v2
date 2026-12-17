<script lang="ts">
  // Reiter „Tabelle“ unter „Pinyin üben“ (#/pinyin/tabelle): alle Silben des Hochchinesischen, Anlaute als Spalten,
  // Auslaute als Zeilen (lib/pinyin/pinyin-table.ts). Die Tabelle scrollt in einem eigenen Feld in beide Richtungen, Kopfzeile
  // und erste Spalte bleiben stehen. Antippen spielt die Silbe einmal, normal gesprochen (meist im gleichbleibenden
  // 1. Ton, Hauptstimme vor älterer Stimme, plainSyllableKey); die vier Töne übt der Bereich „Töne“. Vier Töne je Silbe
  // wären hier zu viel. Silben ohne Aufnahme stehen blass.
  import { audio, plainSyllable, preloadSyllables, playSyllable } from '../../lib/audio/audio.svelte'
  import { syllableAt, TABLE_FINALS, TABLE_INITIALS } from '../../lib/pinyin/pinyin-table'

  /** Anlautgruppen wie in den Etappen; jede zweite Gruppe leicht getönt */
  const GROUPS = [[''], ['b', 'p', 'm', 'f'], ['d', 't', 'n', 'l'], ['g', 'k', 'h'], ['j', 'q', 'x'], ['zh', 'ch', 'sh', 'r'], ['z', 'c', 's']]
  const groupOf = new Map(GROUPS.flatMap((g, i) => g.map((x) => [x, i] as const)))

  /** Aufnahme je Silbe, neu bestimmt, sobald ein neuer Index da ist */
  const keys = $derived.by(() => {
    void audio.stamp
    const out = new Map<string, string | undefined>()
    if (!audio.ready) return out
    for (const f of TABLE_FINALS) {
      for (const i of TABLE_INITIALS) {
        const syl = syllableAt(i, f.id)
        if (syl) out.set(syl, plainSyllable(syl))
      }
    }
    return out
  })
  const anyMute = $derived(audio.ready && [...keys.values()].some((k) => !k))
</script>

<div class="page table-page no-dock">
  <p class="hint muted small">Tippe eine Silbe an, um sie zu hören. Oben stehen die Anlaute, links die Auslaute.</p>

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
                  {@const key = keys.get(syl)}
                  <button
                    class="cell"
                    class:mute={!key}
                    class:current={!!key && audio.playing === `p:${key}`}
                    disabled={!key}
                    onpointerdown={() => key && preloadSyllables([key])}
                    onclick={() => key && playSyllable(key)}>{syl.replace(/v/g, 'ü')}</button
                  >
                {/if}
              </td>
            {/each}
          </tr>
        {/each}
      </tbody>
    </table>
  </div>
  {#if anyMute}<p class="legend muted small"><span class="swatch" aria-hidden="true"></span> blass: Aufnahme kommt noch</p>{/if}
</div>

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
    max-height: calc(100dvh - var(--safe-top) - var(--area-head-h) - var(--tabbar-space) - 110px);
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
    border-bottom: var(--hair) solid var(--line);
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
    cursor: default;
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
  .sr-only {
    position: absolute;
    width: 1px;
    height: 1px;
    overflow: hidden;
    clip: rect(0 0 0 0);
    white-space: nowrap;
  }
  @media (hover: hover) and (pointer: fine) {
    .cell:not(.current):not(:disabled):hover {
      background: var(--accent-soft);
      border-radius: 8px;
    }
  }
</style>

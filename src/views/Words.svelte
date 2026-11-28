<script lang="ts">
  // Wörter nachschlagen. HSK-Wörter sind von Hand geprüft und nach Gebrauch gewichtet; Treffer aus dem
  // Wörterbuch (HanDeDict) sind es nicht und werden deshalb sichtbar als „ungeprüft“ gekennzeichnet.
  import Header from '../components/Header.svelte'
  import Pinyin from '../components/Pinyin.svelte'
  import { loadDict, loadWordList } from '../lib/data'
  import { searchKey } from '../lib/pinyin'
  import { app } from '../lib/state.svelte'
  import { wordKey, type Word } from '../lib/types'

  interface Hit {
    w: Word
    level?: number
  }

  let q = $state('')
  let hsk = $state<Hit[]>([])
  let dict = $state<Hit[] | null>(null)
  let dictBusy = $state(false)

  const all = Promise.all(app.wordLists.map(async (l) => (await loadWordList(l.id)).words.map((w) => ({ w, level: l.level }))))

  function matches(w: Word, raw: string, key: string): boolean {
    if (w.s.includes(raw)) return true
    if (key && searchKey(w.n) === key) return true
    const m = raw.toLowerCase()
    return m.length > 1 && (w.m.toLowerCase().includes(m) || !!w.x?.toLowerCase().includes(m))
  }

  $effect(() => {
    const raw = q.trim()
    dict = null
    if (!raw) {
      hsk = []
      return
    }
    const key = searchKey(raw)
    void all.then((lists) => {
      if (q.trim() === raw) hsk = lists.flat().filter((h) => matches(h.w, raw, key)).slice(0, 100)
    })
  })

  async function searchDict() {
    const raw = q.trim()
    if (!raw) return
    dictBusy = true
    try {
      const key = searchKey(raw)
      const known = new Set(hsk.map((h) => wordKey(h.w)))
      const entries = await loadDict()
      dict = entries
        .map(([s, n, m]): Hit => ({ w: { s, n, m } }))
        .filter((h) => !known.has(wordKey(h.w)) && matches(h.w, raw, key))
        .slice(0, 100)
    } finally {
      dictBusy = false
    }
  }
</script>

<Header title="Wörter" />

<div class="page no-dock stack">
  <input class="input" type="search" placeholder="Zeichen, Pinyin oder Deutsch" bind:value={q} />

  {#if hsk.length}
    <div class="list">
      {#each hsk as h (wordKey(h.w))}
        <div class="list-item">
          <span class="zh word">{h.w.s}</span>
          <span class="grow">
            <span class="muted small block"><Pinyin n={h.w.n} /></span>
            <span class="block">{h.w.m}</span>
          </span>
          <span class="badge good">HSK {h.level}</span>
        </div>
      {/each}
    </div>
  {:else if q.trim()}
    <p class="muted">Kein HSK-Wort gefunden.</p>
  {/if}

  {#if q.trim() && dict === null}
    <button class="btn" disabled={dictBusy} onclick={searchDict}>{dictBusy ? 'Lädt …' : 'Auch im Wörterbuch suchen'}</button>
  {/if}
  {#if dict}
    <p class="muted small">Wörterbuch (HanDeDict): Bedeutungen nicht von Hand geprüft und nicht nach Gebrauch sortiert.</p>
    <div class="list">
      {#each dict as h (wordKey(h.w))}
        <div class="list-item">
          <span class="zh word">{h.w.s}</span>
          <span class="grow">
            <span class="muted small block"><Pinyin n={h.w.n} /></span>
            <span class="block">{h.w.m}</span>
          </span>
          <span class="badge dict">ungeprüft</span>
        </div>
      {:else}
        <p class="muted">Auch im Wörterbuch nichts gefunden.</p>
      {/each}
    </div>
  {/if}
</div>

<style>
  .word {
    font-size: 1.6rem;
    min-width: 2.5em;
  }
  .grow {
    flex: 1;
  }
</style>

<script lang="ts">
  // Wörter nachschlagen. Geprüft sind die HSK-Wörter (von Hand geprüft und nach Gebrauch gewichtet) und die
  // Zusatzwörter aus content/extra-words.json (Namen, Länder, Sprachen und einzelne Wörter außerhalb der HSK-Listen,
  // Abzeichen „Zusatzwort“). Treffer aus dem Wörterbuch (HanDeDict) sind es nicht: Sie stehen getrennt darunter und
  // sind sichtbar als „ungeprüft“ gekennzeichnet. Suche und Reihenfolge: lib/words.ts.
  import Header from '../components/Header.svelte'
  import Hanzi from '../components/Hanzi.svelte'
  import Pinyin from '../components/Pinyin.svelte'
  import { course } from '../lib/course.svelte'
  import { loadDict } from '../lib/data'
  import { wordKey } from '../lib/types'
  import { levelBadge, reviewedWords, searchWords, type WordHit } from '../lib/words'

  const data = course.data!
  /** geprüfte Wörter nach Stufe; Zusatzwörter haben keine eigene und stehen bei der Stufe ihrer ersten Lektion */
  const reviewed = reviewedWords(data.words, data.wordLevel, data.path)

  let q = $state('')
  const raw = $derived(q.trim())
  const hits = $derived(raw ? searchWords(reviewed, raw) : [])
  /** Treffer im Wörterbuch, gelten nur für die Eingabe, mit der gesucht wurde */
  let dict = $state.raw<{ q: string; hits: WordHit[] } | null>(null)
  const dictHits = $derived(dict && dict.q === raw ? dict.hits : null)
  let dictBusy = $state(false)

  async function searchDict() {
    const query = raw
    if (!query) return
    dictBusy = true
    try {
      const entries = await loadDict()
      const unknown = entries.map(([s, n, m]): WordHit => ({ w: { s, n, m } })).filter((h) => !data.words.has(wordKey(h.w)))
      dict = { q: query, hits: searchWords(unknown, query) }
    } finally {
      dictBusy = false
    }
  }
</script>

<Header title="Wörter" />

<div class="page no-dock stack">
  <input class="input" type="search" placeholder="Zeichen, Pinyin oder Deutsch" bind:value={q} />

  {#if hits.length}
    <div class="list">
      {#each hits as h (wordKey(h.w))}
        <div class="list-item">
          <span class="zh word"><Hanzi s={h.w.s} n={h.w.n} /></span>
          <span class="grow">
            <span class="muted small block"><Pinyin n={h.w.n} /></span>
            <span class="block">{h.w.m}</span>
          </span>
          <span class="badge good">{levelBadge(h.level)}</span>
        </div>
      {/each}
    </div>
  {:else if raw}
    <p class="muted">Kein geprüftes Wort gefunden.</p>
  {/if}

  {#if raw && dictHits === null}
    <button class="btn" disabled={dictBusy} onclick={searchDict}>{dictBusy ? 'Lädt …' : 'Auch im Wörterbuch suchen'}</button>
  {/if}
  {#if dictHits}
    <p class="muted small">Wörterbuch (HanDeDict): Bedeutungen nicht von Hand geprüft und nicht nach Gebrauch sortiert.</p>
    <div class="list">
      {#each dictHits as h (wordKey(h.w))}
        <div class="list-item">
          <span class="zh word"><Hanzi s={h.w.s} n={h.w.n} /></span>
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

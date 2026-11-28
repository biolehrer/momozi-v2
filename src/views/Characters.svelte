<script lang="ts">
  // Bereich „Zeichen“: Hier zieht später der heutige Funktionsumfang von Momozi ein (Schreiben mit Strichfolge,
  // Pinyin-, Ton- und Bedeutungsabfrage, eigene Decks). Datenform der Wörter ist dafür bereits gleich.
  // Verbindung zum Lernpfad: Jede Lektion nennt unter `write` die Wörter, deren Zeichen in ihr geschrieben werden
  // (content/hskN/lessons.json). Die Schreibübung kommt als eigene Übungsart in die Lektion, und hier lassen sich alle
  // Schreibwörter der abgeschlossenen Lektionen frei wiederholen.
  import Header from '../components/Header.svelte'
  import Pinyin from '../components/Pinyin.svelte'
  import { course } from '../lib/course.svelte'
  import { doneLessons, progress } from '../lib/progress.svelte'

  const data = course.data!
  const write = $derived.by(() => {
    void progress.lessons
    const done = doneLessons()
    const keys = new Set(data.path.filter((l) => done.has(l.id)).flatMap((l) => l.write ?? []))
    return [...keys].map((k) => data.words.get(k)).filter((w) => !!w)
  })
</script>

<Header title="Zeichen" />

<div class="page no-dock stack">
  <div class="notice">
    Hier kommt das Zeichenlernen aus Momozì hin: Schreiben mit Strichfolge, Abfrage von Pinyin, Tönen und Bedeutung, eigene
    Decks. Das Schreiben wird außerdem Teil der Lektionen: Jede Lektion legt fest, welche Zeichen in ihr geschrieben werden.
  </div>

  <p class="section-title">Zum Schreiben aus deinen Lektionen</p>
  {#if write.length}
    <div class="chips">
      {#each write as w (w.s + w.n)}
        <span class="wchip"><span class="zh" lang="zh-Hans">{w.s}</span><span class="muted small"><Pinyin n={w.n} /></span></span>
      {/each}
    </div>
    <p class="muted small">Die Schreibübung dazu folgt.</p>
  {:else}
    <p class="muted small">Noch keine. Sie erscheinen hier, sobald du Lektionen abschließt.</p>
  {/if}

  <a class="btn" href="https://biolehrer.github.io/momozi/" target="_blank" rel="noopener">Momozì öffnen</a>
</div>

<style>
  .chips {
    display: flex;
    flex-wrap: wrap;
    gap: 8px;
  }
  .wchip {
    display: inline-flex;
    flex-direction: column;
    align-items: center;
    padding: 8px 12px;
    border-radius: 12px;
    background: var(--surface);
    border: 1px solid var(--line);
    line-height: 1.2;
  }
  .wchip .zh {
    font-size: 1.8rem;
  }
</style>

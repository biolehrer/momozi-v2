<script lang="ts">
  // Kleine Legende über Aussprachehilfen (components/SoundHint.svelte): was Pinyin ist und was ein deutsches
  // Vergleichswort mit markiertem Laut.
  import SoundHint from './SoundHint.svelte'
</script>

<p class="legend">
  <span><SoundHint text={'{x}'} /> = Pinyin</span>
  <span><SoundHint text="„i[ch]“" /> = deutsches Wort, markiert ist der Laut</span>
</p>

<style>
  .legend {
    display: flex;
    flex-wrap: wrap;
    gap: 4px 16px;
    margin: 0;
    color: var(--muted);
    font-size: 0.85rem;
    line-height: 1.5;
  }
  .legend :global(.word) {
    color: var(--ink);
  }
</style>

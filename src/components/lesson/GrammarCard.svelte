<script lang="ts">
  // Grammatikpunkt in der Lektion erklären (Inhalt: GrammarText.svelte), weiter mit „Verstanden“.
  // Das Beispiel wählt der Lektionsablauf (plan.ts): einer der Lernsätze der Regel; die übrigen baut man danach selbst.
  import GrammarText from '../GrammarText.svelte'

  let { id, example, pinyin, onnext }: { id: string; example?: string; pinyin: boolean; onnext: () => void } = $props()

  function onkeydown(e: KeyboardEvent) {
    if (e.key === 'Enter' && !e.repeat) {
      e.preventDefault()
      onnext()
    }
  }
</script>

<svelte:window {onkeydown} />

<div class="ex"><GrammarText {id} {example} {pinyin} /></div>

<div class="dock bottom">
  <div class="dock-inner"><button class="btn primary" onclick={onnext}>Verstanden <kbd class="key">↵</kbd></button></div>
</div>

<script lang="ts">
  // Grammatikpunkt in der Lektion erklären (Inhalt: GrammarText.svelte), weiter mit „Verstanden“; eine Kultur-Karte zum
  // Lesen (isReadingCard) mit „Weiter“, denn zu verstehen und danach zu üben gibt es bei ihr nichts.
  // Das Beispiel wählt der Lektionsablauf (plan.ts): einer der Lernsätze der Regel; die übrigen baut man danach selbst.
  import GrammarText from '../GrammarText.svelte'
  import { isReadingCard } from '../../lib/content'
  import { course } from '../../lib/course.svelte'
  import type { PinyinShow } from '../../lib/pinyin/pinyin-mode'

  let { id, example, pinyin, onnext }: { id: string; example?: string; pinyin: PinyinShow; onnext: () => void } = $props()

  const point = $derived(course.data!.grammar.get(id))
  const reading = $derived(!!point && isReadingCard(point))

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
  <div class="dock-inner"><button class="btn primary" onclick={onnext}>{reading ? 'Weiter' : 'Verstanden'} <kbd class="key">↵</kbd></button></div>
</div>

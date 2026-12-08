<script lang="ts">
  // Pinyin mit Tonzeichen, Erhua angehängt („nǎr“). Es bleibt in jeder Einstellung in der Farbe seiner Umgebung;
  // „Töne farbig“ färbt die Zeichen (Hanzi.svelte), nicht das Pinyin.
  import { displayPinyin } from '../lib/pinyin/pinyin'

  let { n }: { n: string } = $props()
</script>

{n ? displayPinyin(n) : ''}

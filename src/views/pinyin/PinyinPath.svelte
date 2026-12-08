<script lang="ts">
  // Reiter „Etappen“ unter „Pinyin“ (#/pinyin): ein kurzer Pfad in drei Teilen (Anlaute, Auslaute, Schreibweise) als
  // Liste (components/StagePath.svelte). Antippen startet die Etappe (#/pinyin/etappe?id=…): erst die Laute mit kurzen
  // Aussprachehilfen, dann eine Hörrunde. Die Einführung ist das zerlegte mā (components/pinyin/PinyinParts.svelte), der
  // Satz dazu steht hinter „Mehr dazu“. Unter jeder Etappe ihre Laute; sind sie schon der Titel, ihr Ziel.
  import SoundHint from '../../components/SoundHint.svelte'
  import StagePath from '../../components/StagePath.svelte'
  import PinyinParts from '../../components/pinyin/PinyinParts.svelte'
  import type { PinyinFile } from '../../lib/pinyin/pinyin-course'
  import { loadPinyinProgress, pinyinProgress } from '../../lib/pinyin/pinyin-progress.svelte'
  import { momoWants, queueMomo } from '../../lib/momo/momo.svelte'

  let { file }: { file: PinyinFile } = $props()

  // Erstes Öffnen: Momo erklärt kurz, was der Pfad bringt (lib/momo/hints.ts), sobald der Lernstand steht; nichts
  // bleibt scharf.
  let ready = $state(false)
  void loadPinyinProgress().then(() => (ready = true))
  $effect(() => {
    if (!ready || !momoWants('pinyinpfad')) return
    return queueMomo(['pinyinpfad'])
  })
</script>

<StagePath units={file.units} progress={pinyinProgress.value} load={loadPinyinProgress} href={(id) => `/pinyin/etappe?id=${id}`}>
  {#snippet intro()}
    <PinyinParts />
  {/snippet}
  {#snippet more()}
    {#each file.intro as p, i (i)}<p><SoundHint text={p} /></p>{/each}
  {/snippet}
  {#snippet sub(stage)}
    {@const sounds = stage.sounds.map((s) => s.sound).join(' ')}
    {#if sounds === stage.title}<SoundHint text={stage.goal} />{:else}{sounds}{/if}
  {/snippet}
</StagePath>

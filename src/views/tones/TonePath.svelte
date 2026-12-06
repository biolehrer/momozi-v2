<script lang="ts">
  // Reiter „Lernen“ unter „Töne“ (#/toene): kurzer Pfad in Etappen (content/toene.json, units), gezeichnet von
  // components/StagePath.svelte wie unter „Pinyin üben“. Antippen öffnet die Etappe (#/toene/etappe?id=…). Der Weg zu
  // „Pinyin üben“ steht klein am Ende.
  import Icon from '../../components/Icon.svelte'
  import RichText from '../../components/RichText.svelte'
  import StagePath from '../../components/StagePath.svelte'
  import { go } from '../../lib/router.svelte'
  import { loadToneProgress, toneProgress } from '../../lib/tone-progress.svelte'
  import type { ToneUnit } from '../../lib/tone-stages'

  let { units, paragraphs }: { units: ToneUnit[]; paragraphs: string[] } = $props()
</script>

<StagePath units={units} progress={toneProgress.value} load={loadToneProgress} href={(id) => `/toene/etappe?id=${id}`} introTitle="Was sind Töne?">
  {#snippet intro()}
    {#each paragraphs as p, i (i)}<p><RichText text={p} /></p>{/each}
  {/snippet}
  {#snippet foot()}
    <button class="foot-link" onclick={() => go('/pinyin')}>
      <span class="py" aria-hidden="true">pīn</span>
      <span>Pinyin lernen</span>
      <Icon name="chevron" size={16} />
    </button>
  {/snippet}
</StagePath>

<style>
  .py {
    font-weight: 750;
    color: var(--accent);
  }
</style>

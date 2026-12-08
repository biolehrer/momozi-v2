<script lang="ts">
  // Reiter „Etappen“ unter „Töne“ (#/toene): kurzer Pfad in Etappen (content/toene.json, units) als Liste wie unter
  // „Pinyin“ (components/StagePath.svelte), unter jeder Etappe ihr Ziel. Antippen öffnet die Etappe (#/toene/etappe?id=…). Verwechselt
  // jemand zwei Töne oft (lib/tones/tone-confusions.ts), steht über dem Pfad ein Hinweis mit der gezielten Runde.
  import Icon from '../../components/Icon.svelte'
  import RichText from '../../components/RichText.svelte'
  import StagePath from '../../components/StagePath.svelte'
  import { go } from '../../lib/router.svelte'
  import { momoWants, queueMomo } from '../../lib/momo/momo.svelte'
  import ToneContour from '../../components/tones/ToneContour.svelte'
  import { topConfusion } from '../../lib/tones/tone-confusions'
  import { loadToneConfusions, loadToneProgress, toneConfusions, toneProgress } from '../../lib/tones/tone-progress.svelte'
  import type { ToneUnit } from '../../lib/tones/tone-stages'
  import { splitLead } from '../../lib/lead'

  let { units, paragraphs }: { units: ToneUnit[]; paragraphs: string[] } = $props()

  /** Einführung: ein Satz, der Rest hinter „Mehr dazu“ */
  const lead = $derived(splitLead(paragraphs[0] ?? ''))

  void loadToneConfusions()
  const confused = $derived(topConfusion(toneConfusions.value))

  // Erstes Öffnen: Momo erklärt kurz, was der Pfad bringt (lib/momo/hints.ts), sobald der Lernstand steht; nichts
  // bleibt scharf.
  let ready = $state(false)
  void loadToneProgress().then(() => (ready = true))
  $effect(() => {
    if (!ready || !momoWants('toenepfad')) return
    return queueMomo(['toenepfad'])
  })
</script>

<StagePath {units} progress={toneProgress.value} load={loadToneProgress} href={(id) => `/toene/etappe?id=${id}`}>
  {#snippet intro()}
    <p><RichText text={lead.lead} /></p>
  {/snippet}
  {#snippet more()}
    {#if lead.rest}<p><RichText text={lead.rest} /></p>{/if}
    {#each paragraphs.slice(1) as p, i (i)}<p><RichText text={p} /></p>{/each}
  {/snippet}
  {#snippet sub(stage)}<RichText text={stage.goal} />{/snippet}
  {#snippet notice()}
    {#if confused}
      <button class="confused" onclick={() => go(`/toene-ueben?verwechslung=${confused[0]}-${confused[1]}`)}>
        <span class="curves" aria-hidden="true"><ToneContour tone={confused[0]} size={34} /><ToneContour tone={confused[1]} size={34} /></span>
        <span class="c-text">
          <span class="c-title">Oft verwechselt: {confused[0]}. und {confused[1]}. Ton</span>
          <span class="muted small">Eine kurze Runde nur mit diesen beiden</span>
        </span>
        <Icon name="chevron" size={18} />
      </button>
    {/if}
  {/snippet}
</StagePath>

<style>
  .confused {
    width: 100%;
    display: flex;
    align-items: center;
    gap: 12px;
    margin: 4px 0 8px;
    padding: 12px 14px;
    border: 1px solid var(--line);
    border-left: 4px solid var(--accent);
    border-radius: 14px;
    background: var(--surface);
    color: inherit;
    font: inherit;
    text-align: left;
    cursor: pointer;
    touch-action: manipulation;
  }
  .curves {
    display: inline-flex;
    gap: 2px;
  }
  .c-text {
    flex: 1;
    display: flex;
    flex-direction: column;
    gap: 2px;
  }
  .c-title {
    font-weight: 700;
  }
</style>

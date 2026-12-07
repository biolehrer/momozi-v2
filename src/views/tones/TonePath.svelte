<script lang="ts">
  // Reiter „Lernen“ unter „Töne“ (#/toene): kurzer Pfad in Etappen (content/toene.json, units), gezeichnet von
  // components/StagePath.svelte wie unter „Pinyin üben“. Antippen öffnet die Etappe (#/toene/etappe?id=…). Der Weg zu
  // „Pinyin üben“ steht klein am Ende. Verwechselt jemand zwei Töne oft (lib/tone-confusions.ts), steht über dem Pfad
  // ein Hinweis mit der gezielten Runde. Jeder Teil ist eine Notenzeile, die Etappen sitzen darauf wie Noten
  // (components/stages/ToneStaff.svelte).
  import Icon from '../../components/Icon.svelte'
  import RichText from '../../components/RichText.svelte'
  import StagePath from '../../components/StagePath.svelte'
  import ToneStaff from '../../components/stages/ToneStaff.svelte'
  import { PATH_SEALS } from '../../lib/pinyin-course'
  import { go } from '../../lib/router.svelte'
  import { momoWants, queueMomo } from '../../lib/momo/momo.svelte'
  import ToneContour from '../../components/tones/ToneContour.svelte'
  import { topConfusion } from '../../lib/tone-confusions'
  import { loadToneConfusions, loadToneProgress, toneConfusions, toneProgress } from '../../lib/tone-progress.svelte'
  import type { ToneUnit } from '../../lib/tone-stages'

  let { units, paragraphs }: { units: ToneUnit[]; paragraphs: string[] } = $props()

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

<StagePath units={units} progress={toneProgress.value} load={loadToneProgress} href={(id) => `/toene/etappe?id=${id}`} introTitle="Was sind Töne?" seal={PATH_SEALS.tones}>
  {#snippet trail(unit, offset, st)}
    <ToneStaff {unit} {offset} done={st.done} next={st.next} fresh={st.fresh} href={(id) => `/toene/etappe?id=${id}`} />
  {/snippet}
  {#snippet intro()}
    {#each paragraphs as p, i (i)}<p><RichText text={p} /></p>{/each}
  {/snippet}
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
  {#snippet foot()}
    <button class="foot-link" onclick={() => go('/pinyin')}>
      <span class="py" aria-hidden="true">pīn</span>
      <span>Pinyin</span>
      <Icon name="chevron" size={16} />
    </button>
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
  .py {
    font-weight: 750;
    color: var(--accent);
  }
</style>

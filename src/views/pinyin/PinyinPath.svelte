<script lang="ts">
  // Reiter „Lernen“ unter „Pinyin üben“ (#/pinyin): ein kurzer Pfad in drei Teilen (Anlaute, Auslaute, Schreibweise),
  // gezeichnet von components/StagePath.svelte. Antippen startet die Etappe (#/pinyin/etappe?id=…): erst die Laute mit
  // kurzen Aussprachehilfen, dann eine Hörrunde. Der Weg zum Bereich „Töne“ steht klein am Ende. Der Pfad ist als kleine
  // Silbentafel gezeichnet (components/stages/SyllableBoard.svelte), die sich mit jeder Etappe füllt.
  import Icon from '../../components/Icon.svelte'
  import SoundHint from '../../components/SoundHint.svelte'
  import StagePath from '../../components/StagePath.svelte'
  import SyllableBoard from '../../components/stages/SyllableBoard.svelte'
  import PinyinParts from '../../components/stages/PinyinParts.svelte'
  import { PATH_SEALS, type PinyinFile } from '../../lib/pinyin-course'
  import { loadPinyinProgress, pinyinProgress } from '../../lib/pinyin-progress.svelte'
  import { go } from '../../lib/router.svelte'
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

<StagePath
  units={file.units}
  progress={pinyinProgress.value}
  load={loadPinyinProgress}
  href={(id) => `/pinyin/etappe?id=${id}`}
  introTitle="Was ist Pinyin?"
  seal={PATH_SEALS.pinyin}
>
  {#snippet board(st)}
    <div class="wide">
      <SyllableBoard units={file.units} done={st.done} next={st.next} fresh={st.fresh} href={(id) => `/pinyin/etappe?id=${id}`} />
    </div>
  {/snippet}
  {#snippet intro()}
    <PinyinParts />
    {#each file.intro as p, i (i)}<p class="intro-text"><SoundHint text={p} /></p>{/each}
  {/snippet}
  {#snippet foot()}
    <button class="foot-link" onclick={() => go('/toene')}>
      <span class="marks" aria-hidden="true"
        ><span class="tone1">ā</span><span class="tone2">á</span><span class="tone3">ǎ</span><span class="tone4">à</span></span
      >
      <span>Töne</span>
      <Icon name="chevron" size={16} />
    </button>
  {/snippet}
</StagePath>

<style>
  .intro-text {
    color: var(--muted);
    font-size: 0.92rem;
  }
  .marks {
    display: inline-flex;
    gap: 2px;
    font-weight: 750;
  }
</style>

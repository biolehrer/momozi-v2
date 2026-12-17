<script module lang="ts">
  /** zuletzt gezeigter Reiter (-1: keiner); der Bereich wird bei jedem Seitenwechsel neu aufgebaut (App.svelte) */
  let lastTab = -1
</script>

<script lang="ts">
  // Bereich „Pinyin üben“ (Kachel unter „Üben“). Oben zwei Reiter (PinyinNav.svelte), unten bleibt die Tab-Leiste:
  //   #/pinyin           Lernen: kurzer Pfad in Etappen (Anlaute, Auslaute, Schreibweise)
  //   #/pinyin/tabelle   die große Silbentabelle zum Antippen
  // Eine Etappe (#/pinyin/etappe?id=…) läuft im Vollbild wie eine Lektion (PinyinStage.svelte). Inhalte aus
  // content/pinyin.json, Rechenlogik in lib/pinyin/pinyin-course.ts und lib/pinyin/pinyin-table.ts. Zwischen den Reitern wechselt man
  // auch mit einem Wisch, wie unter „Zeichen üben“ (lib/zeichen/swipe.ts, lib/zeichen/slide.ts).
  import { onDestroy } from 'svelte'
  import PinyinNav from '../../components/pinyin/PinyinNav.svelte'
  import { course } from '../../lib/course.svelte'
  import { loadPinyinProgress } from '../../lib/pinyin/pinyin-progress.svelte'
  import { route } from '../../lib/router.svelte'
  import { sliding } from '../../lib/zeichen/slide'
  import { tabIndex } from '../../lib/zeichen/swipe'
  import { tabDrag } from '../../lib/zeichen/tab-drag'
  import PinyinPath from './PinyinPath.svelte'
  import PinyinTable from './PinyinTable.svelte'

  void loadPinyinProgress()
  const file = course.data?.pinyin ?? null

  /** ohne Folienwechsel (ältere Browser): Richtung, aus der der neue Reiter hereingleitet */
  const tab = tabIndex(route.path)
  const slide = tab >= 0 && lastTab >= 0 && tab !== lastTab && !sliding() ? (tab > lastTab ? 'left' : 'right') : null
  lastTab = tab
  onDestroy(() => {
    const next = location.hash.replace(/^#/, '').split('?')[0]
    if (next !== '/pinyin' && next !== '/pinyin/tabelle') lastTab = -1
  })

</script>

<svelte:head><title>Pinyin – Momozì 2</title></svelte:head>

<div class="area pinyin-area" class:slide-left={slide === 'left'} class:slide-right={slide === 'right'} {@attach tabDrag()}>
  <PinyinNav />
  {#if !file}
    <div class="page">
      <p class="muted">„Pinyin“ ist noch nicht verfügbar.</p>
    </div>
  {:else if route.path === '/pinyin/tabelle'}
    <PinyinTable />
  {:else}
    <PinyinPath {file} />
  {/if}
</div>

<style>
  .area {
    overflow-x: clip;
  }
  .slide-left :global(.page) {
    animation: from-right var(--dur-calm) var(--spring-calm) both;
  }
  .slide-right :global(.page) {
    animation: from-left var(--dur-calm) var(--spring-calm) both;
  }
  @keyframes from-right {
    from {
      transform: translateX(100vw);
    }
  }
  @keyframes from-left {
    from {
      transform: translateX(-100vw);
    }
  }
  @media (prefers-reduced-motion: reduce) {
    .slide-left :global(.page),
    .slide-right :global(.page) {
      animation: none;
    }
  }
</style>

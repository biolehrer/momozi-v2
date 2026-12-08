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
  import { sliding, switchTab } from '../../lib/zeichen/slide'
  import { EDGE, swipeTarget, tabIndex } from '../../lib/zeichen/swipe'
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

  let area = $state<HTMLElement | null>(null)
  let start: { x: number; y: number; t: number } | null = null

  /** Nur Wische auf dem Bereich selbst; in der Tabelle (scrollt seitwärts) und in Fenstern nicht */
  function ownGesture(t: EventTarget | null): boolean {
    if (!(t instanceof Element) || !area?.contains(t)) return true
    return !!t.closest('input, textarea, select, [role="menu"], [role="dialog"], [data-backdrop], .table-scroll')
  }

  function onTouchStart(e: TouchEvent) {
    const p = e.touches[0]
    const inside = p.clientX > EDGE && p.clientX < innerWidth - EDGE
    start =
      e.touches.length === 1 && tabIndex(route.path) >= 0 && inside && !ownGesture(e.target)
        ? { x: p.clientX, y: p.clientY, t: e.timeStamp }
        : null
  }

  function onTouchEnd(e: TouchEvent) {
    if (!start) return
    const p = e.changedTouches[0]
    const to = swipeTarget(route.path, p.clientX - start.x, p.clientY - start.y, e.timeStamp - start.t)
    start = null
    if (to) switchTab(to, route.path)
  }
</script>

<svelte:head><title>Pinyin – Momozì 2</title></svelte:head>

<svelte:window ontouchstart={onTouchStart} ontouchend={onTouchEnd} ontouchcancel={() => (start = null)} />

<div class="area pinyin-area" class:slide-left={slide === 'left'} class:slide-right={slide === 'right'} bind:this={area}>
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
    animation: from-right 0.45s both;
  }
  .slide-right :global(.page) {
    animation: from-left 0.45s both;
  }
  @keyframes from-right {
    0% {
      transform: translateX(100vw);
      animation-timing-function: cubic-bezier(0.2, 0.7, 0.3, 1);
    }
    70% {
      transform: translateX(-8px);
      animation-timing-function: ease-in-out;
    }
    100% {
      transform: none;
    }
  }
  @keyframes from-left {
    0% {
      transform: translateX(-100vw);
      animation-timing-function: cubic-bezier(0.2, 0.7, 0.3, 1);
    }
    70% {
      transform: translateX(8px);
      animation-timing-function: ease-in-out;
    }
    100% {
      transform: none;
    }
  }
  @media (prefers-reduced-motion: reduce) {
    .slide-left :global(.page),
    .slide-right :global(.page) {
      animation: none;
    }
  }
</style>

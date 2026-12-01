<script lang="ts">
  // Satz aus Wort-Bausteinen bauen – nach der deutschen Übersetzung oder nach dem Gehörten, mit ein paar Ablenkern
  // (lib/lesson/distractors.ts). Antippen eines Bausteins spielt nur dieses Wort; nach der Lösung spielt die Lektion
  // den ganzen Satz (views/Lesson.svelte). Richtig ist jede Folge, die den Satz, eine weitere Wortstellung (alt) oder
  // die Anrede am anderen Ende ergibt (lib/lesson/answer.ts). Satzzeichen stehen von selbst im Antwortfeld. Ist die
  // Antwort „auch richtig“, markiert das Antwortfeld, was anders steht als im Kurs, und die Rückmeldung (Lesson.svelte)
  // markiert dasselbe im Satz des Kurses (differingParts).
  // Pinyin je Baustein nach der Pinyin-Stufe (lib/pinyin-mode.ts).
  // Ein angetippter Baustein gleitet an seinen Platz im Antwortfeld und beim Zurücknehmen wieder in die Auswahl (FLIP,
  // 200 ms); die übrigen rücken weich nach. Im Antwortfeld lassen sich Bausteine ziehen: an eine andere Stelle
  // (eine Marke zeigt, wo sie landen, lib/lesson/reorder.ts) oder aus dem Feld heraus, dann sind sie wieder in der
  // Auswahl. Ziehen gibt es nur im Antwortfeld: In der Auswahl soll Wischen weiter die Seite bewegen.
  // Im Abschlusstest (onpick, views/Exam.svelte) gibt es kein „Prüfen“: Jede Änderung meldet die Antwort, wie sie gerade
  // steht (gewertet wie sonst, aber ohne Rückmeldung); weiter geht es mit dem Knopf der Prüfungsseite. Antippen spielt
  // dort nichts (sonst wäre die Aussprache eine Hilfe, wo Pinyin fehlt), und geht man zur Aufgabe zurück, stehen die
  // gewählten Bausteine wieder im Antwortfeld (initial).
  import { onDestroy, onMount, tick } from 'svelte'
  import { flip } from 'svelte/animate'
  import Hanzi from '../Hanzi.svelte'
  import Pinyin from '../Pinyin.svelte'
  import SpeakButton from '../SpeakButton.svelte'
  import { audio, playKey, playSentence } from '../../lib/audio.svelte'
  import { autoplayOn, tapSounds } from '../../lib/hearing.svelte'
  import { course } from '../../lib/course.svelte'
  import { answerCue } from '../../lib/cues'
  import { haptic } from '../../lib/haptics'
  import type { ExamAnswer } from '../../lib/exam'
  import { addressCheck, answerLayout, checkBuild, differingParts, type AlsoRight } from '../../lib/lesson/answer'
  import type { Exercise } from '../../lib/lesson/exercises'
  import { dropIndex, moved } from '../../lib/lesson/reorder'
  import { isTimeOrder } from '../../lib/lesson/time-order'
  import { showsPinyin, type PinyinShow } from '../../lib/pinyin-mode'

  type Build = Extract<Exercise, { kind: 'build' }>
  let {
    ex,
    pinyin,
    onresult,
    onpick,
    initial,
  }: {
    ex: Build
    pinyin: PinyinShow
    onresult?: (correct: boolean, also?: AlsoRight) => void
    /** Abschlusstest: die Antwort nach jeder Änderung (null: nichts gewählt) */
    onpick?: (pick: ExamAnswer | null) => void
    /** Abschlusstest: schon gewählte Bausteine der Reihe nach (Stellen in `tiles`) */
    initial?: readonly number[]
  } = $props()

  const data = course.data!
  const s = $derived(data.sentences.get(ex.id)!)
  const tiles = $derived(ex.tiles.map((key, id) => ({ id, key, w: data.words.get(key)! })))
  let chosen = $state<number[]>(firstTiles())
  let checked = $state<boolean | null>(null)
  /** Stellen im Antwortfeld, die bei „auch richtig“ anders stehen als im Kurs */
  let marked = $state<number[]>([])
  const isAddress = addressCheck(data.names)
  /** Personennamen (Zeichen): Subjekt, vor oder nach dem die Zeitangabe stehen darf (isTimeOrder) */
  const nameHanzi = new Set([...(data.names ?? [])].map((k) => k.split('|')[0]))
  /** Antwortfeld: gewählte Bausteine mit den Satzzeichen des Satzes an ihrer Stelle */
  const layout = $derived(answerLayout(s.zh, chosen.map((id) => tiles[id].w.s)))

  onMount(() => {
    if (ex.prompt === 'audio' && autoplayOn()) playSentence(s)
  })

  /** Abschlusstest: Bausteine, die schon im Antwortfeld standen (gültige Stellen, jede einmal) */
  function firstTiles(): number[] {
    return (initial ?? []).filter((id, i, all) => Number.isInteger(id) && id >= 0 && id < ex.tiles.length && all.indexOf(id) === i)
  }

  let line = $state<HTMLElement | null>(null)
  let bank = $state<HTMLElement | null>(null)
  const still = () => typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches

  /** Knopf eines Bausteins im Antwortfeld oder in der Auswahl */
  function tileEl(where: 'line' | 'bank', id: number): HTMLElement | null {
    return (where === 'line' ? line : bank)?.querySelector<HTMLElement>(`[data-tile="${id}"]`) ?? null
  }

  /** FLIP: Der Baustein steht schon an seinem neuen Platz und gleitet von `from` (wo er eben war) dorthin */
  function glide(el: HTMLElement | null, from: DOMRect | undefined) {
    if (!el || !from || still()) return
    const to = el.getBoundingClientRect()
    const dx = from.left - to.left
    const dy = from.top - to.top
    if (Math.abs(dx) < 1 && Math.abs(dy) < 1) return
    el.animate([{ transform: `translate(${dx}px, ${dy}px)` }, { transform: 'none' }], {
      duration: 200,
      easing: 'cubic-bezier(0.2, 0.8, 0.3, 1)',
    })
  }

  async function tap(id: number) {
    if (checked !== null || performance.now() - draggedAt < 400) return
    haptic('tap')
    const inLine = chosen.includes(id)
    const from = tileEl(inLine ? 'line' : 'bank', id)?.getBoundingClientRect()
    if (inLine) chosen = chosen.filter((x) => x !== id)
    else {
      chosen = [...chosen, id]
      if (tapSounds() && !onpick) playKey(tiles[id].key)
    }
    picked()
    await tick()
    glide(tileEl(inLine ? 'bank' : 'line', id), from)
  }

  /**
   * Ziehen im Antwortfeld: Erst ab 8 px Bewegung wird aus dem Antippen ein Ziehen. Der Baustein folgt dem Finger,
   * die Marke zeigt die Stelle, an der er landet (at; null: außerhalb des Felds, dann geht er zurück in die Auswahl).
   */
  let drag = $state<{ id: number; dx: number; dy: number; at: number | null; mark: { x: number; y: number; h: number } | null } | null>(null)
  let press: { id: number; x: number; y: number; pointer: number } | null = null
  /** Zeitpunkt des letzten Loslassens nach einem Ziehen: Der Klick, der danach noch kommt, ist kein Antippen */
  let draggedAt = 0

  function down(e: PointerEvent, id: number) {
    if (checked !== null || (e.pointerType === 'mouse' && e.button !== 0)) return
    press = { id, x: e.clientX, y: e.clientY, pointer: e.pointerId }
    window.addEventListener('pointermove', move)
    window.addEventListener('pointerup', up)
    window.addEventListener('pointercancel', cancel)
  }

  function stopListening() {
    window.removeEventListener('pointermove', move)
    window.removeEventListener('pointerup', up)
    window.removeEventListener('pointercancel', cancel)
  }
  onDestroy(stopListening)

  /** Bausteine im Antwortfeld außer dem gezogenen, mit ihren Flächen */
  function others(id: number) {
    return chosen.filter((x) => x !== id).flatMap((x) => tileEl('line', x)?.getBoundingClientRect() ?? [])
  }

  function move(e: PointerEvent) {
    if (!press || e.pointerId !== press.pointer || !line) return
    const dx = e.clientX - press.x
    const dy = e.clientY - press.y
    if (!drag && Math.hypot(dx, dy) < 8) return
    e.preventDefault()
    const box = line.getBoundingClientRect()
    // etwas Spielraum über und unter dem Feld, damit man es mit dem Finger nicht knapp verfehlt
    const inside = e.clientX >= box.left && e.clientX <= box.right && e.clientY >= box.top - 24 && e.clientY <= box.bottom + 24
    const rest = others(press.id)
    const at = inside ? dropIndex(rest, e.clientX, e.clientY) : null
    drag = { id: press.id, dx, dy, at, mark: at === null ? null : markAt(rest, at, box) }
  }

  /** Lage der Marke im Antwortfeld: vor dem Baustein an Stelle `at`, sonst hinter dem letzten */
  function markAt(rest: DOMRect[], at: number, box: DOMRect) {
    const r = rest[at] ?? rest[rest.length - 1]
    if (!r) return { x: 6, y: box.height - 70, h: 58 }
    const x = at < rest.length ? r.left - 5 : r.right + 5
    return { x: x - box.left, y: r.top - box.top, h: r.height }
  }

  async function up(e: PointerEvent) {
    if (!press || e.pointerId !== press.pointer) return
    stopListening()
    const d = drag
    press = null
    if (!d) return
    draggedAt = performance.now()
    // wo der Baustein gerade zu sehen ist (mit Verschiebung), damit er von dort an seinen Platz gleitet
    const from = tileEl('line', d.id)?.getBoundingClientRect()
    drag = null
    const pos = chosen.indexOf(d.id)
    if (pos < 0) return
    haptic('tap')
    chosen = d.at === null ? chosen.filter((x) => x !== d.id) : moved(chosen, pos, d.at)
    picked()
    await tick()
    glide(tileEl(d.at === null ? 'bank' : 'line', d.id), from)
  }

  function cancel(e: PointerEvent) {
    if (!press || e.pointerId !== press.pointer) return
    stopListening()
    press = null
    drag = null
  }

  /** Abschlusstest: die Antwort, wie sie gerade steht, mit Satzzeichen wie im Antwortfeld */
  function picked() {
    if (!onpick) return
    if (!chosen.length) return onpick(null)
    const words = chosen.map((id) => tiles[id].w)
    const given = answerLayout(s.zh, words.map((w) => w.s))
      .map((part) => words[part.tile].s + part.marks)
      .join('')
    onpick({ correct: checkBuild(s, words, isAddress) !== false, given, choice: [...chosen] })
  }

  function check() {
    if (!chosen.length || checked !== null || onpick) return
    const words = chosen.map((id) => tiles[id].w)
    const res = checkBuild(s, words, isAddress)
    checked = res !== false
    answerCue(checked)
    if (res === 'alt' || res === 'anrede') {
      const diff = differingParts(s, words, res, isAddress)
      marked = diff.answer
      const note = res === 'alt' && isTimeOrder(s, words.map((w) => w.s).join(''), (h) => nameHanzi.has(h)) ? 'zeit' : res
      onresult?.(true, { note, marks: diff.course })
    } else onresult?.(res !== false)
  }

  function onkeydown(e: KeyboardEvent) {
    if (checked !== null) return
    if (e.key === 'Enter' && !e.repeat) {
      // im Abschlusstest geht Enter an die Prüfungsseite (weiter)
      if (onpick) return
      e.preventDefault()
      check()
    } else if (e.key === 'Backspace' && chosen.length) {
      e.preventDefault()
      chosen = chosen.slice(0, -1)
      picked()
    } else {
      const n = Number(e.key)
      const free = tiles.filter((t) => !chosen.includes(t.id))
      if (n >= 1 && n <= free.length) tap(free[n - 1].id)
    }
  }
</script>

<svelte:window {onkeydown} />

<div class="ex thumb">
  <p class="ex-label">{ex.prompt === 'de' ? 'Übersetze ins Chinesische' : 'Was hörst du? Bilde den Satz'}</p>
  <div class="prompt">
    {#if ex.prompt === 'de'}
      <p class="de-big">{s.de}</p>
    {:else}
      <SpeakButton size="lg" label="Noch einmal anhören" onclick={() => playSentence(s)} active={audio.playing === `s:${s.id}`} />
    {/if}
  </div>

  <div class="answer-line" class:good={checked === true} class:bad={checked === false} aria-label="Deine Antwort" bind:this={line}>
    {#each layout as part (chosen[part.tile])}
      {@const id = chosen[part.tile]}
      <!-- Baustein und folgendes Satzzeichen bleiben beim Umbruch zusammen; rücken weich nach, wenn sich die Reihe ändert -->
      <span class="answer-word" animate:flip={{ duration: still() ? 0 : 200 }}>
        <button
          class="tile"
          class:mark={marked.includes(part.tile)}
          class:dragging={drag?.id === id}
          style:transform={drag?.id === id ? `translate(${drag.dx}px, ${drag.dy}px)` : undefined}
          data-tile={id}
          disabled={checked !== null}
          onpointerdown={(e) => down(e, id)}
          onclick={() => tap(id)}
        >
          {#if showsPinyin(pinyin, tiles[id].key)}<span class="t-py"><Pinyin n={tiles[id].w.n} /></span>{/if}
          <span class="t-hz" lang="zh-Hans"><Hanzi s={tiles[id].w.s} n={tiles[id].w.n} /></span>
        </button>
        {#if part.marks}<span class="punct" lang="zh-Hans" aria-hidden="true">{part.marks}</span>{/if}
      </span>
    {/each}
    {#if !chosen.length}<span class="placeholder">Tippe die Wörter in der richtigen Reihenfolge an.</span>{/if}
    {#if drag?.mark}
      <span class="drop-mark" style:left="{drag.mark.x}px" style:top="{drag.mark.y}px" style:height="{drag.mark.h}px" aria-hidden="true"></span>
    {/if}
  </div>

  <div class="bank" bind:this={bank}>
    {#each tiles as t (t.id)}
      <button
        class="tile"
        class:used={chosen.includes(t.id)}
        data-tile={t.id}
        disabled={chosen.includes(t.id) || checked !== null}
        onclick={() => tap(t.id)}
      >
        {#if showsPinyin(pinyin, t.key)}<span class="t-py"><Pinyin n={t.w.n} /></span>{/if}
        <span class="t-hz" lang="zh-Hans"><Hanzi s={t.w.s} n={t.w.n} color={!chosen.includes(t.id)} /></span>
      </button>
    {/each}
  </div>
</div>

{#if !onpick}
  <div class="dock bottom">
    <div class="dock-inner">
      <button class="btn primary" disabled={!chosen.length || checked !== null} onclick={check}>Prüfen <kbd class="key">↵</kbd></button>
    </div>
  </div>
{/if}

<style>
  .answer-line {
    position: relative;
  }
  /* im Antwortfeld lassen sich Bausteine ziehen: Der Finger bewegt dort nicht die Seite */
  .answer-line .tile {
    touch-action: none;
  }
  .tile.dragging {
    position: relative;
    z-index: 2;
    cursor: grabbing;
    box-shadow: 0 8px 20px rgb(0 0 0 / 0.18);
    transition: none;
  }
  .drop-mark {
    position: absolute;
    width: 3px;
    margin-left: -1.5px;
    border-radius: 2px;
    background: var(--accent);
    pointer-events: none;
  }
</style>

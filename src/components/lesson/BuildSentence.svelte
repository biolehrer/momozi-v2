<script lang="ts">
  // Satz aus Wort-Bausteinen bauen – nach der deutschen Übersetzung oder nach dem Gehörten, mit ein paar Ablenkern
  // (lib/lesson/distractors.ts). Antippen eines Bausteins spielt nur dieses Wort; nach der Lösung spielt die Lektion
  // den ganzen Satz (views/Lesson.svelte). Richtig ist jede Folge, die den Satz, eine weitere Wortstellung (alt) oder
  // die Anrede am anderen Ende ergibt (lib/lesson/answer.ts), nach dem Gehörten auch mit 他/她/它 vertauscht (alle tā).
  // Satzzeichen stehen von selbst im Antwortfeld. Ist die Antwort „auch richtig“, markiert das Antwortfeld, was anders
  // steht als im Kurs, und die Rückmeldung (Lesson.svelte) markiert dasselbe im Satz des Kurses (differingParts).
  // Liegen die Bausteine des Satzes schon in einer richtigen Folge da, tauschen zwei die Plätze (unsolvedOrder).
  // Pinyin je Baustein nach der Pinyin-Stufe (lib/pinyin/pinyin-mode.ts).
  // Mit `head` (Gegenüberstellung, „Umformen“: lib/lesson/contrast.ts) steht oben statt der Übersetzung, was die Übung
  // vorgibt (Ausgangssatz und Auftrag), und `label` ersetzt die Überschrift.
  // Ein angetippter Baustein gleitet an seinen Platz im Antwortfeld und beim Zurücknehmen wieder in die Auswahl (FLIP,
  // Feder nach dem Weg: glideResponse); die übrigen rücken weich nach, nur verschoben, nie gestreckt (`shift`), und
  // Satzzeichen blenden erst ein, wenn der Baustein angekommen ist. Im Antwortfeld lassen sich Bausteine ziehen: Der
  // gezogene hebt sich an, und die anderen machen schon beim Ziehen Platz an der Stelle, wo er landet
  // (lib/lesson/reorder.ts). Aus dem Feld heraus gezogen, ist er wieder in der Auswahl. Ebenso lässt sich ein Baustein
  // aus der Auswahl ins Feld ziehen: Über dem Feld bekommt er dort seinen Platz, daneben folgt er dem Finger in der
  // Auswahl und gleitet beim Loslassen zurück. Darum bewegt Wischen auf Bausteinen nie die Seite.
  import { onDestroy, onMount, tick, type Snippet } from 'svelte'
  import type { AnimationConfig } from 'svelte/animate'
  import Hanzi from '../Hanzi.svelte'
  import Pinyin from '../Pinyin.svelte'
  import SpeakButton from '../SpeakButton.svelte'
  import { audio, playKey, playSentence } from '../../lib/audio/audio.svelte'
  import { mayListen } from '../../lib/audio/listen-limit.svelte'
  import { autoplay, tapSounds } from '../../lib/audio/hearing.svelte'
  import { course } from '../../lib/course.svelte'
  import { answerCue } from '../../lib/cues'
  import { haptic } from '../../lib/haptics'
  import { addressCheck, answerLayout, checkBuild, differingParts, otherForms, unsolvedOrder, type AlsoRight } from '../../lib/lesson/answer'
  import type { Exercise } from '../../lib/lesson/exercises'
  import {
    dropIndex,
    flungToward,
    glideResponse,
    isTap,
    moved,
    releaseVelocity,
    type Sample,
  } from '../../lib/lesson/reorder'
  import { CALM, cssEase, spring } from '../../lib/motion'
  import { isTimeOrder } from '../../lib/lesson/time-order'
  import { showsPinyin, type PinyinShow } from '../../lib/pinyin/pinyin-mode'

  type Build = Extract<Exercise, { kind: 'build' }>
  let {
    ex,
    pinyin,
    label,
    head,
    onresult,
  }: {
    ex: Build
    pinyin: PinyinShow
    label?: string
    head?: Snippet
    onresult?: (correct: boolean, also?: AlsoRight) => void
  } = $props()

  const data = course.data!
  const s = $derived(data.sentences.get(ex.id)!)
  const isAddress = addressCheck(data.names)
  /** Personennamen (Zeichen): Subjekt, vor oder nach dem die Zeitangabe stehen darf (time-order.ts) */
  const nameHanzi = new Set([...(data.names ?? [])].map((k) => k.split('|')[0]))
  const isName = (h: string) => nameHanzi.has(h)
  /** Bausteine in der Auswahl; liegen die des Satzes schon richtig, tauschen zwei die Plätze (unsolvedOrder) */
  const tiles = $derived.by(() => {
    const words = ex.tiles.map((key) => data.words.get(key)!)
    return unsolvedOrder(s, words, isAddress, isName).map((i, id) => ({ id, key: ex.tiles[i], w: words[i] }))
  })
  /** weitere richtige Fassungen mit ihren Satzzeichen (fürs Antwortfeld) */
  const forms = $derived(otherForms(s, isName))
  let chosen = $state<number[]>([])
  let checked = $state<boolean | null>(null)
  /** Stellen im Antwortfeld, die bei „auch richtig“ anders stehen als im Kurs */
  let marked = $state<number[]>([])
  /**
   * Ziehen im Antwortfeld: Erst ab 8 px Bewegung (Finger 10 px) wird aus dem Antippen ein Ziehen; wer beim Tippen nur
   * wackelt oder kurz rutscht, hat beim Loslassen trotzdem getippt (isTap). Schnipsen genügt: Losgelassen mit Schwung
   * auf das Feld oder die Auswahl zu, gleitet der Baustein allein hinüber (flungToward). Der Baustein folgt dem Finger
   * (tx, ty: Verschiebung gegenüber seinem Platz in der Reihe), die anderen rücken dabei schon so, wie die Reihe nach
   * dem Loslassen aussähe (order). out: außerhalb des Felds, dann geht er beim Loslassen zurück in die Auswahl.
   * bank: aus der Auswahl gepackt; außerhalb des Felds steht er dann nicht in order und folgt dem Finger in der Auswahl.
   */
  let drag = $state<{ id: number; tx: number; ty: number; order: number[]; out: boolean; bank: boolean } | null>(null)
  /** wo der Finger den Baustein gepackt hat (Abstand zu seiner linken oberen Ecke) */
  let press: {
    id: number
    x: number
    y: number
    t: number
    pointer: number
    gx: number
    gy: number
    w: number
    h: number
    slop: number
  } | null = null
  /** die letzten Punkte der Fingerbahn, für den Schwung beim Loslassen */
  let samples: Sample[] = []
  /** Antwortfeld: gewählte Bausteine mit den Satzzeichen des Satzes an ihrer Stelle */
  const layout = $derived(answerLayout(s.zh, (drag?.order ?? chosen).map((id) => tiles[id].w.s), forms))
  /** Reihe im Antwortfeld, wie sie gerade zu sehen ist (beim Ziehen mit dem gezogenen an seiner neuen Stelle) */
  const shownOrder = $derived(drag?.order ?? chosen)

  onMount(() => {
    if (ex.prompt === 'audio') return autoplay(() => playSentence(s))
  })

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
    const s = spring(glideResponse(Math.hypot(dx, dy)), 0)
    el.animate([{ transform: `translate(${dx}px, ${dy}px)` }, { transform: 'none' }], { duration: s.ms, easing: cssEase(s) })
  }

  /**
   * Nachrücken in der Reihe (animate:): nur verschieben. Svelte's flip streckt ein Element, dessen Breite sich ändert
   * (etwa wenn sein Satzzeichen an den neuen letzten Baustein geht), und ließe es dann zurückfedern.
   */
  function shift(_node: Element, { from, to }: { from: DOMRect; to: DOMRect }, p: { off: boolean }): AnimationConfig {
    const dx = from.left - to.left
    const dy = from.top - to.top
    if (p.off || (Math.abs(dx) < 1 && Math.abs(dy) < 1)) return { duration: 0 }
    return { duration: CALM.ms, easing: CALM.ease, css: (_t, u) => `transform: translate(${u * dx}px, ${u * dy}px)` }
  }

  function tap(id: number) {
    if (checked !== null || performance.now() - draggedAt < 400) return
    const inLine = chosen.includes(id)
    toggle(id, tileEl(inLine ? 'line' : 'bank', id)?.getBoundingClientRect())
  }

  /** Baustein aus der Auswahl ans Ende der Reihe oder aus der Reihe zurück; er gleitet von `from` an seinen Platz */
  async function toggle(id: number, from: DOMRect | undefined) {
    haptic('tap')
    const inLine = chosen.includes(id)
    if (inLine) chosen = chosen.filter((x) => x !== id)
    else chosen = [...chosen, id]
    await tick()
    glide(tileEl(inLine ? 'bank' : 'line', id), from)
    // der Ton erst, wenn die Bewegung läuft: Laden und Entpacken sollen ihren Anfang nicht verzögern
    if (!inLine && tapSounds()) playKey(tiles[id].key)
  }

  /** Zeitpunkt des letzten Loslassens nach einem Ziehen: Der Klick, der danach noch kommt, ist kein Antippen */
  let draggedAt = 0

  function down(e: PointerEvent, id: number) {
    if (checked !== null || (e.pointerType === 'mouse' && e.button !== 0)) return
    const r = (e.currentTarget as HTMLElement).getBoundingClientRect()
    const slop = e.pointerType === 'mouse' ? 8 : 10
    press = {
      id,
      x: e.clientX,
      y: e.clientY,
      t: e.timeStamp,
      pointer: e.pointerId,
      gx: e.clientX - r.left,
      gy: e.clientY - r.top,
      w: r.width,
      h: r.height,
      slop,
    }
    samples = [{ t: e.timeStamp, x: e.clientX, y: e.clientY }]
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

  /**
   * Platz eines Bausteins in der Reihe, ohne laufende Bewegungen (offsetLeft/offsetTop sehen keine Transforms): Daran
   * misst sich die Stelle, an der der gezogene landet, ohne dass die gerade rückenden Nachbarn ihn zappeln lassen.
   */
  function slot(id: number, box: DOMRect, where: 'line' | 'bank' = 'line') {
    const el = tileEl(where, id)
    return el ? { left: box.left + el.offsetLeft, top: box.top + el.offsetTop, width: el.offsetWidth, height: el.offsetHeight } : null
  }

  let lastMove: PointerEvent | null = null
  async function move(e: PointerEvent) {
    if (!press || e.pointerId !== press.pointer || !line) return
    samples.push({ t: e.timeStamp, x: e.clientX, y: e.clientY })
    if (samples.length > 12) samples.shift()
    if (!drag && Math.hypot(e.clientX - press.x, e.clientY - press.y) < press.slop) return
    e.preventDefault()
    lastMove = e
    const p = press
    const box = line.getBoundingClientRect()
    // es zählt die Mitte des Bausteins, nicht der Finger: egal, wo man ihn gepackt hat
    const cx = e.clientX - p.gx + p.w / 2
    const cy = e.clientY - p.gy + p.h / 2
    // etwas Spielraum über und unter dem Feld, damit man es mit dem Finger nicht knapp verfehlt
    const near = (x: number, y: number, m: number) => x >= box.left && x <= box.right && y >= box.top - m && y <= box.bottom + m
    const inside = near(e.clientX, e.clientY, 24) || near(cx, cy, p.h / 2)
    const fromBank = drag?.bank ?? !chosen.includes(p.id)
    const order = drag?.order ?? chosen
    const rest = order.filter((x) => x !== p.id)
    // außerhalb des Felds: aus dem Feld gepackt behält er dort seinen Platz, aus der Auswahl gepackt gehört er nicht hinein
    const next = inside
      ? moved([...rest, p.id], rest.length, dropIndex(rest.flatMap((x) => slot(x, box) ?? []), cx, cy))
      : fromBank
        ? rest
        : order
    drag = { id: p.id, tx: drag?.tx ?? 0, ty: drag?.ty ?? 0, order: next, out: !inside, bank: fromBank }
    // die Reihe steht neu: dann den Baustein unter den Finger setzen, gemessen an seinem neuen Platz (im Feld oder in
    // der Auswahl)
    await tick()
    if (!drag || lastMove !== e) return
    const at = next.includes(p.id) ? slot(p.id, line.getBoundingClientRect()) : bank && slot(p.id, bank.getBoundingClientRect(), 'bank')
    if (at) drag = { ...drag, tx: e.clientX - p.gx - at.left, ty: e.clientY - p.gy - at.top }
  }

  async function up(e: PointerEvent) {
    if (!press || e.pointerId !== press.pointer) return
    stopListening()
    const p = press
    const d = drag
    press = null
    if (!d) return
    draggedAt = performance.now()
    samples.push({ t: e.timeStamp, x: e.clientX, y: e.clientY })
    // wo der Baustein gerade zu sehen ist (mit Verschiebung), damit er von dort an seinen Platz gleitet
    const from = tileEl(d.order.includes(d.id) ? 'line' : 'bank', d.id)?.getBoundingClientRect()
    const wasIn = chosen.includes(d.id)
    if (!d.bank && !wasIn) return (drag = null)
    // nur gewackelt: ein Tipp, solange die Reihe dabei nicht schon umgestellt zu sehen war
    const unchanged = d.bank || (d.order.length === chosen.length && d.order.every((x, i) => x === chosen[i]))
    if (unchanged && isTap(Math.hypot(e.clientX - p.x, e.clientY - p.y), e.timeStamp - p.t)) {
      drag = null
      await tick()
      return toggle(d.id, from)
    }
    let into = !d.out
    if (from) {
      // geschnipst: aus der Auswahl aufs Feld zu ans Ende der Reihe, aus dem Feld auf die Auswahl zu zurück
      const v = releaseVelocity(samples)
      const c = { x: from.left + from.width / 2, y: from.top + from.height / 2 }
      if (d.bank && d.out && line && flungToward(v, c, line.getBoundingClientRect())) into = true
      else if (!d.bank && !d.out && bank && flungToward(v, c, bank.getBoundingClientRect())) into = false
    }
    if (into || wasIn) haptic('tap')
    chosen = into ? (d.out ? [...chosen.filter((x) => x !== d.id), d.id] : d.order) : chosen.filter((x) => x !== d.id)
    drag = null
    await tick()
    glide(tileEl(into ? 'line' : 'bank', d.id), from)
    if (into && !wasIn && tapSounds()) playKey(tiles[d.id].key)
  }

  function cancel(e: PointerEvent) {
    if (!press || e.pointerId !== press.pointer) return
    stopListening()
    press = null
    drag = null
  }

  function check() {
    if (!chosen.length || checked !== null) return
    const words = chosen.map((id) => tiles[id].w)
    // nach dem Gehörten zählt, was man hören kann: 他/她/它 vertauscht ist auch richtig (HEARD_ALIKE)
    const res = checkBuild(s, words, isAddress, ex.prompt === 'audio', isName)
    checked = res !== false
    answerCue(checked)
    if (res === 'alt' || res === 'anrede' || res === 'klang') {
      const diff = differingParts(s, words, res, isAddress)
      marked = diff.answer
      const note = res === 'alt' && isTimeOrder(s, words.map((w) => w.s).join(''), isName) ? 'zeit' : res
      onresult?.(true, { note, marks: diff.course })
    } else onresult?.(res !== false)
  }

  function onkeydown(e: KeyboardEvent) {
    if (checked !== null) return
    if (e.key === 'Enter' && !e.repeat) {
      e.preventDefault()
      check()
    } else if (e.key === 'Backspace' && chosen.length) {
      e.preventDefault()
      chosen = chosen.slice(0, -1)
      } else {
      const n = Number(e.key)
      const free = tiles.filter((t) => !chosen.includes(t.id))
      if (n >= 1 && n <= free.length) tap(free[n - 1].id)
    }
  }
</script>

<svelte:window {onkeydown} />

<div class="ex thumb">
  <div class="ex-side">
  <p class="ex-label">{label ?? (ex.prompt === 'de' ? 'Übersetze ins Chinesische' : 'Was hörst du? Bilde den Satz')}</p>
  <div class="prompt">
    {#if head}
      {@render head()}
    {:else if ex.prompt === 'de'}
      <p class="de-big">{s.de}</p>
    {:else}
      <SpeakButton size="lg" label="Noch einmal anhören" onclick={() => playSentence(s)} active={audio.playing === `s:${s.id}`} disabled={!mayListen(`s:${s.id}`)} />
    {/if}
  </div>
  </div>

  <div class="ex-stage">
  <div class="answer-line" class:good={checked === true} class:bad={checked === false} aria-label="Deine Antwort" bind:this={line}>
    {#each layout as part (shownOrder[part.tile])}
      {@const id = shownOrder[part.tile]}
      <!-- Baustein und folgendes Satzzeichen bleiben beim Umbruch zusammen; rücken weich nach, wenn sich die Reihe ändert
           (der gezogene nicht: Er hängt am Finger) -->
      <span class="answer-word" animate:shift={{ off: still() || drag?.id === id }}>
        <button
          class="tile"
          class:mark={marked.includes(part.tile)}
          class:dragging={drag?.id === id}
          style:translate={drag?.id === id ? `${drag.tx}px ${drag.ty}px` : undefined}
          data-tile={id}
          disabled={checked !== null}
          onpointerdown={(e) => down(e, id)}
          onclick={() => tap(id)}
        >
          {#if showsPinyin(pinyin, tiles[id].key)}<span class="t-py"><Pinyin s={tiles[id].w.s} n={tiles[id].w.n} /></span>{/if}
          <span class="t-hz" lang="zh-Hans"><Hanzi s={tiles[id].w.s} n={tiles[id].w.n} /></span>
        </button>
        {#if part.marks}<span class="punct" lang="zh-Hans" aria-hidden="true">{part.marks}</span>{/if}
      </span>
    {/each}
    {#if !shownOrder.length}<span class="placeholder">Tippe die Wörter in der richtigen Reihenfolge an.</span>{/if}
  </div>

  <div class="bank" bind:this={bank}>
    {#each tiles as t (t.id)}
      {@const held = drag?.id === t.id && !shownOrder.includes(t.id)}
      <button
        class="tile"
        class:used={shownOrder.includes(t.id)}
        class:dragging={held}
        style:translate={held && drag ? `${drag.tx}px ${drag.ty}px` : undefined}
        data-tile={t.id}
        disabled={chosen.includes(t.id) || checked !== null}
        onpointerdown={(e) => down(e, t.id)}
        onclick={() => tap(t.id)}
      >
        {#if showsPinyin(pinyin, t.key)}<span class="t-py"><Pinyin s={t.w.s} n={t.w.n} /></span>{/if}
        <span class="t-hz" lang="zh-Hans"><Hanzi s={t.w.s} n={t.w.n} color={!chosen.includes(t.id)} /></span>
      </button>
    {/each}
  </div>
  </div>
</div>

<div class="dock bottom">
  <div class="dock-inner">
    <button class="btn primary" disabled={!chosen.length || checked !== null} onclick={check}>Prüfen <kbd class="key">↵</kbd></button>
  </div>
</div>

<style>
  .answer-line {
    position: relative;
  }
  /* Bausteine lassen sich ziehen (im Feld und aus der Auswahl): Der Finger bewegt dort nicht die Seite */
  .answer-line .tile,
  .bank .tile {
    touch-action: none;
  }
  /* Maß für den Platz eines Bausteins in der Auswahl beim Ziehen (offsetLeft/offsetTop) */
  .bank {
    position: relative;
  }
  .bank .tile {
    transition:
      transform var(--dur-release) var(--spring-snappy),
      scale var(--dur-snappy) var(--spring-snappy),
      box-shadow var(--dur-snappy) ease-out,
      background-color 0.15s,
      border-color 0.15s;
  }
  /* Anheben und Absetzen federn (scale), das Folgen am Finger (translate) nicht */
  .answer-line .tile {
    transition:
      transform var(--dur-release) var(--spring-snappy),
      scale var(--dur-snappy) var(--spring-snappy),
      box-shadow var(--dur-snappy) ease-out,
      background-color 0.15s,
      border-color 0.15s;
  }
  .tile.dragging {
    position: relative;
    z-index: 2;
    cursor: grabbing;
    /* angehoben: größer, mit Schatten; der Platz in der Reihe bleibt frei, bis er losgelassen wird */
    scale: 1.06;
    box-shadow: var(--shadow-float);
  }
  /* Satzzeichen erscheinen, wenn der Baustein davor angekommen ist, statt vorauszuspringen */
  .answer-line .punct {
    animation: punct-in 0.22s ease-out 0.18s both;
  }
  @keyframes punct-in {
    from {
      opacity: 0;
    }
  }
  @media (prefers-reduced-motion: reduce) {
    .answer-line .punct {
      animation: none;
    }
  }
</style>

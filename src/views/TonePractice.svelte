<script lang="ts">
  // Hörübung Töne (#/toene-ueben), Vollbild wie eine Lektion: Ein Wort erklingt, man wählt seinen Ton.
  // Wörter aus content/toene.json (practice), nur mit Aufnahme, die vier Töne gleich oft (lib/tones/tones.ts toneRound).
  // Tonpaare (#/toene-ueben?art=paare): Ein zweisilbiges Wort erklingt, man wählt die gehörte Tonfolge aus vier
  // (lib/tones/tone-pairs.ts). Nur Wörter, deren Aufnahme in der gewählten Stimme (sonst der Hauptstimme) geprüft ist (pairs).
  // Falsch erkannte Wörter kommen am Ende der Runde noch einmal. Keine XP, die Übung zählt für die Tagesserie.
  // Runde einer Etappe unter „Töne“ (#/toene-ueben?etappe=…, lib/tones/tone-stages.ts): je nach Etappe einzelne Töne,
  // Tonpaare (auch nur ein Teil davon, etwa Wörter mit 不 und 一), „Hör den Unterschied“ (ein Wort aus einem Wortpaar
  // wie 买/卖 erklingt, man wählt es) oder „Wo steht das Tonzeichen?“ (Silbe und Ton gegeben, das Zeichen auf den
  // richtigen Vokal ziehen oder ihn antippen, components/tones/MarkPlacer.svelte; geht auch ohne Ton). Am Ende hakt sie
  // die Etappe ab und führt zur nächsten.
  // Verwechslungen (lib/tones/tone-confusions.ts): Jede Runde meldet ihre Antworten (einzelne Töne, beide Silben der Tonpaare,
  // Wortpaare); hält jemand zwei Töne oft füreinander, bietet der Abschluss eine gezielte Runde nur mit diesen beiden an
  // (#/toene-ueben?verwechslung=2-3). Nach einem falschen Ton sagt ein Satz, woran man die beiden unterscheidet.
  import { onDestroy, onMount } from 'svelte'
  import Hanzi from '../components/Hanzi.svelte'
  import FeedbackSheet from '../components/FeedbackSheet.svelte'
  import { taskIn, taskOut } from '../lib/lesson/task-slide'
  import OptionMark from '../components/lesson/OptionMark.svelte'
  import Icon from '../components/Icon.svelte'
  import RollNumber from '../components/RollNumber.svelte'
  import Pinyin from '../components/Pinyin.svelte'
  import SpeakButton from '../components/SpeakButton.svelte'
  import ToneContour from '../components/tones/ToneContour.svelte'
  import MarkPlacer from '../components/tones/MarkPlacer.svelte'
  import { audio, hasWordAudio, playKey, preloadKeys, stopAudio, wordAudioFile } from '../lib/audio/audio.svelte'
  import { course } from '../lib/course.svelte'
  import { haptic } from '../lib/haptics'
  import { shortMeaning } from '../lib/lesson/distractors'
  import { numSyllableToMarked } from '../lib/pinyin/pinyin'
  import { makeRng, seedFrom, shuffle } from '../lib/rng'
  import { allStages, stageAfter } from '../lib/pinyin/pinyin-course'
  import { back, go, route } from '../lib/router.svelte'
  import { app } from '../lib/state.svelte'
  import { learnedNow, streak, streakStep } from '../lib/streak.svelte'
  import {
    answerDrill,
    drillFinished,
    drillKey,
    drillProgress,
    singleTone,
    startDrill,
    syllablesOfKey,
    toneRound,
    type ToneDrill,
    type ToneNumber,
  } from '../lib/tones/tones'
  import {
    levelWeight,
    pairLong,
    pairBare,
    pairNotes,
    pairOptions,
    pairPinyin,
    pairRound,
    pairShort,
    pairTones,
    pickPairAudio,
    type NearTones,
    type PairTones,
  } from '../lib/tones/tone-pairs'
  import { finishToneStage, loadToneProgress, recordToneAnswers, toneConfusions } from '../lib/tones/tone-progress.svelte'
  import { confusionRound, parsePair, topConfusion, type ToneAnswer } from '../lib/tones/tone-confusions'
  import { contrastOf, contrastRound, firstTonesFor, markRound, markRule, markSpots, pairStagePool, type ToneDrillKind } from '../lib/tones/tone-stages'

  const ROUND = 10
  const CHOICES = [1, 2, 3, 4] as const
  /** Töne im Ergebnis: bei Tonpaaren auch die leichte Silbe */
  const SCORED: readonly ToneNumber[] = [1, 2, 3, 4, 5]
  const data = course.data!
  const units = data.tones?.units ?? []
  /** Etappe unter „Töne“, deren Runde das ist (sonst die freie Übung aus der Übersicht) */
  const stage = allStages({ units }).find((s) => s.id === route.query.get('etappe'))
  const after = stage ? stageAfter({ units }, stage.id) : undefined
  /** gezielte Runde zu zwei oft verwechselten Tönen (#/toene-ueben?verwechslung=2-3): nur Einsilber dieser Töne, nur sie zur Wahl */
  const confusion = stage ? null : parsePair(route.query.get('verwechslung'))
  const kind: ToneDrillKind = stage?.drill ?? (route.query.get('art') === 'paare' && !confusion ? 'pairs' : 'tones')
  /** Töne zur Wahl bei einzelnen Silben */
  const toneChoices: readonly ToneNumber[] = confusion ?? CHOICES
  /** Antworten der Runde für die Verwechslungen (gespeichert am Ende, lib/tones/tone-confusions.ts) */
  let answers: ToneAnswer[] = []
  /** auffälligstes Paar nach dieser Runde (Angebot im Abschluss) */
  let confusedAfter = $state.raw<readonly [ToneNumber, ToneNumber] | null>(null)
  /** Tonpaare statt einzelner Silben */
  const pairs = kind === 'pairs'
  /** Wahl zwischen Wörtern (Wortpaar) statt zwischen Tönen */
  const listChoice = kind === 'contrast'
  /** Tonzeichen auf einen Vokal setzen (`picked` ist dann die Stelle in der Silbe) */
  const placing = kind === 'marks'
  let rng = makeRng(seedFrom(`toene:${Date.now()}`))

  let drill = $state.raw<ToneDrill | null>(null)
  /** das Wort, das gerade zu hören ist (bleibt bei der Rückmeldung stehen, während die Runde schon weiterzählt) */
  let current = $state<string | null>(null)
  let step = $state(0)
  let chosen = $state<ToneNumber | null>(null)
  let chosenAt = 0
  let finished = $state(false)
  let streakStarted = $state(false)
  // Tonpaare: geprüfte Aufnahme je Wort (Hauptstimme oder gewählte, Töne ohne klaren Unterschied), Möglichkeiten der
  // aktuellen Aufgabe und die gewählte
  let pairAudio = new Map<string, { main: boolean; near: NearTones }>()
  let options = $state.raw<PairTones[]>([])
  let picked = $state<number | null>(null)
  // Wortpaar: die Wörter des Paars; Tonzeichen: Buchstaben und Vokale der Silbe, `right` die richtige Schreibweise
  let choiceList = $state.raw<string[]>([])
  let spots = $state.raw<ReturnType<typeof markSpots>>(null)
  let right = $state('')
  // erste Übung des Tages: Die Serie zählt sichtbar weiter, die Anzeige leuchtet kurz auf
  const streakRise = $derived(streakStarted ? streakStep(streak) : undefined)
  const streakDays = $derived(streakRise?.to ?? streak.days)
  /** Zahl, die die Serie gerade zeigt (vor dem Weiterrollen die alte), für „Tag“ oder „Tage“ */
  let streakShown = $state<number>()

  async function waitForAudio(ms: number) {
    const until = Date.now() + ms
    while (!audio.ready && Date.now() < until) await new Promise((r) => setTimeout(r, 50))
  }

  onMount(async () => {
    await waitForAudio(4000)
    newRound()
  })

  onDestroy(stopAudio)

  function newRound() {
    rng = makeRng(seedFrom(`toene:${Date.now()}`))
    let keys: string[] = []
    if (pairs) {
      pairAudio = new Map()
      for (const p of audio.ready ? (data.tones?.pairs ?? []) : []) {
        const a = pickPairAudio(p, wordAudioFile(p.w), wordAudioFile(p.w, true))
        if (a) pairAudio.set(p.w, a)
      }
      const pool = stage ? pairStagePool([...pairAudio.keys()], stage.pool, rng) : [...pairAudio.keys()]
      keys = pairRound(pool, ROUND, rng, undefined, (k) => levelWeight(data.wordLevel.get(k)), stage?.pool ? 1 : undefined)
    } else if (kind === 'contrast') keys = audio.ready ? contrastRound(data.tones?.contrasts ?? [], ROUND, rng, hasWordAudio) : []
    else if (kind === 'marks') keys = markRound(data.tones?.practice ?? [], ROUND, rng)
    else if (confusion) keys = audio.ready ? confusionRound(data.tones?.practice ?? [], confusion, ROUND, rng, hasWordAudio) : []
    else keys = audio.ready ? toneRound(data.tones?.practice ?? [], ROUND, rng, hasWordAudio) : []
    answers = []
    confusedAfter = null
    drill = startDrill(keys)
    finished = false
    chosen = null
    picked = null
    current = drillKey(drill) ?? null
    step++
    present()
  }

  /** Wort abspielen: bei Tonpaaren die geprüfte Aufnahme (gewählte Stimme oder Hauptstimme) */
  const play = (key: string) => playKey(key, pairs && !!pairAudio.get(key)?.main)

  /** aktuelles Wort abspielen und die nächsten vorab laden */
  function present() {
    if (!drill || !current) return
    if (pairs) {
      const t = pairTones(current)
      options = t ? pairOptions(t, pairAudio.get(current)?.near, rng, stage?.pool === 'bu-yi' ? firstTonesFor(current) : undefined) : []
    }
    if (kind === 'contrast') choiceList = contrastOf(data.tones?.contrasts ?? [], current) ?? []
    if (kind === 'marks') {
      const syl = syllablesOfKey(current)[0] ?? ''
      spots = markSpots(syl)
      right = spots ? numSyllableToMarked(syl) : ''
    }
    if (app.settings.autoplay && (kind !== 'marks' || hasWordAudio(current))) play(current)
    for (const k of drill.queue.slice(drill.pos + 1, drill.pos + 3)) preloadKeys([k], pairs && !!pairAudio.get(k)?.main)
  }

  const word = $derived(current ? data.words.get(current) : undefined)
  const tone = $derived(current && !pairs ? singleTone(current) : null)
  const answer = $derived(current && pairs ? pairTones(current) : null)
  /** Silben mit Ton, wie sie gesprochen werden (für die Auflösung) */
  const spokenSyllables = $derived(current && answer ? pairPinyin(current, answer).split(' ') : [])
  const same = (a: PairTones, b: PairTones) => a[0] === b[0] && a[1] === b[1]
  const answered = $derived(pairs || listChoice || placing ? picked !== null : !!chosen)
  /** Silbe ohne Ton in Zahlenschreibweise ("mai", "nv") */
  const bare = $derived(current ? (syllablesOfKey(current)[0] ?? '').replace(/[1-5]$/, '') : '')
  const withTone = (t: number) => numSyllableToMarked(`${bare}${t}`)

  function choose(t: ToneNumber) {
    if (chosen || !drill || !tone) return
    chosen = t
    chosenAt = performance.now()
    haptic(t === tone ? 'good' : 'bad')
    drill = answerDrill(drill, t === tone)
    answers.push({ target: tone, picked: t })
    // Falsch: das Wort gleich noch einmal hören, jetzt mit dem richtigen Ton vor Augen
    if (t !== tone && current && app.settings.autoplay) playKey(current)
  }

  /** Tonpaare: Möglichkeit i gewählt */
  function pick(i: number) {
    if (picked !== null || !drill || !answer || !options[i]) return
    const o = options[i]
    const ok = same(o, answer)
    picked = i
    chosenAt = performance.now()
    haptic(ok ? 'good' : 'bad')
    drill = answerDrill(drill, ok, [
      { tone: answer[0], right: o[0] === answer[0] },
      { tone: answer[1], right: o[1] === answer[1] },
    ])
    answers.push({ target: answer[0], picked: o[0] }, { target: answer[1], picked: o[1] })
    if (!ok && current && app.settings.autoplay) play(current)
  }

  /** Wortpaar: Möglichkeit i gewählt */
  function pickChoice(i: number) {
    if (picked !== null || !drill || !current || !choiceList[i]) return
    const ok = choiceList[i] === current
    picked = i
    chosenAt = performance.now()
    haptic(ok ? 'good' : 'bad')
    drill = answerDrill(drill, ok)
    // Die beiden Wörter unterscheiden sich nur im Ton, also zählt die Wahl wie eine Wahl zwischen Tönen
    const [target, chosenTone] = [singleTone(current), singleTone(choiceList[i])]
    if (target && chosenTone) answers.push({ target, picked: chosenTone })
    if (!ok && app.settings.autoplay && hasWordAudio(current)) play(current)
  }

  /** Tonzeichen auf die Stelle i der Silbe gesetzt (zählt nicht als Wahl zwischen Tönen) */
  function place(i: number) {
    if (picked !== null || !drill || !current || !spots?.vowels.includes(i)) return
    const ok = i === spots.right
    picked = i
    chosenAt = performance.now()
    haptic(ok ? 'good' : 'bad')
    drill = answerDrill(drill, ok, [])
    if (!ok && app.settings.autoplay && hasWordAudio(current)) play(current)
  }

  function next() {
    if (!drill) return
    chosen = null
    picked = null
    if (drillFinished(drill)) {
      void finish()
      return
    }
    current = drillKey(drill) ?? null
    step++
    present()
  }

  async function finish() {
    stopAudio()
    streakStarted = !streak.today
    if (stage) {
      await loadToneProgress().catch(() => {})
    }
    finished = true
    const score = drill?.total ? drill.firstRight / drill.total : 0
    await Promise.all([learnedNow(), stage ? finishToneStage(stage.id, score) : null, recordToneAnswers(answers)]).catch(() => {})
    confusedAfter = topConfusion(toneConfusions.value)
  }

  function leave() {
    stopAudio()
    back('/toene')
  }
  /** nach einer Etappe: zurück zur Liste der Etappen */
  function toList() {
    stopAudio()
    go('/toene', { replace: true })
  }

  function onkeydown(e: KeyboardEvent) {
    if (e.key === 'Escape') return leave()
    if (finished) {
      if (e.key === 'Enter' && !e.repeat) {
        e.preventDefault()
        if (!stage) newRound()
        else if (after) go(`/toene/etappe?id=${after.id}`, { replace: true })
        else toList()
      }
      return
    }
    const n = Number(e.key)
    if (!answered && n >= 1 && n <= 4) {
      if (pairs) pick(n - 1)
      else if (listChoice) pickChoice(n - 1)
      else if (placing && spots?.vowels[n - 1] !== undefined) place(spots.vowels[n - 1])
      else if (toneChoices.includes(n as ToneNumber)) choose(n as ToneNumber)
    }
    // kurz warten, damit dieselbe Taste nicht gleich die Rückmeldung überspringt
    else if (answered && e.key === 'Enter' && !e.repeat && performance.now() - chosenAt > 150) {
      e.preventDefault()
      next()
    }
  }

  const correct = $derived(
    pairs
      ? picked !== null && !!answer && same(options[picked], answer)
      : listChoice
        ? picked !== null && choiceList[picked] === current
        : placing
          ? picked !== null && picked === spots?.right
          : chosen !== null && chosen === tone,
  )
  const choiceWord = (k: string) => data.words.get(k)
  /** Hinweis, woran man zwei Töne unterscheidet (content/toene.json, confusions) */
  const confusionText = (a: ToneNumber, b: ToneNumber) =>
    data.tones?.confusions?.find((c) => c.tones[0] === Math.min(a, b) && c.tones[1] === Math.max(a, b))?.text
  /** einzelne Silbe falsch: woran man den gewählten vom richtigen Ton unterscheidet */
  const toneHint = $derived(chosen && tone && chosen !== tone && tone !== 5 && chosen !== 5 ? confusionText(tone, chosen) : undefined)
  const notes = $derived(
    pairs && current && word && answer && picked !== null ? pairNotes(current, word, answer, options[picked] ?? null) : [],
  )
</script>

<svelte:window {onkeydown} />

<!-- Ziel der Etappe klein unter der Hörtaste (bleibt nach der Antwort stehen, damit die Karten nicht springen) -->
{#snippet hint()}
  {#if stage?.goal}<p class="ex-hint">{stage.goal}</p>{/if}
{/snippet}

<svelte:head><title>{stage ? `${stage.title} – Töne` : confusion ? `${confusion[0]}. und ${confusion[1]}. Ton – Töne` : pairs ? 'Tonpaare üben' : 'Töne üben'} – Momozì 2</title></svelte:head>

<div class="drill ex-page">
  <div class="top">
    <button class="icon-btn" aria-label="Übung schließen" onclick={leave}><Icon name="close" /></button>
    {#if !finished}
      <div
        class="progress"
        role="progressbar"
        aria-label="Fortschritt"
        aria-valuemin={0}
        aria-valuemax={100}
        aria-valuenow={Math.round(100 * (drill ? drillProgress(drill) : 0))}
      >
        <span class="fill-x" style="--p: {100 * (drill ? drillProgress(drill) : 0)}"></span>
      </div>
    {/if}
  </div>

  <div class="body">
    {#if !drill}
      <p class="muted center loading">Übung wird vorbereitet …</p>
    {:else if finished}
      <div class="done">
        <span class="done-check" aria-hidden="true"><Icon name="check" size={30} stroke={3} /></span>
        <!-- Etappe: Ergebnis in einer Zeile, darunter groß die nächste Etappe und klein „Zur Liste“; freie Runde:
             Ergebnis je Ton -->
        <h1>{stage ? stage.title : 'Runde geschafft'}</h1>
        <p class="muted">{stage ? 'Geschafft: ' : ''}{drill.firstRight} von {drill.total} beim ersten Mal richtig</p>
        <div class="scores" class:hidden={!!stage}>
          {#each SCORED as t (t)}
            {@const s = drill.score[t]}
            {#if s.total}
              <div class="score" class:perfect={s.right === s.total}>
                <ToneContour tone={t} size={36} />
                <span class="grow">{t === 5 ? 'leichter Ton' : `${t}. Ton`}</span>
                <span><strong>{s.right}</strong> von {s.total}</span>
              </div>
            {/if}
          {/each}
        </div>
        <!-- oft verwechselte Töne: gezielte Runde anbieten (nach einer gezielten Runde nur ein anderes Paar; dasselbe
             bringt „Noch eine Runde“) -->
        {#if confusedAfter && !(confusion && confusion[0] === confusedAfter[0] && confusion[1] === confusedAfter[1])}
          {@const [a, b] = confusedAfter}
          <button class="confused" onclick={() => go(`/toene-ueben?verwechslung=${a}-${b}`, { replace: true })}>
            <span class="curves" aria-hidden="true"><ToneContour tone={a} size={34} /><ToneContour tone={b} size={34} /></span>
            <span class="c-text">
              <span class="c-title">Oft verwechselt: {a}. und {b}. Ton</span>
              <span class="muted small">{confusionText(a, b) ?? 'Eine kurze Runde nur mit diesen beiden'}</span>
            </span>
            <Icon name="chevron" size={18} />
          </button>
        {/if}
        <!-- die Serie nur, wenn sie mit dieser Runde gewachsen ist (erste Übung des Tages) -->
        {#if streakStarted}
          <div class="streak ignite streak-pop" style="--pop-delay: 0.45s">
            <span class="flame"><Icon name="flame" size={24} /></span>
            <span><strong><RollNumber from={streakRise?.from} to={streakDays} delay={500} bind:shown={streakShown} /></strong> {(streakShown ?? streakDays) === 1 ? 'Tag' : 'Tage'} in Folge</span>
          </div>
        {/if}
      </div>
      <div class="dock bottom">
        <div class="dock-inner">
          {#if stage}
            {#if after}
              <button class="btn ghost to-list" onclick={toList}>Zur Liste</button>
              <button class="btn primary next-stage" onclick={() => go(`/toene/etappe?id=${after.id}`, { replace: true })}
                ><span class="ns-kicker">Nächste Etappe</span><span class="ns-title">{after.title}</span></button
              >
            {:else}
              <button class="btn primary" onclick={toList}>Zur Liste</button>
            {/if}
          {:else}
            <button class="btn" onclick={leave}>Fertig</button>
            <button class="btn primary" onclick={newRound}>Noch eine Runde <kbd class="key">↵</kbd></button>
          {/if}
        </div>
      </div>
    {:else if !current || !word || (pairs ? !answer : listChoice ? !choiceList.length : placing ? !spots : !tone)}
      <div class="empty">
        <p>
          {!data.tones || (pairs && !data.tones.pairs?.length)
            ? 'Die Hörübung ist noch nicht verfügbar.'
            : !audio.ready || !drill.total
              ? 'Die Aussprache konnte nicht geladen werden. Ohne Ton geht die Hörübung nicht. Mit Internetverbindung noch einmal versuchen.'
              : 'Die Hörübung ist noch nicht verfügbar.'}
        </p>
        <button class="btn primary" onclick={leave}>Zurück</button>
      </div>
    {:else if placing && spots}
      {#key step}
        <div class="card-in" in:taskIn out:taskOut>
        <div class="ex thumb">
          <div class="ex-side">
            <p class="ex-label">Wo steht das Tonzeichen?</p>
          </div>
          <div class="ex-stage mark-stage">
            <MarkPlacer letters={spots.letters} vowels={spots.vowels} right={spots.right} tone={spots.tone} {picked} onpick={place}>
              {#snippet head()}
                <span class="mark-word">
                  <span class="zh mark-hz" lang="zh-Hans"><Hanzi s={word.s} n={word.n} /></span>
                  {#if audio.ready && hasWordAudio(current!)}
                    <SpeakButton size="sm" label="Anhören" onclick={() => play(current!)} active={audio.playing === current} />
                  {/if}
                </span>
              {/snippet}
            </MarkPlacer>
          </div>
        </div>
        </div>
      {/key}
    {:else if listChoice}
      {#key step}
        <div class="card-in" in:taskIn out:taskOut>
        <div class="ex thumb sheet-room">
          <div class="ex-side">
            <p class="ex-label">Welches Wort hörst du?</p>
            <div class="prompt">
              <SpeakButton size="lg" label="Noch einmal anhören" onclick={() => play(current!)} active={audio.playing === current} />
              {@render hint()}
            </div>
          </div>
          <div class="ex-stage">
          <div class="choices" class:two={choiceList.length === 2} class:three={choiceList.length === 3}>
            {#each choiceList as c, i (c)}
              {@const good = c === current}
              {@const w = choiceWord(c)}
              <button
                class="option choice"
                class:good={answered && good}
                class:bad={picked === i && !good}
                class:dim={answered && !good && picked !== i}
                class:picked={picked === i}
                disabled={answered}
                onclick={() => pickChoice(i)}
              >
                <kbd class="key">{i + 1}</kbd>
                {#if w}
                  <span class="zh choice-hz" lang="zh-Hans"><Hanzi s={w.s} n={w.n} /></span>
                  <span class="choice-py small-py"><Pinyin s={w.s} n={w.n} /></span>
                  <span class="muted small">{shortMeaning(w.m)}</span>
                {:else}
                  <span class="choice-py">{c}</span>
                {/if}
                <OptionMark mark={!answered ? null : good ? 'good' : picked === i ? 'bad' : null} />
              </button>
            {/each}
          </div>
          </div>
        </div>
        </div>
      {/key}
    {:else if pairs && answer}
      {#key step}
        <div class="card-in" in:taskIn out:taskOut>
        <div class="ex thumb sheet-room">
          <div class="ex-side">
          <p class="ex-label">Welche Töne hörst du?</p>
          <div class="prompt">
            <SpeakButton size="lg" label="Noch einmal anhören" onclick={() => play(current!)} active={audio.playing === current} />
            <p class="syllable" class:revealed={answered}>
              {#if answered}
                {#each spokenSyllables as syl, i (i)}{#if i}{' '}{/if}<span class="tone{answer[i]}">{syl}</span>{/each}
              {:else}{pairBare(current)}{/if}
            </p>
            {@render hint()}
          </div>
          </div>
          <div class="ex-stage">
          <div class="choices">
            {#each options as o, i (o.join('+'))}
              {@const good = same(o, answer)}
              <button
                class="option choice"
                class:good={answered && good}
                class:bad={picked === i && !good}
                class:dim={answered && !good && picked !== i}
                class:picked={picked === i}
                disabled={answered}
                aria-label="{pairPinyin(current, o)}, {pairLong(o)}"
                onclick={() => pick(i)}
              >
                <kbd class="key">{i + 1}</kbd>
                <span class="pair-contours" aria-hidden="true">
                  <ToneContour tone={o[0]} half={o[0] === 3} size={52} />
                  <ToneContour tone={o[1]} size={52} />
                </span>
                <span class="choice-py pair-py">{pairPinyin(current, o)}</span>
                <span class="muted small">{pairShort(o)}</span>
                <OptionMark mark={!answered ? null : good ? 'good' : picked === i ? 'bad' : null} />
              </button>
            {/each}
          </div>
          </div>
        </div>
        </div>
      {/key}
    {:else if tone}
      {#key step}
        <div class="card-in" in:taskIn out:taskOut>
        <div class="ex thumb sheet-room">
          <div class="ex-side">
          <p class="ex-label">{confusion ? `${confusion[0]}. oder ${confusion[1]}. Ton?` : 'Welchen Ton hörst du?'}</p>
          <div class="prompt">
            <SpeakButton size="lg" label="Noch einmal anhören" onclick={() => playKey(current!)} active={audio.playing === current} />
            <p class="syllable" class:revealed={!!chosen}>
              {#if chosen}<span class="tone{tone}">{withTone(tone)}</span>{:else}{withTone(5)}{/if}
              {#if chosen}<span class="heard" aria-hidden="true"><ToneContour {tone} size={60} draw /></span>{/if}
            </p>
            {@render hint()}
          </div>
          </div>
          <div class="ex-stage">
          <div class="choices" class:two={toneChoices.length === 2}>
            {#each toneChoices as t (t)}
              <button
                class="option choice"
                class:good={!!chosen && t === tone}
                class:bad={chosen === t && t !== tone}
                class:dim={!!chosen && t !== tone && chosen !== t}
                class:picked={chosen === t}
                disabled={!!chosen}
                onclick={() => choose(t)}
              >
                <kbd class="key">{t}</kbd>
                <ToneContour tone={t} size={56} />
                <span class="choice-py">{withTone(t)}</span>
                <span class="muted small">{t}. Ton</span>
                <OptionMark mark={!chosen ? null : t === tone ? 'good' : chosen === t ? 'bad' : null} />
              </button>
            {/each}
          </div>
          </div>
        </div>
        </div>
      {/key}
    {/if}
  </div>

  {#if answered && word && (tone || answer || listChoice || placing) && !finished}
    <FeedbackSheet
      tone={correct ? 'good' : 'bad'}
      title={correct
        ? 'Richtig!'
        : kind === 'marks'
          ? `Nicht ganz. So steht es: ${right}`
          : kind === 'contrast'
            ? 'Das war das andere Wort.'
            : answer
              ? `Das war ${pairLong(answer)}.`
              : `Das war der ${tone}. Ton.`}
      onnext={next}
    >
      <div class="fb-word">
        <span class="zh" lang="zh-Hans"><Hanzi s={word.s} n={word.n} /></span>
        <span class="muted"><Pinyin tip s={word.s} n={word.n} /></span>
        <span>{shortMeaning(word.m)}</span>
      </div>
      {#each notes as note, i (i)}<p class="fb-note">{note}</p>{/each}
      {#if kind === 'marks' && current}<p class="fb-note">{markRule(syllablesOfKey(current)[0] ?? '')}</p>{/if}
      {#if toneHint}<p class="fb-note">{toneHint}</p>{/if}
    </FeedbackSheet>
  {/if}
</div>

<style>
  /* fest auf dem Bildschirm wie eine App (wie Lektionen, views/Lesson.svelte): Die Seite lässt sich nicht verschieben,
     nur der Inhalt (.body) scrollt, wenn er länger ist als der Platz */
  .drill {
    height: 100dvh;
    overflow: hidden;
    display: flex;
    flex-direction: column;
  }
  .top {
    flex: none;
    width: 100%;
    position: relative;
    z-index: 6;
    background: var(--bg);
    display: flex;
    align-items: center;
    gap: 10px;
    padding: calc(var(--safe-top) + 6px) 14px 6px 6px;
    max-width: 760px;
    margin: 0 auto;
    min-height: 56px;
  }
  .progress {
    flex: 1;
    height: 12px;
    border-radius: 6px;
    background: var(--surface-2);
    overflow: hidden;
  }
  .progress span {
    display: block;
    height: 100%;
    background: var(--accent);
    border-radius: 6px;
  }
  /* position: relative hält auch absolut gesetzte Teile (etwa .sr-only) in der Fläche, sonst verlängern sie die Seite */
  .body {
    flex: 1;
    min-height: 0;
    position: relative;
    overflow-y: auto;
    overscroll-behavior: contain;
    width: 100%;
    /* Spalte von höchstens 680 px; die Fläche reicht über die ganze Breite */
    padding: 4px max(20px, calc((100% - 640px) / 2)) calc(190px + var(--safe-bottom));
  }
  .card-in {
    animation: card-in 0.2s ease-out;
  }
  /* Runde wie eine Lektion (app.css „Lektion“): Die Übung füllt die Fläche bis unten, die Antworten rutschen in den
     Daumenbereich (.thumb); darunter bleibt Platz für das Fenster der Rückmeldung (.sheet-room) */
  .body:has(> .card-in > .ex) {
    display: flex;
    flex-direction: column;
    padding-bottom: calc(16px + var(--safe-bottom));
  }
  @media (max-width: 699px) {
    .ex.thumb > .ex-stage > .choices {
      margin-top: auto;
    }
    /* vier Karten passen mit dem Fenster der Rückmeldung darunter auf den Bildschirm */
    .choice {
      min-height: 100px;
    }
  }
  .card-in:has(> .ex) {
    flex: 1;
    display: flex;
    flex-direction: column;
    --sheet-room: 130px;
  }
  .ex-hint {
    max-width: 30rem;
    color: var(--muted);
    font-size: 0.95rem;
    line-height: 1.4;
  }
  /* nach der Antwort: die gehörte Tonkurve zeichnet sich neben der Silbe */
  .heard {
    display: inline-flex;
    vertical-align: middle;
    margin-left: 10px;
  }
  /* Querformat (app.css „Lektion im Querformat“): Kopf und Inhalt bis 1120 px breit, Aufgabe links, Antworten rechts */
  @media (orientation: landscape) and (min-width: 700px) and (min-height: 340px) {
    .drill:has(.ex) .top {
      max-width: 1120px;
      padding-inline: 22px 32px;
    }
    .body:has(> .card-in > .ex) {
      padding-inline: max(32px, calc((100% - 1120px) / 2 + 32px));
    }
    .ex-stage .choice {
      min-height: clamp(110px, 20vh, 180px);
    }
  }
  .loading {
    padding-top: 30vh;
  }
  .empty {
    padding-top: 20vh;
    display: flex;
    flex-direction: column;
    align-items: center;
    gap: 16px;
    text-align: center;
  }
  .syllable {
    font-size: 2.2rem;
    font-weight: 600;
    letter-spacing: 0.02em;
    min-height: 1.3em;
  }
  .choices {
    display: grid;
    gap: 10px;
    grid-template-columns: repeat(2, minmax(0, 1fr));
  }
  .choice {
    flex-direction: column;
    justify-content: center;
    text-align: center;
    gap: 4px;
    min-height: 120px;
  }
  .choice-py {
    font-size: 1.5rem;
    font-weight: 600;
  }
  /* Tonpaare: zwei Tonkurven nebeneinander, das Pinyin zweier Silben etwas kleiner */
  .pair-contours {
    display: inline-flex;
    gap: 2px;
  }
  .pair-py {
    font-size: 1.25rem;
    white-space: nowrap;
  }
  /* Wortpaar: Zeichen groß, darunter Pinyin und Bedeutung */
  .confused {
    width: 100%;
    max-width: 420px;
    display: flex;
    align-items: center;
    gap: 12px;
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
  .confused .curves {
    display: inline-flex;
    gap: 2px;
  }
  .confused .c-text {
    flex: 1;
    display: flex;
    flex-direction: column;
    gap: 2px;
  }
  .confused .c-title {
    font-weight: 700;
  }
  .choices.two {
    grid-template-columns: repeat(2, minmax(0, 1fr));
  }
  .choices.three {
    grid-template-columns: repeat(3, minmax(0, 1fr));
  }
  .choice-hz {
    font-size: 2.4rem;
    line-height: 1.1;
  }
  .small-py {
    font-size: 1.1rem;
  }
  .mark-word {
    display: inline-flex;
    align-items: center;
    gap: 10px;
  }
  .mark-hz {
    font-size: 3.4rem;
    line-height: 1.1;
  }
  /* Tonzeichen setzen: Die Silbe steht oben, das Zeichen unten im Daumenbereich */
  .mark-stage {
    flex: 1;
    display: flex;
    flex-direction: column;
  }
  .fb-note {
    margin: 8px 0 0;
    font-size: 0.92rem;
    line-height: 1.4;
  }
  @media (min-width: 700px) {
    .choices:not(.two):not(.three) {
      grid-template-columns: repeat(4, minmax(0, 1fr));
    }
  }

  /* Rückmeldung unten (components/FeedbackSheet.svelte, wie in der Lektion) */
  .fb-word {
    display: flex;
    flex-wrap: wrap;
    align-items: baseline;
    gap: 4px 10px;
  }
  .fb-word .zh {
    font-size: 1.7rem;
  }

  /* Abschluss */
  .done {
    display: flex;
    flex-direction: column;
    align-items: center;
    gap: 14px;
    padding-top: 6vh;
    text-align: center;
  }
  .done h1 {
    margin: 0;
  }
  /* „Zur Liste“ klein neben der großen Taste zur nächsten Etappe */
  .to-list {
    flex: 0 0 auto;
    color: var(--muted);
  }
  /* große Taste zur nächsten Etappe mit ihrem Namen */
  .next-stage {
    flex-direction: column;
    gap: 0;
    line-height: 1.2;
  }
  .ns-kicker {
    font-size: 0.75rem;
    font-weight: 650;
    opacity: 0.85;
  }
  .ns-title {
    font-weight: 750;
  }
  .done p {
    margin: 0;
  }
  /* ruhiger Abschluss: ein Häkchen statt Siegel oder Stempel */
  .done-check {
    width: 64px;
    height: 64px;
    border-radius: 50%;
    display: inline-flex;
    align-items: center;
    justify-content: center;
    background: var(--accent-soft);
    color: var(--accent);
  }
  .scores {
    width: 100%;
    max-width: 360px;
    display: flex;
    flex-direction: column;
    gap: 8px;
  }
  .score {
    display: flex;
    align-items: center;
    gap: 12px;
    padding: 8px 14px;
    border-radius: 12px;
    background: var(--surface);
    border: 1px solid var(--line);
    text-align: left;
  }
  .score.perfect {
    border-color: var(--good);
  }
  .grow {
    flex: 1;
  }
  .streak {
    display: flex;
    align-items: center;
    gap: 8px;
  }
  .flame {
    color: var(--accent);
    display: inline-flex;
  }
  .streak.ignite .flame {
    animation: ignite 0.6s ease-out 0.35s both;
  }
  @keyframes ignite {
    from {
      transform: scale(0.4);
      opacity: 0;
    }
    60% {
      transform: scale(1.25);
    }
  }
</style>

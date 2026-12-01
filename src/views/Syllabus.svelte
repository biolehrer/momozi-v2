<script lang="ts">
  // Lehrplan zum Nachlesen, unten in den Optionen: was in welcher Einheit und Lektion drankommt (Ziel, Szene, neue
  // Wörter, Grammatik). Erzeugt aus den Lerninhalten (lib/syllabus.ts), zeigt also immer den aktuellen Stand und nur
  // geprüfte Inhalte. Die Lektionen sind zugeklappt, damit die Übersicht kurz bleibt. Aus der Übersicht einer Einheit
  // im Lernpfad (#/lehrplan?einheit=…) steht die Seite gleich bei dieser Einheit.
  // Ein Tipp auf einen Grammatikpunkt öffnet seine ganze Karte im Fenster (components/GrammarPopup.svelte), wie unter
  // „Üben“ → Grammatik; üben lässt er sich von dort, sobald man ihn im Lernpfad hatte.
  // Der Abschlusstest ist keine Lektion: Statt Wörtern und Grammatik stehen dort sein Aufbau (Teile mit Aufgaben) und
  // der Ablauf (Dauer, Wertung, was nach „nicht bestanden“ kommt), mit denselben Zahlen wie der Test selbst (lib/exam.ts).
  import { onMount } from 'svelte'
  import GrammarPopup from '../components/GrammarPopup.svelte'
  import Header from '../components/Header.svelte'
  import Hanzi from '../components/Hanzi.svelte'
  import Icon from '../components/Icon.svelte'
  import Pinyin from '../components/Pinyin.svelte'
  import RichText from '../components/RichText.svelte'
  import { insertKind } from '../lib/content'
  import { course } from '../lib/course.svelte'
  import { EXAM_MINUTES, EXAM_PASS, examNeeded, examOutline, examTaskCount } from '../lib/exam'
  import { count, syllabus } from '../lib/syllabus'
  import { route } from '../lib/router.svelte'
  import { levelBadge } from '../lib/words'

  const data = course.data!
  const levels = syllabus(data.path, data.levels, data.words, data.grammar)
  const shown = levels.filter((l) => l.units.length)
  /** Stufen ohne Lektionen */
  const later = levels.filter((l) => !l.units.length).map((l) => l.level)
  /** Abschlusstest einer Stufe: ohne Lesetext fehlt dieser Teil */
  const withReading = (level: number) => (data.readings.get(level) ?? []).length > 0

  /** alle Lektionen auf- oder zuklappen; danach lässt sich jede weiter einzeln umschalten */
  let all = $state(false)
  /** Grammatikpunkt, dessen Karte offen ist */
  let openRule = $state<string | null>(null)

  // aus dem Lernpfad: gleich zur Einheit, erst im nächsten Bild (nach dem Sprung nach oben beim Seitenwechsel)
  const unitId = route.query.get('einheit')
  onMount(() => {
    if (!unitId) return
    const frame = requestAnimationFrame(() => document.getElementById(`syl-${unitId}`)?.scrollIntoView({ block: 'start' }))
    return () => cancelAnimationFrame(frame)
  })
</script>

<svelte:head><title>Lehrplan – Momozì 2</title></svelte:head>

<Header title="Lehrplan" backTo="/einstellungen" />

<div class="page no-dock">
  <p class="intro">
    Was in welcher Einheit und Lektion drankommt: Ziel, Szene, neue Wörter und Grammatik. Die Reihenfolge folgt den
    HSK-Stufen. Tippe einen Grammatikpunkt an, um seine ganze Erklärung zu lesen.
  </p>
  <p class="muted small note">
    Prototyp: Der Lehrplan ist noch ein Entwurf und kann sich ändern.{#if data.tones}{' '}Die Grundlagen der Töne stehen nicht
      in den Lektionen, sondern unter „Üben“.{/if}
  </p>

  {#if shown.length}
    <button class="btn small" onclick={() => (all = !all)}>{all ? 'Alle zuklappen' : 'Alle aufklappen'}</button>
  {:else}
    <p class="muted">Noch keine Lektionen.</p>
  {/if}

  {#each shown as lv (lv.level)}
    <div class="level-head">
      <h2>HSK {lv.level}</h2>
      <span class="muted small">
        {count(lv.units.length, 'Einheit', 'Einheiten')} · {count(lv.lessons, 'Lektion', 'Lektionen')} · {count(lv.words, 'neues Wort', 'neue Wörter')}
        · {count(lv.grammar, 'Grammatikpunkt', 'Grammatikpunkte')}{#if lv.culture}&nbsp;· {count(lv.culture, 'Kultur-Einschub', 'Kultur-Einschübe')}{/if}
      </span>
    </div>
    {#each lv.units as u (u.id)}
      <p class="section-title unit-title" id="syl-{u.id}">Einheit {u.number} · {u.title}</p>
      <div class="list">
        {#each u.lessons as entry (entry.lesson.id)}
          {@const l = entry.lesson}
          <details class="lesson" open={all}>
            <summary>
              <span class="grow">
                <span class="title">{l.title}</span>
                <span class="muted small"
                  >{#if l.kind === 'test'}Prüfung · {examTaskCount(withReading(l.level))} Aufgaben · etwa {EXAM_MINUTES} Minuten{:else}Lektion
                    {l.number} · {entry.facts.join(' · ')}{/if}</span
                >
              </span>
              <span class="chev" aria-hidden="true"><Icon name="chevron" size={20} /></span>
            </summary>
            <div class="body">
              {#if l.goal}<p>{l.goal}</p>{/if}
              {#if l.scene}<p class="muted small"><RichText text={l.scene} /></p>{/if}
              {#if l.kind === 'test'}
                {@const total = examTaskCount(withReading(l.level))}
                <p class="label">Aufbau</p>
                <ul class="grammar">
                  {#each examOutline(withReading(l.level)) as p (p.id)}
                    <li>
                      <span class="g-title"
                        >{p.name} · {p.id === 'lesetext' ? count(p.tasks, 'Frage', 'Fragen') : count(p.tasks, 'Aufgabe', 'Aufgaben')}</span
                      >
                      <span class="muted small">{p.id === 'lesetext' ? 'zu einem kurzen, neuen Text' : p.kinds.join(', ')}</span>
                    </li>
                  {/each}
                </ul>
                <p class="label">Ablauf</p>
                <p>
                  Etwa {EXAM_MINUTES} Minuten, ohne Zeitlimit. Ob deine Antworten richtig sind, siehst du erst am Ende. Bestanden
                  hast du ab {Math.round(EXAM_PASS * 100)} Prozent, also mit {examNeeded(total)} von {total} Punkten.
                </p>
                <p>
                  Klappt es noch nicht, nennt die Auswertung die Einheiten mit den meisten Fehlern, jeweils mit ihrem Training.
                  Deine Fehler übst du unter „Üben“ weiter, und den Test kannst du jederzeit mit neuen Aufgaben wiederholen.
                </p>
              {/if}
              {#if entry.words.length}
                <p class="label">Neue Wörter</p>
                <table class="words">
                  <thead class="sr-only"><tr><th>Wort</th><th>Bedeutung</th></tr></thead>
                  <tbody>
                    {#each entry.words as k (k)}
                      {@const w = data.words.get(k)!}
                      {@const level = data.wordLevel.get(k)}
                      <tr>
                        <td class="word"><span class="py"><Pinyin n={w.n} /></span><span class="zh" lang="zh-Hans"><Hanzi s={w.s} n={w.n} /></span></td>
                        <td class="de">{w.m}{#if level !== l.level}{' '}<span class="badge">{levelBadge(level, l.level)}</span>{/if}</td>
                      </tr>
                    {/each}
                  </tbody>
                </table>
              {/if}
              {#if entry.grammar.length}
                <p class="label">Grammatik</p>
                <ul class="grammar">
                  {#each entry.grammar as id (id)}
                    {@const g = data.grammar.get(id)!}
                    {@const kind = insertKind(g.title)}
                    <li>
                      <button class="g-item" onclick={() => (openRule = id)}>
                        <span class="grow">
                          <span class="g-title"
                            >{#if kind.label === 'Kultur'}<span class="badge accent">Kultur</span>&nbsp;{/if}<RichText text={kind.title} /></span
                          >
                          <span class="muted small"><RichText text={g.summary} /></span>
                        </span>
                        <span class="g-chev" aria-hidden="true"><Icon name="chevron" size={18} /></span>
                      </button>
                    </li>
                  {/each}
                </ul>
              {/if}
            </div>
          </details>
        {/each}
      </div>
    {/each}
  {/each}

  {#if openRule}<GrammarPopup id={openRule} onclose={() => (openRule = null)} />{/if}

  {#if later.length}
    <p class="muted small later">
      HSK {later[0]}{#if later.length > 1}&nbsp;bis {later[later.length - 1]}{/if}: Lektionen folgen.
    </p>
  {/if}
</div>

<style>
  /* beim Sprung zur Einheit nicht unter der Kopfzeile verschwinden */
  .unit-title {
    scroll-margin-top: calc(var(--safe-top) + var(--header-h) + 8px);
  }
  .intro {
    margin: 4px 4px 6px;
  }
  .note {
    margin: 0 4px 14px;
  }
  .level-head {
    display: flex;
    align-items: baseline;
    justify-content: space-between;
    flex-wrap: wrap;
    gap: 2px 12px;
    margin: 24px 4px 0;
  }
  .lesson + .lesson {
    border-top: 1px solid var(--line);
  }
  summary {
    display: flex;
    align-items: center;
    gap: 12px;
    min-height: 60px;
    padding: 10px 14px;
    cursor: pointer;
    list-style: none;
  }
  summary::-webkit-details-marker {
    display: none;
  }
  summary:active {
    background: var(--surface-2);
  }
  summary:focus-visible {
    outline: 2px solid var(--accent);
    outline-offset: -2px;
  }
  .grow {
    flex: 1;
    min-width: 0;
  }
  .title {
    display: block;
    font-weight: 600;
  }
  .chev {
    display: inline-flex;
    color: var(--muted);
    transition: transform 0.15s ease;
  }
  .lesson[open] .chev {
    transform: rotate(90deg);
  }
  .body {
    display: flex;
    flex-direction: column;
    gap: 8px;
    padding: 0 14px 16px;
  }
  .body p {
    margin: 0;
  }
  .body .label {
    margin-top: 8px;
    font-size: 0.75rem;
    font-weight: 700;
    letter-spacing: 0.06em;
    text-transform: uppercase;
    color: var(--muted);
  }
  .words {
    border-collapse: collapse;
    width: 100%;
  }
  .words td {
    padding: 5px 0;
    vertical-align: top;
  }
  /* Pinyin über den Zeichen (wie überall in der App), so schmal wie nötig; die Bedeutung bekommt den Rest und bricht um */
  .words .word {
    width: 1%;
    padding-right: 16px;
    white-space: nowrap;
  }
  .words .zh,
  .words .py {
    display: block;
  }
  .words .zh {
    font-size: 1.3rem;
    line-height: 1.25;
  }
  .words .py {
    color: var(--muted);
    font-size: 0.8rem;
  }
  /* Bedeutung auf Höhe der Zeichen (unter dem Pinyin) */
  .words .de {
    padding-top: 21px;
    overflow-wrap: anywhere;
  }
  .grammar {
    list-style: none;
    margin: 0;
    padding: 0;
    display: flex;
    flex-direction: column;
    gap: 10px;
  }
  .grammar li {
    display: flex;
    flex-direction: column;
    gap: 2px;
  }
  .g-title {
    display: block;
    font-weight: 600;
  }
  /* Grammatikpunkt zum Antippen: ganze Zeile, etwas größer als der Text, damit er sich gut treffen lässt */
  .g-item {
    display: flex;
    align-items: center;
    gap: 8px;
    width: calc(100% + 16px);
    margin: 0 -8px;
    padding: 6px 8px;
    border: 0;
    border-radius: 10px;
    background: transparent;
    color: inherit;
    font: inherit;
    text-align: left;
    cursor: pointer;
    touch-action: manipulation;
    -webkit-tap-highlight-color: transparent;
  }
  .g-item:active {
    background: var(--surface-2);
  }
  .g-item:focus-visible {
    outline: 2px solid var(--accent);
    outline-offset: -2px;
  }
  .g-item .muted {
    display: block;
    margin-top: 2px;
  }
  .g-chev {
    display: inline-flex;
    flex-shrink: 0;
    color: var(--muted);
  }
  /* Grammatikpunkte: der Abstand steckt schon im Rand der Knöpfe */
  .grammar:has(.g-item) {
    gap: 2px;
  }
  @media (hover: hover) and (pointer: fine) {
    .g-item:hover {
      background: var(--surface-2);
    }
  }
  .later {
    margin: 20px 4px 0;
  }
  .sr-only {
    position: absolute;
    width: 1px;
    height: 1px;
    overflow: hidden;
    clip-path: inset(50%);
    white-space: nowrap;
  }
</style>

<script lang="ts">
  // Bewertung nach einer Abfrage unter „Zeichen üben“, wie in Anki: Nochmal (nicht gewusst, kommt in dieser Runde
  // wieder), Schwer (mit Mühe, kommt nach dem halben Abstand wieder), Gut, Leicht (sofort und mühelos, kommt erst viel
  // später wieder). Tasten 1–4. Die App wählt nichts vor, man entscheidet selbst (Wunsch des Nutzers vom 5.12.2026: ein
  // Vorschlag wäre zu viel); was sie messen kann, zeigt die Abfrage daneben an („1 Fehler“). Planung:
  // lib/zeichen/scheduler.ts.
  // Die Tasten sind leicht eingefärbt (rot, ocker, grün, blau), darunter steht klein, wann die Karte danach ungefähr
  // wiederkommt (`comebacks`, lib/zeichen/comeback.ts; beides Wunsch des Nutzers vom 5.12.2026, wie in Anki).
  //
  // Drei Formen (`kind`):
  //   four  Nochmal, Schwer, Gut, Leicht
  //   two   Nochmal und Gewusst (1–2), `pass` ist die Bewertung für „Gewusst“: im Zeichen-Knoten des Lernpfads, der
  //         einfach bleiben soll (`marked`: Gewusst ist die gemessene Wahl, kräftig grün und mit Eingabe), und in der
  //         Wiederholung nach „Nochmal“, wo Schwer, Gut und Leicht dasselbe bewirken (die Karte bleibt, wie die erste
  //         Antwort sie geplant hat; schedules in order.ts)
  //   one   nur „Weiter“ (Eingabe), speichert `only`: wo die Antwort schon feststeht. Bei den Tönen bewertet die App
  //         selbst (richtig: Gut, falsch: Nochmal), und eine falsche Antwort beim Schreiben (Lösung gebraucht, zwei
  //         Fehler oder mehr) ist ein „Nochmal“, da gibt es nichts mehr zu bewerten (Nutzer, 5.12.2026)
  import { consume, isPrimary, shortcut } from '../../lib/zeichen/keys'
  import { comebackLong, comebackShort, type Comeback } from '../../lib/zeichen/comeback'
  import { GRADE_LABEL, GRADES, type Grade4 } from '../../lib/zeichen/scheduler'

  let {
    kind = 'four',
    pass = 3,
    marked = false,
    only = 1,
    comebacks,
    onrate,
  }: {
    kind?: 'four' | 'two' | 'one'
    /** two: Bewertung für „Gewusst“ */
    pass?: Exclude<Grade4, 1>
    /** two: „Gewusst“ ist die gemessene Wahl (Lernpfad): kräftig grün, die Eingabetaste wählt sie */
    marked?: boolean
    /** one: die Bewertung, die „Weiter“ speichert */
    only?: Grade4
    /** wann die Karte nach jeder Bewertung wiederkommt; fehlt: keine Zeile (Lernpfad, außer „kommt gleich wieder“) */
    comebacks?: Partial<Record<Grade4, Comeback>>
    onrate: (grade: Grade4) => void
  } = $props()

  /** Farbe: nach der Bewertung, „Gewusst“ grün; „Weiter“ richtig kräftig grün, falsch wie „Nochmal“ */
  type Look = 'again' | 'hard' | 'good' | 'easy' | 'solid'
  type Choice = { grade: Grade4; label: string; key: string; look: Look }
  const LOOK: Record<Grade4, Look> = { 1: 'again', 2: 'hard', 3: 'good', 4: 'easy' }
  const choices = $derived<Choice[]>(
    kind === 'one'
      ? [{ grade: only, label: 'Weiter', key: '↵', look: only === 1 ? 'again' : 'solid' }]
      : kind === 'two'
        ? [
            { grade: 1, label: 'Nochmal', key: '1', look: 'again' },
            { grade: pass, label: 'Gewusst', key: '2', look: marked ? 'solid' : 'good' },
          ]
        : GRADES.map((grade) => ({ grade, label: GRADE_LABEL[grade], key: String(grade), look: LOOK[grade] })),
  )

  /** Zeile unter der Taste; „Weiter“ nach falscher Antwort sagt immer, dass die Karte gleich wiederkommt */
  function line(grade: Grade4): string {
    const c = comebacks?.[grade] ?? (kind === 'one' && grade === 1 ? 'soon' : undefined)
    if (c === undefined) return ''
    return kind === 'one' ? comebackLong(c) : comebackShort(c)
  }
  const lines = $derived(choices.map((c) => line(c.grade)))
  /** alle Tasten gleich hoch: mit Zeile, sobald eine eine hat */
  const lined = $derived(lines.some(Boolean))

  function onKey(e: KeyboardEvent) {
    const k = shortcut(e)
    if (!k) return
    if (kind === 'one') {
      if (isPrimary(k)) {
        consume(e)
        onrate(only)
      }
      return
    }
    const hit = choices.find((c) => c.key === k)
    if (hit) {
      consume(e)
      onrate(hit.grade)
    } else if (kind === 'two' && marked && isPrimary(k)) {
      consume(e)
      onrate(pass)
    }
  }
</script>

<svelte:window onkeydown={onKey} />

<div class="grades {kind}" role="group" aria-label={kind === 'one' ? undefined : 'Wie gut wusstest du es?'}>
  {#each choices as c, i (c.key)}
    <button
      class="btn look-{c.look}"
      class:lined
      onclick={() => onrate(c.grade)}
      aria-label={lines[i] ? `${c.label}, ${lines[i]}` : undefined}
    >
      <span class="top">{c.label} <kbd class="key">{c.key}</kbd></span>
      {#if lined}<span class="when">{lines[i] || ' '}</span>{/if}
    </button>
  {/each}
</div>

<style>
  .grades {
    display: flex;
    gap: 10px;
    width: 100%;
  }
  .grades > .btn {
    flex: 1;
    min-width: 0;
  }
  .top {
    display: inline-flex;
    align-items: center;
    justify-content: center;
    gap: 6px;
  }
  /* mit Zeile: zweizeilig in derselben Höhe, die Zeile kleiner und leichter (wie in Anki) */
  .btn.lined {
    flex-direction: column;
    gap: 1px;
    line-height: 1.15;
  }
  .when {
    font-size: 0.72rem;
    font-weight: 500;
    white-space: nowrap;
  }
  /* vier Tasten nebeneinander passen auch aufs schmale Handy */
  .grades.four {
    gap: 6px;
  }
  .grades.four > .btn {
    padding: 0 4px;
    font-size: clamp(0.85rem, 3.7vw, 1.05rem);
  }
  /* am sehr schmalen Handy (320 px) etwas kleiner, damit „9,5 Monate“ in die Taste passt */
  .grades.four .when {
    font-size: min(0.72rem, 3vw);
  }
  /* leicht eingefärbt: Grund ein Hauch der Farbe, Schrift die Farbe, etwas zur Schriftfarbe hin vertieft (hell und
     dunkel gut lesbar). Ocker ist das Ocker der Einheiten (--unit-2), Blau das des Wörterbuchs (--dict). */
  .look-again {
    --c: var(--bad);
  }
  .look-hard {
    --c: var(--unit-2);
  }
  .look-good {
    --c: var(--good);
  }
  .look-easy {
    --c: var(--dict);
  }
  .btn.look-again,
  .btn.look-hard,
  .btn.look-good,
  .btn.look-easy {
    background: color-mix(in srgb, var(--c) 10%, var(--surface));
    border-color: color-mix(in srgb, var(--c) 22%, var(--surface));
    color: color-mix(in srgb, var(--c) 80%, var(--ink));
  }
  /* „Weiter“ nach richtiger Antwort, „Gewusst“ als gemessene Wahl im Lernpfad: kräftig grün (wie .btn.good sonst) */
  .btn.look-solid {
    background: var(--good);
    border-color: var(--good);
    color: var(--bg);
  }
</style>

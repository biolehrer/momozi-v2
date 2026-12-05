<script lang="ts">
  // Bewertung nach einer Abfrage unter „Zeichen üben“, wie in Anki: Nochmal (nicht gewusst, kommt in dieser Runde
  // wieder), Schwer (mit Mühe, kommt nach dem halben Abstand wieder), Gut, Leicht (sofort und mühelos, kommt erst viel
  // später wieder). Tasten 1–4. Die App wählt nichts vor, man entscheidet selbst (Wunsch des Nutzers vom 5.12.2026: ein
  // Vorschlag wäre zu viel); was sie messen kann, zeigt die Abfrage daneben an („1 Fehler“). Planung:
  // lib/zeichen/scheduler.ts.
  // Im Zeichen-Knoten des Lernpfads (simple) bleibt es bei „Nochmal“ und „Gewusst“ (1–2, Eingabe nimmt die gemessene
  // Wahl, wie vorher): Der Lernpfad soll einfach bleiben. „Gewusst“ zählt dann als `pass`, so wie die Abfrage es
  // gemessen hat (fehlerfrei Gut, sonst Schwer).
  import { consume, isPrimary, shortcut } from '../../lib/zeichen/keys'
  import { GRADE_LABEL, type Grade4 } from '../../lib/zeichen/scheduler'

  let {
    simple = false,
    measured = 3,
    pass = 3,
    onrate,
  }: {
    /** nur „Nochmal“ und „Gewusst“ (Zeichen-Knoten im Lernpfad) */
    simple?: boolean
    /** nur simple: gemessene Wahl, farbig und mit Eingabe; 1 heißt „Nochmal“, sonst „Gewusst“ */
    measured?: Grade4
    /** nur simple: Bewertung für „Gewusst“ */
    pass?: Exclude<Grade4, 1>
    onrate: (grade: Grade4) => void
  } = $props()

  type Choice = { grade: Grade4; label: string; key: string }
  const choices = $derived<Choice[]>(
    simple
      ? [
          { grade: 1, label: 'Nochmal', key: '1' },
          { grade: pass, label: 'Gewusst', key: '2' },
        ]
      : ([1, 2, 3, 4] as Grade4[]).map((grade) => ({ grade, label: GRADE_LABEL[grade], key: String(grade) })),
  )
  /** farbig und mit Eingabe: nur im Lernpfad, die gemessene Wahl */
  const marked = $derived<Grade4 | undefined>(simple ? (measured === 1 ? 1 : pass) : undefined)

  function onKey(e: KeyboardEvent) {
    const k = shortcut(e)
    if (!k) return
    const hit = choices.find((c) => c.key === k)
    if (hit) {
      consume(e)
      onrate(hit.grade)
    } else if (marked !== undefined && isPrimary(k)) {
      consume(e)
      onrate(marked)
    }
  }
</script>

<svelte:window onkeydown={onKey} />

<div class="grades" class:four={!simple} role="group" aria-label="Wie gut wusstest du es?">
  {#each choices as c (c.key)}
    <button
      class="btn"
      class:bad={c.grade === 1 && marked === 1}
      class:good={c.grade !== 1 && c.grade === marked}
      onclick={() => onrate(c.grade)}
    >
      {c.label} <kbd class="key">{c.key}</kbd>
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
  /* vier Tasten nebeneinander passen auch aufs schmale Handy */
  .grades.four {
    gap: 6px;
  }
  .grades.four > .btn {
    padding: 0 4px;
    font-size: clamp(0.85rem, 3.7vw, 1.05rem);
    gap: 6px;
  }
</style>

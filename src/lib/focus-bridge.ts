// Suchfeld gleich bereit: Nach dem Antippen der Lupe hat das Suchfeld der neuen Seite den Fokus, am Handy mit offener
// Tastatur. iOS öffnet die Tastatur nur, wenn der Fokus noch im selben Antippen gesetzt wird; die neue Seite entsteht
// aber erst danach. Deshalb fängt ein unsichtbares Feld den Fokus im Antippen auf (die Tastatur geht auf), und die neue
// Seite reicht ihn an ihr Suchfeld weiter; iOS lässt die Tastatur dabei offen. Übernimmt keine Seite den Fokus, räumt
// sich das Feld nach kurzer Zeit selbst weg.

let bridge: HTMLInputElement | null = null
let timer: ReturnType<typeof setTimeout> | undefined

function drop() {
  clearTimeout(timer)
  bridge?.remove()
  bridge = null
}

/** im Antippen aufrufen, bevor die Seite wechselt */
export function holdFocus() {
  drop()
  const el = document.createElement('input')
  el.setAttribute('aria-hidden', 'true')
  el.tabIndex = -1
  // 16px: kleinere Schrift ließe iOS beim Fokus hineinzoomen
  el.style.cssText = 'position:fixed;top:0;left:0;width:1px;height:1px;opacity:0;border:0;padding:0;font-size:16px'
  document.body.append(el)
  el.focus({ preventScroll: true })
  bridge = el
  timer = setTimeout(drop, 1500)
}

/** auf der neuen Seite: Fokus an `input` weiterreichen, falls die Lupe ihn angefordert hat */
export function takeFocus(input: HTMLInputElement | undefined) {
  if (!bridge) return
  input?.focus({ preventScroll: true })
  drop()
}

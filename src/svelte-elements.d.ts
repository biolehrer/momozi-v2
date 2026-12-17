// Safari (ab 17.4) kennt Schalter als eigene Form des Kontrollkästchens: <input type="checkbox" switch>. Auf dem
// iPhone vibriert ein solcher Schalter beim Antippen; aussehen tut er weiter wie .switch in app.css.
declare module 'svelte/elements' {
  interface HTMLInputAttributes {
    switch?: boolean
  }
}
export {}

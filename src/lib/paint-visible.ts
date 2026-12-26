// Lange Listen (Lehrplan: über 70 Einheiten mit Tausenden Elementen) zeichnet der Browser sonst bei jedem Bild ganz
// neu, sobald sich darüber etwas in der Höhe ändert, etwa beim Aufklappen (lib/disclose.ts); auf schwachen Geräten
// stockt es dann. Mit `content-visibility: auto` überspringt er Einträge außerhalb des Bildschirms.
// Als Platzhalter dient die gemessene Höhe jedes Eintrags: Mit einer geschätzten würde die Seite springen, sobald ein
// Eintrag erstmals gezeichnet wird (Safari gleicht das beim Scrollen nicht aus). Gezeichnete Einträge merken sich ihre
// Höhe selbst (`auto`); bei neuer Breite wird neu gemessen.

/** Die Kinder von `list` außerhalb des Bildschirms nicht zeichnen */
export function paintVisible(list: HTMLElement) {
  if (!CSS.supports('content-visibility', 'auto')) return
  const items = () => [...list.children] as HTMLElement[]
  const measure = () => {
    const all = items()
    for (const el of all) el.style.removeProperty('content-visibility')
    // erst alle lesen, dann alle schreiben (ein einziger Layout-Durchgang). Der Platzhalter gilt für den Inhalt ohne
    // Rand und Innenabstand; berechnete Höhe statt Rechteck, damit eine laufende Verkleinerung nicht mitgemessen wird
    const heights = all.map((el) => {
      const s = getComputedStyle(el)
      const frame = ['paddingTop', 'paddingBottom', 'borderTopWidth', 'borderBottomWidth'] as const
      const h = parseFloat(s.height) || 0
      return s.boxSizing === 'border-box' ? h - frame.reduce((a, k) => a + (parseFloat(s[k]) || 0), 0) : h
    })
    all.forEach((el, i) => {
      el.style.setProperty('contain-intrinsic-height', `auto ${heights[i]}px`)
      el.style.setProperty('content-visibility', 'auto')
    })
  }
  measure()
  let width = innerWidth
  const onresize = () => {
    if (innerWidth === width) return
    width = innerWidth
    measure()
  }
  addEventListener('resize', onresize)
  return () => {
    removeEventListener('resize', onresize)
    for (const el of items()) {
      el.style.removeProperty('content-visibility')
      el.style.removeProperty('contain-intrinsic-height')
    }
  }
}

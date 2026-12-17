// Aufklappen ohne Sprung (<details>, etwa „Mehr“ in den Optionen): Der Inhalt unter der Zusammenfassung wächst weich auf
// und schrumpft beim Zuklappen wieder, statt dass alles darunter auf einmal springt. `{@attach disclose}` am <details>.
// Ohne Web Animations oder bei „Bewegung reduzieren“ klappt es wie gewohnt sofort.
import { CALM, EXIT_MS, exitEase, still } from './motion'

export function disclose(details: HTMLDetailsElement) {
  const summary = details.querySelector(':scope > summary')
  if (!summary) return
  let anim: Animation | null = null
  /** Ziel des letzten Tipps (während des Zuklappens ist details.open noch an) */
  let shut = !details.open

  const onclick = (e: Event) => {
    if (still() || typeof details.animate !== 'function') return
    e.preventDefault()
    anim?.cancel()
    const from = details.offsetHeight
    const opening = shut
    shut = !opening
    if (opening) details.open = true
    const to = opening ? details.scrollHeight : (summary as HTMLElement).offsetHeight
    details.style.overflow = 'hidden'
    // Federverlauf als Stützpunkte (Web Animations kennen keine eigene Kurvenfunktion)
    const ease = opening ? CALM.ease : exitEase
    const steps = 20
    anim = details.animate(
      Array.from({ length: steps + 1 }, (_, i) => ({ height: `${from + (to - from) * ease(i / steps)}px`, offset: i / steps })),
      { duration: opening ? CALM.ms : EXIT_MS },
    )
    anim.onfinish = () => {
      if (shut) details.open = false
      details.style.overflow = ''
      anim = null
    }
    anim.oncancel = () => (details.style.overflow = '')
  }
  summary.addEventListener('click', onclick)
  return () => summary.removeEventListener('click', onclick)
}

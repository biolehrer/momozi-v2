// Seiten, die die Menüleiste vorab unsichtbar aufbaut, um ein Abbild für das Wischen zu haben (lib/tab-pager.ts,
// `preload`): Sie stehen nur kurz und sollen nichts anstoßen, was Zeit kostet oder bleibt (Speicher messen, Hinweise).
import { getContext } from 'svelte'

export const PREVIEW = Symbol('preview')

/** wird die Seite nur für ein Abbild aufgebaut? (während der Initialisierung einer Komponente aufrufen) */
export const inPreview = (): boolean => getContext(PREVIEW) === true

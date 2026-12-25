// Jede Seite, die App.svelte direkt zeigt, setzt ihren eigenen Seitentitel. Sonst bleibt der Titel der Seite davor
// stehen (etwa „Pinyin üben“ in den Optionen), und Bildschirmleser lesen beim Seitenwechsel den falschen Titel vor.
import { describe, expect, it } from 'vitest'
import app from '../App.svelte?raw'

const sources = import.meta.glob<string>('./**/*.svelte', { query: '?raw', import: 'default', eager: true })
const views = [...app.matchAll(/^\s*import \w+ from '\.\/views\/([\w/]+\.svelte)'/gm)].map((m) => `./${m[1]}`)

describe('Seitentitel', () => {
  it('findet die Seiten in App.svelte', () => {
    expect(views).toContain('./Path.svelte')
    expect(views.length).toBeGreaterThan(10)
  })

  it.each(views)('%s setzt einen eigenen Titel', (view) => {
    expect(sources[view]).toMatch(/<svelte:head>\s*(\{#if !preview\}\s*)?<title>[^<]*Momozì 2<\/title>/)
  })

  // Die Menüleiste baut Üben und Optionen vorab unsichtbar auf (TabBar `previews`). Setzten sie dabei ihren Titel,
  // hieße der Tab nach dem Start „Optionen“, obwohl „Lernen“ offen ist.
  it.each(['./PracticeHub.svelte', './Settings.svelte'])('%s setzt als Abbild keinen Titel', (view) => {
    expect(sources[view]).toMatch(/<svelte:head>\{#if !preview\}<title>/)
    expect(sources[view]).toMatch(/const preview = inPreview\(\)/)
  })
})

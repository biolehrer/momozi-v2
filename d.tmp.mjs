import { chromium } from '/opt/node-tools/node_modules/playwright/index.mjs'
const b = await chromium.launch()
const p = await (await b.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2 })).newPage()
p.on('console', (m) => { if (m.type() === 'error') console.log('ERR', m.text()) })
await p.goto('http://127.0.0.1:4175/#/pinyin/etappe?id=' + process.argv[2]); await p.waitForTimeout(1500)
await p.locator('.dock .btn.primary').click(); await p.waitForTimeout(1200)
let n = 0
for (let i = 0; i < 14; i++) {
  if (await p.locator('.typed').count()) {
    n++
    await p.keyboard.type(n === 1 ? 'x' : 'jv'); await p.waitForTimeout(300)
    if (n === 1) await p.screenshot({ path: '/tmp/shots/d-tippen.png' })
    if (n === 1) { await p.keyboard.press('Backspace'); await p.keyboard.type('ju') }
    await p.locator('.k.go').click(); await p.waitForTimeout(600)
    await p.screenshot({ path: `/tmp/shots/d-ergebnis${n}.png` })
    if (n === 2) break
    await p.keyboard.press('Enter'); await p.waitForTimeout(600); continue
  }
  const o = p.locator('.choices .option'); if (!(await o.count())) { await p.waitForTimeout(300); continue }
  await o.first().click(); await p.waitForTimeout(300); await p.keyboard.press('Enter'); await p.waitForTimeout(500)
}
console.log('diktate', n)
await b.close()

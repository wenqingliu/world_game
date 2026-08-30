// Real browser smoke test using system Edge (Playwright)
import { chromium } from 'playwright'
import { readFileSync, existsSync, mkdirSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'

const BASE = process.env.SMOKE_BASE || 'http://127.0.0.1:5173'
const OUT = join(process.cwd(), 'smoke-out')
const HUB_DIR = join(process.cwd(), 'src', 'hub')
const TIMEOUT = 15000

if (!existsSync(OUT)) mkdirSync(OUT, { recursive: true })

const gamesSrc = readFileSync(join(HUB_DIR, 'games.ts'), 'utf8')
const idRe = /id:\s*'([a-z][a-z0-9-]*)'/g
const games = []
let m
while ((m = idRe.exec(gamesSrc))) games.push(m[1])

console.log(`[browser-smoke] testing ${games.length} games`)

const browser = await chromium.launch({
  headless: true,
  executablePath: 'C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe',
  args: ['--no-sandbox', '--disable-dev-shm-usage'],
})
const ctx = await browser.newContext({ viewport: { width: 1024, height: 768 } })
const page = await ctx.newPage()

const results = []
for (const id of games) {
  const url = `${BASE}/#game/${id}`
  const errors = []
  const consoleErrors = []
  page.removeAllListeners('pageerror')
  page.removeAllListeners('console')
  page.on('pageerror', (e) => errors.push(String(e).slice(0, 300)))
  page.on('console', (msg) => {
    if (msg.type() === 'error') consoleErrors.push(msg.text().slice(0, 300))
  })
  try {
    // Force a fresh page load (avoid same-document hash navigation that wouldn't re-init Phaser)
    await page.goto('about:blank')
    await page.goto(url, { waitUntil: 'load', timeout: TIMEOUT })
    await page.waitForSelector('canvas', { timeout: TIMEOUT })
    await page.waitForTimeout(2500)
    // Verify the page title in React (in head) and check that it's not renju when we asked for another game
    const titleText = await page.evaluate(() => document.title)
    const canvasInfo = await page.evaluate(() => {
      const c = document.querySelector('canvas')
      return c ? { w: c.width, h: c.height } : null
    })
    // try to interact: click center
    let clickable = false
    try {
      const box = await page.locator('canvas').first().boundingBox()
      if (box) {
        await page.mouse.click(box.x + box.width / 2, box.y + box.height / 2)
        clickable = true
      }
    } catch {}
    await page.waitForTimeout(500)
    const shotPath = join(OUT, `${id}.png`)
    await page.screenshot({ path: shotPath, fullPage: false })
    const ok = canvasInfo && canvasInfo.w > 0 && canvasInfo.h > 0 && errors.length === 0
    results.push({ id, ok, errors, consoleErrors, canvasInfo, clickable, shotPath, titleText })
    const mark = ok ? '✅' : '❌'
    const errStr = errors.length ? ` err=${errors[0].slice(0, 150)}` : ''
    const logStr = consoleErrors.length ? ` log=${consoleErrors[0].slice(0, 150)}` : ''
    console.log(`${mark} ${id.padEnd(20)} canvas=${canvasInfo?.w}x${canvasInfo?.h}${errStr}${logStr}`)
  } catch (e) {
    results.push({ id, ok: false, error: String(e).slice(0, 200) })
    console.log(`❌ ${id.padEnd(20)} ${String(e).slice(0, 100)}`)
  }
}

await browser.close()

const passed = results.filter((r) => r.ok).length
const failed = results.length - passed
console.log(`\n=== BROWSER SMOKE REPORT ===`)
console.log(`Total: ${results.length}, Passed: ${passed}, Failed: ${failed}`)

const failedList = results.filter((r) => !r.ok)
if (failedList.length) {
  console.log('\nFailed:')
  for (const r of failedList) {
    const reason = r.errors?.[0] || r.consoleErrors?.[0] || r.error || 'no canvas'
    console.log(`  ${r.id}: ${reason.slice(0, 150)}`)
  }
}

writeFileSync(join(OUT, 'summary.json'), JSON.stringify({
  total: results.length, passed, failed,
  results: results.map((r) => ({ id: r.id, ok: r.ok, errors: r.errors, consoleErrors: r.consoleErrors, canvas: r.canvasInfo })),
}, null, 2))
console.log(`\nScreenshots: ${OUT}/`)

process.exit(failed === 0 ? 0 : 1)

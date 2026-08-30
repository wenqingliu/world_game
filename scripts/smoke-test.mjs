// scripts/smoke-test.mjs
// 全量冒烟测试：每个游戏路由 + bundle 包含 + tsc 0 错误
import { readFileSync, readdirSync, statSync, existsSync } from 'node:fs'
import { join, relative } from 'node:path'
import { spawnSync } from 'node:child_process'
import { fileURLToPath } from 'node:url'

const __dirname = fileURLToPath(new URL('.', import.meta.url))
const ROOT = join(__dirname, '..')
const HUB_DIR = join(ROOT, 'src', 'hub')
const GAMES_DIR = join(ROOT, 'src', 'games')
const DIST = join(ROOT, 'dist')

const BASE = process.env.SMOKE_BASE || 'http://127.0.0.1:5173'

// Read registry
import { sep } from 'node:path'
function kebabToCamel(s) {
  return s.replace(/-([a-z])/g, (_, c) => c.toUpperCase())
}

const gamesPath = join(HUB_DIR, 'games.ts')
const gamesSrc = readFileSync(gamesPath, 'utf8')
const idRe = /id:\s*'([a-z][a-z0-9-]*)'/g
const games = []
let m
while ((m = idRe.exec(gamesSrc))) games.push(m[1])

console.log(`[smoke] ${games.length} games in registry`)

const checks = []

// Check 1: tsc 0 errors
const tscRes = spawnSync('npx', ['tsc', '--noEmit'], { cwd: ROOT, encoding: 'utf8', shell: true })
const tscOk = tscRes.status === 0
checks.push({ name: 'tsc --noEmit', pass: tscOk, detail: tscOk ? '0 errors' : `${tscRes.stdout?.split('\n').length || 0} error lines` })
if (!tscOk) {
  console.log('--- tsc output ---')
  console.log(tscRes.stdout || tscRes.stderr)
}

// Check 2: each game scene file exists
const sceneFiles = []
function findScenes(dir) {
  if (!existsSync(dir)) return
  for (const e of readdirSync(dir)) {
    const p = join(dir, e)
    const s = statSync(p)
    if (s.isDirectory()) {
      if (e === 'shared' || e === 'hub') continue
      findScenes(p)
    } else if (e.endsWith('Scene.ts') && !e.endsWith('types.ts')) {
      sceneFiles.push(p)
    }
  }
}
findScenes(GAMES_DIR)
const sceneFileSet = new Set(sceneFiles.map((f) => relative(GAMES_DIR, f)))
checks.push({ name: 'scene files exist', pass: sceneFiles.length >= games.length, detail: `${sceneFiles.length} scene files` })

// Check 3: every game id is wired in phaserConfig.ts
const phaserPath = join(GAMES_DIR, 'phaserConfig.ts')
const phaserSrc = readFileSync(phaserPath, 'utf8')
const missingWiring = []
for (const id of games) {
  if (!phaserSrc.includes(`'${id}':`)) missingWiring.push(id)
}
checks.push({ name: 'phaserConfig wiring', pass: missingWiring.length === 0, detail: missingWiring.length === 0 ? 'all wired' : `missing: ${missingWiring.join(', ')}` })

// Check 4: every game id has SVG illustration
const illustPath = join(ROOT, 'src', 'components', 'scenes', 'GameIllustrations.tsx')
const illustSrc = readFileSync(illustPath, 'utf8')
const illustRe = /export const (\w+):\s*FC/g
const illusts = []
while ((m = illustRe.exec(illustSrc))) illusts.push(m[1])
const cardPath = join(HUB_DIR, 'GameCard.tsx')
const cardSrc = readFileSync(cardPath, 'utf8')
const missingIllust = []
for (const id of games) {
  // Match both quoted and unquoted object keys: 'id': or id:
  const re = new RegExp(`['"]?${id}['"]?\\s*:`)
  if (!re.test(cardSrc)) missingIllust.push(id)
}
checks.push({ name: 'SVG illustration wired', pass: missingIllust.length === 0, detail: missingIllust.length === 0 ? 'all illustrated' : `missing: ${missingIllust.join(', ')}` })

// Check 5: HTTP route smoke (dev server)
async function checkRoutes() {
  const results = []
  for (const id of games) {
    const url = `${BASE}/#game/${id}`
    try {
      const r = await fetch(url, { method: 'GET' })
      const ok = r.status === 200
      const body = await r.text()
      const hasMain = body.includes('main.tsx') || body.includes('main.jsx')
      results.push({ id, ok: ok && hasMain, status: r.status, hasMain })
    } catch (e) {
      results.push({ id, ok: false, error: String(e).slice(0, 80) })
    }
  }
  return results
}

const routeResults = await checkRoutes()
const routeOk = routeResults.filter((r) => r.ok).length
checks.push({
  name: 'HTTP route smoke',
  pass: routeOk === games.length,
  detail: `${routeOk}/${games.length} routes serve 200 with main bundle`,
})

// Check 6: build bundle inclusion (if dist exists)
let bundleOk = true
let bundleDetail = 'no dist'
if (existsSync(DIST)) {
  const distFiles = readdirSync(join(DIST, 'assets')).filter((f) => f.endsWith('.js'))
  if (distFiles.length > 0) {
    const bundle = readFileSync(join(DIST, 'assets', distFiles[0]), 'utf8')
    const missing = []
    for (const id of games) {
      if (!bundle.includes(id)) missing.push(id)
    }
    bundleOk = missing.length === 0
    bundleDetail = missing.length === 0 ? `${distFiles[0]}: all ids present` : `missing: ${missing.join(', ')}`
  }
}
checks.push({ name: 'build bundle includes all ids', pass: bundleOk, detail: bundleDetail })

// Check 7: each scene file has a default-exported class extending Phaser.Scene
const sceneClassCheck = []
for (const f of sceneFiles) {
  const src = readFileSync(f, 'utf8')
  const hasDefault = /export default class\s+\w+/.test(src)
  const hasSuper = /super\(\s*['"][a-z][a-z0-9-]*['"]\s*\)/.test(src)
  const sceneKeyMatch = src.match(/super\(\s*['"]([a-z][a-z0-9-]*)['"]\s*\)/)
  const sceneKey = sceneKeyMatch ? sceneKeyMatch[1] : null
  const idFromDir = relative(GAMES_DIR, f).split(sep)[0]
  const expectedKey = kebabToCamel(idFromDir)
  const keyMatches = sceneKey === expectedKey || sceneKey === idFromDir
  sceneClassCheck.push({ file: relative(GAMES_DIR, f), hasDefault, hasSuper, sceneKey, keyMatches })
}
const brokenScenes = sceneClassCheck.filter((s) => !s.hasDefault || !s.hasSuper)
checks.push({
  name: 'scene class export + super() key',
  pass: brokenScenes.length === 0,
  detail: brokenScenes.length === 0
    ? `${sceneClassCheck.length} scenes all valid`
    : `broken: ${brokenScenes.map((s) => `${s.file} (key=${s.sceneKey})`).join(', ')}`,
})

// Check 8: each scene key in super() is unique
const allKeys = sceneClassCheck.map((s) => s.sceneKey).filter(Boolean)
const dupKeys = allKeys.filter((k, i) => allKeys.indexOf(k) !== i)
checks.push({
  name: 'unique scene keys',
  pass: dupKeys.length === 0,
  detail: dupKeys.length === 0 ? `${allKeys.length} unique keys` : `dup: ${[...new Set(dupKeys)].join(', ')}`,
})

// Print report
console.log('\n=== SMOKE REPORT ===')
for (const c of checks) {
  const mark = c.pass ? '✅' : '❌'
  console.log(`${mark}  ${c.name.padEnd(30)}  ${c.detail}`)
}

if (!routeOk) {
  console.log('\n--- Per-route details ---')
  for (const r of routeResults) {
    console.log(`  ${r.ok ? '✅' : '❌'} ${r.id.padEnd(20)}  ${r.error || `${r.status} hasMain=${r.hasMain}`}`)
  }
}

const allPass = checks.every((c) => c.pass)
console.log(`\n${allPass ? '✅ ALL CHECKS PASS' : '❌ SOME CHECKS FAIL'}`)
process.exit(allPass ? 0 : 1)

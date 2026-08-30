// Fix defaultPlayers to use p1/p2 convention (matching original game logic)
const { readFileSync, writeFileSync, readdirSync, statSync } = require('fs')
const { join, relative } = require('path')

const ROOT = join(__dirname, '..')
const GAMES_DIR = join(ROOT, 'src', 'games')

const SOLO_ONLY = new Set([
  'solitaire', 'darts', 'fishing', 'shooting', 'mini-bowling', 'bowling', 'blackjack',
])

function findScenes(dir) {
  const out = []
  for (const e of readdirSync(dir)) {
    const p = join(dir, e)
    const s = statSync(p)
    if (s.isDirectory()) {
      if (e === 'shared') continue
      out.push(...findScenes(p))
    } else if (e.endsWith('Scene.ts') && !e.includes('BaseScene')) {
      out.push(p)
    }
  }
  return out
}

function getGameIdFromPath(p) {
  const m = p.match(/games[\/\\]([a-z-]+)[\/\\]/i)
  return m ? m[1] : null
}

// Use p1/p2 convention for both modes
const PVP_PLAYER_TPL = `  protected defaultPlayers(): Player[] {
    if (this.mode === 'PvP') {
      return [
        { id: 'p1', name: '你(墨)', color: 0x1a1410 },
        { id: 'p2', name: '对手(朱)', color: 0xb23a48 },
      ]
    }
    return [
      { id: 'p1', name: '你', color: 0x111111 },
      { id: 'p2', name: 'AI', color: 0xfafafa },
    ]
  }`

function fixFile(f) {
  const id = getGameIdFromPath(f)
  if (!id || SOLO_ONLY.has(id)) return false
  let src = readFileSync(f, 'utf8')

  // Check if already correct (uses p1/p2 in both modes)
  if (src.match(/id:\s*'p1'.*\n\s*id:\s*'p2'/s) && src.match(/id:\s*'p1'[\s\S]*?id:\s*'p2'/)) {
    return false
  }

  // Find the defaultPlayers method body and replace
  const re = /(protected\s+defaultPlayers\s*\(\)\s*:\s*Player\[\]\s*\{)[\s\S]*?(\n  \})/
  if (!re.test(src)) return false

  src = src.replace(re, PVP_PLAYER_TPL)
  writeFileSync(f, src, 'utf8')
  console.log(`✓ ${relative(ROOT, f)}`)
  return true
}

const files = findScenes(GAMES_DIR)
let fixed = 0
for (const f of files) {
  if (fixFile(f)) fixed++
}
console.log(`Fixed ${fixed} files`)

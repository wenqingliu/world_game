// Make the tag in drawEditorialTopBar dynamic based on this.mode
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

const files = findScenes(GAMES_DIR)
let fixed = 0
for (const f of files) {
  const id = getGameIdFromPath(f)
  if (!id || SOLO_ONLY.has(id)) continue
  let src = readFileSync(f, 'utf8')
  // Replace `tag: 'PvP'` with dynamic
  const soloTag = id === 'mosaic' ? 'PvP' : null
  // For solo_tag games, we keep it as is. For others, use this.mode
  if (src.includes("tag: 'PvP'") && !src.match(/tag:\s*this\.mode/)) {
    src = src.replace(/(\s+)tag: 'PvP',/, '$1tag: this.mode,')
    writeFileSync(f, src, 'utf8')
    console.log(`✓ ${relative(ROOT, f)}`)
    fixed++
  }
  // Also replace PvAI
  if (src.includes("tag: 'PvAI'") && !src.match(/tag:\s*this\.mode/)) {
    src = src.replace(/(\s+)tag: 'PvAI',/, '$1tag: this.mode,')
    writeFileSync(f, src, 'utf8')
    console.log(`✓ ${relative(ROOT, f)} (PvAI)`)
    fixed++
  }
}
console.log(`Fixed ${fixed} files`)

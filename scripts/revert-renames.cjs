// Revert broken renames in specific files
const { readFileSync, writeFileSync, readdirSync, statSync } = require('fs')
const { join, relative } = require('path')

const ROOT = join(__dirname, '..')
const GAMES_DIR = join(ROOT, 'src', 'games')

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

const REVERTS = {
  'blackjack/BlackjackScene.ts': {
    '_pVal': 'pVal',
    '_dVal': 'dVal',
    '_result': 'result',
  },
  'othello/OthelloScene.ts': {
    '_reason': 'reason',
  },
}

const files = findScenes(GAMES_DIR)
let fixed = 0
for (const f of files) {
  const rel = relative(GAMES_DIR, f).replace(/\\/g, '/')
  if (!REVERTS[rel]) continue
  let src = readFileSync(f, 'utf8')
  const reverts = REVERTS[rel]
  let changed = false
  for (const [from, to] of Object.entries(reverts)) {
    const re = new RegExp(`\\b${from}\\b`, 'g')
    if (re.test(src)) {
      src = src.replace(re, to)
      changed = true
    }
  }
  if (changed) {
    writeFileSync(f, src, 'utf8')
    console.log(`✓ ${rel}: reverted ${Object.keys(reverts).join(', ')}`)
    fixed++
  }
}
console.log(`Fixed ${fixed} files`)

// Add chrome field to solitaire
const solitairePath = join(GAMES_DIR, 'solitaire/SolitaireScene.ts')
let solSrc = readFileSync(solitairePath, 'utf8')
if (solSrc.includes('drawEditorialTopBar(this') && !solSrc.match(/private\s+chrome:\s*EditorialChrome/)) {
  // Find first private field
  solSrc = solSrc.replace(/(\n  private \w+!:[^;\n]+[;\n])/, '$1  private chrome: EditorialChrome | null = null\n')
  writeFileSync(solitairePath, solSrc, 'utf8')
  console.log('✓ solitaire: added chrome field')
}

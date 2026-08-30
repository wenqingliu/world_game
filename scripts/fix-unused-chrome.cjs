// For files where chrome field is set but never read, mark it as used via `void` or
// by using `chrome.status` reference in drawTopBar
const { readFileSync, writeFileSync, readdirSync, statSync } = require('fs')
const { join, relative } = require('path')
const { execSync } = require('child_process')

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

// Add `void this.chrome` to drawTopBar if chrome field exists but isn't used elsewhere
function fixChrome(f) {
  let src = readFileSync(f, 'utf8')
  // Check if chrome field exists
  if (!src.match(/private\s+chrome:\s*EditorialChrome\s*\|\s*null\s*=\s*null/)) return false
  // Check if this.chrome is used in non-assignment contexts
  const usedMatch = src.match(/this\.chrome\.(setStatus|setTitle|destroy)/)
  if (usedMatch) return false
  // Add `void this.chrome` to drawTopBar
  const re = /(private\s+drawTopBar\s*\(\)\s*\{[^}]*this\.chrome\s*=\s*drawEditorialTopBar[^}]*\}\s*\})/
  if (re.test(src)) {
    src = src.replace(re, (m) => {
      return m.replace(/(this\.chrome\s*=\s*drawEditorialTopBar\([^;]+\);)/, '$1\n    void this.chrome')
    })
    writeFileSync(f, src, 'utf8')
    return true
  }
  return false
}

const files = findScenes(GAMES_DIR)
let fixed = 0
for (const f of files) {
  if (fixChrome(f)) {
    console.log(`✓ ${relative(ROOT, f)}`)
    fixed++
  }
}
console.log(`Fixed ${fixed} files`)

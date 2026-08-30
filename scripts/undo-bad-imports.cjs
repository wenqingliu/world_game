// Fix bad renames in import statements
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

const files = findScenes(GAMES_DIR)
let fixed = 0
for (const f of files) {
  let src = readFileSync(f, 'utf8')
  let changed = false
  // Fix _showEditorialEndOverlay -> showEditorialEndOverlay
  // Fix _drawEditorialTopBar -> drawEditorialTopBar
  // Fix _EditorialChrome -> EditorialChrome
  const fixedSrc = src
    .replace(/_showEditorialEndOverlay/g, 'showEditorialEndOverlay')
    .replace(/_drawEditorialTopBar/g, 'drawEditorialTopBar')
    .replace(/_EditorialChrome/g, 'EditorialChrome')
    .replace(/_EditorialButton/g, 'EditorialButton')
  if (fixedSrc !== src) {
    writeFileSync(f, fixedSrc, 'utf8')
    console.log(`✓ ${relative(ROOT, f)}`)
    fixed++
  }
}
console.log(`Fixed ${fixed} files`)

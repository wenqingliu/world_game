// Add chrome field to scenes that use drawEditorialTopBar but don't have the field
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

function fixFile(f) {
  let src = readFileSync(f, 'utf8')
  // Check if file uses drawEditorialTopBar but doesn't have chrome field
  if (src.includes('drawEditorialTopBar(this') && !src.match(/private\s+chrome:\s*EditorialChrome/)) {
    // Add field. Find first `private` field declaration and add after it
    const re = /(\n  private \w+!:[^;\n]+[;\n])/
    if (re.test(src)) {
      src = src.replace(re, '$1  private chrome: EditorialChrome | null = null\n')
      writeFileSync(f, src, 'utf8')
      console.log(`✓ ${relative(ROOT, f)}: added chrome field`)
      return true
    }
  }
  return false
}

const files = findScenes(GAMES_DIR)
let fixed = 0
for (const f of files) {
  if (fixFile(f)) fixed++
}
console.log(`Fixed ${fixed} files`)

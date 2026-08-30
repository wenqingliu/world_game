// Fix the doubled-brace bug from the previous script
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
  // Fix `) { {` -> `) {`
  if (src.includes(') { {')) {
    src = src.replace(/\) \{ \{/g, ') {')
    writeFileSync(f, src, 'utf8')
    fixed++
    console.log(`✓ ${relative(ROOT, f)}`)
  }
}
console.log(`Fixed ${fixed} files`)

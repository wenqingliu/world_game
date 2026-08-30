// Phase 5: fix specific cases where '? was already removed, leaving naked 'X,'
// Pattern: `'(char+),` should be `'(char+)',`

const fs = require('fs')
const path = require('path')

const ROOT = 'src/games'
function walk(d) {
  const out = []
  for (const f of fs.readdirSync(d, { withFileTypes: true })) {
    const p = path.join(d, f.name)
    if (f.isDirectory()) out.push(...walk(p))
    else if (f.name.endsWith('Scene.ts')) out.push(p)
  }
  return out
}

const files = walk(ROOT)
let totalFixed = 0
let filesChanged = 0
for (const f of files) {
  const orig = fs.readFileSync(f, 'utf-8')
  let out = orig
  let fileChanges = 0

  // Pattern: single quote, Chinese, comma, no closing quote
  // e.g. '你, → '你',
  out = out.replace(/'([\u4e00-\u9fff]+),/g, (m, c) => {
    fileChanges++
    return `'${c}',`
  })
  // Pattern: single quote, ASCII char+ (e.g. 'AI,'), — preserve but add quote
  // e.g. 'AI, → 'AI',
  // Actually most of these are fine, skip
  // Pattern: single quote, anything but not followed by quote
  // e.g. 'something},  → 'something'}, (template literal closure)
  // Already in good shape

  if (out !== orig) {
    fs.writeFileSync(f, out, 'utf-8')
    totalFixed += fileChanges
    filesChanged++
    console.log(`${f}: ${fileChanges} lost-quote fixes`)
  }
}
console.log(`\nTotal: ${totalFixed} lost-quote fixes in ${filesChanged} files`)

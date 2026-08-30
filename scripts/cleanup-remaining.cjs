// Cleanup remaining common patterns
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

  const fix = (pat, rep) => {
    const before = out
    out = out.replace(pat, rep)
    if (out !== before) fileChanges += (before.match(pat) || []).length
  }

  // `X[i]'` → `X[i],`  (stray quote after bracket access)
  fix(/(\[[^\]]+\])'/g, '$1,')
  // `String(X' {` → `String(X), {`
  fix(/(String\([^)]+)' \{/g, '$1, {')
  // `this.X = 'Y' {` (stray quote in setText or add.text)
  fix(/(\.setText\('[^']+)' \{/g, "$1, {")
  // `this.X = 'Y' {`  (general — used elsewhere)
  fix(/(= '[^']+)' \{/g, "$1, {")
  // `, 'Y' {`  (in arg list)
  fix(/(, '[^']+)' \{/g, "$1, {")
  // `this.X = '...' {` (line ends with quote + brace, no comma)
  fix(/(add\.text\([^)]+?, '[^']+)' \{/g, "$1, {")

  if (out !== orig) {
    fs.writeFileSync(f, out, 'utf-8')
    totalFixed += fileChanges
    filesChanged++
    console.log(`${f}: ${fileChanges} cleanups`)
  }
}
console.log(`\nTotal: ${totalFixed} cleanups in ${filesChanged} files`)

// Fix: `X) {` where X is identifier (no preceding `(`)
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

  // `BaseScene) {` → `BaseScene {`  (extra close paren)
  out = out.replace(/(\w)\) \{/g, '$1 {')
  fileChanges += (orig.match(/(\w)\) \{/g) || []).length
  out = out.replace(/(\w)\)\{/g, '$1 {')
  fileChanges += (orig.match(/(\w)\)\{/g) || []).length
  out = out.replace(/(:\s*[\w<>|\[\] ,]+)\) \{/g, '$1 {')
  fileChanges += (orig.match(/(:\s*[\w<>|\[\] ,]+)\) \{/g) || []).length

  if (out !== orig) {
    fs.writeFileSync(f, out, 'utf-8')
    totalFixed += fileChanges
    filesChanged++
    console.log(`${f}: ${fileChanges} class-err fixes`)
  }
}
console.log(`\nTotal: ${totalFixed} class-err fixes in ${filesChanged} files`)

// Fix `XXX(') {` patterns (method with no args but spurious `'`)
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

  // `private/protected/public methodName(') {` → `methodName() {`
  fix(/(\b(?:private|protected|public) \w+)\('\) \{/g, '$1() {')
  // `methodName(') {` (no visibility modifier) → `methodName() {`
  fix(/(\b\w+)\('\) \{/g, '$1() {')

  if (out !== orig) {
    fs.writeFileSync(f, out, 'utf-8')
    totalFixed += fileChanges
    filesChanged++
    console.log(`${f}: ${fileChanges} args fixes`)
  }
}
console.log(`\nTotal: ${totalFixed} args fixes in ${filesChanged} files`)

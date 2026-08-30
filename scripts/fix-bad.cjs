// Phase 7: revert over-aggressive fix from fix-missing.cjs
// Specifically: replace `'$` with `'` and remove `${x}` placeholders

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

  // Revert: ') {  → () {  (was constructor() {)
  out = out.replace(/'\) \{/g, '() {')
  fileChanges += (orig.match(/'\) \{/g) || []).length
  // Revert: _mode: GameMode') {  → _mode: GameMode) {
  out = out.replace(/'\) \{/g, '() {')  // same
  // Revert: `name: '${x}'` literal artifacts
  out = out.replace(/\$\{x\}/g, '')
  fileChanges += (orig.match(/\$\{x\}/g) || []).length
  // Revert: removed \$\{x\} should be empty
  // Now fix what's still broken
  // The script's `'${x}') {` etc. were intended to be removed

  if (out !== orig) {
    fs.writeFileSync(f, out, 'utf-8')
    totalFixed += fileChanges
    filesChanged++
    console.log(`${f}: ${fileChanges} bad-template reverts`)
  }
}
console.log(`\nTotal: ${totalFixed} bad-template reverts in ${filesChanged} files`)

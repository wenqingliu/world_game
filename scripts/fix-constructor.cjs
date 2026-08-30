// Fix the universal `constructor(') {` and `setMode(...: X) {` patterns across all files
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

  // `constructor(') {` → `constructor() {`
  fix(/constructor\('\) \{/g, 'constructor() {')
  // `setMode(_mode: X) {` (with stray `)`) → `setMode(_mode: X) {`
  fix(/(setMode\(_mode: \w+(?:\[\])?(?:\s*\|\s*['"]?\w+['"]?)*)'\) \{/g, '$1) {')
  // `setMode(_mode: X() {` → `setMode(_mode: X) {`
  fix(/(setMode\(_mode: \w+(?:\[\])?(?:\s*\|\s*['"]?\w+['"]?)*)\(\) \{/g, '$1) {')
  // `Type() {` after import — leave alone
  // `update() {` (correct, no args)
  // `onCreate() {` (correct, no args)
  // `refreshUI() {` (correct)

  if (out !== orig) {
    fs.writeFileSync(f, out, 'utf-8')
    totalFixed += fileChanges
    filesChanged++
    console.log(`${f}: ${fileChanges} ctor fixes`)
  }
}
console.log(`\nTotal: ${totalFixed} ctor fixes in ${filesChanged} files`)

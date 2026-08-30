// Final fix: address specific known broken patterns
// Pattern 1: `(()` → `()` (extra paren, leftover from earlier fix)
// Pattern 2: `X() {` (method with no args) — fine, leave alone
// Pattern 3: `X('something')` where the `'` was misplaced — handle carefully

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

  // 1. `(()` → `()` — method with no args
  out = out.replace(/\(\(\) \{/g, '() {')
  fileChanges += (orig.match(/\(\(\) \{/g) || []).length
  // 2. `X(() {` for any word character — same fix
  out = out.replace(/(\w)\(\(\) \{/g, '$1() {')
  fileChanges += (orig.match(/(\w)\(\(\) \{/g) || []).length
  // 3. `X() {' with stray `'` — already covered above
  // 4. `()\'` → `()` (stray quote)
  out = out.replace(/\(\)\'/g, '()')
  fileChanges += (orig.match(/\(\)\'/g) || []).length
  // 5. `X()\' {` (X with no args and stray quote before brace) — handled above
  // 6. `Type(...)\' {` (typed param with stray quote) — handle
  out = out.replace(/\)\(\' \{/g, '() {')
  fileChanges += (orig.match(/\)\(\' \{/g) || []).length
  // 7. `(')` patterns (where opening `(` and closing `)` got broken)
  out = out.replace(/\(\'\)/g, '()')
  fileChanges += (orig.match(/\(\'\)/g) || []).length

  if (out !== orig) {
    fs.writeFileSync(f, out, 'utf-8')
    totalFixed += fileChanges
    filesChanged++
    console.log(`${f}: ${fileChanges} final fixes`)
  }
}
console.log(`\nTotal: ${totalFixed} final fixes in ${filesChanged} files`)

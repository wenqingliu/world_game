// Final batch: handle specific common patterns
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

  // 1. `endGame('X(Y' Z')` pattern — common in chess/xiangqi/shogi
  //    e.g. endGame('你?(你' 你') → endGame('你', '将')
  //    General: any function call with broken string args containing `('X' Y')`
  fix(/\('([\u4e00-\u9fff]+)[^']*' '([\u4e00-\u9fff]+)'\)/g, "('$1', '$2')")

  // 2. `this.add.text(..., ', {` (empty string content)  — won't fix generically
  //    We can't know what string to put. Skip.

  // 3. `?')` and `?")` (stray ? before closing quote+paren)
  fix(/\?(['"]\))/g, "$1)")

  // 4. `?)` (stray ? before closing paren) — already covered in safe-fix
  // 5. `??` (double ?)
  fix(/\?\?/g, '?')
  // 6. `?'` (Chinese with stray `?` before closing quote) — already covered
  // 7. `? {` (stray ? before brace)
  fix(/\? \{/g, ' {')

  // 8. `endGame('X?(Y' Z'` — handle 3-arg version
  fix(/'([\u4e00-\u9fff]+)\?\('([\u4e00-\u9fff]+)' '([\u4e00-\u9fff]+)'\)/g, "('$1', '$2', '$3')")

  // 9. `endGame('X', 'Y?(Z' W'?)` — 4-arg with broken nested
  fix(/'([\u4e00-\u9fff]+)', '([\u4e00-\u9fff]+)\?\('([\u4e00-\u9fff]+)' '([\u4e00-\u9fff]+)'\?\)/g, "'$1', '$2', '$3', '$4')")

  if (out !== orig) {
    fs.writeFileSync(f, out, 'utf-8')
    totalFixed += fileChanges
    filesChanged++
    console.log(`${f}: ${fileChanges} final fixes`)
  }
}
console.log(`\nTotal: ${totalFixed} final fixes in ${filesChanged} files`)

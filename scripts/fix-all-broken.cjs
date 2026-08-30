// Final cleanup: undo all the bad replacements systematically
// 1. `X(`,  → `X(` (stray `'` after method params)
// 2. `X,` (stray `'` before commas)
// 3. `?` → drop (most are corruption artifacts)
// 4. `''` patterns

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

  // Pattern: identifier or `)` or `,` followed by `'` then `{` or `,` or `(` or `:` or ` `+digit
  // This is the bad replacement's leftover: `y',` or `, '` or `() {` corrupted
  // Be careful — we don't want to remove legitimate quotes

  // 1. `(` then `'` (was `() {` for method bodies)
  out = out.replace(/\(\' \{/g, '() {')
  fileChanges += (orig.match(/\(\' \{/g) || []).length
  // 2. `X'` then `{` (was `setMode(_mode: GameMode() {`)
  // Pattern: identifier chars or `>` or `]` then `'` then `{`
  out = out.replace(/(\w|\]|\))\(\' \{/g, '$1() {')
  fileChanges += (orig.match(/(\w|\]|\))\(\' \{/g) || []).length
  // 3. digit then `'` (e.g. `22',`)
  out = out.replace(/(\d)\'(\s*[),])/g, '$1$2')
  fileChanges += (orig.match(/(\d)\'(\s*[),])/g) || []).length
  // 4. `>` or `]` then `'` then `)` or `,`
  out = out.replace(/([>\]])\'(\s*[),])/g, '$1$2')
  fileChanges += (orig.match(/([>\]])\'(\s*[),])/g) || []).length
  // 5. `()` then `'` then `{` — leftover from a sequence
  out = out.replace(/\(\)\'/g, "()'")
  fileChanges += (orig.match(/\(\)\'/g) || []).length
  // 6. `Chinese?` followed by digit/space — keep as Chinese + space
  out = out.replace(/([\u4e00-\u9fff])\?/g, '$1')
  fileChanges += (orig.match(/([\u4e00-\u9fff])\?/g) || []).length
  // 7. Stray `?` in templates  e.g. `你?${...}` → `你 ${...}`
  out = out.replace(/\?\$\{/g, ' ${')
  fileChanges += (orig.match(/\?\$\{/g) || []).length
  // 8. `{{` → `{` (just in case)
  // 9. `} '${` pattern — common template closure
  out = out.replace(/\} '\$/g, '} ${')
  fileChanges += (orig.match(/\} '\$/g) || []).length
  // 10. `''` (two consecutive quotes inside) — collapse to `'`
  out = out.replace(/\'\'/g, "'")
  fileChanges += (orig.match(/\'\'/g) || []).length
  // 11. `'. ` (closing quote followed by period) — fine
  // 12. `(?=\s*[\)\.,])` Chinese then `?` then closing — already covered

  if (out !== orig) {
    fs.writeFileSync(f, out, 'utf-8')
    totalFixed += fileChanges
    filesChanged++
    console.log(`${f}: ${fileChanges} structural fixes`)
  }
}
console.log(`\nTotal: ${totalFixed} structural fixes in ${filesChanged} files`)

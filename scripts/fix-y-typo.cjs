// Bulk fix: `, y', ', {` → `, y, 'STATUS', {`
// And: `'你' 0'` → `'你 0'`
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

  // `y', ', {` → `y, 'PLACEHOLDER', {`  (we'll insert a placeholder string)
  // We can't know the right text, so insert a TODO marker that's still syntactically valid
  fix(/y', ', \{/g, "y, '__TODO__', {")
  // `'X' 0'` → `'X 0'`
  fix(/'([\u4e00-\u9fff])' (\d)'/g, "'$1 $2'")
  // `X) {` where X is uppercase (return type) — leave for now
  // `y + 22', 'X' {` → `y + 22, 'X', {`
  fix(/(y \+ \d+), '([^']+)' \{/g, "$1, '$2', {")
  // `(w / 2, y)', ', {` → `(w / 2, y, '__TODO__', {`
  fix(/\(w \/ 2, y\)', ', \{/g, "(w / 2, y, '__TODO__', {")
  // `(40, y + 22), 'X' 0'` → `(40, y + 22, 'X 0'`
  fix(/\(40, y \+ 22\), '([^']+)' (\d)'/g, "(40, y + 22, '$1 $2'")
  // `'你' 0',` → `'你 0',`
  fix(/'([\u4e00-\u9fff]+)' (\d)',/g, "'$1 $2',")

  if (out !== orig) {
    fs.writeFileSync(f, out, 'utf-8')
    totalFixed += fileChanges
    filesChanged++
    console.log(`${f}: ${fileChanges} typo fixes`)
  }
}
console.log(`\nTotal: ${totalFixed} typo fixes in ${filesChanged} files`)

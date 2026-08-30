// Cleanup: undo over-aggressive inserts from fix-all-known.cjs
// Pattern 1: `''` (double single quote) → `'` (single)
// Pattern 2: `X', ) {` → `X', {` (extra `)`)
// Pattern 3: `X'', )` → `X',` (extra quotes + paren)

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

  // Collapse '' → '
  out = out.replace(/''/g, "'")
  fileChanges += (orig.match(/''/g) || []).length
  // Fix `, ) {` → `, {`
  out = out.replace(/, \) \{/g, ', {')
  fileChanges += (orig.match(/, \) \{/g) || []).length
  // Fix `) {'  →  `) {`  (extra space+quote)
  out = out.replace(/\) '\{/g, ') {')
  fileChanges += (orig.match(/\) '\{/g) || []).length
  // Fix `)',` → `',` (extra paren in strings)
  out = out.replace(/\)\',/g, "',")
  fileChanges += (orig.match(/\)\',/g) || []).length
  // Fix `,', {` (double comma+quote)
  out = out.replace(/,',/g, "',")
  fileChanges += (orig.match(/,',/g) || []).length

  if (out !== orig) {
    fs.writeFileSync(f, out, 'utf-8')
    totalFixed += fileChanges
    filesChanged++
    console.log(`${f}: ${fileChanges} cleanups`)
  }
}
console.log(`\nTotal: ${totalFixed} cleanups in ${filesChanged} files`)

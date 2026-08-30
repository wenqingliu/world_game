// Fix `.X',` and `])',` patterns (stray quote after identifier/bracket)
// More conservative: only when followed by comma/space/paren/brace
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

  // `.rank',` → `.rank,` (identifier+quote+comma) — most common
  fix(/(\w|\])',/g, '$1,')
  // `X)',` → `X),`  — but be careful: array access `arr[0]')` is invalid TS anyway
  // The above rule covers `])',` already

  if (out !== orig) {
    fs.writeFileSync(f, out, 'utf-8')
    totalFixed += fileChanges
    filesChanged++
    console.log(`${f}: ${fileChanges} stray quote fixes`)
  }
}
console.log(`\nTotal: ${totalFixed} stray quote fixes in ${filesChanged} files`)

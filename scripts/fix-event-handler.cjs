// Fix: `on('X,` where 'X' is a string event name (missing closing quote)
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

  // `on('X,` (where X is event name)  → `on('X',`
  fix(/\.on\('([a-z-]+),/g, ".on('$1',")
  // `once('X,` → `once('X',`
  fix(/\.once\('([a-z-]+),/g, ".once('$1',")
  // `emit('X,` → `emit('X',`
  fix(/\.emit\('([a-z-]+),/g, ".emit('$1',")
  // `on('X)` (before `=>` for callback) — but usually this is `on('X', cb)` so handle comma
  // `input.on('X,` — same as above
  fix(/input\.on\('([a-z-]+),/g, "input.on('$1',")

  if (out !== orig) {
    fs.writeFileSync(f, out, 'utf-8')
    totalFixed += fileChanges
    filesChanged++
    console.log(`${f}: ${fileChanges} event fixes`)
  }
}
console.log(`\nTotal: ${totalFixed} event fixes in ${filesChanged} files`)

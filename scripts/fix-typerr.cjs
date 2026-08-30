// Fix remaining paren issues:
// `X() {` where X starts with uppercase = type → `X) {`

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

  // Pattern: `X() {` where X is uppercase (a type) and there's a `(` before it not yet closed
  // e.g. `setMode(_mode: GameMode() {` → `setMode(_mode: GameMode) {`
  // Use: preceded by `:` (type annotation) or uppercase letter start
  out = out.replace(/(\b[A-Z]\w+)() \{/g, (m, typeName) => {
    fileChanges++
    return `${typeName}) {`
  })
  // Also: `lower() {` (method like `drawTopBar() {`) is fine — DON'T change
  // But: `Type() {'` (with stray quote) — handle
  out = out.replace(/(\b[A-Z]\w+)\(\)\' \{/g, '$1) {')
  fileChanges += (orig.match(/(\b[A-Z]\w+)\(\)\' \{/g) || []).length
  // Handle nested: `Type|...() {` like `GameMode | 'PvAI'`
  out = out.replace(/\) \(\) \{/g, ') {')
  fileChanges += (orig.match(/\) \(\) \{/g) || []).length
  // `X[]() {` like `Player[]() {`
  out = out.replace(/(\[\])() \{/g, '$1 {')
  fileChanges += (orig.match(/(\[\])() \{/g) || []).length

  if (out !== orig) {
    fs.writeFileSync(f, out, 'utf-8')
    totalFixed += fileChanges
    filesChanged++
    console.log(`${f}: ${fileChanges} paren-type fixes`)
  }
}
console.log(`\nTotal: ${totalFixed} paren-type fixes in ${filesChanged} files`)

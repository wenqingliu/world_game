// Phase 4: fix missing-quote corruption
// Patterns observed:
//   '你?,         → '你',
//   '你? 0',      → '你 0',
//   '赢? : 'AI'   → '赢' : 'AI'
//   '赢?,'        → '赢','
//   '赢?)'        → '赢')'
//   '赢?:'        → '赢':'
//   '赢? '        → '赢' '  (in templates)
// Strategy: replace '? followed by ', ' ', ')', ':' with '' (close quote)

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

  // Pattern: Chinese followed by '?' followed by various delimiters
  // The '?' is actually a corrupted closing quote
  // We replace '?' with "'" only when it's clearly a closing quote
  out = out.replace(/([\u4e00-\u9fff])\?(?=[,\s):}\]\.])/g, (m, c) => {
    fileChanges++
    return c + "'"
  })
  // Also: '?' followed by Chinese, then ' ' delimiter — pattern like 'X?Y 0' → 'X Y 0' or 'X'Y 0'
  // Actually skip this for now, handled by other rules

  if (out !== orig) {
    fs.writeFileSync(f, out, 'utf-8')
    totalFixed += fileChanges
    filesChanged++
    console.log(`${f}: ${fileChanges} quote fixes`)
  }
}
console.log(`\nTotal: ${totalFixed} quote fixes in ${filesChanged} files`)

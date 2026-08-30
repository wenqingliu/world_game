// Phase 6: fix `'X : 'Y'` → `'X' : 'Y'`
// And similar: `'X 'something'` patterns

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

  // Pattern: 'X : 'Y'  where X is some text and Y is more text
  // The 'X' is missing its closing quote
  out = out.replace(/'([^']*?) : '/g, (m, x) => {
    fileChanges++
    return `'${x}' : '`
  })
  // Pattern: 'X, 'Y'  where X is some text
  out = out.replace(/'([^']*?), '/g, (m, x) => {
    fileChanges++
    return `'${x}', '`
  })
  // Pattern: 'X)'  where X has unbalanced parens
  out = out.replace(/'([^']*?)\) \{/g, (m, x) => {
    fileChanges++
    return `'${x}') {`
  })
  // Pattern: ?X) where X is Chinese, like '赢' : 'AI 赢了')
  // This is 'X 0' template string: `'你 ${this.pScore}'` 
  // Pattern: ?Chinese) should be ?'Chinese')?
  // Actually templates are different

  if (out !== orig) {
    fs.writeFileSync(f, out, 'utf-8')
    totalFixed += fileChanges
    filesChanged++
    console.log(`${f}: ${fileChanges} missing-quote fixes`)
  }
}
console.log(`\nTotal: ${totalFixed} missing-quote fixes in ${filesChanged} files`)

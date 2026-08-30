// Fix: 'Chinese?' pattern where the ? is a corruption artifact
// Remove ? when it appears between a Chinese character and a non-letter delimiter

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

  // Pattern: Chinese char followed by '?' followed by ', ' '` ' or ' '
  // The ? is a corruption artifact — remove it
  // Examples: '你?, '空?`  '赢? '赢?:
  // Match: \u4e00-\u9fff followed by ? followed by delim
  out = out.replace(/([\u4e00-\u9fff])\?(?=[,\s`':])/g, (m, c) => {
    fileChanges++
    return c
  })
  // Also handle '?' followed by Chinese — happens for some patterns
  // e.g. 回合? — likely the ? is at the wrong end
  out = out.replace(/\?([\u4e00-\u9fff])/g, (m, c) => {
    fileChanges++
    return c
  })

  if (out !== orig) {
    fs.writeFileSync(f, out, 'utf-8')
    totalFixed += fileChanges
    filesChanged++
    console.log(`${f}: ${fileChanges} ? removed`)
  }
}
console.log(`\nTotal: ${totalFixed} ? removed in ${filesChanged} files`)

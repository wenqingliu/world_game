// Revert: my over-aggressive fix-stray-quotes.cjs removed closing quotes
// The bad pattern was: `X',` where X is a word char that was the LAST char of a string
// was changed to `X,`. Need to re-add `'`.
//
// The pattern is now: `(\w|\]),` where the char before `,` was originally followed by `'`
// To detect: look for `(\w|\]),` patterns and check if they should be `(\w|\])',`.
//
// Heuristic: re-add `'` if the regex matches a "natural" closing of a string. The
// pattern that's broken is: `X,` where X is the end of a string and there's no `'` before.
// We can detect by looking for the pattern `(name|id|label|title|text): 'X,` which
// is clearly a string assignment where the closing quote is missing.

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

  // `id: 'X,` (missing closing quote)  → `id: 'X',`
  fix(/(\bid: '[\w-]+),/g, "$1',")
  // `id: 'X)` (missing closing quote, before close paren)  → `id: 'X')`
  fix(/(\bid: '[\w-]+)\)/g, "$1')")
  // `name: 'X,` → `name: 'X',`
  fix(/(\bname: '[\u4e00-\u9fffA-Za-z0-9 ]+),/g, "$1',")
  fix(/(\bname: '[\u4e00-\u9fffA-Za-z0-9 ]+)\)/g, "$1')")
  // `tag: 'X)` → `tag: 'X')`
  fix(/(\btag: '\w+)(\))/g, "$1'$2")
  // generic `fontSize: 'Npx'` etc — already correct
  // `X: 'Y,` → `X: 'Y',` (any property with short string value)
  fix(/(\b\w+: '[\w-]+),/g, "$1',")
  // `X: 'Y)` → `X: 'Y')`
  fix(/(\b\w+: '[\w-]+)\)/g, "$1')")
  // `fontFamily: 'X'` (already correct, don't touch)

  if (out !== orig) {
    fs.writeFileSync(f, out, 'utf-8')
    totalFixed += fileChanges
    filesChanged++
    console.log(`${f}: ${fileChanges} quote-loss reverts`)
  }
}
console.log(`\nTotal: ${totalFixed} quote-loss reverts in ${filesChanged} files`)

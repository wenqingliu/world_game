// Fix: restore missing closing quotes in object literals
// Pattern: 'X, Y:  should be 'X', Y:
// Pattern: ..., fontSize: 12px', color:  → these are correct
// Look for: ', <space/word/identifier>: where ' is followed by , and the next non-space is identifier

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

  // Inside an object literal: `, fontSize:` etc, but missing `'` before `,`
  // Look for: comma-space-property-colon where the prior text looks like a string value
  // 
  // Heuristic: between known object property names, we expect `', ` not `, `
  // Common props: fontFamily, fontSize, color, fontStyle, strokeColor, padding, backgroundColor
  // 
  // Pattern: `<value>, fontFamily:` → `<value>', fontFamily:`
  // But `<value>` could be `'foo'` (already correct) or `foo` (missing closing quote)
  // 
  // Simplest: just look for `, fontFamily:`, `, fontSize:`, `, color:`, `, fontStyle:`
  // and add `'` before the `,` if not already there.
  
  // The broken case: `..., 'foo, fontSize: 12px'` (closing quote missing)
  // Pattern: `, ` followed by identifier (prop name) but the `,` is missing `'`
  // 
  // Look for: comma-space-property where the comma should be `',` (close quote + comma)
  fix(/(['"]), (?=(fontFamily|fontSize|color|fontStyle|strokeColor|padding|backgroundColor|align|alpha|stroke|strokeThickness|lineSpacing|wordWrap|fixedWidth|fixedHeight|rtl|fontFamily)\b)/g, "$1', ")
  // Specifically for unclosed strings — but this is hard to do generically

  if (out !== orig) {
    fs.writeFileSync(f, out, 'utf-8')
    totalFixed += fileChanges
    filesChanged++
    console.log(`${f}: ${fileChanges} obj-quote fixes`)
  }
}
console.log(`\nTotal: ${totalFixed} obj-quote fixes in ${filesChanged} files`)

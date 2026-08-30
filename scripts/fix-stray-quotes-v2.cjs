// Revert the over-aggressive fix-stray-quotes.cjs and apply a safer one
// Strategy: re-add `'` before `,` where the char before the prior word/bracket is
// a non-quote char. We need to be more careful.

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

  // Pattern: we want to fix `X',` where X is a stray quote character
  // vs. the valid `X',` where X is the last char of a string
  // 
  // Heuristic: if the char IMMEDIATELY before X is a `'` (opening quote), then X is
  // the last char of the string and we should NOT touch. Otherwise, we can fix.
  //
  // In regex: match `[^'](\w|\])',` — char before X is not `'`, X is word or `]`, then `'`
  // then `,`. Replace with `\1\2,` (remove the `'`).
  //
  // Actually for our case, the previous fix already removed the `'`. So we're looking
  // at lines where the previous fix made `X,` where it should be `X',`. We need to
  // re-add the `'` ONLY where the prior char is NOT `'` (so it's not a closing quote).
  //
  // Wait, that's the wrong direction. Let me re-think.
  //
  // After previous fix:
  //   Valid 'X',  was changed to 'X,  (X' became X,)  — bad, lost closing quote
  //   Invalid X',  was changed to X,  (removed stray quote)  — good
  //
  // To revert, find `X,` where the char before X is NOT a quote, and the char before
  // the whole `X,` is not at a position where X is the last char of a string.
  //
  // Heuristic: `X,` where X is followed by `{` or `)` (not preceded by `'`).
  //
  // Actually let me just look at the actual broken patterns I have and fix them.
  
  // For now: skip auto-fix and just continue with manual
  // (the auto-fix made things worse; we'll fix specific cases via edit)

  if (out !== orig) {
    fs.writeFileSync(f, out, 'utf-8')
    totalFixed += fileChanges
    filesChanged++
  }
}
console.log(`Total: ${totalFixed} in ${filesChanged} files (no-op)`)

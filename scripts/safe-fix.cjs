// Conservative fix v2: stricter rules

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

const RULES = [
  // 1. `id: 'X,` (no close quote before comma) → `id: 'X',`
  [/(\bid: '[\w-]+),(?!\s*')/g, "$1',"],

  // 2. `name: 'X,` → `name: 'X',`  (X is single Chinese/word, no closing quote before ,)
  //    Use negative lookahead to avoid double-quoting already-correct text
  [/(\bname: '[\u4e00-\u9fffA-Za-z0-9 ]+),(?!\s*')/g, "$1',"],

  // 3. `color: '#XXX,` → `color: '#XXX',`  (color hex missing closing quote)
  [/('color': '#[A-Fa-f0-9]+),(?!\s*')/g, "$1',"],

  // 4. `if (X {` → `if (X) {`  (X is simple expr, no `)` before `{`)
  //    Match: `if (` then non-paren content, then ` {` (no `)` between)
  [/(\bif) \(([^()\n]*?) \{/g, '$1 ($2) {'],
  // `} else if (X {` → `} else if (X) {`
  [/(\belse if) \(([^()\n]*?) \{/g, '$1 ($2) {'],
  // `while (X {` → `while (X) {`
  [/(\bwhile) \(([^()\n]*?) \{/g, '$1 ($2) {'],
  // `for (X of Y {` → `for (X of Y) {`  (no paren before `{`)
  [/(\bfor \([^()\n]+ of [^()\n]+)\{/g, '$1) {'],

  // 5. `, ) {` (extra `)` from previous fix) → `, {`
  [/, \) \{/g, ', {'],

  // 6. `${x}` literal that shouldn't be there
  [/'\$\{x\}'/g, "'"],

  // 7. `title: 'X'PvAI'` (missing comma+tag) — only if `tag:` is missing
  [/(\{ title: '[^']+)'PvAI'(?!, tag:)/g, "$1', tag: 'PvAI'"],
  [/(\{ title: '[^']+)'PvP'(?!, tag:)/g, "$1', tag: 'PvP'"],
  [/(\{ title: '[^']+)'1P'(?!, tag:)/g, "$1', tag: '1P'"],
]

const files = walk(ROOT)
let totalFixed = 0
let filesChanged = 0
for (const f of files) {
  const orig = fs.readFileSync(f, 'utf-8')
  let out = orig
  let fileChanges = 0
  for (const [pat, rep] of RULES) {
    const before = out
    out = out.replace(pat, rep)
    if (out !== before) {
      const count = (before.match(new RegExp(pat.source, pat.flags)) || []).length
      fileChanges += count
    }
  }
  if (out !== orig) {
    fs.writeFileSync(f, out, 'utf-8')
    totalFixed += fileChanges
    filesChanged++
    console.log(`${f}: ${fileChanges} safe fixes`)
  }
}
console.log(`\nTotal: ${totalFixed} safe fixes in ${filesChanged} files`)

// Comprehensive fix for PowerShell-induced encoding corruption
// Patterns observed across all 30 files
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
    if (out !== before) {
      const count = (before.match(pat) || []).length
      fileChanges += count
    }
  }

  // 1. setMode with type + missing close paren before `{`
  fix(/(\bGameMode)\(\) \{/g, '$1) {')
  // 2. `Type: GameMode) {` — `(var: Type) {` where `)` is part of args
  fix(/(\b\w+: \w+(?:\[\])?(?:\s*\|\s*\w+)*)\) \{/g, '$1) {')
  // 3. `if (X {` → `if (X) {` where X is identifier (not function call)
  fix(/(\bif) \(([\w.]+) \{/g, '$1 ($2) {')
  // 4. `for (X of Y {` → `for (X of Y) {`
  fix(/(for \([^)]+ of [^)]+)\{/g, '$1) {')
  // 5. `for (X of Y() {` → `for (X of Y()) {`
  fix(/(for \([^)]+ of \w+\(\))\{/g, '$1) {')
  // 6. `, { fontFamily:` (string with `,` instead of closing quote + comma)
  fix(/('[^']*?), \{/g, "'$1', {")
  // 7. `color: '#XXX,` → `color: '#XXX',`
  fix(/(color: '#[A-Fa-f0-9]+),/g, "$1',")
  // 8. `color: 0xXXXXX,` → fine (numeric)
  // 9. `'X, color:` → `'X', color:`
  fix(/('[\u4e00-\u9fff]+), (color:)/g, "'$1', $2")
  // 10. `'X, { fontFamily:` → `'X', { fontFamily:`
  fix(/('[\u4e00-\u9fff]+), \{/g, "'$1', {")
  // 11. `name: '你,` → `name: '你',`
  fix(/(name: '[\u4e00-\u9fff]+),/g, "$1',")
  // 12. `id: 'p0,` → `id: 'p0',`
  fix(/(id: '[\w-]+),/g, "$1',")
  // 13. `Math.max(..., ... {` → `Math.max(..., ...) {`
  fix(/(Math\.[a-z]+\([^)]+)\{/g, '$1) {')
  // 14. `Type[]() {` → `Type[] {` (return type array)
  fix(/(\w+\[\])\(\) \{/g, '$1 {')
  // 15. `Type)(...)` (return type)
  // 16. `'X'PvAI'` missing comma after title
  fix(/'PvAI',/g, "', tag: 'PvAI',")
  fix(/'PvP',/g, "', tag: 'PvP',")
  fix(/'1P',/g, "', tag: '1P',")
  // 17. `private method(X: Y) { ... }` (already correct)
  // 18. `update() {` (no args, correct)
  // 19. `(x as number` without close paren
  fix(/(\([^)]* as \w+)$/gm, '$1)')
  // 20. `w / 2, y + 22,` missing closing `)` then `'` then `,`
  fix(/(\d), (fontFamily:)/g, "$1', $2")
  // 21. `(p: { X: Y })` (object type)
  fix(/(\([^)]*[\u4e00-\u9fff]+[^)]*)\{/g, '$1) {')
  // 22. `update() {` `protected onCreate() {` (correct)

  if (out !== orig) {
    fs.writeFileSync(f, out, 'utf-8')
    totalFixed += fileChanges
    filesChanged++
    console.log(`${f}: ${fileChanges} comprehensive fixes`)
  }
}
console.log(`\nTotal: ${totalFixed} comprehensive fixes in ${filesChanged} files`)

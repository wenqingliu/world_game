// Fix over-aggressive `X() {` -> `X) {` change.
// The original corruption: `X) {` was changed to `X() {` (inserted `()`)
// We incorrectly removed the `()`, but for VALID method declarations like `constructor() {`,
// the original WAS `constructor() {`.
// Heuristic: only remove `()` if preceded by `:` or `,` (i.e., it's a function arg or type).
const fs = require('fs');
const path = require('path');
const dir = path.join(process.cwd(), 'src', 'games');
function walk(d) {
  const out = [];
  for (const e of fs.readdirSync(d, { withFileTypes: true })) {
    const p = path.join(d, e.name);
    if (e.isDirectory()) out.push(...walk(p));
    else if (e.name.endsWith('.ts')) out.push(p);
  }
  return out;
}
let total = 0;
for (const f of walk(dir)) {
  let src = fs.readFileSync(f, 'utf8');
  const before = src;
  // `, X() {` (function arg) -> `, X) {`
  src = src.replace(/([,:])\s*([A-Za-z0-9_.'"`]+)\(\)\s*\{/g, "$1 $2) {");
  // `number() {` at end of type list - same as above (covered)
  // `private|public|protected name() {` - method declaration, leave alone
  // `if (X() {` -> `if (X) {`  (covered: `(` then `X` then `() {`)
  src = src.replace(/\(\s*([A-Za-z0-9_.'"`]+)\(\)\s*\{/g, "($1) {");
  if (src !== before) {
    const n = (before.match(/[,:]\s*[A-Za-z0-9_.'"`]+\(\)\s*\{/g) || []).length +
              (before.match(/\(\s*[A-Za-z0-9_.'"`]+\(\)\s*\{/g) || []).length;
    fs.writeFileSync(f, src, 'utf8');
    console.log('  +', n, path.relative(process.cwd(), f));
    total += n;
  }
}
console.log('Total fixed:', total);

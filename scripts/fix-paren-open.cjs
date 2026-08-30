// `X() {` -> `X) {` where X is a non-paren expression at end of line
// e.g. `if (m() {` -> `if (m) {`, `delta: number() {` -> `delta: number) {`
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
  // Match: `X() {` where X is some non-paren expression
  // We want to find patterns where `()` was inserted between a value and `{`
  // Specifically: identifier, number, or `)` immediately before `() {`
  src = src.replace(/([A-Za-z0-9_)'"`])\(\)\s*\{/g, "$1) {");
  if (src !== before) {
    const n = (before.match(/[A-Za-z0-9_)'"`]\(\)\s*\{/g) || []).length;
    fs.writeFileSync(f, src, 'utf8');
    console.log('  +', n, path.relative(process.cwd(), f));
    total += n;
  }
}
console.log('Total fixed:', total);

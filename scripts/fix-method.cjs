// Fix damaged method declarations: `IDENT) {` -> `IDENT() {` (at start of line or after whitespace)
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
  // Method declaration: at start of line, `IDENT) {` -> `IDENT() {`
  // (after optional whitespace)
  src = src.replace(/^(\s*)([A-Za-z_][A-Za-z0-9_]*)\)\s*\{/gm, "$1$2() {");
  if (src !== before) {
    const n = (before.match(/^\s*[A-Za-z_][A-Za-z0-9_]*\)\s*\{/gm) || []).length;
    fs.writeFileSync(f, src, 'utf8');
    console.log('  +', n, path.relative(process.cwd(), f));
    total += n;
  }
}
console.log('Total fixed:', total);

// Revert: bare IDENT' before , or )  ->  IDENT, or IDENT)
// Specifically for object property values like `targets: newContainer',`
// These were originally `targets: newContainer,` (no ')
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
  // Match: `IDENT'[,)\n]` where IDENT is a CamelCase or lowercase identifier
  // and the previous non-space char is `:` or another identifier (object property value).
  // Pattern: `[:space]IDENT'[,)\n]`
  // Use negative lookbehind to NOT match `'X'` (quoted string)
  src = src.replace(/([:\s])([A-Za-z_][A-Za-z0-9_]*)'([,)\n])/g, "$1$2$3");
  if (src !== before) {
    const n = (before.match(/[:\s][A-Za-z_][A-Za-z0-9_]*'[,\)\n]/g) || []).length;
    fs.writeFileSync(f, src, 'utf8');
    console.log('  +', n, path.relative(process.cwd(), f));
    total += n;
  }
}
console.log('Total reverted:', total);

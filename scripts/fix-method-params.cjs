// Fix damaged method params: `IDENT: TYPE, () => {` -> `IDENT: TYPE) {`
// Distinguishing: the preceding char is a type name (number/string/boolean/etc.)
// and the `() =>` comes after `,` instead of `)`.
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
  // `: TYPE, () =>` -> `: TYPE) {` (but only at end of line, before `{`)
  // Be careful: the `,` should become `)` and `() =>` should be removed
  src = src.replace(/([a-zA-Z0-9_.'"\]\)]+),\s*\(\)\s*=>\s*\{/g, "$1) {");
  if (src !== before) {
    const n = (before.match(/[a-zA-Z0-9_.'"\]\)]+,\s*\(\)\s*=>\s*\{/g) || []).length;
    fs.writeFileSync(f, src, 'utf8');
    console.log('  +', n, path.relative(process.cwd(), f));
    total += n;
  }
}
console.log('Total fixed:', total);

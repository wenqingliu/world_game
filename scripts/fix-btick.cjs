// Fix: `X`' -> `X`  (stray quote after backtick template literal)
// Pattern: `X`',  (where ', is a comma or closing paren)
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
  // Match backtick followed by `'` followed by `,` or `)` or whitespace+`,`
  src = src.replace(/`'\s*([,)])/g, "`$1");
  if (src !== before) {
    const n = (before.match(/`'\s*([,)])/g) || []).length;
    fs.writeFileSync(f, src, 'utf8');
    console.log('  +', n, path.relative(process.cwd(), f));
    total += n;
  }
}
console.log('Total fixed:', total);

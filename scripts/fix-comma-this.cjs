// Fix: IDENT', this'  ->  IDENT, this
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
// Match: <alnum>', this'  ->  <alnum>, this
// And: body'  ->  body (where ' is at end of identifier before , or newline)
let total = 0;
for (const f of walk(dir)) {
  let src = fs.readFileSync(f, 'utf8');
  const before = src;
  // <method>', this'  ->  <method>, this
  src = src.replace(/([A-Za-z][A-Za-z0-9_]*)',\s*this'/g, "$1, this");
  // identifier',  ->  identifier,
  src = src.replace(/([A-Za-z][A-Za-z0-9_]*)',(\s*\n)/g, "$1,$2");
  // <var>name'  ->  <var>name  (in arg list, before , or ))
  src = src.replace(/([A-Za-z][A-Za-z0-9_.]*)'(\s*[,)\n])/g, "$1$2");
  if (src !== before) {
    const n = (before.match(/[A-Za-z][A-Za-z0-9_]*',\s*this'/g) || []).length +
              (before.match(/[A-Za-z][A-Za-z0-9_]*',\s*\n/g) || []).length;
    fs.writeFileSync(f, src, 'utf8');
    console.log('  +', n, path.relative(process.cwd(), f));
    total += n;
  }
}
console.log('Total fixed:', total);

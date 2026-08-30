// Re-insert closing ' that was removed
// Pattern: '<word>,  ->  '<word>',
// Pattern: '<word>)  ->  '<word>')
// Distinguishing: only when the line has unmatched ' count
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
  // Pattern: 'IDENT,  ->  'IDENT',
  // Where IDENT doesn't contain a quote
  // Only when the ' is at the start of a string token (preceded by , or ( or { or : or space or newline)
  src = src.replace(/([\(\[{,:;\s])'([A-Za-z0-9_]+)([,\)\]\};\n])/g, "$1'$2'$3");
  // Same with Chinese content
  src = src.replace(/([\(\[{,:;\s])'([\u4e00-\u9fff][^']*?)([,\)\]\};\n])/g, "$1'$2'$3");
  if (src !== before) {
    const n = (before.match(/[\(\[{,:;\s]'[A-Za-z0-9_]+[,\)\]\};\n]/g) || []).length;
    fs.writeFileSync(f, src, 'utf8');
    console.log('  +', n, path.relative(process.cwd(), f));
    total += n;
  }
}
console.log('Total restored:', total);

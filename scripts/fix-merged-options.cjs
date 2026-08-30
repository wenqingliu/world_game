// Single-line merged options: `serif, fontSize: 'Xpx', color: '#hex, fontStyle: 'bold',`
// Fix: `serif', fontSize: 'Xpx', color: '#hex', fontStyle: 'bold',`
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

  // Pattern: sans-serif, fontSize:  →  sans-serif', fontSize:
  // Only when the line contains `serif, fontSize:` (or similar)
  src = src.replace(/(sans-serif),\s*fontSize:/g, "$1', fontSize:");
  // Pattern: serif, fontSize:  →  serif', fontSize:
  src = src.replace(/(\bserif),\s*fontSize:/g, "$1', fontSize:");
  // Pattern: monospace, fontSize:  →  monospace', fontSize:
  src = src.replace(/(\bmonospace),\s*fontSize:/g, "$1', fontSize:");

  // Pattern: '#hex, fontStyle:  →  '#hex', fontStyle:
  src = src.replace(/('#[0-9a-fA-F]{3,8}),\s*fontStyle:/g, "$1', fontStyle:");
  // Pattern: '#hex, fontSize:  →  '#hex', fontSize:
  src = src.replace(/('#[0-9a-fA-F]{3,8}),\s*fontSize:/g, "$1', fontSize:");
  // Pattern: '#hex, stroke  →  '#hex', stroke
  src = src.replace(/('#[0-9a-fA-F]{3,8}),\s*(\)|stroke)/g, "$1', $2");

  if (src !== before) {
    const n = (before.match(/sans-serif,\s*fontSize:/g) || []).length +
              (before.match(/\bserif,\s*fontSize:/g) || []).length +
              (before.match(/'#[0-9a-fA-F]{3,8},\s*fontStyle:/g) || []).length +
              (before.match(/'#[0-9a-fA-F]{3,8},\s*fontSize:/g) || []).length;
    fs.writeFileSync(f, src, 'utf8');
    console.log('  +', n, path.relative(process.cwd(), f));
    total += n;
  }
}
console.log('Total fixed:', total);

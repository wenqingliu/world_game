// Pattern: `fontFamily: '...', sans-serif,` (closing quote lost)
// Safe to fix: this is one of the most common corruption patterns.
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
  // fontFamily: '...', <whatever>,  ->  fontFamily: '...', <whatever>',
  // Specifically, lines that end with `sans-serif,` or `serif,` or `monospace,` or `Georgia,`
  // immediately after fontFamily declaration.
  src = src.replace(/(fontFamily:\s*'(?:[^']|\\')*?(?:sans-serif|serif|monospace|Georgia),)(\s*\n)/g, "$1'$2");
  // Also: color: '#hex, (hex color closing quote lost at end of line)
  src = src.replace(/('#[0-9a-fA-F]{3,8}),(\s*\n)/g, "$1',$2");
  if (src !== before) {
    const n = (before.match(/fontFamily:\s*'[^']*?(?:sans-serif|serif|monospace|Georgia),(\s*\n)/g) || []).length +
              (before.match(/'#[0-9a-fA-F]{3,8},(\s*\n)/g) || []).length;
    fs.writeFileSync(f, src, 'utf8');
    console.log('  +', n, path.relative(process.cwd(), f));
    total += n;
  }
}
console.log('Total fixed:', total);

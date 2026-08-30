// Fix: 'Fraunces', "Noto Serif SC", serif,  ->  'Fraunces, "Noto Serif SC", serif',
// Same pattern for other font lists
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
// Match: fontFamily: '<X>', "<Y>", <Z>,    ->  fontFamily: '<X>, "<Y>", <Z>',
const re = /fontFamily:\s*'([A-Za-z]+)',\s*"([^"]+)",\s*([a-z]+),/g;
let total = 0;
for (const f of walk(dir)) {
  let src = fs.readFileSync(f, 'utf8');
  const before = src;
  src = src.replace(re, "fontFamily: '$1, \"$2\", $3',");
  if (src !== before) {
    const n = (before.match(re) || []).length;
    fs.writeFileSync(f, src, 'utf8');
    console.log('  +', n, path.relative(process.cwd(), f));
    total += n;
  }
}
console.log('Total fixed:', total);

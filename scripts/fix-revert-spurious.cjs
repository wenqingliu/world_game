// Revert other false-positives from fix-quote-2.cjs.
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
  // tag: ', tag: 'XYZ'   ->   tag: 'XYZ'
  src = src.replace(/tag:\s*',\s*tag:\s*'/g, "tag: '");
  // fontFamily: 'Fraunces', "Noto..."  ->  fontFamily: 'Fraunces, "Noto..."'
  src = src.replace(/fontFamily:\s*'([A-Za-z]+)',\s*"/g, 'fontFamily: \'$1, "');
  // this, { title: '...', tag: ', tag: '1P'   ->   keep the leading this
  // (handled by above)
  if (src !== before) {
    const n = (before.match(/tag:\s*',\s*tag:\s*'/g) || []).length +
              (before.match(/fontFamily:\s*'[A-Za-z]+',\s*"/g) || []).length;
    fs.writeFileSync(f, src, 'utf8');
    console.log('  -', n, path.relative(process.cwd(), f));
    total += n;
  }
}
console.log('Total reverted:', total);

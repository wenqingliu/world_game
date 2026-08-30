// Fix: 'Georgia', serif', -> 'Georgia, serif',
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
  src = src.replace(/'Georgia',\s*serif'/g, "'Georgia, serif'");
  src = src.replace(/'Arial',\s*sans-serif'/g, "'Arial, sans-serif'");
  src = src.replace(/color',\s*fontStyle:/g, "color, fontStyle:");
  if (src !== before) {
    const n = (before.match(/'Georgia',\s*serif'/g) || []).length +
              (before.match(/'Arial',\s*sans-serif'/g) || []).length +
              (before.match(/color',\s*fontStyle:/g) || []).length;
    fs.writeFileSync(f, src, 'utf8');
    console.log('  +', n, path.relative(process.cwd(), f));
    total += n;
  }
}
console.log('Total fixed:', total);

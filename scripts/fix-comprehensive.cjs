// Comprehensive fixer for the remaining patterns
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

  // 1) '#hex,  ->  '#hex',   (closing quote lost after hex color, before , or \n)
  src = src.replace(/('#[0-9a-fA-F]{3,8}),(\s*[\n\)\,])/g, "$1',$2");

  // 2) sans-serif,  ->  sans-serif',   (closing quote lost, before , or \n)
  src = src.replace(/(system-ui,\s*sans-serif),(\s*[\n\)\,])/g, "$1',$2");

  // 3) 'paddle-p, density  ->  'paddle-p', density  (closing quote lost, before 'identifier:')
  // Pattern: '<word>, <next field>:  where next field is identifier
  src = src.replace(/'([A-Za-z0-9_-]+),(\s+[a-zA-Z_][a-zA-Z0-9_]*\s*:)/g, "'$1',$2");

  // 4) 'Fraunces', "Noto Serif SC", serif,  ->  'Fraunces, "Noto Serif SC", serif',
  src = src.replace(/'([A-Za-z]+)',\s*"([^"]+)",\s*([a-z]+),/g, "'$1, \"$2\", $3',");

  if (src !== before) {
    const n = (before.match(/'#[0-9a-fA-F]{3,8},/g) || []).length +
              (before.match(/system-ui,\s*sans-serif,/g) || []).length +
              (before.match(/'[A-Za-z0-9_-]+,\s+[a-zA-Z_][a-zA-Z0-9_]*\s*:/g) || []).length +
              (before.match(/'[A-Za-z]+',\s*"[^"]+",\s*[a-z]+,/g) || []).length;
    fs.writeFileSync(f, src, 'utf8');
    console.log('  +', n, path.relative(process.cwd(), f));
    total += n;
  }
}
console.log('Total fixed:', total);

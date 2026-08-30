// Fix: (' -> ( and ') -> )  (stray quote inside empty parens)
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
  // (' -> (
  src = src.replace(/\(\s*'\s*\)/g, "()");
  // ') -> )  (when preceded by 'this', 'something' or identifier)
  // Actually just replace any ('  with ( and any ') with )  but only inside parens
  // The pattern (' is the start; ') is the end
  if (src !== before) {
    const n = (before.match(/\(\s*'\s*\)/g) || []).length;
    fs.writeFileSync(f, src, 'utf8');
    console.log('  +', n, path.relative(process.cwd(), f));
    total += n;
  }
}
console.log('Total fixed:', total);

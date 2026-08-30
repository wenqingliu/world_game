// Find more patterns: 'X 0, {  'X: 0, {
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
  // '<word> <number>, { -> '<word> <number>', {
  src = src.replace(/'([A-Za-z0-9_ \u4e00-\u9fff·!?\-+]+ \d+),\s*\{/g, "'$1', {");
  // '<word>:<number>, { -> '<word>:<number>', {
  src = src.replace(/'([A-Za-z0-9_ \u4e00-\u9fff·!?\-+]+:\d+),\s*\{/g, "'$1', {");
  if (src !== before) {
    const n = (before.match(/'[A-Za-z0-9_ \u4e00-\u9fff·!?\-+]+ \d+,\s*\{/g) || []).length +
              (before.match(/'[A-Za-z0-9_ \u4e00-\u9fff·!?\-+]+:\d+,\s*\{/g) || []).length;
    fs.writeFileSync(f, src, 'utf8');
    console.log('  +', n, path.relative(process.cwd(), f));
    total += n;
  }
}
console.log('Total fixed:', total);

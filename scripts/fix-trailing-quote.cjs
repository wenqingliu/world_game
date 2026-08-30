// Fix: )'$ -> )  (trailing stray quote on unbalanced lines)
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
  const lines = src.split('\n');
  const newLines = lines.map(line => {
    const quotes = (line.match(/'/g) || []).length;
    if (quotes % 2 !== 0 && /\)'\s*$/.test(line)) {
      return line.replace(/\)\s*'\s*$/, ')');
    }
    if (quotes % 2 !== 0 && /, '\s*$/.test(line)) {
      // line ends with , ' (stray trailing quote)
      return line.replace(/, '\s*$/, '');
    }
    return line;
  });
  src = newLines.join('\n');
  if (src !== before) {
    const n = newLines.filter((l, i) => l !== lines[i]).length;
    fs.writeFileSync(f, src, 'utf8');
    console.log('  +', n, path.relative(process.cwd(), f));
    total += n;
  }
}
console.log('Total fixed:', total);

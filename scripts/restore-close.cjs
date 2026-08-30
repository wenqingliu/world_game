// Revert: add back closing ' for strings at end of line
// Pattern: '<content>\n  ->  '<content>'\n
// But ONLY when '<content> is unbalanced (the line has odd number of ')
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
  // Match lines where a string starts with ' and has odd number of ' on the line
  // and ends with content (not quote) before EOL
  const lines = src.split('\n');
  const newLines = lines.map(line => {
    const quotes = (line.match(/'/g) || []).length;
    if (quotes % 2 !== 0) {
      // Unbalanced - try to close a string at end
      // If line ends with alphanumeric/Chinese, add ' before EOL
      if (/[A-Za-z0-9_\)\]'"`]\s*$/.test(line)) {
        return line + "'";
      }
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
console.log('Total restored:', total);

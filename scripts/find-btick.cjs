// Find `X`', patterns (template literal followed by stray quote)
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
for (const f of walk(dir)) {
  const src = fs.readFileSync(f, 'utf8');
  const lines = src.split('\n');
  for (let i = 0; i < lines.length; i++) {
    if (/`[^`]*`'\s*[,)]/.test(lines[i])) {
      console.log(`${path.relative(process.cwd(), f)}:${i+1}: ${lines[i].trim()}`);
    }
  }
}

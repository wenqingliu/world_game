// Find stray ' after identifier in problematic contexts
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
    // identifier followed by ' followed by , or ) or end of line
    // but not 'identifier' (quoted string)
    if (/[A-Za-z0-9_)'"`]'\s*[,)\n]/.test(lines[i]) && !/^[^']*'[^']*'[^']*$/.test(lines[i].trim())) {
      // Skip if the line has a balanced set of quotes
      const matches = lines[i].match(/'/g) || [];
      if (matches.length % 2 !== 0 || /[A-Za-z0-9_'"`]\s*'[,\)\n]/.test(lines[i])) {
        // Only print interesting ones (with stray quote)
        if (/[A-Za-z0-9_'"`]\s*'[,\)\n]/.test(lines[i]) && !/\([A-Za-z0-9_'"`]*\)\s*'[,\)\n]/.test(lines[i])) {
          console.log(`${path.relative(process.cwd(), f)}:${i+1}: ${lines[i].trim()}`);
        }
      }
    }
  }
}

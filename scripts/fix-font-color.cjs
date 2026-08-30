// Fix: serif, fontSize: -> serif', fontSize:
// And: '#hex, fontStyle: -> '#hex', fontStyle:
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

  // serif, fontSize: -> serif', fontSize:
  src = src.replace(/(serif),\s*fontSize:/g, "$1', fontSize:");
  // serif, fontStyle: -> serif', fontStyle:
  src = src.replace(/(serif),\s*fontStyle:/g, "$1', fontStyle:");
  // sans-serif, fontSize: -> sans-serif', fontSize:
  src = src.replace(/(sans-serif),\s*fontSize:/g, "$1', fontSize:");
  // sans-serif, fontStyle: -> sans-serif', fontStyle:
  src = src.replace(/(sans-serif),\s*fontStyle:/g, "$1', fontStyle:");

  // 'X, fontSize: -> 'X', fontSize:
  src = src.replace(/'([^']+),\s*fontSize:/g, "'$1', fontSize:");
  // 'X, fontStyle: -> 'X', fontStyle:
  src = src.replace(/'([^']+),\s*fontStyle:/g, "'$1', fontStyle:");

  // ', { (empty string, malformed) -> "'?', {" or "' ', {"
  // Look for : '<empty>, { and add a placeholder
  // The corruption: ': ', {' means content is empty (lost)
  // For face-down cards in card games, '?' is standard
  src = src.replace(/:\s*',\s*\{/g, ": '?', {");

  if (src !== before) {
    const n = (before.match(/serif,\s*fontSize:/g) || []).length +
              (before.match(/serif,\s*fontStyle:/g) || []).length +
              (before.match(/sans-serif,\s*fontSize:/g) || []).length +
              (before.match(/sans-serif,\s*fontStyle:/g) || []).length +
              (before.match(/'[^']+,\s*fontSize:/g) || []).length +
              (before.match(/'[^']+,\s*fontStyle:/g) || []).length +
              (before.match(/:\s*',\s*\{/g) || []).length;
    fs.writeFileSync(f, src, 'utf8');
    console.log('  +', n, path.relative(process.cwd(), f));
    total += n;
  }
}
console.log('Total fixed:', total);

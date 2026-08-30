// Better method declaration fix: handle `modifier IDENT) {` -> `modifier IDENT() {`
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
  // Method declaration with optional modifier(s) and no args:
  //   [public|private|protected|static|async] IDENT) {  ->  IDENT() {
  // Only fix when there's no `(` before `)` (i.e., truly no args).
  // Pattern: `^(\s*)((?:(?:public|private|protected|static|async)\s+)*)([A-Za-z_][A-Za-z0-9_]*)\)\s*\{`
  src = src.replace(
    /^(\s*)((?:(?:public|private|protected|static|async|override|readonly)\s+)*)([A-Za-z_][A-Za-z0-9_]*)\)\s*\{/gm,
    "$1$2$3() {"
  );
  if (src !== before) {
    const n = (before.match(/^\s*(?:(?:public|private|protected|static|async|override|readonly)\s+)*[A-Za-z_][A-Za-z0-9_]*\)\s*\{/gm) || []).length;
    fs.writeFileSync(f, src, 'utf8');
    console.log('  +', n, path.relative(process.cwd(), f));
    total += n;
  }
}
console.log('Total fixed:', total);

// Fix common string close patterns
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
  // Pattern 1: 'CHINESE…?)  ->  'CHINESE…')
  src = src.replace(/'([\u4e00-\u9fff][^']*?)\?\)/g, "'$1')");
  // Pattern 2: ease: 'Foo.bar,  ->  ease: 'Foo.bar',
  src = src.replace(/(ease:\s*'[^']+),/g, "$1',");
  // Pattern 3: 'X 0, { or 'X 0,{  ->  'X 0', {
  // Specifically: a text label followed by , and a brace (Phaser text options start)
  src = src.replace(/'([A-Za-z0-9_]+ 0|'[A-Za-z0-9_]+: 0),(\s*\{)/g, "'$1',$2");
  // Pattern 4: 'X,' {  (text label missing closing ')  -> 'X', {
  // Common Phaser add.text patterns
  src = src.replace(/('[\u4e00-\u9fff][^']*?),\s*\{/g, "$1', {");
  // Pattern 5: 'X,'  followed by color/font style  ->  'X',
  if (src !== before) {
    const n = (before.match(/'[\u4e00-\u9fff][^']*?\?\)/g) || []).length +
              (before.match(/ease:\s*'[^']+,/g) || []).length +
              (before.match(/'[A-Za-z0-9_]+ 0,\s*\{/g) || []).length +
              (before.match(/'[\u4e00-\u9fff][^']*?,\s*\{/g) || []).length;
    fs.writeFileSync(f, src, 'utf8');
    console.log('  +', n, path.relative(process.cwd(), f));
    total += n;
  }
}
console.log('Total fixed:', total);

// General fixer: common remaining patterns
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

  // 1) 'Georgia', serif' -> 'Georgia, serif'
  src = src.replace(/'Georgia',\s*serif'/g, "'Georgia, serif'");

  // 2) 'XXXX  Xxxx, () =>' (Chinese label, missing closing quote before `, () =>`)
  // Pattern: 'Chinese text, () =>  ->  'Chinese text', () =>
  // Note: avoid matching Chinese strings that legitimately end with `, ()` (none expected)
  src = src.replace(/'([\u4e00-\u9fff][\u4e00-\u9fff a-zA-Z0-9·]*?),\s*\(\)\s*=>/g, "'$1', () =>");

  // 3) 'rgba(...,0.9, (missing close paren before `,`)
  src = src.replace(/'(rgba\([^)]*?),(\s*\n)/g, "$1)$2");

  // 4) string, () => followed by newline + handler call - same as #2 broader
  // The handler call is like `this.handleXxx(),`

  if (src !== before) {
    const n = (before.match(/'Georgia',\s*serif'/g) || []).length +
              (before.match(/'[\u4e00-\u9fff][\u4e00-\u9fff a-zA-Z0-9·]*?,\s*\(\)\s*=>/g) || []).length +
              (before.match(/'rgba\([^)]*?,/g) || []).length;
    fs.writeFileSync(f, src, 'utf8');
    console.log('  +', n, path.relative(process.cwd(), f));
    total += n;
  }
}
console.log('Total fixed:', total);

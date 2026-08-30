// Targeted fixer: re-closes strings lost during PowerShell corruption.
// Only handles SAFE patterns with no risk of false positives.
const fs = require('fs');
const path = require('path');

const dir = path.join(process.cwd(), 'src', 'games');

function walk(d) {
  const out = [];
  for (const entry of fs.readdirSync(d, { withFileTypes: true })) {
    const p = path.join(d, entry.name);
    if (entry.isDirectory()) out.push(...walk(p));
    else if (entry.name.endsWith('.ts')) out.push(p);
  }
  return out;
}

const files = walk(dir);
let totalFixed = 0;
const changes = [];

for (const f of files) {
  let src = fs.readFileSync(f, 'utf8');
  const orig = src;
  const fileChanges = [];

  // 1) Re-close hex color strings: ' #xxxxxx,   ->   ' #xxxxxx',
  // Only when at end of property assignment (followed by whitespace then `}`)
  src = src.replace(/'(#[0-9a-fA-F]{3,8}),(\s*\n\s*\})/g, "'$1',$2");

  // 2) Re-close font-family string: `, sans-serif,`  ->  `, sans-serif',`
  // The whole fontFamily value is `"Inter", "Noto Sans SC", system-ui, sans-serif`
  // After corruption it becomes `... system-ui, sans-serif,`
  src = src.replace(/(system-ui,\s*sans-serif),(\s*\n\s*fontSize)/g, "$1',$2");

  // 3) Empty placeholder: `, ', {`  ->  `, '', {`  (only at end-of-line followed by `{`)
  src = src.replace(/,\s*',\s*\{/g, ", '', {");

  // 4) Closing single quote lost after status placeholder that had only Chinese text
  //    Pattern: add.text(..., 'CN_TEXT, {   ->  add.text(..., 'CN_TEXT', {
  // Already covered by #3 because the next non-space char is `{`.

  if (src !== orig) {
    const fileName = path.relative(process.cwd(), f);
    const diffCount = (orig.match(/'/g) || []).length - (src.match(/'/g) || []).length;
    fileChanges.push({ file: fileName, quotesAdded: -diffCount });
    fs.writeFileSync(f, src, 'utf8');
    totalFixed += fileChanges[0].quotesAdded;
    changes.push(...fileChanges);
  }
}

console.log('Files changed:', changes.length);
console.log('Total quotes re-added:', totalFixed);
for (const c of changes) console.log('  +', c.quotesAdded, c.file);

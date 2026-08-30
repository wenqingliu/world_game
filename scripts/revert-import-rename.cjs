// Revert bad import renames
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

const rev = [
  // import names that got _ prefixed accidentally
  { from: '_showEditorialEndOverlay', to: 'showEditorialEndOverlay' },
  { from: '_getWinner', to: 'getWinner' },
];

let totalFixed = 0;
let filesTouched = 0;
for (const f of walk(dir)) {
  let src = fs.readFileSync(f, 'utf8');
  let changed = false;
  for (const { from, to } of rev) {
    // only fix if the original name is not present (we just renamed the import)
    if (src.includes(from) && !src.match(new RegExp(`^[^/]*import.*\\b${to}\\b`, 'm'))) {
      // safe: replace everywhere
      src = src.split(from).join(to);
      changed = true;
      totalFixed++;
    }
  }
  if (changed) {
    fs.writeFileSync(f, src, 'utf8');
    filesTouched++;
  }
}
console.log(`Reverted ${totalFixed} bad renames across ${filesTouched} files`);

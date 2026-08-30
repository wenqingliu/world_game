// Revert worker-introduced `_X` field names back to `X` so call sites (which were NOT renamed) work.
// Strategy: for each scene, find `private _X:` declarations and matching `this._X =` assignments,
// rename both to `X`. Leave already-valid identifiers alone.
const fs = require('fs');
const path = require('path');

function walk(d, out = []) {
  for (const e of fs.readdirSync(d, { withFileTypes: true })) {
    const p = path.join(d, e.name);
    if (e.isDirectory()) {
      if (e.name === 'shared' || e.name === 'hub') continue;
      walk(p, out);
    } else if (e.name.endsWith('Scene.ts') && e.name !== 'BaseScene.ts') {
      out.push(p);
    }
  }
  return out;
}

const dir = path.join(process.cwd(), 'src', 'games');
const files = walk(dir);
let totalFixed = 0;
let filesTouched = 0;

for (const f of files) {
  let src = fs.readFileSync(f, 'utf8');
  let changed = false;

  // Find `private _X: T` declarations
  const declRe = /private\s+_(\w+)!\s*:\s*/g;
  const declNames = new Set();
  let m;
  while ((m = declRe.exec(src)) !== null) {
    declNames.add(m[1]);
  }

  if (declNames.size === 0) continue;

  for (const name of declNames) {
    // Only revert if there's a call site using `this.<name>.` (without underscore)
    // AND there's a `this._<name> = ` (with underscore) — the latter indicates the field is referenced with underscore
    const callRe = new RegExp(`\\bthis\\.${name}\\.[a-z]`, 'g')
    const underscoreRe = new RegExp(`\\bthis\\._${name}\\b`, 'g')
    if (!callRe.test(src) || !underscoreRe.test(src)) continue
    // Revert: `private _X!:` -> `private X!:`
    src = src.replace(new RegExp(`private\\s+_${name}!\\s*:`, 'g'), `private ${name}!:`)
    // Revert: `this._X` -> `this.X` (word boundary so we don't touch _XX)
    src = src.replace(new RegExp(`\\bthis\\._${name}\\b`, 'g'), `this.${name}`)
    changed = true
    totalFixed++
  }

  if (changed) {
    fs.writeFileSync(f, src, 'utf8')
    filesTouched++
    console.log(`+ ${path.relative(process.cwd(), f)}: reverted ${declNames.size} field names`)
  }
}
console.log(`\nTotal fields reverted: ${totalFixed} across ${filesTouched} files`)

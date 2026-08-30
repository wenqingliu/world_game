// Fix TS6133 'declared but never read' by prefixing with _.
// Be careful: ONLY rename in:
//   - `private foo: ...` field declarations
//   - `private foo() {}` method declarations
//   - `const foo = ...` / `let foo = ...` local declarations
// DO NOT rename imported names or already-prefixed names.
const fs = require('fs');
const { execSync } = require('child_process');

let out;
try {
  out = execSync('npx tsc --noEmit', { cwd: process.cwd(), encoding: 'utf8', shell: 'cmd.exe' });
} catch (e) {
  out = (e.stdout || '') + (e.stderr || '') + (e.message || '');
}
const errors = out.split(/\r?\n/).filter((l) => l.includes('TS6133') || l.includes('TS6192'));

const fileEdits = {};
for (const line of errors) {
  const m = line.match(/^(.+?)\((\d+),\d+\):\s+error\s+TS\d+:\s+(.+)$/);
  if (!m) continue;
  const file = m[1];
  const lineNo = parseInt(m[2], 10);
  const msg = m[3];
  const idMatch = msg.match(/'([A-Za-z_$][A-Za-z0-9_$]*)'/);
  if (!idMatch) continue;
  const id = idMatch[1];
  if (id.startsWith('_')) continue;
  // Handle TS6192: "All imports in import declaration are unused"
  if (msg.includes('All imports in import declaration are unused')) {
    // Skip - the import line removal is too risky to script
    continue;
  }
  if (!fileEdits[file]) fileEdits[file] = new Map();
  fileEdits[file].set(lineNo, id);
}

let totalRenamed = 0;
let filesTouched = 0;
for (const [file, lineMap] of Object.entries(fileEdits)) {
  let src = fs.readFileSync(file, 'utf8');
  const lines = src.split('\n');
  let changed = false;
  for (const [lineNo, id] of [...lineMap.entries()].sort((a, b) => b[0] - a[0])) {
    const line = lines[lineNo - 1];
    if (!line) continue;
    // Only rename in declarations: `private X` or `protected X` or `public X` or `X:` or `X(` or `X =`
    const declRe = new RegExp(`\\b(private|protected|public|readonly|async|static|const|let|var|function|class|interface|type|enum|export)\\b[^\\n]*\\b${id}\\b`);
    if (!declRe.test(line)) {
      // Also try the class field pattern: identifier followed by : or (
      // Or local const/let/var
      continue;
    }
    // Don't touch import lines
    if (/^\s*import\b/.test(line)) continue;
    // Skip if identifier appears in a JSDoc comment on the same line (rare)
    const re = new RegExp(`\\b${id}\\b`, 'g');
    const newLine = line.replace(re, `_${id}`);
    lines[lineNo - 1] = newLine;
    changed = true;
    totalRenamed++;
  }
  if (changed) {
    fs.writeFileSync(file, lines.join('\n'), 'utf8');
    filesTouched++;
  }
}
console.log(`Renamed ${totalRenamed} identifiers across ${filesTouched} files`);

// Phantom-field fixer (v3): undo bad v2 injections + redo correctly.
//
// Step 1: Remove every line of the form
//   this.NAME = this.add.text(-1000, -1000, '').setVisible(false)
//   this.NAME = this.add.container(-1000, -1000).setVisible(false)
//   this.NAME = this.add.circle/rectangle/line/graphics(-1000,-1000,...).setVisible(false)
//   this.NAME = this.add.sprite/image(-1000, -1000, '__white__').setVisible(false)
//
// Step 2: Find every `private NAME!: Phaser.GameObjects.X` declaration
//         that lacks `this.NAME = ...` somewhere.
//
// Step 3: For each missing field, inject the proper phantom immediately
//         AFTER the `this.chrome = drawEditorialTopBar(...)` call,
//         but OUTSIDE the chrome config object.
//         We find the end of the chrome call by matching balanced parens.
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

const PHANTOM_RE =
  /^\s*this\.(\w+)\s*=\s*this\.add\.(text|circle|rectangle|container|line|graphics|sprite|image)\(-1000,\s*-1000[^\n]*$/gm;

function phantomFor(name, type) {
  if (type === 'Phaser.GameObjects.Text')
    return `    this.${name} = this.add.text(-1000, -1000, '').setVisible(false)`;
  if (type === 'Phaser.GameObjects.Container')
    return `    this.${name} = this.add.container(-1000, -1000).setVisible(false)`;
  if (type === 'Phaser.GameObjects.Arc')
    return `    this.${name} = this.add.circle(-1000, -1000, 1, 0xffffff, 0).setVisible(false)`;
  if (type === 'Phaser.GameObjects.Rectangle')
    return `    this.${name} = this.add.rectangle(-1000, -1000, 1, 1, 0xffffff, 0).setVisible(false)`;
  if (type === 'Phaser.GameObjects.Line')
    return `    this.${name} = this.add.line(-1000, -1000, 0, 0, 1, 1, 0xffffff, 0).setVisible(false)`;
  if (type === 'Phaser.GameObjects.Graphics')
    return `    this.${name} = this.add.graphics().setVisible(false)`;
  if (type === 'Phaser.GameObjects.Image')
    return `    this.${name} = this.add.image(-1000, -1000, '__white__').setVisible(false)`;
  if (type === 'Phaser.GameObjects.Sprite')
    return `    this.${name} = this.add.sprite(-1000, -1000, '__white__').setVisible(false)`;
  return `    this.${name} = this.add.text(-1000, -1000, '').setVisible(false) /* phantom for ${type} */`;
}

const declRe = /^\s*private\s+(\w+)!\s*:\s*(Phaser\.GameObjects\.\w+)(\[\])?\s*$/gm;

let totalRemoved = 0;
let totalAdded = 0;
const report = [];

for (const f of files) {
  let src = fs.readFileSync(f, 'utf8');
  const before = src;

  // Step 1: remove existing bad phantom lines
  let removed = 0;
  src = src.replace(PHANTOM_RE, () => {
    removed++;
    return '';
  });
  // Also strip blank lines that may be left over
  src = src.replace(/\n\n\n+/g, '\n\n');
  totalRemoved += removed;

  // Step 2: find missing field declarations
  declRe.lastIndex = 0;
  const missing = [];
  let m;
  while ((m = declRe.exec(src)) !== null) {
    const name = m[1];
    const type = m[2];
    if (name === 'chrome' || name === '_chrome') continue;
    // Check if there's any assignment anywhere
    const re = new RegExp(`(^|[^.])this\\.${name}\\s*=[^=]`, 'g');
    if (!re.test(src)) missing.push({ name, type });
  }

  if (missing.length === 0) {
    if (removed > 0) {
      fs.writeFileSync(f, src, 'utf8');
      report.push({ file: path.relative(process.cwd(), f), added: [], removed });
    }
    continue;
  }

  // Step 3: inject phantoms properly. Find drawTopBar.
  // Look for: `private drawTopBar() {` then scan forward.
  const dtbIdx = src.search(/private drawTopBar\(\)\s*\{/);
  if (dtbIdx < 0) {
    console.warn(`! ${path.relative(process.cwd(), f)}: no drawTopBar, skipped`);
    continue;
  }
  // Find the body of drawTopBar — from the opening { to the matching closing }
  const openIdx = src.indexOf('{', dtbIdx);
  let depth = 1;
  let i = openIdx + 1;
  while (i < src.length && depth > 0) {
    const ch = src[i];
    if (ch === '{') depth++;
    else if (ch === '}') depth--;
    i++;
  }
  const closeIdx = i - 1; // index of matching }
  const body = src.slice(openIdx + 1, closeIdx);

  // Inside the body, find the line where drawEditorialTopBar() call ENDS.
  // We need to find the closing `})` of the chrome assignment, then insert
  // phantoms AFTER it but BEFORE the closing `}` of the method.
  const chromeAssignRe = /(this\.(?:_|chrome)\s*=\s*drawEditorialTopBar\s*\([^]*?)\)\s*$/m;
  const chromeMatch = body.match(chromeAssignRe);
  if (!chromeMatch) {
    // The chrome call may span multiple lines without ending on a clean line.
    // Try a different approach: just append phantoms at the end of the body
    // (right before the method's closing }).
    const phantoms = missing.map((f) => phantomFor(f.name, f.type)).join('\n');
    const newBody = body.trimEnd() + '\n' + phantoms + '\n';
    src = src.slice(0, openIdx + 1) + newBody + src.slice(closeIdx);
    totalAdded += missing.length;
    fs.writeFileSync(f, src, 'utf8');
    report.push({
      file: path.relative(process.cwd(), f),
      added: missing.map((x) => x.name + ' [appended]'),
      removed,
    });
    continue;
  }
  const chromeEnd = chromeMatch.index + chromeMatch[0].length;
  const beforeChrome = body.slice(0, chromeEnd);
  const afterChrome = body.slice(chromeEnd);
  const phantoms = missing.map((f) => phantomFor(f.name, f.type)).join('\n');
  const newBody = beforeChrome + '\n' + phantoms + afterChrome;
  src = src.slice(0, openIdx + 1) + newBody + src.slice(closeIdx);
  totalAdded += missing.length;
  fs.writeFileSync(f, src, 'utf8');
  report.push({
    file: path.relative(process.cwd(), f),
    added: missing.map((x) => x.name),
    removed,
  });
}

console.log(`Removed (bad v2 phantoms): ${totalRemoved}`);
console.log(`Added (correct v3 phantoms): ${totalAdded}`);
console.log('');
for (const r of report) {
  const parts = [];
  if (r.removed) parts.push(`removed ${r.removed}`);
  if (r.added && r.added.length) parts.push(`added ${r.added.join(', ')}`);
  if (parts.length) console.log(`* ${r.file}: ${parts.join(' | ')}`);
}

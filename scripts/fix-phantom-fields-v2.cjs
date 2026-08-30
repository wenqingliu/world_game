// Comprehensive phantom-field fixer (v2):
// - Scans every field declaration of the form `private NAME!: Phaser.GameObjects.X`
// - For each that has NO `this.NAME = ` assignment in the file, injects a phantom
//   initializer at the top of `drawTopBar()` so the field exists from onCreate onward.
// - Handles Text, Container, Arc, Rectangle, Line, Graphics, Image, Sprite types.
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

// Phaser type → phantom initializer
function phantomFor(name, type, array) {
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

let totalFixed = 0;
const report = [];

for (const f of files) {
  let src = fs.readFileSync(f, 'utf8');

  // Collect declarations
  const fields = [];
  let m;
  declRe.lastIndex = 0;
  while ((m = declRe.exec(src)) !== null) {
    const name = m[1];
    const type = m[2];
    const isArray = !!m[3];
    if (name === 'chrome' || name === '_chrome') continue; // chrome handled separately
    fields.push({ name, type, isArray });
  }

  if (fields.length === 0) continue;

  // Find which have NO assignment
  const missing = fields.filter((fld) => {
    if (fld.isArray) {
      // For arrays, an `[]` literal is fine — but the phantom script skips
      // arrays anyway since they have `[] = []` initializer in many files.
      const re = new RegExp(`this\\.${fld.name}\\s*=\\s*\\[`, 'g');
      return !re.test(src);
    }
    // Match `this.NAME =` (not `===`, not `?.=`)
    const re = new RegExp(`(^|[^.])this\\.${fld.name}\\s*=[^=]`, 'g');
    return !re.test(src);
  });

  if (missing.length === 0) continue;

  // Build the phantoms list
  const phantoms = missing.map((fld) => phantomFor(fld.name, fld.type, fld.isArray)).join('\n');

  // Inject into drawTopBar
  const dtbRe = /(private drawTopBar\(\)\s*\{[\s\S]*?)(\n\s*\})/m;
  if (dtbRe.test(src)) {
    src = src.replace(dtbRe, (full, body, close) => {
      // Skip if these names are already initialized inside drawTopBar (e.g. othello's p1Label)
      const toAdd = missing.filter((fld) => !body.includes(`this.${fld.name} =`));
      if (toAdd.length === 0) return full;
      const code = toAdd.map((fld) => phantomFor(fld.name, fld.type, fld.isArray)).join('\n');
      return body + '\n' + code + close;
    });
    totalFixed += missing.length;
    fs.writeFileSync(f, src, 'utf8');
    report.push({ file: path.relative(process.cwd(), f), added: missing.map((x) => x.name) });
  } else {
    // File has no drawTopBar — find onCreate and inject phantoms there
    const ocRe = /(protected onCreate\(\)\s*\{[\s\S]*?)(\n\s*\})/m;
    if (ocRe.test(src)) {
      src = src.replace(ocRe, (full, body, close) => {
        const toAdd = missing.filter((fld) => !body.includes(`this.${fld.name} =`));
        if (toAdd.length === 0) return full;
        const code = toAdd.map((fld) => phantomFor(fld.name, fld.type, fld.isArray)).join('\n');
        return body + '\n' + code + close;
      });
      totalFixed += missing.length;
      fs.writeFileSync(f, src, 'utf8');
      report.push({ file: path.relative(process.cwd(), f), added: missing.map((x) => x.name + ' [onCreate]') });
    } else {
      console.warn(`! ${path.relative(process.cwd(), f)}: no drawTopBar/onCreate found, skipped`);
    }
  }
}

console.log(`\nTotal phantoms added: ${totalFixed}`);
for (const r of report) {
  console.log(`+ ${r.file}: ${r.added.join(', ')}`);
}

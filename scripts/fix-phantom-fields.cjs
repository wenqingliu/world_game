// Add phantom initializations for old HUD fields that the migration broke.
// For each scene with a `private XXX!: Phaser.GameObjects.Text` (or similar)
// that's no longer assigned, inject `this.XXX = this.add.text(...).setVisible(false)`
// right after the `this.chrome = drawEditorialTopBar(...)` call.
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

for (const f of files) {
  let src = fs.readFileSync(f, 'utf8');

  // Find field declarations that look like old HUD fields needing phantom init
  // Match: `private IDENT!: Phaser.GameObjects.Text` or `private IDENT!: Phaser.GameObjects.Arc`
  const fieldRe = /^\s*private\s+(\w+)!\s*:\s*(Phaser\.GameObjects\.\w+)\s*(?:\[\])?\s*=?\s*[^=\n]*$/gm;
  const fields = [];
  let m;
  while ((m = fieldRe.exec(src)) !== null) {
    const name = m[1];
    const type = m[2];
    // Skip if field has an initializer (= or already has value)
    if (m[0].includes('=') && !m[0].endsWith('!')) continue;
    // Skip chrome (already has its own init)
    if (name === 'chrome') continue;
    fields.push({ name, type, line: src.substr(0, m.index).split('\n').length });
  }

  if (fields.length === 0) continue;

  // For each field, check if it's assigned anywhere in the file
  const missing = fields.filter((f) => {
    // Look for `this.${name} = ` somewhere
    const assignRe = new RegExp(`this\\.${f.name}\\s*=`, 'g');
    return !assignRe.test(src);
  });

  if (missing.length === 0) continue;

  // Build the phantom initialization code
  const phantoms = missing
    .map((f) => {
      if (f.type === 'Phaser.GameObjects.Text') {
        return `    this.${f.name} = this.add.text(-1000, -1000, '').setVisible(false)`
      } else if (f.type === 'Phaser.GameObjects.Arc') {
        return `    this.${f.name} = this.add.circle(-1000, -1000, 1, 0xffffff, 0).setVisible(false)`
      } else if (f.type === 'Phaser.GameObjects.Rectangle') {
        return `    this.${f.name} = this.add.rectangle(-1000, -1000, 1, 1, 0xffffff, 0).setVisible(false)`
      } else if (f.type === 'Phaser.GameObjects.Container') {
        return `    this.${f.name} = this.add.container(-1000, -1000).setVisible(false)`
      } else {
        // unknown type: try a generic add
        return `    this.${f.name} = this.add.text(-1000, -1000, '').setVisible(false) /* phantom for ${f.type} */`
      }
    })
    .join('\n')

  // Find the drawTopBar method and inject after the chrome = drawEditorialTopBar(...) call
  const drawTopBarRe = /(private drawTopBar\(\)\s*\{[\s\S]*?this\.chrome\s*=\s*drawEditorialTopBar\(this,\s*\{[\s\S]*?\}\)\s*\n\s*\})/m
  if (drawTopBarRe.test(src)) {
    src = src.replace(drawTopBarRe, (m) => {
      // Insert phantoms just before the closing `}`
      return m.replace(/\n\s*\}\s*$/, `\n${phantoms}\n  }`)
    })
    totalFixed += missing.length
    fs.writeFileSync(f, src, 'utf8')
    console.log(`+ ${path.relative(process.cwd(), f)}: ${missing.length} phantoms`)
  }
}
console.log(`\nTotal phantoms added: ${totalFixed}`)

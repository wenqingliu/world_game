// Restore closing quote: pattern `'content,` or `'content)` where content ends with identifier
// But ONLY when the `'` was originally a closing quote (i.e., there was an opening `'` before content).
// Pattern: text'IDENT'[,)] where there are TWO single quotes around IDENT was correct.
// After my damage: text'IDENT[,)] (closing quote removed)
// Restore: text'IDENT'[,)]
//
// Distinguish: only restore if the pattern looks like a string literal argument.
// E.g. `add.text(x, y, 'foo,` -> `add.text(x, y, 'foo',`
// But NOT `targets: newContainer,` -> `targets: newContainer'` (no opening quote)
//
// Heuristic: the opening quote is the LAST `'` before IDENT. If there's an opening quote
// without a closing quote, the content is the "string" being closed.
//
// Simpler: just look for patterns where IDENT follows `,` or `(` and the next char is `,` or `)`.
// The original had `'IDENT'` (with opening and closing quotes). The closing quote was removed.
//
// We can detect this by: the line has `'<content>` and no other `'` until end of line.
// Add a `'` before the `,` or `)`.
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
  // Match: opening-quote, content, then a `,` or `)` directly after content
  // where the content has no `'` inside.
  // The content is alphanumeric/Chinese/etc.
  // The end is when we hit `,` or `)` or `{` directly (no whitespace between content and delimiter)
  // We want to insert `'` before the `,` or `)`.
  //
  // Simple form: `'content,` where content is non-', non-newline
  // Add `'` before `,`
  src = src.replace(/'([A-Za-z0-9_ \u4e00-\u9fff·!?\-+.,()]+),/g, "'$1',");
  src = src.replace(/'([A-Za-z0-9_ \u4e00-\u9fff·!?\-+.,()]+)\)/g, "'$1')");
  if (src !== before) {
    const n = (before.match(/'[A-Za-z0-9_ \u4e00-\u9fff·!?\-+.,()]+,/g) || []).length +
              (before.match(/'[A-Za-z0-9_ \u4e00-\u9fff·!?\-+.,()]+\)/g) || []).length;
    fs.writeFileSync(f, src, 'utf8');
    console.log('  +', n, path.relative(process.cwd(), f));
    total += n;
  }
}
console.log('Total restored:', total);

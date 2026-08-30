// Pass 3: re-insert closing single quote after identifier when followed by `,` (and not by another `'`).
// Examples:
//   'P1, {   ->   'P1', {
//   'player' | 'dealer,   ->   'player' | 'dealer',
//   await dealTo('player, true, 0)   ->   await dealTo('player', true, 0)
//
// We only re-insert the quote when the next non-whitespace char is NOT a single quote.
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
const changes = [];

for (const f of files) {
  let src = fs.readFileSync(f, 'utf8');
  const orig = src;
  let count = 0;

  // Match: 'IDENT, where IDENT is alphanum/underscore.
  // Capture: opening quote, identifier, then `,` followed by something that is NOT `'` (skipping whitespace).
  // We use a negative lookahead: after the comma, allow whitespace then assert next is not `'`.
  // This is tricky in JS regex without a real parser. Simpler: match `'IDENT,` and check via regex capture
  // of the next non-space char.
  //
  // Use a callback: replace `'IDENT,` with `'IDENT',` UNLESS the next char (after whitespace) is already `'`.
  src = src.replace(/'([A-Za-z0-9_]+),/g, (m, ident, offset) => {
    // Look at next non-whitespace char
    let j = offset + m.length;
    while (j < src.length && /\s/.test(src[j])) j++;
    if (j < src.length && src[j] === "'") {
      // Already has a closing quote after the comma — leave alone
      return m;
    }
    count++;
    return `'${ident}',`;
  });

  if (src !== orig) {
    fs.writeFileSync(f, src, 'utf8');
    changes.push({ file: path.relative(process.cwd(), f), count });
  }
}

console.log('Files changed:', changes.length);
let total = 0;
for (const c of changes) {
  total += c.count;
  console.log('  +', c.count, c.file);
}
console.log('Total quotes re-inserted:', total);

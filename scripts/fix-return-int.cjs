// Fix: return N' -> return N (extra ')
// And: .length' -> .length
// And: ]' -> ]  (extra ' after ])
// And: 'XXX' (missing close before ))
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
  // return \d+'  ->  return \d+
  src = src.replace(/(return \d+)'/g, "$1");
  // .length'  ->  .length
  src = src.replace(/(\.length)'/g, "$1");
  // ]'  ->  ]
  src = src.replace(/\]'/g, "]");
  // 'word' (missing close before ))  ->  'word'  (just add the missing ')
  // Pattern: 'word' where word is followed by ) without close
  // Hmm, that's hard. Let me just fix the specific cases.
  // 'foo)' -> 'foo')  (when 'foo' is the only quote in the segment)
  // Actually let me just fix the specific patterns from poker/ai:
  src = src.replace(/'([\w-]+)\)/g, "'$1')");
  if (src !== before) {
    const n = (before.match(/return \d+'/g) || []).length +
              (before.match(/\.length'/g) || []).length +
              (before.match(/\]'/g) || []).length +
              (before.match(/'[\w-]+\)/g) || []).length;
    fs.writeFileSync(f, src, 'utf8');
    console.log('  +', n, path.relative(process.cwd(), f));
    total += n;
  }
}
console.log('Total fixed:', total);

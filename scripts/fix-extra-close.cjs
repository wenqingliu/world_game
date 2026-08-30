// Fix: }'] or }]' or )'  extra '  (extra ' after closing brace/parens)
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
  // }']'  ->  }]
  src = src.replace(/\}'\]'/g, "}]");
  // }]'  ->  }]  (extra ' after })
  src = src.replace(/\}\]'(\s*[\n;,)\]]) /g, "}]$1 ");
  // )' followed by } or , or ;  ->  ) (remove extra ')
  src = src.replace(/\)'(\s*[\n;,)\]}])/g, ")$1");
  // )'] -> )]
  src = src.replace(/\)'\]/g, ")]");
  // 'word'}' -> 'word'}  (already handled)
  if (src !== before) {
    const n = (before.match(/\}'\]'/g) || []).length +
              (before.match(/\}\]'(\s*[\n;,)\]]) /g) || []).length +
              (before.match(/\)'(\s*[\n;,)\]}])/g) || []).length +
              (before.match(/\)'\]/g) || []).length;
    fs.writeFileSync(f, src, 'utf8');
    console.log('  +', n, path.relative(process.cwd(), f));
    total += n;
  }
}
console.log('Total fixed:', total);

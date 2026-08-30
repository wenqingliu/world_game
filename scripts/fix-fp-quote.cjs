// Revert: \.X' or X' where X is a field name and ' was erroneously added.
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
// Build a regex that matches `<prefix>.<field>'` followed by , or ) or ;
// where <prefix> is a known variable prefix.
const fieldRe = /(\b(?:this|card|pCard|aiCard|board|tile|piece|move|state|mode|game|t|s|c|g|f|node|element|btn|button|ch|item|data|hand|deck|pile|owner|player|score|scoreText|chrome|view|suit|rank|field|stock|stockPile|waste|currentPlayer|statusText|turnLabel|status|gameOver|isAIThinking|trick|broken|leadSuit|heartsBroken|drawnCard|fieldSprites|aiAction|phase|pits|current|render|his|her|its|my|best|moves|mvs|pairs|p0|p1|idx|n|winner|gear)\b\.\w+)'([,)\];])/g;

let total = 0;
for (const f of walk(dir)) {
  let src = fs.readFileSync(f, 'utf8');
  const before = src;
  src = src.replace(fieldRe, "$1$2");
  if (src !== before) {
    const n = (before.match(fieldRe) || []).length;
    fs.writeFileSync(f, src, 'utf8');
    console.log('  +', n, path.relative(process.cwd(), f));
    total += n;
  }
}
console.log('Total reverted:', total);

// Revert false-positive: `EXPR) {` was originally `EXPR, () => {` (valid callback).
// Heuristic: if `EXPR` ends with a value (string literal, number, identifier that's not a type),
// revert.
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
// Common callback end patterns: EXPR ends with a string/number/identifier that's NOT a type
// Easiest: revert if the line matches known valid callback starts:
//   `.on('eventname') {`
//   `.once('eventname') {`
//   `time.delayedCall(N) {`
//   `delayedCall(N) {`
let total = 0;
for (const f of walk(dir)) {
  let src = fs.readFileSync(f, 'utf8');
  const before = src;
  // .on('XXX') {  ->  .on('XXX', () => {
  src = src.replace(/(\.(?:on|once)\([^)]+)\)\s*\{/g, "$1, () => {");
  // delayedCall(N) {  ->  delayedCall(N, () => {
  src = src.replace(/((?:delayedCall|setTimeout)\(\d+)\)\s*\{/g, "$1, () => {");
  if (src !== before) {
    const n = (before.match(/\.(?:on|once)\([^)]+\)\s*\{/g) || []).length +
              (before.match(/(?:delayedCall|setTimeout)\(\d+\)\s*\{/g) || []).length;
    fs.writeFileSync(f, src, 'utf8');
    console.log('  +', n, path.relative(process.cwd(), f));
    total += n;
  }
}
console.log('Total reverted:', total);

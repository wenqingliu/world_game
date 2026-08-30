// Revert: when the char before `() {` is `)`, we likely had `() => {` originally.
// Re-insert the `=>` to undo the over-aggressive fix.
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
  // Match: `) {` at start of a callback or function body that was originally `() => {`
  // Heuristic: `() {` directly after `)`. This means we previously had `()() {` or `)() {`
  // The pattern is `)() {` -> revert to `) => {`. But what was before? Could be `(...)` followed by `() => {`.
  // Actually if the regex changed `()() {` to `() {`, then we need to restore the `=>`.
  // Look for `) {` that is the start of a function body (typically followed by indentation + statements)
  // and preceded by a closing paren earlier.
  // Simplest: if we see `) {` at the start of a function body (typical callback pattern),
  // and the `(` before it is on the same line without args, this was likely `() => {`.
  // Pattern: a single `(` on a line earlier with `() {` -> `() => {`
  // We look for `, () {` or `( () {` patterns: original was `, () => {` or `( () => {`
  src = src.replace(/,\s*\(\)\s*\{/g, ", () => {");
  src = src.replace(/\(\s*\(\)\s*\{/g, "(() => {");
  if (src !== before) {
    const n = (before.match(/,\s*\(\)\s*\{/g) || []).length +
              (before.match(/\(\s*\(\)\s*\{/g) || []).length;
    fs.writeFileSync(f, src, 'utf8');
    console.log('  +', n, path.relative(process.cwd(), f));
    total += n;
  }
}
console.log('Total fixed:', total);

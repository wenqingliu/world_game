// Pass 2: fix `) {` -> `) {` (the `)` was lost in the corruption, then `() {` was inserted)
// Two narrow patterns:
//   A) 'STR'() {   ->   'STR') {
//   B) TypeName() {   ->   TypeName) {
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

  // A) String literal followed by ()  {  ->  ') {
  // e.g. if (x === 'idle'() {   ->   if (x === 'idle') {
  // Use a strict pattern: single-quoted string content (alphanumeric/_ only for safety) + () {
  src = src.replace(/'([A-Za-z0-9_]+)'\(\)\s*\{/g, "'$1') {");

  // B) Type.name ()  {  ->  Type.name) {
  // Specifically handle: Phaser.Input.Pointer() {
  // and similar `Identifier.Identifier` patterns
  src = src.replace(/(\bPhaser\.[A-Za-z]+\.[A-Za-z]+)\(\)\s*\{/g, "$1) {");
  src = src.replace(/(\b[A-Z][A-Za-z0-9_]*(?:\.[A-Z][A-Za-z0-9_]*)+)\(\)\s*\{/g, "$1) {");

  if (src !== orig) {
    const fileName = path.relative(process.cwd(), f);
    const matches = (orig.match(/\(\)\s*\{/g) || []).length;
    fs.writeFileSync(f, src, 'utf8');
    changes.push({ file: fileName, count: matches });
  }
}

console.log('Files changed:', changes.length);
let total = 0;
for (const c of changes) {
  total += c.count;
  console.log('  -', c.count, c.file);
}
console.log('Total `() {` -> `) {` fixes:', total);

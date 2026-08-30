// Fix: .suit === '你' -> .suit === 'hearts'
const fs = require('fs');
const file = 'src/games/hearts/HeartsScene.ts';
let src = fs.readFileSync(file, 'utf8');
const before = src;
src = src.replace(/\.suit === '你'/g, ".suit === 'hearts'");
if (src !== before) {
  const n = (before.match(/\.suit === '你'/g) || []).length;
  fs.writeFileSync(file, src, 'utf8');
  console.log('Fixed', n);
}

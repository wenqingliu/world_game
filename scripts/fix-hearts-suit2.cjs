// Fix: .suit === 'hearts' -> .suit === '♥'
const fs = require('fs');
const file = 'src/games/hearts/HeartsScene.ts';
let src = fs.readFileSync(file, 'utf8');
const before = src;
src = src.replace(/\.suit === 'hearts'/g, ".suit === '♥'");
src = src.replace(/\.suit !== 'hearts'/g, ".suit !== '♥'");
if (src !== before) {
  const n = (before.match(/\.suit === 'hearts'/g) || []).length +
            (before.match(/\.suit !== 'hearts'/g) || []).length;
  fs.writeFileSync(file, src, 'utf8');
  console.log('Fixed', n);
}

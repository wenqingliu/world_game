const fs = require('fs')
const f = 'src/games/air-hockey/AirHockeyScene.ts'
const buf = fs.readFileSync(f)
const text = buf.toString('utf-8')
const lines = text.split('\n')
// Line 44
const line = lines[43]
console.log('Line 44 raw:', line.slice(0, 100))
console.log('Bytes around the FFFD:')
const idx = line.indexOf('\uFFFD')
console.log('FFFD at idx', idx)
console.log('Context:', line.slice(Math.max(0, idx - 5), idx + 5))
// Show the bytes
for (let i = 0; i < line.length; i++) {
  if (line[i] === '\uFFFD' || (line.charCodeAt(i) > 127 && line.charCodeAt(i) < 0xFFFD)) {
    console.log(`  pos ${i}: U+${line.charCodeAt(i).toString(16).padStart(4, '0')} ${line[i]}`)
  }
}

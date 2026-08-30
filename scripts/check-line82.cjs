const fs = require('fs')
const f = 'src/games/air-hockey/AirHockeyScene.ts'
const text = fs.readFileSync(f, 'utf-8')
const lines = text.split('\n')
const line = lines[81] // L82
console.log('Line 82:', JSON.stringify(line))
console.log('Bytes:')
const buf = Buffer.from(line, 'utf-8')
console.log('Length (chars):', line.length, 'Length (bytes):', buf.length)
for (let i = 0; i < line.length; i++) {
  const c = line.charCodeAt(i)
  if (c > 127) {
    console.log(`  pos ${i}: U+${c.toString(16).padStart(4, '0')} (${line[i]})`)
  }
}

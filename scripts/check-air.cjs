const fs = require('fs')
const f = 'src/games/air-hockey/AirHockeyScene.ts'
const text = fs.readFileSync(f, 'utf-8')
const lines = text.split('\n')
// Show bytes for line 44 (1-indexed)
const line = lines[43]
console.log('Line 44 content:', JSON.stringify(line.slice(0, 80)))
for (let i = 0; i < Math.min(50, line.length); i++) {
  const c = line.charCodeAt(i)
  if (c > 127) {
    console.log(`  pos ${i}: U+${c.toString(16).padStart(4, '0')}`)
  }
}
